import { ITEMS, STRUCTS, STRUCTURE_UPGRADES, PA1_BUILD_PAGES, PA1_BASE_GEOMETRY } from '../game/catalog';
import { countItem } from '../game/engine';
import type { GameState, Entity } from '../game/core';
import { planCost, type PlanCheck } from '../game/build-plan';
import { HOUSE_TEMPLATES, templatePieces, templateShape } from '../game/build-templates';
import type { PlanSummary } from './build-hammer';
import { Icon, iconUrl } from './common';

/** The build bar. Three pages of pieces (Foundation, Wall, Roof) and a page of house templates.
 * Every piece is raised in wood and upgraded afterwards (stone, then iron) with the Upgrade tool.
 * Devices never enter these pages: Craft → inventory → Place is separate.
 */
export const BUILD_PAGES = PA1_BUILD_PAGES;
export const BUILD_KIT = PA1_BASE_GEOMETRY;
export type BuildTool = typeof BUILD_KIT[number] | 'upgrade' | 'repair' | 'reclaim' | `tpl:${string}`;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;
export const HOUSE_PAGE = 'Houses';

/** The engine's placement refusal, worded for the build bar. "Too far away" alone read like an error before anything was placed. */
export const placeHint = (reason: string): string => reason === 'Too far away.' ? 'aim closer: you build within 4 tiles of yourself' : reason.replace(/\.$/, '');
/** The same for pieces that wait as a blueprint: the player has to walk, not to aim. */
export const waitHint = (reason: string): string => reason === 'Too far away.' ? 'walk closer: you build within 4 tiles of yourself' : reason.replace(/\.$/, '');

const tplIcons: Record<string, string> = {};
/** A small plan of a house template: floor tan, roofed floor brown, walls dark, doors gold, fences light. */
function templateIcon(id: string): string {
  if (tplIcons[id]) return tplIcons[id];
  const s = templateShape(id, 0); if (!s || typeof document === 'undefined') return '';
  const u = Math.max(1, Math.floor(15 / Math.max(s.w, s.h))), c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!, ox = Math.floor((16 - s.w * u) / 2), oy = Math.floor((16 - s.h * u) / 2);
  g.fillStyle = '#c8a878'; for (const [x, y] of s.floors) g.fillRect(ox + x * u, oy + y * u, u, u);
  g.fillStyle = '#8a5e36'; for (const [x, y] of s.roofs) g.fillRect(ox + x * u, oy + y * u, u, u);
  for (const [x, y, side, type] of s.edges) {
    g.fillStyle = type.startsWith('door') ? '#ffd24a' : type.startsWith('window') ? '#9fd0dc' : type.startsWith('fence') ? '#e6c890' : '#2a1a10';
    if (side === 'n') g.fillRect(ox + x * u, oy + y * u, u, 1); else g.fillRect(ox + x * u, oy + y * u, 1, u);
  }
  return tplIcons[id] = c.toDataURL();
}
const PIECE_WORD: Record<string, string> = { floor: 'floor', roof: 'roof', wall: 'wall', window: 'window', door: 'door', fence: 'fence', gate: 'gate' };
/** "12 floor · 14 wall · 3 window · 1 door · 12 roof" */
function pieceLine(id: string): string {
  const n: Record<string, number> = {};
  for (const [type, q] of Object.entries(templatePieces(id))) { const d = STRUCTS[type], k = d.layer === 'edge' ? d.edge! : d.layer; n[k] = (n[k] ?? 0) + q; }
  return Object.entries(n).map(([k, q]) => `${q} ${PIECE_WORD[k] ?? k}`).join(' · ');
}

export function BuildBar({ gs, tool, onPick, checks, summary, fill, onFill, blueprint, onClearBlueprint, hover }: {
  gs:GameState; tool:BuildTool; onPick:(t:BuildTool)=>void;
  /** The placed piece the upgrade / repair / dismantle tool points at. */
  hover?:Entity;
  /** The plan under the pointer, checked piece by piece (ui/build-hammer.ts). */
  checks:PlanCheck[]; summary:PlanSummary; fill:boolean; onFill:()=>void; blueprint:number; onClearBlueprint:()=>void;
}) {
  const r=gs.run!, have=(key:string)=>countItem(r,'inv',key);
  const isPiece=(BUILD_KIT as readonly string[]).includes(tool), isTpl=tool.startsWith('tpl:');
  const d=isPiece?STRUCTS[tool]:null, tpl=isTpl?HOUSE_TEMPLATES.find(t=>t.id===tool.slice(4)):null;
  const page=isTpl?HOUSE_PAGE:Object.entries(BUILD_PAGES).find(([,xs])=>(xs as readonly string[]).includes(tool))?.[0] ?? 'Foundation';
  const shown=page===HOUSE_PAGE?[]:BUILD_PAGES[page as keyof typeof BUILD_PAGES];
  const cost=planCost(gs,checks), many=summary.total>1;
  const fillLabel=d?.layer==='roof'?'Roof the whole floor':d?.layer==='edge'?'Wall it in':null;
  const waiting=summary.wait+summary.short+summary.far;
  const line=summary.total===0?(fill&&d?.layer==='edge'?'nothing left to wall here':fill?'point at a floor':'point at the ground')
    : summary.blocked&&summary.why&&!summary.ok ? placeHint(summary.why)
    : !many ? (summary.done?'already built':summary.ok?'click to place · drag to place many':placeHint(summary.why??''))
    : `${summary.ok} can go up now`+(waiting?` · ${waiting} wait as a blueprint`:'')+(summary.blocked?` · ${summary.blocked} cannot stand there`:'')+(summary.done?` · ${summary.done} already built`:'')
      +(summary.waitWhy?` · ${waitHint(summary.waitWhy)}`:'');   // why the waiting pieces wait: too far, a wall in between, or short of a material
  return <div className="buildbar" data-testid="pa1-expanded-buildbar">
    {(d||tpl) && <div className={`buildbar__status ${summary.ok?'ok':'no'}`} data-testid="buildbar-status">
      <b>{d?d.name+(many?` ×${summary.total-summary.done}`:''):tpl!.name}</b>
      {(cost.length?cost:d?d.cost:[]).map(([i,n])=><span key={i} className={have(i)>=n?'ok':'no'} title={ITEMS[i].name}>
        <Icon k={i} size={10}/>{have(i)}/{n}
      </span>)}
      <i className="sep"/>
      <span className="buildbar__reason">{line}</span>
    </div>}
    {tpl && <div className="buildbar__status ok buildbar__note"><span>{tpl.note}</span><span>{pieceLine(tpl.id)}</span><i className="sep"/><span className="buildbar__keyhint"><span className="key">R</span><span>turn</span></span><span className="buildbar__keyhint">click to lay the blueprint</span></div>}
    {!d && !tpl && (()=>{
      const up=hover&&tool==='upgrade'?STRUCTURE_UPGRADES[hover.type!]:undefined;
      return <div className={`buildbar__status ${tool==='upgrade'&&hover&&!up?'no':'ok'}`} data-testid="buildbar-status">
        <b>{tool==='upgrade'?'Upgrade':tool==='repair'?'Repair':'Dismantle'}</b>
        {hover ? <>
          <span>{`${STRUCTS[hover.type!].name} · HP ${Math.ceil(hover.hp||0)}/${hover.maxHp}`}</span>
          {up && <><span>{`→ ${STRUCTS[up].name}`}</span>{STRUCTS[up].cost.map(([i,n])=><span key={i} className={have(i)>=n?'ok':'no'} title={ITEMS[i].name}><Icon k={i} size={10}/>{have(i)}/{n}</span>)}</>}
          <i className="sep"/>
          <span className="buildbar__reason">{tool==='upgrade'?(up?'click to upgrade · Shift+click: every piece of this kind in reach':'this piece has no higher tier'):tool==='repair'?'click to repair':'click to dismantle'}</span>
        </> : <><span className="buildbar__reason">{tool==='upgrade'?'point at a placed piece · wood → stone → iron · needs a Territory Cabinet':'point at a placed piece'}</span><span className="buildbar__keyhint"><span className="key">G</span><span>layer</span></span></>}
      </div>;
    })()}
    {/* One frame: the category tabs sit directly on the slots they switch, so the bar reads as one tool. */}
    <div className="plate buildbar__frame">
      <div className="buildbar__pages" role="group" aria-label="Building geometry categories">
        {Object.entries(BUILD_PAGES).map(([name,parts])=><button
          key={name} type="button" className={page===name?(isPiece?'on':'shown'):''} aria-pressed={isPiece&&page===name}
          title={name+' · '+parts.length+' build shapes'}
          onClick={()=>onPick(parts[0] as BuildTool)}
        >{name} <small>{parts.length}</small></button>)}
        <button type="button" className={page===HOUSE_PAGE?'on':''} aria-pressed={page===HOUSE_PAGE} title={`House templates · ${HOUSE_TEMPLATES.length} blueprints, paid piece by piece`}
          onClick={()=>onPick(`tpl:${HOUSE_TEMPLATES[0].id}`)}>{HOUSE_PAGE} <small>{HOUSE_TEMPLATES.length}</small></button>
        {fillLabel && <button type="button" className={fill?'on':''} aria-pressed={fill} data-testid="buildbar-fill" title={d?.layer==='roof'?'Click a floor to roof every tile of it [F]':'Click a floor to wall its whole outline, or drag a rectangle to ring it [F]'} onClick={onFill}><span className="key">F</span><span>{fillLabel}</span></button>}
        {blueprint>0 && <button type="button" data-testid="buildbar-blueprint" title="Pieces that wait for you to come closer or to bring materials. Click to drop the blueprint." onClick={onClearBlueprint}><span>Build plan</span> <small>{blueprint}</small> ✕</button>}
        <span className="buildbar__pages-hint">Wood first · upgrade to stone, then iron</span>
      </div>
      <div className="buildbar__row">
        {page===HOUSE_PAGE ? HOUSE_TEMPLATES.map((t,i)=><button key={t.id} className={`bslot ${tool===`tpl:${t.id}`?'on':''}`}
            onClick={()=>onPick(`tpl:${t.id}`)} title={`[${KEYS[i]}] ${t.name} — ${t.note} ${pieceLine(t.id)}`}>
            <span className="bslot__key">{KEYS[i]}</span><img className="px" src={templateIcon(t.id)} alt={t.name}/>
          </button>)
        : shown.map((key,i)=>{
          const d=STRUCTS[key],affordable=d.cost.every(([item,n])=>have(item)>=n);
          return <button key={key} className={`bslot ${tool===key?'on':''} ${affordable?'':'no'}`}
            onClick={()=>onPick(key as BuildTool)}
            title={`[${KEYS[i]}] ${d.name} — needs: ${d.cost.map(([item,n])=>ITEMS[item].name+' ×'+n).join(', ')}`}>
            <span className="bslot__key">{KEYS[i]}</span><img className="px" src={iconUrl('st:'+key)} alt={d.name}/>
          </button>;
        })}
        <i className="buildbar__div"/>
        {([['upgrade','U','⬆'],['repair','V','⚒'],['reclaim','X','✂']] as const).map(([t,k,g])=>
          <button key={t} className={`bslot mode ${tool===t?'on':''}`} onClick={()=>onPick(t)}
            title={t==='upgrade'?'Upgrade a placed structure [U]':t==='repair'?'Repair a placed structure [V]':'Dismantle a placed structure [X]'}><span className="bslot__key">{k}</span><span className="bslot__glyph">{g}</span></button>
        )}
        <span className="buildbar__exit"><span className="key">B</span>exit</span>
      </div>
    </div>
  </div>;
}
