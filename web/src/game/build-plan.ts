/** Fast building (Creator ruling 29/11/2026): a PLAN is a list of pieces the player wants, made by dragging a
 *  rectangle of floor, a line of wall, "wall this floor in", "roof this floor", or by dropping a house template.
 *  Nothing here builds: `checkPlan` says, piece by piece, what one `build` intent would answer right now, with the
 *  materials counted across the whole plan. The UI sends the `build` intents and keeps the rest as a blueprint. */
import { WW, WH, type GameState, type RunState } from './core';
import { STRUCTS, ITEMS } from './catalog';
import { buildReason, countItem, entsAt, edgeSwap } from './engine';
import { canonEdge, edgeAt, edgeCells, outlineEdges, type CellSide, type EdgeSide } from './edges';

export interface PlanPiece { type: string; tx: number; ty: number; side?: CellSide }
/** ok: one click builds it now.  wait: it stands on a piece earlier in this plan (a wall on a floor not laid yet).
 *  short: the materials run out before this piece.  far: out of reach or out of sight from where the player stands.
 *  blocked: the place itself refuses it.  done: it is already there. */
export type PlanState = 'ok' | 'wait' | 'short' | 'far' | 'blocked' | 'done';
export interface PlanCheck extends PlanPiece { state: PlanState; reason?: string }

const LAYER_ORDER: Record<string, number> = { floor: 0, edge: 1, obj: 2, wall: 2, roof: 3 };
const pieceKey = (p: PlanPiece) => { const d = STRUCTS[p.type]; if (d?.layer === 'edge' && p.side) { const k = canonEdge(p.tx, p.ty, p.side); return `e:${k.tx},${k.ty},${k.side}`; } return `${d?.layer}:${p.tx},${p.ty}`; };
/** Floors first, then walls, then roofs; one piece per place (the later one wins: a door replaces the wall under it). */
export function normalizePlan(pieces: PlanPiece[]): PlanPiece[] {
  const byPlace = new Map<string, PlanPiece>();
  for (const p of pieces) if (STRUCTS[p.type]) byPlace.set(pieceKey(p), p);
  return [...byPlace.values()].sort((a, b) => (LAYER_ORDER[STRUCTS[a.type].layer] ?? 2) - (LAYER_ORDER[STRUCTS[b.type].layer] ?? 2));
}
const sameFamily = (a: string, b: string) => { const x = STRUCTS[a], y = STRUCTS[b]; return !!x && !!y && x.layer === y.layer && (x.layer !== 'edge' || x.edge === y.edge); };
/** Is the wanted piece, or a higher tier of the same piece, already standing there? */
function alreadyThere(r: RunState, p: PlanPiece): boolean {
  const d = STRUCTS[p.type];
  if (d.layer === 'edge') { const e = p.side ? edgeAt(r, p.tx, p.ty, p.side) : undefined; return !!e && sameFamily(e.type!, p.type); }
  return entsAt(r, p.tx, p.ty).some(e => e.kind === 'struct' && sameFamily(e.type!, p.type));
}
export function checkPlan(gs: GameState, pieces: PlanPiece[]): PlanCheck[] {
  const r = gs.run!; const plan = normalizePlan(pieces); const out: PlanCheck[] = [];
  const left = new Map<string, number>(); const have = (k: string) => left.get(k) ?? (left.set(k, countItem(r, 'inv', k)), left.get(k)!);
  const floorPlanned = new Set<number>();   // tiles that will hold a floor once the earlier pieces of this plan stand
  for (const p of plan) {
    const d = STRUCTS[p.type];
    if (alreadyThere(r, p)) { out.push({ ...p, state: 'done' }); if (d.layer === 'floor') floorPlanned.add(p.ty * WW + p.tx); continue; }
    let reason = buildReason(gs, p.type, p.tx, p.ty, p.side); let state: PlanState = 'ok';
    const existing = d.layer === 'edge' && p.side ? edgeAt(r, p.tx, p.ty, p.side) : undefined;
    const cost = existing ? (edgeSwap(existing, p.type)?.pay ?? d.cost) : d.cost;
    if (reason?.startsWith('Missing materials')) reason = null;       // materials are counted across the plan below
    if (reason) {
      const needsFloor = /Lay a floor first|A roof needs a floor/.test(reason);
      const k = d.layer === 'edge' && p.side ? canonEdge(p.tx, p.ty, p.side) : null;
      const onPlanned = k ? edgeCells(k.tx, k.ty, k.side).some(([x, y]) => floorPlanned.has(y * WW + x)) : floorPlanned.has(p.ty * WW + p.tx);
      state = needsFloor && onPlanned ? 'wait' : /Too far away|blocks access/.test(reason) ? 'far' : 'blocked';
    }
    if (state === 'ok' || state === 'wait') {
      if (cost.every(([i, q]) => have(i) >= q)) { for (const [i, q] of cost) left.set(i, have(i) - q); if (d.layer === 'floor') floorPlanned.add(p.ty * WW + p.tx); }
      else { state = 'short'; reason = 'Missing materials: ' + cost.filter(([i, q]) => have(i) < q).map(([i]) => ITEMS[i].name).join(', '); }
    } else if (state === 'far' && d.layer === 'floor') floorPlanned.add(p.ty * WW + p.tx);   // it will be laid when the player walks over
    out.push({ ...p, state, reason: reason ?? undefined });
  }
  return out;
}
/** Materials of every piece of a plan that is not standing yet. */
export function planCost(gs: GameState, checks: PlanCheck[]): [string, number][] {
  const r = gs.run!; const sum = new Map<string, number>();
  for (const c of checks) {
    if (c.state === 'done' || c.state === 'blocked') continue;
    const d = STRUCTS[c.type], existing = d.layer === 'edge' && c.side ? edgeAt(r, c.tx, c.ty, c.side) : undefined;
    for (const [i, q] of existing ? (edgeSwap(existing, c.type)?.pay ?? d.cost) : d.cost) sum.set(i, (sum.get(i) ?? 0) + q);
  }
  return [...sum.entries()];
}

// ---------------- the shapes a drag or a click makes ----------------
const floorAt = (r: RunState, x: number, y: number) => x >= 0 && y >= 0 && x < WW && y < WH && entsAt(r, x, y).some(e => e.kind === 'struct' && STRUCTS[e.type!]?.layer === 'floor' && (e.hp ?? 0) > 0);
/** A rectangle of one tile piece (floor, roof), corner to corner. */
export function rectPlan(type: string, ax: number, ay: number, bx: number, by: number, max = 12): PlanPiece[] {
  const x0 = Math.min(ax, bx), y0 = Math.min(ay, by), x1 = Math.min(Math.max(ax, bx), x0 + max - 1), y1 = Math.min(Math.max(ay, by), y0 + max - 1);
  const out: PlanPiece[] = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ type, tx: x, ty: y }); return out;
}
/** A straight run of one edge piece from the border the drag started on, along that border's direction. */
export function linePlan(type: string, from: { tx: number; ty: number; side: EdgeSide }, toTx: number, toTy: number, max = 16): PlanPiece[] {
  const out: PlanPiece[] = [];
  if (from.side === 'n') { const a = Math.min(from.tx, toTx), b = Math.min(Math.max(from.tx, toTx), a + max - 1); for (let x = a; x <= b; x++) out.push({ type, tx: x, ty: from.ty, side: 'n' }); }
  else { const a = Math.min(from.ty, toTy), b = Math.min(Math.max(from.ty, toTy), a + max - 1); for (let y = a; y <= b; y++) out.push({ type, tx: from.tx, ty: y, side: 'w' }); }
  return out;
}
/** The connected patch of floor a tile belongs to (four directions, any tier), up to `limit` tiles. */
export function floorPatch(r: RunState, tx: number, ty: number, limit = 200): number[] {
  if (!floorAt(r, tx, ty)) return [];
  const seen = new Set<number>([ty * WW + tx]), queue = [ty * WW + tx];
  for (let n = 0; n < queue.length && seen.size < limit; n++) {
    const i = queue[n], x = i % WW, y = (i / WW) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * WW + x + dx; if (!seen.has(j) && floorAt(r, x + dx, y + dy)) { seen.add(j); queue.push(j); } }
  }
  return queue;
}
/** "Wall it in": a wall on every outer border of the floor patch under the pointer that holds no piece yet. */
export function enclosePlan(r: RunState, type: string, tx: number, ty: number): PlanPiece[] {
  return outlineEdges(floorPatch(r, tx, ty)).filter(e => !edgeAt(r, e.tx, e.ty, e.side)).map(e => ({ type, tx: e.tx, ty: e.ty, side: e.side }));
}
/** "Roof it": a roof over every tile of the floor patch under the pointer that has none. */
export function roofPatchPlan(r: RunState, type: string, tx: number, ty: number): PlanPiece[] {
  return floorPatch(r, tx, ty).map(i => ({ type, tx: i % WW, ty: (i / WW) | 0 })).filter(p => !entsAt(r, p.tx, p.ty).some(e => e.kind === 'struct' && STRUCTS[e.type!]?.layer === 'roof'));
}
