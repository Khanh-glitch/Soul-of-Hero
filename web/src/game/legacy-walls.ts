/** Old saves: block walls become thin walls (Creator ruling 29/11/2026, second round).
 *
 *  Before the edge kit a wall, a door or a fence filled one whole tile. This turns every such piece the player owns
 *  into the edge piece that does the same job, once, when a save written before the cutover loads (`run.buildKit`).
 *
 *  The rule keeps every room exactly as large as it was:
 *    - A room is the ground a ring of block pieces closes off. Each block piece that touches the room becomes a thin
 *      piece on the border between itself and the room, so the room keeps its floor, its roof and its shelter.
 *    - The tile the block stood on becomes open ground outside the room. Ring corners, which touch the room only
 *      diagonally, are no longer needed and are removed.
 *    - A block piece that closes off nothing (a lone wall, a line, a tail on a house) becomes a thin piece on its own
 *      north border if it runs east-west, on its west border if it runs north-south, so the line stays a line.
 *    - A door between two rooms becomes a door on each of its two room sides.
 *  Health carries over as the same share of the new piece's health. Nothing is refunded and nothing is charged.
 *  Pure data: it reads and rewrites one entity table and knows nothing of the engine. */
import { TILE } from './core';
import { STRUCTS } from './catalog';

export const BUILD_KIT_VERSION = 2;

/** Block piece -> edge piece. `null`: the piece never stopped anything (an open frame) and is simply removed. */
const TO_EDGE: Readonly<Record<string, string | null>> = {
  wall_wood: 'wall_edge_wood', wall_triangle_wood: 'wall_edge_wood', wall_stone: 'wall_edge_stone',
  wall_window_wood: 'window_edge_wood',
  wall_half_wood: 'fence_edge_wood', wall_pillar_wood: 'fence_edge_wood', fence_wood: 'fence_edge_wood',
  door_wood: 'door_edge_wood', door_iron: 'door_edge_iron', door_powered: 'door_powered',
  wall_doorframe_wood: null,
};
/** Shapes that were only a silhouette: the plain piece of the same job. */
const TO_PLAIN: Readonly<Record<string, string>> = {
  floor_triangle_wood: 'floor_wood', ceiling_wood: 'roof_thatch', ceiling_triangle_wood: 'roof_thatch',
  roof_slope_thatch: 'roof_thatch', roof_corner_thatch: 'roof_thatch',
};
const FENCE_LIKE = new Set(['wall_half_wood', 'wall_pillar_wood', 'fence_wood']);
const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const SIDES: readonly [number, number, 'n' | 'e' | 's' | 'w'][] = [[0, -1, 'n'], [1, 0, 'e'], [0, 1, 's'], [-1, 0, 'w']];

function retype(e: any, type: string) {
  const max = STRUCTS[type].hp, frac = Number.isFinite(e.hp) && Number.isFinite(e.maxHp) && e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 1;
  if (e.type === 'door_powered') {       // the lock module stays; the door it was fitted into becomes that door's edge form
    if (typeof e.poweredHost === 'string' && has(TO_EDGE, e.poweredHost) && TO_EDGE[e.poweredHost]) e.poweredHost = TO_EDGE[e.poweredHost];
    return;
  }
  e.type = type; e.maxHp = max; e.hp = Math.max(1, Math.round(frac * max));
  delete e.framePaid;
  if (STRUCTS[type].edge === 'door' || STRUCTS[type].edge === 'gate') e.open = !!e.open; else delete e.open;
}
function putOnEdge(e: any, cx: number, cy: number, side: 'n' | 'e' | 's' | 'w') {
  const tx = side === 'e' ? cx + 1 : cx, ty = side === 's' ? cy + 1 : cy, edge = side === 'n' || side === 's' ? 'n' : 'w';
  e.tx = tx; e.ty = ty; e.edge = edge;
  e.x = edge === 'n' ? tx * TILE + TILE / 2 : tx * TILE; e.y = edge === 'n' ? ty * TILE : ty * TILE + TILE / 2;
  return `${tx},${ty},${edge}`;
}

/** Convert one entity table in place. `newId` mints ids for the extra pieces a block can split into.
 *  Returns how many block pieces were converted or removed. */
export function convertLegacyKit(table: Record<string, any>, newId: () => string): number {
  let changed = 0;
  const mine = (e: any) => e && typeof e === 'object' && e.kind === 'struct' && typeof e.type === 'string' && (e.owner === undefined || e.owner === 'player')
    && Number.isInteger(e.tx) && Number.isInteger(e.ty) && e.edge === undefined;
  const floors = new Map<number, any[]>();
  for (const e of Object.values(table)) {
    if (!mine(e)) continue;
    if (has(TO_PLAIN, e.type)) { const t = TO_PLAIN[e.type], max = STRUCTS[t].hp; e.type = t; if (Number.isFinite(e.hp)) e.hp = Math.min(e.hp, max); if (e.maxHp !== undefined) e.maxHp = max; changed++; continue; }
    if (!has(TO_EDGE, e.type)) continue;
    const fl = e.floor ?? 0; (floors.get(fl) ?? floors.set(fl, []).get(fl)!).push(e);
  }
  for (const pieces of floors.values()) {
    const key = (x: number, y: number) => `${x},${y}`;
    const at = new Map<string, any>(); const taken = new Set<string>();
    for (const e of Object.values(table)) if (e && e.kind === 'struct' && (e.edge === 'n' || e.edge === 'w')) taken.add(`${e.tx},${e.ty},${e.edge}`);
    for (const e of pieces) {
      if (TO_EDGE[e.type] === null || at.has(key(e.tx, e.ty))) { delete table[e.id]; changed++; continue; }   // an open frame, or a second piece on one tile
      at.set(key(e.tx, e.ty), e);
    }
    if (!at.size) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const e of at.values()) { x0 = Math.min(x0, e.tx); y0 = Math.min(y0, e.ty); x1 = Math.max(x1, e.tx); y1 = Math.max(y1, e.ty); }
    x0--; y0--; x1++; y1++;
    // Outside: everything the frame of the bounding box reaches without stepping on a block piece.
    const outside = new Set<string>(); const queue: [number, number][] = [];
    const seed = (x: number, y: number) => { const k = key(x, y); if (!at.has(k) && !outside.has(k)) { outside.add(k); queue.push([x, y]); } };
    for (let x = x0; x <= x1; x++) { seed(x, y0); seed(x, y1); }
    for (let y = y0; y <= y1; y++) { seed(x0, y); seed(x1, y); }
    for (let n = 0; n < queue.length; n++) { const [x, y] = queue[n]; for (const [dx, dy] of SIDES) { const nx = x + dx, ny = y + dy; if (nx >= x0 && ny >= y0 && nx <= x1 && ny <= y1) seed(nx, ny); } }
    const inside = (x: number, y: number) => x > x0 && y > y0 && x < x1 && y < y1 && !at.has(key(x, y)) && !outside.has(key(x, y));
    for (const e of at.values()) {
      const cx = e.tx as number, cy = e.ty as number, old = e.type as string;
      const wallNear = (dx: number, dy: number) => at.get(key(cx + dx, cy + dy));
      let type = TO_EDGE[old]!;
      // A door standing in a fence line is a gate.
      const around = SIDES.map(([dx, dy]) => wallNear(dx, dy)).filter(Boolean);
      if (old === 'door_wood' && around.length && around.every(o => FENCE_LIKE.has(o.type) || o.type === 'fence_edge_wood' || o.type === 'door_fence_wood')) type = 'door_fence_wood';
      let sides = SIDES.filter(([dx, dy]) => inside(cx + dx, cy + dy)).map(s => s[2]);
      if (!sides.length) {
        const cornerOfRoom = [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([dx, dy]) => inside(cx + dx, cy + dy));
        if (cornerOfRoom) { delete table[e.id]; changed++; continue; }
        const ew = !!wallNear(-1, 0) || !!wallNear(1, 0), ns = !!wallNear(0, -1) || !!wallNear(0, 1);
        sides = ew && ns ? ['n', 'w'] : ns ? ['w'] : ['n'];
      }
      retype(e, type);
      let first = true;
      for (const side of sides) {
        const piece = first ? e : { ...e, id: newId() };
        if (!first) { delete piece.electricDoor; delete piece.poweredHost; if (piece.type === 'door_powered') { piece.type = 'door_edge_wood'; piece.maxHp = STRUCTS.door_edge_wood.hp; piece.hp = Math.min(piece.hp ?? piece.maxHp, piece.maxHp); } }
        const where = putOnEdge(piece, cx, cy, side);
        if (taken.has(where)) continue;
        taken.add(where); table[piece.id] = piece; first = false;
      }
      if (first) delete table[e.id];   // every border it would stand on was already taken
      changed++;
    }
  }
  return changed;
}
