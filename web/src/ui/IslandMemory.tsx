// Island Memory folio of the Journey ledger: what the Adventurer has learned about the island's creatures by
// meeting them, kept across runs (game/island-memory.ts). Read-only: this file shows the record and changes nothing.
import { useEffect, useRef } from 'react';
import type { Creature } from '../game/core';
import { CREATURES } from '../game/catalog';
import { T, type Lang } from '../game/i18n';
import { drawCreatureAtlasSprite, hasCreatureAtlas, preloadCreatureAtlases } from '../game/creature-sprites';
import type { BookEntry, MemoryBook } from '../game/island-memory';
import { Icon } from './common';

const HABITAT: Record<string, [string, string]> = {
  meadow: ['open meadow', 'đồng cỏ'], forest: ['forest', 'rừng'], marsh: ['marsh', 'đầm lầy'], toxic: ['poisoned ground', 'vùng nhiễm độc'],
  ash: ['ash fields', 'bãi tro'], sand: ['shore and sand', 'bãi cát ven bờ'], ruin: ['ruins', 'phế tích'], crypt: ['crypts', 'hầm mộ'],
  scrap: ['scrap yards', 'bãi phế liệu'], road: ['roads and bridges', 'đường và cầu'], quarry: ['quarries', 'mỏ đá'], lake: ['lake shores', 'bờ hồ'],
  coast: ['the coast', 'bờ biển'], academy: ['the old academy', 'học viện cũ'], cairns: ['the stone cairns', 'bãi đá chồng'],
};
const STYLE: Record<string, [string, string]> = {
  lunge: ['lunges at you', 'lao tới cắn'], charge: ['charges in a straight line', 'húc thẳng một đường'], tongue: ['lashes out from a distance', 'quất lưỡi từ xa'],
  shoot: ['shoots from a distance', 'bắn từ xa'], burrow: ['digs under and comes up beneath you', 'chui xuống đất rồi trồi lên dưới chân'], pinch: ['pinches up close', 'kẹp ở cự ly gần'],
  spit_hop: ['hops and spits', 'nhảy và phun'], acid_pool: ['leaves pools that burn', 'để lại vũng ăn mòn'], ember_burst: ['bursts into embers', 'nổ tung tàn lửa'],
  graze_flee: ['runs when you come near', 'bỏ chạy khi bạn lại gần'], flush_flee: ['takes off when startled', 'bay vụt lên khi giật mình'], stalk: ['follows at a distance, then bites', 'bám theo từ xa rồi cắn'],
  cleave: ['swings in a wide arc', 'chém một vòng rộng'], slam: ['slams the ground', 'nện xuống đất'], slash_step: ['steps in and slashes', 'bước tới rồi chém'],
  sideboss_rock: ['throws and slams rock', 'ném và nện đá'], sideboss_ronin: ['draws and cuts in one step', 'rút kiếm chém trong một bước'],
  sideboss_water: ['sweeps with water', 'quét bằng sóng nước'], sideboss_maid: ['strikes from the dark', 'đánh từ trong bóng tối'],
};
const word = (table: Record<string, [string, string]>, k: string, lang: Lang) => table[k]?.[lang === 'vi' ? 1 : 0] ?? k.replace(/_/g, ' ');

/** One line under the name in the list: the strongest thing known. */
function standing(e: BookEntry, lang: Lang): string {
  if (e.tamed) return T(`tamed ×${e.tamed}`, `đã thuần ×${e.tamed}`, lang);
  if (e.kills) return T(`seen to fall ×${e.kills}`, `thấy gục ×${e.kills}`, lang);
  if (e.struck) return T(`struck you ×${e.struck}`, `đã đánh trúng bạn ×${e.struck}`, lang);
  return T('seen', 'đã gặp', lang);
}

function Portrait({ e }: { e: BookEntry }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const atlas = e.kind !== 'elder' && hasCreatureAtlas(e.sprite);
  useEffect(() => {
    if (!atlas) return;
    preloadCreatureAtlases();
    const d = CREATURES[e.sprite];
    const m = { id: 'book', type: e.sprite, x: 24, y: 34, hp: d.hp, maxHp: d.hp, homeX: 24, homeY: 34, state: 'idle', t: 0, tx: 24, ty: 34, angle: 0, dir: 0, knows: null, path: null, pathT: 0, cd: 0, kbx: 0, kby: 0, flash: 0 } as unknown as Creature;
    let t = 0;
    const paint = () => {
      const g = ref.current?.getContext('2d'); if (!g) return;
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, 48, 48);
      drawCreatureAtlasSprite(g, m, 24, 34, t);
    };
    paint();
    const id = window.setInterval(() => { t += 0.15; paint(); }, 150);
    return () => window.clearInterval(id);
  }, [e.sprite, atlas]);
  if (atlas) return <canvas ref={ref} className="mem__portrait px" width={48} height={48} aria-hidden="true" />;
  const icon = e.stone?.key ?? e.drops?.[0]?.key;
  return <span className="mem__portrait mem__portrait--plain" aria-hidden="true">{icon ? <Icon k={icon} size={24} /> : <b>?</b>}</span>;
}

export function MemoryLeft({ book, sel, onSel, lang }: { book: MemoryBook; sel: string | null; onSel: (id: string) => void; lang: Lang }) {
  return <div className="trail">
    <p className="page__lede">{T('What you learned about the island by meeting it. The wipe takes your gear, not this.', 'Những gì bạn biết về đảo nhờ tự mình gặp. Đảo xóa đồ của bạn, không xóa điều này.', lang)}</p>
    {!book.entries.length && <div className="tl__empty"><i />{T('Nothing recorded yet. A creature is written here the first time you see one alive.', 'Chưa ghi được gì. Một sinh vật được ghi vào đây khi bạn lần đầu thấy nó còn sống.', lang)}</div>}
    <div className="trail__list scroll">
      {book.entries.map(e => <button key={e.id} className={`trail__row ${sel === e.id ? 'on' : ''}`} onClick={() => onSel(e.id)} data-memory={e.id}>
        <span className="trail__sigil">{e.drops?.[0] || e.stone ? <Icon k={(e.stone ?? e.drops![0]).key} size={12} /> : <i className={`mem__dot mem__dot--${e.kind}`} />}</span>
        <span className="trail__name"><b data-notr>{e.name}</b><em className="state">{standing(e, lang)}</em></span>
        {e.fresh ? <span className="mem__new">{T('this run', 'lượt này', lang)}</span> : <span />}
      </button>)}
    </div>
  </div>;
}

export function MemoryRight({ book, sel, lang }: { book: MemoryBook; sel: string | null; lang: Lang }) {
  const e = book.entries.find(x => x.id === sel) ?? book.entries[0];
  const foot = <footer className="mem__foot">
    {book.runs
      ? T(`Remembered from ${book.runs} earlier run${book.runs === 1 ? '' : 's'} · ${book.places} place${book.places === 1 ? '' : 's'} reached before`, `Nhớ từ ${book.runs} lượt trước · ${book.places} địa điểm từng tới`, lang)
      : T('First run on record. What is written here will still be here next run.', 'Lượt đầu tiên được ghi. Những gì viết ở đây sẽ còn ở lượt sau.', lang)}
  </footer>;
  if (!e) return <div className="tl">
    <header className="page__head"><span className="page__kicker">{T('ISLAND MEMORY', 'KÝ ỨC ĐẢO', lang)}</span><span className="rank">0</span></header>
    <div className="ref-list scroll">
      <div className="ref-card"><p>{T('Each page fills in by what happens to you:', 'Mỗi trang được ghi theo những gì xảy ra với bạn:', lang)}</p></div>
      <div className="ref-card"><p>{T('See it alive: its name and where it lives.', 'Thấy nó còn sống: tên và nơi nó sống.', lang)}</p></div>
      <div className="ref-card"><p>{T('Take a blow from it: how it attacks and how long it winds up.', 'Bị nó đánh trúng: cách nó tấn công và thời gian lấy đà.', lang)}</p></div>
      <div className="ref-card"><p>{T('See one fall: how tough it is and what it left that time.', 'Thấy một con gục: nó trâu cỡ nào và lần đó nó rơi gì.', lang)}</p></div>
      <div className="ref-card"><p>{T('Tame one: what it eats from your hand.', 'Thuần được một con: nó ăn gì từ tay bạn.', lang)}</p></div>
    </div>
    {foot}
  </div>;
  const unknown = (en: string, vi: string) => <p className="mem__unknown">{T(en, vi, lang)}</p>;
  return <div className="tl" data-memory-page={e.id}>
    <header className="page__head"><span className="page__kicker">{T('ISLAND MEMORY', 'KÝ ỨC ĐẢO', lang)}</span>
      <span className="rank">{e.kind === 'elder' ? T('Elder', 'Trưởng lão', lang) : e.kind === 'boss' ? T('Lone hunter', 'Kẻ săn đơn độc', lang) : T('Creature', 'Sinh vật', lang)}</span></header>
    <div className="mem__head">
      <Portrait e={e} />
      <div>
        <h3 data-notr>{e.name}</h3>
        {e.title && <span className="mem__title">{e.title}</span>}
        <span className="mem__where">{e.kind === 'elder' ? T(`Region: ${e.habitat}`, `Vùng: ${e.habitat}`, lang) : T(`Lives in ${word(HABITAT, e.habitat, lang)}`, `Sống ở ${word(HABITAT, e.habitat, lang)}`, lang)}{e.night ? T(' · walks at night', ' · đi đêm', lang) : ''}</span>
      </div>
    </div>
    <div className="ref-list scroll">
      <div className="ref-card">
        <div className="ref-card__head"><b>{T('How it fights', 'Cách nó đánh', lang)}</b></div>
        {e.temper
          ? <p>{e.temper === 'hostile' ? T('Attacks on sight.', 'Thấy là tấn công.', lang) : T('Leaves you alone unless provoked.', 'Không đụng tới thì nó để yên.', lang)}
            {e.style ? ` ${T('It', 'Nó', lang)} ${word(STYLE, e.style, lang)}` : ''}
            {e.tellMs ? T(` after a wind-up of ${Number((e.tellMs / 1000).toFixed(2))} s`, ` sau khi lấy đà ${Number((e.tellMs / 1000).toFixed(2))} giây`, lang) : ''}
            {e.damage ? T(`, for ${e.damage} before armour.`, `, gây ${e.damage} trước giáp.`, lang) : '.'}</p>
          : unknown('Not known yet. You have not fought it.', 'Chưa biết. Bạn chưa đánh nhau với nó.')}
      </div>
      <div className="ref-card">
        <div className="ref-card__head"><b>{T('What it leaves', 'Nó để lại gì', lang)}</b></div>
        {e.hp !== undefined
          ? <>
            <p>{T(`Health: ${e.hp}.`, `Máu: ${e.hp}.`, lang)}{e.stone ? ` ${T('Its stone:', 'Đá của nó:', lang)}` : ''}</p>
            <div className="mem__drops">
              {e.stone && <span data-notr><Icon k={e.stone.key} size={12} />{e.stone.name}</span>}
              {(e.drops ?? []).map(d => <span key={d.key} data-notr><Icon k={d.key} size={12} />{d.name}</span>)}
              {!e.stone && !(e.drops ?? []).length && <em>{T('Nothing fell the times you watched.', 'Những lần bạn thấy, nó không rơi gì.', lang)}</em>}
            </div>
            {e.kind !== 'elder' && <p className="mem__unknown">{T('Only what you saw fall is listed. There may be more.', 'Chỉ ghi những gì bạn thấy rơi. Có thể còn thứ khác.', lang)}</p>}
          </>
          : unknown('Not known yet. You have not seen one fall.', 'Chưa biết. Bạn chưa thấy con nào gục.')}
      </div>
      {e.foods && <div className="ref-card">
        <div className="ref-card__head"><b>{T('Taming', 'Thuần hóa', lang)}</b></div>
        <p>{T(`Takes food from your hand ${e.feedings} time${e.feedings === 1 ? '' : 's'} before it stays:`, `Ăn từ tay bạn ${e.feedings} lần rồi mới ở lại:`, lang)}</p>
        <div className="mem__drops">{e.foods.map(d => <span key={d.key} data-notr><Icon k={d.key} size={12} />{d.name}</span>)}</div>
      </div>}
      <div className="ref-card">
        <p>{T(`Struck you ${e.struck} · seen to fall ${e.kills}${e.kind === 'creature' ? ` · tamed ${e.tamed}` : ''}`, `Đánh trúng bạn ${e.struck} · thấy gục ${e.kills}${e.kind === 'creature' ? ` · đã thuần ${e.tamed}` : ''}`, lang)}
          {e.fresh ? T(' · first met this run', ' · gặp lần đầu ở lượt này', lang) : ''}</p>
      </div>
    </div>
    {foot}
  </div>;
}
