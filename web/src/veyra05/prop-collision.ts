/**
 * Where a solid prop really blocks the walker: no further than its drawn art.
 *
 * A solid prop claims whole tiles (`solidProps`, from its footprint in floors.ts). Its sprite is usually narrower than
 * those tiles: a lamp post is 8 px of art in a 16 px tile. Building, pathfinding, saves and every other reader keep the
 * whole-tile claim. The player on foot is stopped only by the art: inside each claimed tile, by the bounding box of the
 * opaque pixels that fall in that tile (`PROP_ART`, measured on the sprites; see prop-art.ts).
 *
 * This module is pure geometry and has no canvas in it, so the simulation and the tests can use it.
 */
import { WW, WH } from '../game/core';
import { getSolidPropFootprint, type FloorLayer } from './floors';
import { PROP_ART } from './prop-art';

const TILE = 16;
/** Box inside one tile, in px from the tile's top-left corner, half-open: x0 <= x < x1, y0 <= y < y1. */
export type CellBox = readonly [x0: number, y0: number, x1: number, y1: number];
/** One row of `PROP_ART`: footprint offset (dx, dy) in tiles, then the art's box in that tile. */
export type ArtRow = readonly [dx: number, dy: number, x0: number, y0: number, x1: number, y1: number];

/** Sprites are drawn centred on the anchor tile with their bottom edge on tile row 15 (decor-client.ts). */
export const spriteOrigin = (width: number, height: number): [number, number] => [8 - (width >> 1), 15 - height];

/** Measures one sprite: for every footprint tile, the bounding box of its opaque pixels in that tile. A footprint tile
 *  the art never reaches gets an empty box (0,0,0,0). `rgba` is canvas image data (4 bytes per pixel). */
export function measureArt(width: number, height: number, rgba: ArrayLike<number>, footprint: readonly (readonly [number, number])[]): ArtRow[] {
  const [ox, oy] = spriteOrigin(width, height);
  return footprint.map(([dx, dy]) => {
    let x0 = TILE, y0 = TILE, x1 = 0, y1 = 0;
    for (let cy = 0; cy < TILE; cy++) for (let cx = 0; cx < TILE; cx++) {
      const sx = dx * TILE + cx - ox, sy = dy * TILE + cy - oy;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height || rgba[(sy * width + sx) * 4 + 3] <= 40) continue;
      if (cx < x0) x0 = cx; if (cx + 1 > x1) x1 = cx + 1; if (cy < y0) y0 = cy; if (cy + 1 > y1) y1 = cy + 1;
    }
    return x1 > x0 ? [dx, dy, x0, y0, x1, y1] as const : [dx, dy, 0, 0, 0, 0] as const;
  });
}

const cache = new WeakMap<FloorLayer, Map<number, CellBox>>();
/**
 * For one storey: tile index -> the part of that tile a prop's art covers. A tile claimed by a prop whose art is not
 * measured (no row in `PROP_ART`) is absent from the map, and the caller keeps the whole tile solid.
 * `landmarks` are the ground-level POI landmarks of the window (wells, lamp posts, benches).
 */
export function propBoxes(layer: FloorLayer, landmarks: readonly { tx: number; ty: number; kind: string }[] = []): Map<number, CellBox> {
  const hit = cache.get(layer); if (hit) return hit;
  const out = new Map<number, CellBox>(); const unknown = new Set<number>();
  const add = (x: number, y: number, kind: string) => {
    const fp = getSolidPropFootprint(kind); if (!fp.length) return;
    // Same rule the renderer uses: a prop is drawn only where its whole footprint was stamped.
    if (!fp.every(([dx, dy]) => { const fx = x + dx, fy = y + dy; return fx >= 0 && fy >= 0 && fx < WW && fy < WH && layer.solidProps[fy * WW + fx] === 1; })) return;
    const art = PROP_ART[kind];
    for (const [dx, dy] of fp) {
      const i = (y + dy) * WW + x + dx;
      const row = art?.find(a => a[0] === dx && a[1] === dy);
      if (!row) { unknown.add(i); continue; }
      const prev = out.get(i);
      if (!prev || prev[2] <= prev[0]) out.set(i, [row[2], row[3], row[4], row[5]]);
      else if (row[4] > row[2]) out.set(i, [Math.min(prev[0], row[2]), Math.min(prev[1], row[3]), Math.max(prev[2], row[4]), Math.max(prev[3], row[5])]);
    }
  };
  for (const p of layer.props) add(p.x, p.y, p.kind);
  if (layer.level === 0) for (const lm of landmarks) add(lm.tx, lm.ty, lm.kind);
  for (const i of unknown) out.delete(i);
  cache.set(layer, out); return out;
}

/** Does the box of tile (tx, ty) contain the point (px, py), given in px inside the window? */
export const boxHasPoint = (b: CellBox, tx: number, ty: number, px: number, py: number): boolean => {
  const lx = px - tx * TILE, ly = py - ty * TILE; return lx >= b[0] && lx < b[2] && ly >= b[1] && ly < b[3];
};
/** Does the box of tile (tx, ty) overlap the rectangle [ax0, ax1] x [ay0, ay1] (px inside the window, closed)? */
export const boxMeetsRect = (b: CellBox, tx: number, ty: number, ax0: number, ay0: number, ax1: number, ay1: number): boolean =>
  ax1 >= tx * TILE + b[0] && ax0 < tx * TILE + b[2] && ay1 >= ty * TILE + b[1] && ay0 < ty * TILE + b[3];
