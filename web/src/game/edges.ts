/** Edge pieces: thin walls, windows, doors, fences and gates that stand ON THE BORDER between two tiles
 *  (Creator ruling 29/11/2026). A piece is a `struct` entity with `edge: 'n' | 'w'`: the north or the west
 *  border of its own tile (tx, ty). The south border of a tile is the north border of the tile below it, so
 *  every border has exactly one address and can hold exactly one piece.
 *
 *  This module is pure geometry over the run's entities. It answers four questions for the rest of the game:
 *    move  — does a closed piece stop a body crossing this border?
 *    sight — does it stop a look? (windows, fences, gates and open doors do not)
 *    seal  — does it close a room? (fences and gates never do)
 *    which piece stands on a border, for building, striking and drawing.
 *  The per-tile collision grid (`blockGrid`) knows nothing of edge pieces: a tile next to a thin wall stays free. */
import { TILE, WW, WH, type Entity, type RunState } from './core';
import { STRUCTS } from './catalog';
import { valuesOf } from './values';

export type EdgeSide = 'n' | 'w';
export type CellSide = 'n' | 'e' | 's' | 'w';
export const EDGE_N = 1, EDGE_E = 2, EDGE_S = 4, EDGE_W = 8;
/** Half the thickness of the strip a piece occupies on its border, in pixels: a 16 x 3 px strip. */
export const EDGE_HALF = 1.5;

interface EdgeCache { run: RunState; floor: number; count: number; move: Uint8Array; sight: Uint8Array; seal: Uint8Array; at: Map<number, Entity> }
let cache: EdgeCache | null = null;
/** Called by the engine's `markDirty`: any change to structures, doors or the visible floor. */
export function invalidateEdges() { cache = null; }

const edgeKey = (tx: number, ty: number, side: EdgeSide) => (ty * WW + tx) * 2 + (side === 'w' ? 1 : 0);
export const isEdgeEntity = (e: { kind?: string; edge?: unknown } | undefined | null): e is Entity & { edge: EdgeSide } =>
  !!e && e.kind === 'struct' && (e.edge === 'n' || e.edge === 'w');
/** The door part of the piece is open: a door, a gate, or a door carrying a lock module. */
const standsOpen = (e: Entity) => !!e.open && (STRUCTS[e.type!]?.edge === 'door' || STRUCTS[e.type!]?.edge === 'gate' || e.type === 'door_powered');
/** What kind of border piece this entity is. A lock module keeps the door it was fitted into. */
export function edgeKindOf(e: Entity): 'wall' | 'window' | 'door' | 'fence' | 'gate' | undefined {
  const d = STRUCTS[e.type!]; if (d?.edge) return d.edge;
  return e.type === 'door_powered' && isEdgeEntity(e) ? 'door' : undefined;
}

/** Any border address written as (tile, one of its four sides) -> the one address the piece is stored under. */
export function canonEdge(tx: number, ty: number, side: CellSide): { tx: number; ty: number; side: EdgeSide } {
  if (side === 's') return { tx, ty: ty + 1, side: 'n' };
  if (side === 'e') return { tx: tx + 1, ty, side: 'w' };
  return { tx, ty, side };
}
/** The two tiles a border separates: [the piece's own tile, the tile on the other side]. */
export function edgeCells(tx: number, ty: number, side: EdgeSide): [[number, number], [number, number]] {
  return side === 'n' ? [[tx, ty], [tx, ty - 1]] : [[tx, ty], [tx - 1, ty]];
}
/** Pixel centre of a border, where its entity is anchored. */
export function edgePos(tx: number, ty: number, side: EdgeSide): { x: number; y: number } {
  return side === 'n' ? { x: tx * TILE + TILE / 2, y: ty * TILE } : { x: tx * TILE, y: ty * TILE + TILE / 2 };
}
/** The strip a piece fills on its border, as a rectangle in pixels. */
export function edgeRect(tx: number, ty: number, side: EdgeSide): [number, number, number, number] {
  return side === 'n' ? [tx * TILE, ty * TILE - EDGE_HALF, tx * TILE + TILE, ty * TILE + EDGE_HALF]
    : [tx * TILE - EDGE_HALF, ty * TILE, tx * TILE + EDGE_HALF, ty * TILE + TILE];
}

function build(r: RunState): EdgeCache {
  const floor = r.veyraFloor ?? 0;
  const c: EdgeCache = { run: r, floor, count: 0, move: new Uint8Array(0), sight: new Uint8Array(0), seal: new Uint8Array(0), at: new Map() };
  for (const e of valuesOf(r.entities)) {
    if (!isEdgeEntity(e) || (e.floor ?? 0) !== floor || e.tx === undefined || e.ty === undefined) continue;
    const kind = edgeKindOf(e); if (!kind) continue;
    if (!c.count) { c.move = new Uint8Array(WW * WH); c.sight = new Uint8Array(WW * WH); c.seal = new Uint8Array(WW * WH); }
    c.count++; c.at.set(edgeKey(e.tx, e.ty, e.edge), e);
    if ((e.hp ?? 1) <= 0 || standsOpen(e)) continue;
    const mark = (arr: Uint8Array) => {
      const i = e.ty! * WW + e.tx!;
      if (e.edge === 'n') { arr[i] |= EDGE_N; if (e.ty! > 0) arr[i - WW] |= EDGE_S; }
      else { arr[i] |= EDGE_W; if (e.tx! > 0) arr[i - 1] |= EDGE_E; }
    };
    mark(c.move);
    if (kind === 'wall' || kind === 'door') mark(c.sight);
    if (kind === 'wall' || kind === 'window' || kind === 'door') mark(c.seal);
  }
  return c;
}
function edges(r: RunState): EdgeCache {
  if (!cache || cache.run !== r || cache.floor !== (r.veyraFloor ?? 0)) cache = build(r);
  return cache;
}
/** True when the run holds at least one edge piece on the floor being simulated. Lets hot paths skip the edge tests. */
export function hasEdges(r: RunState): boolean { return edges(r).count > 0; }
export type EdgeLayer = 'move' | 'sight' | 'seal';
const DIR_BIT = (dx: number, dy: number) => dx > 0 ? EDGE_E : dx < 0 ? EDGE_W : dy > 0 ? EDGE_S : EDGE_N;

/** Is the step from tile (x, y) to the tile next to it (dx, dy one of the four directions) closed by a piece? */
export function edgeBlocksStep(r: RunState, x: number, y: number, dx: number, dy: number, layer: EdgeLayer = 'move'): boolean {
  const c = edges(r); if (!c.count || x < 0 || y < 0 || x >= WW || y >= WH) return false;
  return (c[layer][y * WW + x] & DIR_BIT(dx, dy)) !== 0;
}
/** A step between two tiles that touch by a side or by a corner. A corner step is closed only when both ways round the
 *  corner are closed: a look or a shot that grazes the free end of a wall goes past it. */
export function edgeBlocksMove(r: RunState, ax: number, ay: number, bx: number, by: number, layer: EdgeLayer = 'move'): boolean {
  const c = edges(r); if (!c.count) return false;
  const dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
  if (dx && dy) {
    const viaX = edgeBlocksStep(r, ax, ay, dx, 0, layer) || edgeBlocksStep(r, ax + dx, ay, 0, dy, layer);
    const viaY = edgeBlocksStep(r, ax, ay, 0, dy, layer) || edgeBlocksStep(r, ax, ay + dy, dx, 0, layer);
    return viaX && viaY;
  }
  if (dx) return edgeBlocksStep(r, ax, ay, dx, 0, layer);
  if (dy) return edgeBlocksStep(r, ax, ay, 0, dy, layer);
  return false;
}
/** The piece on a border, given as (tile, side of that tile). */
export function edgeAt(r: RunState, tx: number, ty: number, side: CellSide): Entity | undefined {
  const c = edges(r); if (!c.count) return undefined;
  const k = canonEdge(tx, ty, side); return c.at.get(edgeKey(k.tx, k.ty, k.side));
}
/** The piece between two tiles that share a side. */
export function edgeBetween(r: RunState, ax: number, ay: number, bx: number, by: number): Entity | undefined {
  if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return undefined;
  return edgeAt(r, ax, ay, bx > ax ? 'e' : bx < ax ? 'w' : by > ay ? 's' : 'n');
}
/** Every piece standing on one of the four borders of a tile. */
export function edgesAround(r: RunState, tx: number, ty: number): Entity[] {
  const out: Entity[] = [];
  for (const s of ['n', 'e', 's', 'w'] as const) { const e = edgeAt(r, tx, ty, s); if (e) out.push(e); }
  return out;
}
/** A point lies inside the strip of a closed piece. */
export function edgeSolidPoint(r: RunState, px: number, py: number): boolean {
  const c = edges(r); if (!c.count) return false;
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); if (tx < 0 || ty < 0 || tx >= WW || ty >= WH) return false;
  const bits = c.move[ty * WW + tx]; if (!bits) return false;
  const lx = px - tx * TILE, ly = py - ty * TILE;
  return ((bits & EDGE_N) !== 0 && ly < EDGE_HALF) || ((bits & EDGE_S) !== 0 && ly > TILE - EDGE_HALF)
    || ((bits & EDGE_W) !== 0 && lx < EDGE_HALF) || ((bits & EDGE_E) !== 0 && lx > TILE - EDGE_HALF);
}
/** A box (x0, y0)-(x1, y1) touches the strip of a closed piece. Used for bodies: two corner probes alone would let a
 *  body slide into the 3 px end of a wall. */
export function edgeBoxHit(r: RunState, x0: number, y0: number, x1: number, y1: number): boolean {
  const c = edges(r); if (!c.count) return false;
  const ax = Math.max(0, Math.floor((x0 - EDGE_HALF) / TILE)), bx = Math.min(WW - 1, Math.floor((x1 + EDGE_HALF) / TILE));
  const ay = Math.max(0, Math.floor((y0 - EDGE_HALF) / TILE)), by = Math.min(WH - 1, Math.floor((y1 + EDGE_HALF) / TILE));
  for (let ty = ay; ty <= by; ty++) for (let tx = ax; tx <= bx; tx++) {
    const bits = c.move[ty * WW + tx]; if (!bits) continue;
    if ((bits & EDGE_N) && y0 < ty * TILE + EDGE_HALF && y1 > ty * TILE - EDGE_HALF && x0 < tx * TILE + TILE && x1 > tx * TILE) return true;
    if ((bits & EDGE_W) && x0 < tx * TILE + EDGE_HALF && x1 > tx * TILE - EDGE_HALF && y0 < ty * TILE + TILE && y1 > ty * TILE) return true;
  }
  return false;
}
/** The border nearest to a point, as (tile, side) in canonical form, with its distance in pixels. */
export function nearestEdge(px: number, py: number): { tx: number; ty: number; side: EdgeSide; d: number } {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE), lx = px - tx * TILE, ly = py - ty * TILE;
  const opts: [number, CellSide][] = [[ly, 'n'], [TILE - ly, 's'], [lx, 'w'], [TILE - lx, 'e']];
  opts.sort((a, b) => a[0] - b[0]);
  return { ...canonEdge(tx, ty, opts[0][1]), d: opts[0][0] };
}
/** The outer borders of a set of tiles: every side whose neighbour is not in the set. Canonical, no duplicates. */
export function outlineEdges(cells: Iterable<number>): { tx: number; ty: number; side: EdgeSide }[] {
  const set = cells instanceof Set ? cells as Set<number> : new Set(cells); const out: { tx: number; ty: number; side: EdgeSide }[] = [];
  for (const i of set) {
    const x = i % WW, y = (i / WW) | 0;
    if (!set.has(i - WW)) out.push({ tx: x, ty: y, side: 'n' });
    if (!set.has(i + WW)) out.push({ tx: x, ty: y + 1, side: 'n' });
    if (x === 0 || !set.has(i - 1)) out.push({ tx: x, ty: y, side: 'w' });
    if (x === WW - 1 || !set.has(i + 1)) out.push({ tx: x + 1, ty: y, side: 'w' });
  }
  return out;
}
