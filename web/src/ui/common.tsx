import React from 'react';
import { ITEMS } from '../game/catalog';
import { getArt } from '../game/art';
import { atlasIconUrl, itemVisualArtKey } from '../game/item-atlas';
import type { Stack, GameState } from '../game/core';
import type { Intent, Result } from '../game/engine';

let iconUrls: Record<string, string> | null = null;
function drawnIconUrl(key: string) { if (!iconUrls) { iconUrls = {}; const A = getArt(); for (const [k, c] of Object.entries(A.icon)) iconUrls[k] = c.toDataURL(); for (const [k, c] of Object.entries(A.st)) iconUrls['st:' + k] = c.toDataURL(); } return iconUrls[key] || ''; }
/** Item icon: approved atlas art first, then the same packed-structure art used by world placement. */
export function iconUrl(key: string) { return atlasIconUrl(key) || drawnIconUrl(itemVisualArtKey(key)); }
export function Icon({ k, size = 16, style }: { k: string; size?: number; style?: React.CSSProperties }) {
  const approved = atlasIconUrl(k), src = approved || drawnIconUrl(itemVisualArtKey(k));
  if (!src) return <span className="px" style={{ display: 'inline-block', width: size, height: size, ...style }} aria-hidden="true" />;
  return <img className="px" src={src} width={size} height={size} data-icon={approved ? 'atlas157' : 'drawn'} data-item={k} style={{ width: size, height: size, ...style }} draggable={false} alt="" />;
}

export interface Api {
  gs: GameState; now: () => number;
  act: (type: string, payload?: Record<string, any>) => Result;
  toast: (t: string, tone?: string) => void;
  open: (p: PanelState | null) => void; panel: PanelState | null;
  sel: { c: string; slot: number } | null; setSel: (s: { c: string; slot: number } | null) => void;
  setBuild: (t: string | null) => void; buildType: string | null; reclaim: boolean; setReclaim: (b: boolean) => void; repairMode: boolean; setRepairMode: (b: boolean) => void; setUpgradeMode: (b: boolean) => void;
  sfx: (t: string) => void; rerender: () => void;
  /** Test/inspection seam forwarded to StationConsole by ContainerPanel; never set in the shipped loop. */
  stationConsoleTab?: 'make' | 'study' | 'families';
}
export type PanelState = { kind: 'inv' | 'craft' | 'build' | 'map' | 'skills' | 'rest' | 'menu' | 'container' | 'vendor' | 'escrow' | 'evac' | 'report' | 'research' | 'notes' | 'journey' | 'human'; eid?: string; actorId?: string; recipe?: string; lines?: string[]; report?: import('../game/return-report').OfflineReturnV1 | null };
export const mkIntent = (type: string, p: Record<string, any> = {}): Intent => ({ id: `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, type, ...p });

export function Slot({ s, sel, active, onClick, onContext, hotkey, title, slotIndex }: { s: Stack | null; sel?: boolean; active?: boolean; onClick?: (e: React.MouseEvent) => void; onContext?: (e: React.MouseEvent) => void; hotkey?: string; title?: string; slotIndex?: number }) {
  const d = s ? ITEMS[s.key] : null;
  const depleted = s && ((d?.charge && (s.charge ?? 0) <= 0) || (d?.creatorCore && s.dur === 0) || (s.dur === 0 && d?.repair));
  return <div className={`slot ${sel ? 'sel' : ''} ${active ? 'active' : ''} ${s ? 'filled' : 'empty'} ${depleted ? 'depleted' : ''}`}
    data-hotbar-slot={slotIndex}
    onMouseDown={e => { if (e.button === 0) onClick?.(e); }}
    onContextMenu={e => { e.preventDefault(); onContext?.(e); }}
    title={title ?? (d ? `${d.name}${s!.meta ? ' — ' + s!.meta : ''}${s!.qty > 1 ? ` ×${s!.qty}` : ''}` : hotkey ? `Quickbar ${hotkey} (empty)` : '')}>
    {hotkey && <span className="k">{hotkey}</span>}
    {active && <span className="slot__pip" aria-hidden="true" />}
    {s && <Icon k={s.key} size={18} style={{ position: 'absolute', left: 1, top: 1 }} />}
    {s && s.dur === 0 && d?.repair && <span className="q" style={{ color: '#ff7a6a' }}>!</span>}
    {s && s.qty > 1 && <span className="q">{s.qty}</span>}
    {s && d?.charge && s.charge !== undefined && <span className="q" style={{ color: s.charge ? '#9ae0ff' : '#ff7a6a' }}>{s.charge}⚡</span>}
    {s && d?.creatorCore && <span className="slot__res" aria-hidden="true">
      {[1, 2, 3].map(n => <i key={n} style={{ background: (s.lvl ?? 3) >= n ? (n === 1 ? 'var(--paper)' : n === 2 ? 'var(--info)' : 'var(--brassLit)') : '#3a2222' }} />)}
    </span>}
    {s && s.dur !== undefined && (d?.dur || d?.creatorCore) && (() => { const f = s.dur / (d.creatorCore ? 300 : d.dur!); return <span className="dur"><i style={{ width: `${f * 100}%`, background: f < 0.25 ? '#ff5a3a' : f < 0.5 ? '#e8b23c' : '#7aff6a' }} /></span>; })()}
  </div>;
}
/** Pixel-drawn control marks. The UI fonts carry no ✕ or ☰, so as text these depended on whatever symbol font the
 *  player's system had (an empty box where it had none). The character stays in the DOM, visually hidden, for readers
 *  and for scripts that find the button by its text. */
const MARKS: Record<string, string[]> = {
  '✕': ['x.....x', '.x...x.', '..x.x..', '...x...', '..x.x..', '.x...x.', 'x.....x'],
  '☰': ['.......', 'xxxxxxx', '.......', 'xxxxxxx', '.......', 'xxxxxxx', '.......'],
};
export function Mark({ ch, s = 7 }: { ch: '✕' | '☰'; s?: number }) {
  return <>
    <svg width={s} height={s} viewBox="0 0 7 7" shapeRendering="crispEdges" style={{ display: 'inline-block', verticalAlign: 'middle', flex: 'none' }} aria-hidden>
      {MARKS[ch].flatMap((r, y) => [...r].map((c, x) => c === 'x' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null))}
    </svg>
    <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>{ch}</span>
  </>;
}
/**
 * A panel that throws while drawing must not take the whole game with it (React unmounts everything when
 * nothing catches the error). The guard drops the panel, tells the caller, and resets when another opens.
 */
export class PanelGuard extends React.Component<{ resetKey: string; onError: (error: unknown) => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('[panel]', error); this.props.onError(error); }
  componentDidUpdate(prev: { resetKey: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false }); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function Panel({ title, children, style, onClose, className = '', testId }: { title: React.ReactNode; children: React.ReactNode; style?: React.CSSProperties; onClose?: () => void; className?: string; testId?: string }) {
  return <div className={`panel absolute fadein ${className}`} data-testid={testId} style={{ padding: 6, ...style }} onMouseDown={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}>
    <div className="flex items-center justify-between" style={{ marginBottom: 4 }}><div className="panel-h">{title}</div>{onClose && <button className="btn ghost panel-x" aria-label="Close panel" style={{ padding: '2px 4px', fontSize: 11, position: 'relative', lineHeight: 0 }} onClick={onClose}><Mark ch="✕" /></button>}</div>
    {children}
  </div>;
}
export function Bar({ v, max, col, w = 70, label }: { v: number; max: number; col: string; w?: number; label?: string }) {
  return <div className="bar" style={{ width: w }} title={label}><i style={{ width: `${Math.max(0, Math.min(1, v / max)) * 100}%`, background: `linear-gradient(rgba(5,7,10,0), rgba(5,7,10,.2)), ${col}` }} /></div>;
}
export function Cost({ ins, have }: { ins: [string, number][]; have: (k: string) => number }) {
  return <span className="inline-flex flex-wrap gap-x-2">{ins.filter(([, q]) => q > 0).map(([k, q]) => <span key={k} title={`${ITEMS[k].name}: ${have(k)}/${q}`} className="inline-flex items-center gap-0.5" style={{ color: have(k) >= q ? '#bfe8a8' : '#ff8a7a' }}><Icon k={k} size={10} />{have(k)}/{q}</span>)}</span>;
}
