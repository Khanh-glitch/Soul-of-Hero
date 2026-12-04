// Contextual home maintenance UI. All numbers come from engine.homeStatus(), the same
// planTerritory authority used by upkeep, decay and collapse. Nothing here moves items.
import { ITEMS, STRUCTS } from '../game/catalog';
import type { RunState } from '../game/core';
import { homeStatus, nearestHomeStructure, claimAt, type HomeCabinetState } from '../game/engine';
import { T, type Lang } from '../game/i18n';
import { Glyph } from './hud';
import { Icon } from './common';
import { useLang } from './Journey';

export const CABINET_STATE_LABEL: Record<HomeCabinetState, string> = {
  idle: 'Cabinet only',
  unfunded: 'UNFUNDED',
  low: 'Low stock',
  funded: 'Funded',
};
export const cabinetStateLabel = (state: HomeCabinetState, lang: Lang) => T(
  CABINET_STATE_LABEL[state],
  ({ idle: 'Chỉ có Cabinet', unfunded: 'THIẾU PHÍ', low: 'SẮP HẾT PHÍ', funded: 'ĐỦ PHÍ' })[state],
  lang,
);

export function hoursLabel(h: number | null | undefined, lang: Lang = 'en') {
  if (h === null || h === undefined || !Number.isFinite(h)) return T('stable', 'ổn định', lang);
  if (h < 1) return lang === 'vi' ? `${Math.max(1, Math.round(h * 60))} phút` : `${Math.max(1, Math.round(h * 60))} min`;
  return lang === 'vi' ? `${h.toFixed(1)} giờ` : `${h.toFixed(1)} h`;
}

/** Top-right contextual card shown only near owned structures. Never a permanent dashboard. */
export function HomeStatusCard({ r, px, py, hidden, inline = false }: { r: RunState; px: number; py: number; hidden?: boolean; inline?: boolean }) {
  const lang = useLang();
  if (hidden) return null;
  const tx = Math.floor(px / 16), ty = Math.floor(py / 16);
  const near = nearestHomeStructure(r, tx, ty, 6);
  if (!near) return null;
  const status = homeStatus(r);
  const s = status.structures.find(x => x.id === near.id);
  if (!s) return null;
  const cab = s.cabinetId ? status.cabinets.find(c => c.id === s.cabinetId) : null;
  const tone = s.state === 'funded' ? (s.damaged ? '#ffd98a' : '#9ae0a0') : '#ffae89';
  const timeLeft = hoursLabel(s.hoursToCollapse, lang);
  const headline = s.state === 'uncovered'
    ? T(`No Cabinet coverage · collapses in ${timeLeft}`, `Chưa có tủ bảo vệ · sập sau ${timeLeft}`, lang)
    : s.state === 'unfunded'
      ? T(`Covered, unfunded · collapses in ${timeLeft}`, `Đã bao phủ nhưng thiếu phí · sập sau ${timeLeft}`, lang)
      : s.damaged ? T('Funded · damaged, repair at Cabinet', 'Đủ phí · công trình hư hại, sửa tại Cabinet', lang) : T('Funded · protected from decay', 'Đủ phí · được bảo vệ khỏi mục', lang);
  const pct = Math.max(0, Math.min(100, Math.round((s.hp / s.maxHp) * 100)));
  const protectedOk = s.state === 'funded';
  const hours = cab?.funded && cab.state !== 'idle' ? hoursLabel(cab.hours, lang) : s.hoursToCollapse !== null && s.hoursToCollapse !== undefined ? hoursLabel(s.hoursToCollapse, lang) : null;
  return (
    <div className={`plate homecard ${inline ? '' : 'absolute'}`} data-testid="home-status" data-state={s.state} style={inline ? { width: 150, padding: '3px 5px', pointerEvents: 'none' } : { right: 4, top: 132, width: 150, padding: '3px 5px', pointerEvents: 'none' }} title={headline}>
      <div className="homecard__row">
        <Glyph k="home" c={protectedOk ? 'var(--good)' : 'var(--warn)'} s={8} />
        <b className="homecard__name">{s.name}</b>
        <span className="homecard__hp" style={{ color: pct > 50 ? 'var(--paper)' : pct > 25 ? 'var(--warn)' : 'var(--bad)' }}>{Math.ceil(s.hp)}</span>
      </div>
      <div className="homecard__track"><i style={{ width: `${pct}%`, background: pct > 50 ? 'var(--good)' : pct > 25 ? 'var(--warn)' : 'var(--bad)' }} /></div>
      <div className="homecard__lamps">
        <span className="chip" style={{ color: protectedOk ? 'var(--good)' : s.state === 'unfunded' ? 'var(--warn)' : 'var(--bad)' }} title={headline}>
          <i className="lamp round" style={{ color: 'currentColor' }} />{protectedOk ? T('PROTECTED', 'ĐÃ BẢO VỆ', lang) : s.state === 'unfunded' ? T('UNFUNDED', 'THIẾU PHÍ', lang) : T('NO CABINET', 'CHƯA CÓ TỦ', lang)}{hours ? ` · ${hours}` : ''}
        </span>
        {cab && cab.state !== 'funded' && Object.keys(cab.per24h).slice(0, 5).map(k => <span key={k} title={T(`Deposit ${ITEMS[k].name} in the Cabinet`, `Cất ${ITEMS[k].name} vào Cabinet`, lang)}><Icon k={k} size={9} /></span>)}
        {!cab && !claimAt(r, s.tx, s.ty) && <span title={T('Place a Territory Cabinet on this foundation', 'Đặt Territory Cabinet trên nền này', lang)}><Icon k="st:claim" size={10} /></span>}
        {cab && s.damaged && <span className="chip" style={{ color: 'var(--warn)' }} title={T(`Repair: ${s.repairCost.map(([k, q]) => `${q} ${ITEMS[k].name}`).join(' + ')} in cabinet`, `Chi phí sửa: ${s.repairCost.map(([k, q]) => `${q} ${ITEMS[k].name}`).join(' + ')} trong tủ`, lang)}>⚒ {s.repairCost.map(([k, q]) => <span key={k}><Icon k={k} size={8} />{q}</span>)}</span>}
      </div>
    </div>
  );
}

/**
 * Upkeep rate in words a player can plan with: whole items per day, or one item every few days.
 * Between two round answers it names the dearer one, so the cabinet never runs dry sooner than the label says.
 */
export function upkeepRateLabel(perDay: number, name: string): string {
  if (!(perDay > 0)) return `no ${name}`;
  const days = Math.floor(1 / perDay + 0.25);
  if (days >= 2) return `1 ${name} every ${days} days`;
  const n = perDay >= 10 ? Math.round(perDay) : Math.max(1, Math.round(perDay * 10) / 10);
  return `${n} ${name} a day`;
}

/** Legible cabinet readout used inside the Cabinet panel: state, stock, credit, rates and per-building risk. */
export function CabinetReadout({ r, eid, onRepair }: { r: RunState; eid: string; onRepair?: () => void }) {
  const lang = useLang();
  const status = homeStatus(r);
  const c = status.cabinets.find(x => x.id === eid);
  if (!c) return null;
  const mine = status.structures.filter(s => s.cabinetId === eid && s.id !== eid);
  const shown = [...mine].sort((a, b) => Number(a.state === 'funded') - Number(b.state === 'funded') || Number(b.damaged) - Number(a.damaged) || (a.hoursToCollapse ?? 1e9) - (b.hoursToCollapse ?? 1e9));
  const rates = Object.entries(c.per24h);
  const deficit = Object.entries(c.per24h).map(([k, v]) => [k, Math.max(0, v - (c.stock[k] ?? 0) - (c.prepaid[k] ?? 0))] as const).filter(([, q]) => q > 1e-6);
  const available = { ...c.stock }, repairable: string[] = [];
  for (const s of [...mine].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!s.damaged || STRUCTS[s.type]?.item || !s.repairCost.length || s.repairCost.some(([k, q]) => (available[k] ?? 0) < q)) continue;
    for (const [k, q] of s.repairCost) available[k] = (available[k] ?? 0) - q;
    repairable.push(s.id);
  }
  const ownStructure = status.structures.find(s => s.id === eid);
  const atRisk = mine.filter(s => s.state !== 'funded');
  if (ownStructure && ownStructure.state !== 'funded') atRisk.push(ownStructure);
  const riskHours = atRisk.reduce((best, s) => Math.min(best, s.hoursToCollapse ?? Infinity), Infinity);
  const riskTime = hoursLabel(riskHours, lang);
  const fundingLabel = c.funded ? T(`Funding · ${hoursLabel(c.hours, lang)} left`, `Còn phí · ${hoursLabel(c.hours, lang)}`, lang) : Number.isFinite(riskHours) ? T(`Unfunded · risk ${riskTime}`, `Thiếu phí · nguy cơ ${riskTime}`, lang) : T('Unfunded', 'Thiếu phí', lang);
  const color = c.state === 'funded' ? '#9ae0a0' : c.state === 'low' ? '#e8c060' : c.state === 'unfunded' ? '#ff9a8a' : '#b8a8c8';
  const pills = (items: readonly (readonly [string, number])[], limit = 99, tone = '#cfc2dc') => <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 2, verticalAlign: 'middle' }}>
    {items.slice(0, limit).map(([k, q]) => <span key={k} className="chip" title={`${q < 1 ? q.toFixed(1) : Math.round(q)} ${ITEMS[k]?.name ?? k}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 1, padding: '0 2px', color: tone }}><Icon k={k} size={8}/>{q < 1 ? q.toFixed(1) : Math.round(q)}</span>)}
    {items.length > limit && <span className="chip" title={`${items.length - limit} more materials`} style={{ padding: '0 2px' }}>+{items.length - limit}</span>}
  </span>;
  return (
    <div data-testid="cabinet-readout" style={{ fontSize: 9, lineHeight: 1.25 }}>
      <div style={{display:'flex',justifyContent:'space-between',gap:4,padding:'3px 0',borderTop:'1px solid #514155',borderBottom:'1px solid #514155'}}>
        <b style={{color}}>{cabinetStateLabel(c.state, lang)} · {c.external}</b>
        <b style={{color:c.funded?'#9ae0a0':'#ffae89'}}>{fundingLabel}</b>
      </div>
      <div style={{marginTop:3}}>{T('Coverage · 25 tiles · nearest Cabinet pays', 'Vùng bảo vệ · 25 ô · Cabinet gần nhất chịu phí', lang)}</div>
      <div style={{marginTop:2}}>{T('Upkeep / 24h', 'Phí duy trì / 24 giờ', lang)} · {rates.length ? pills(rates.map(([k,v])=>[k,v] as const), 4) : T('none', 'không có', lang)}</div>
      {rates.length > 4 && <details style={{marginTop:1}}><summary style={{cursor:'pointer',color:'#b8a8c8'}}>{T(`All ${rates.length} upkeep materials`, `Đủ ${rates.length} loại vật liệu bảo trì`, lang)}</summary><div>{pills(rates)}</div></details>}
      <div style={{marginTop:2}}>{T('In storage', 'Trong kho', lang)} · {pills(Object.entries(c.stock))}</div>
      <div style={{marginTop:2}}>{T('Paid ahead', 'Đã ứng trước', lang)} · {pills(Object.entries(c.prepaid), 4, '#9ad0ec')}</div>
      <div style={{marginTop:2,color:deficit.length?'#ffae89':'#9ae0a0'}}>{T('24h deficit', 'Thiếu trong 24 giờ')} · {deficit.length?pills(deficit.map(([k,q])=>[k,Math.ceil(q)] as const),4,'#ffae89'):T('none', 'không có', lang)}</div>
      <div style={{color:'#cfc2dc',marginTop:2}}>{T('Condition', 'Tình trạng', lang)} · {T(`${mine.filter(s=>s.damaged).length} damaged / ${mine.length} covered · Cabinet ${Math.ceil(r.entities[eid]?.hp??0)} HP`, `${mine.filter(s=>s.damaged).length} hư hại / ${mine.length} được bao phủ · Cabinet ${Math.ceil(r.entities[eid]?.hp??0)} HP`, lang)}</div>
      <button className="btn gold" style={{width:'100%',marginTop:3}} disabled={!repairable.length} onClick={onRepair} title={repairable.length ? T(`Repairs ${repairable.length} eligible structures using Cabinet stock`, `Sửa ${repairable.length} công trình đủ điều kiện bằng vật liệu trong Cabinet`, lang) : T('No damaged structure has an affordable repair bill in Cabinet stock', 'Không có công trình hư hại nào đủ vật liệu sửa trong Cabinet', lang)}>{T('Repair eligible', 'Có thể sửa', lang)} · {repairable.length}</button>
      <details style={{marginTop:3}}><summary style={{cursor:'pointer',color:'#ffd98a'}}>{T(`Structure condition · view ${shown.length}`, `Tình trạng công trình · xem ${shown.length}`, lang)}</summary>
        {shown.length===0&&<div style={{color:'#b8a8c8'}}>{T('No structures in range yet.', 'Chưa có công trình trong phạm vi.', lang)}</div>}
        {shown.map(s=><div key={s.id} data-state={s.state} style={{display:'grid',gridTemplateColumns:'82px 1fr auto',gap:4,alignItems:'center',color:s.state==='funded'?(s.damaged?'#ffd98a':'#cfc2dc'):'#ffae89'}}>
          <span title={s.name} style={{overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{s.name}</span>
          <span aria-label={`${Math.ceil(s.hp)} of ${s.maxHp} HP`} style={{height:4,background:'#21182a',border:'1px solid #514155'}}><i style={{display:'block',height:'100%',width:`${Math.max(0,Math.min(100,s.hp/s.maxHp*100))}%`,background:s.state!=='funded'?'#ff8d77':s.damaged?'#ffd06e':'#83d49b'}}/></span>
          <span style={{minWidth:40,textAlign:'right'}}>{Math.ceil(s.hp)}/{s.maxHp}{s.state!=='funded'?` · ${hoursLabel(s.hoursToCollapse, lang)}`:''}</span>
        </div>)}
      </details>
      {c.state !== 'funded' && c.state !== 'idle' && <div style={{color:'#ffd98a',marginTop:2}}>{T('Store upkeep materials here to stop decay.', 'Cất vật liệu bảo trì vào đây để ngăn công trình mục.', lang)}</div>}
      <div style={{color:'#8a7a9a',marginTop:2}}>{T('Protection stops decay, not damage. Repair uses physical stock and restores 25% max HP.', 'Bảo vệ ngăn mục, không ngăn sát thương. Sửa dùng vật liệu trong tủ và hồi 25% HP tối đa.', lang)}</div>
    </div>
  );
}
