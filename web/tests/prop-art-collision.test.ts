// A solid prop stops the walker where its art is, and no further.
//
// The fault this pins: a prop claims whole tiles, but its sprite is usually narrower (a lamp post is 6 px of art in a
// 16 px tile, a market stall leaves 5 px bare at each end), so the player was stopped by empty ground beside the thing.
// The whole-tile claim (`solidProps`) is kept for building, pathfinding, creatures and saves; only the player on foot is
// measured against the art (`PROP_ART`, prop-collision.ts).
import { describe, it, expect } from 'vitest';
import { buildQaSandbox } from '../src/game/qa-sandbox';
import { TILE, WW, WH, type GameState, type RunState } from '../src/game/core';
import { blockGrid, blockedAt, markDirty, propArtGrid } from '../src/game/engine';
import { solidFor, propArtInRect } from '../src/game/core-sites';
import { setActiveLayout } from '../src/game/world';
import { tick, PROJ, type Input } from '../src/game/sim';
import { shiftVeyraWindowBy, windowOrigin } from '../src/veyra05/continuity';
import { getWindowWorld } from '../src/veyra05/window';
import { VEYRA_PROP_SOLID_FOOTPRINTS, getSolidPropFootprint, type FloorLayer } from '../src/veyra05/floors';
import { measureArt, propBoxes, spriteOrigin } from '../src/veyra05/prop-collision';
import { PROP_ART } from '../src/veyra05/prop-art';

describe('measuring a sprite', () => {
  /** A sprite from rows of text: '#' is paint. */
  const sprite = (rows: string[]) => { const w = rows[0].length, h = rows.length, d = new Uint8Array(w * h * 4); rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') d[(y * w + x) * 4 + 3] = 255; })); return [w, h, d] as const; };
  it('a lamp post: the box is the post, not the tile', () => {
    // 10 wide, 22 tall: drawn from x = 3 and y = -7 of its tile. The head is above the tile; inside it are the post and the foot.
    const [w, h, d] = sprite(['..........', '..######..', '.########.', '.########.', '.########.', '.########.', '.########.', '..######..', ...Array(10).fill('...####...'), '..######..', '..######..', '..######..', '...####...']);
    expect(spriteOrigin(w, h)).toEqual([3, -7]);
    expect(measureArt(w, h, d, [[0, 0]])).toEqual([[0, 0, 5, 0, 11, 15]]);
  });
  it('a wide thing: each footprint tile gets the part of the art that is in it; a tile the art never reaches gets nothing', () => {
    const [w, h, d] = sprite(Array(8).fill('....####################....'));   // 28 wide: x from -6 to 22, paint from -2 to 18
    expect(measureArt(w, h, d, [[-1, 0], [0, 0], [1, 0], [2, 0]])).toEqual([[-1, 0, 14, 7, 16, 15], [0, 0, 0, 7, 16, 15], [1, 0, 0, 7, 2, 15], [2, 0, 0, 0, 0, 0]]);
  });
  it('faint pixels (alpha 40 or less) are not art', () => {
    const d = new Uint8Array(16 * 16 * 4).fill(40); d[(15 * 16 + 8) * 4 + 3] = 41;
    expect(measureArt(16, 16, d, [[0, 0]])).toEqual([[0, 0, 8, 14, 9, 15]]);
  });
});

describe('the committed table (prop-art.ts)', () => {
  it('has a row for every footprint tile of every prop in it, and every box lies inside its tile', () => {
    expect(Object.keys(PROP_ART).length).toBeGreaterThanOrEqual(90);
    for (const [kind, rows] of Object.entries(PROP_ART)) {
      const fp = getSolidPropFootprint(kind); expect(fp.length, kind).toBeGreaterThan(0);
      expect(rows.map(r => `${r[0]},${r[1]}`), kind).toEqual(fp.map(([dx, dy]) => `${dx},${dy}`));
      for (const [, , x0, y0, x1, y1] of rows) { expect(x0 >= 0 && y0 >= 0 && x1 <= TILE && y1 <= TILE && x1 >= x0 && y1 >= y0, kind).toBe(true); }
    }
    for (const kind of Object.keys(VEYRA_PROP_SOLID_FOOTPRINTS)) if (getSolidPropFootprint(kind).length) expect(PROP_ART[kind], `multi-tile prop ${kind} is measured`).toBeDefined();
  });
  it('no footprint tile is left with no art at all, and a quarter of the claimed ground was bare', () => {
    let tiles = 0, area = 0; const bare: string[] = [];
    for (const [kind, rows] of Object.entries(PROP_ART)) for (const r of rows) { tiles++; const a = (r[4] - r[2]) * (r[5] - r[3]); area += a; if (!a) bare.push(kind); }
    expect(bare).toEqual([]);
    expect(tiles).toBe(243);
    expect(Math.round(100 * area / (tiles * TILE * TILE))).toBe(77);     // 23 % of what the props claimed had nothing drawn on it
    expect(PROP_ART.lantern).toEqual([[0, 0, 5, 0, 11, 15]]);
  });
});

describe('boxes of one storey', () => {
  const layer = (props: FloorLayer['props'], solid: [number, number][]) => { const s = new Uint8Array(WW * WH); for (const [x, y] of solid) s[y * WW + x] = 1; return { level: 0, props, solidProps: s } as unknown as FloorLayer; };
  it('a prop gives each of its tiles its box; a prop whose footprint was not fully stamped is not drawn and gives none', () => {
    const b = propBoxes(layer([{ x: 50, y: 50, kind: 'boat_hull' }, { x: 60, y: 50, kind: 'boat_hull' }], [[49, 50], [50, 50], [51, 50], [60, 50], [61, 50]]));
    expect([...b.keys()].sort()).toEqual([50 * WW + 49, 50 * WW + 50, 50 * WW + 51]);
    expect(b.get(50 * WW + 49)).toEqual([4, 0, 16, 15]); expect(b.get(50 * WW + 51)).toEqual([0, 0, 12, 15]);
  });
  it('two props in one tile: the box covers both; a prop with no measured art keeps its tile whole', () => {
    const b = propBoxes(layer([{ x: 50, y: 50, kind: 'lantern' }, { x: 50, y: 50, kind: 'bench' }], [[50, 50]]));
    expect(b.get(50 * WW + 50)).toEqual([1, 0, 15, 15]);
    const none = propBoxes(layer([{ x: 50, y: 50, kind: 'lantern' }, { x: 50, y: 50, kind: 'well' }], [[50, 50]]), [{ tx: 50, ty: 50, kind: 'not_measured' }]);
    expect(none.get(50 * WW + 50)).toEqual([0, 0, 16, 15]);
  });
  it('decals (rugs, wear) take no part', () => {
    expect(propBoxes(layer([{ x: 50, y: 50, kind: 'rug' }], [[50, 50]])).size).toBe(0);
  });
});

describe('in the game: Hook village', () => {
  const NOW = 1_800_000_000_000;
  const IDLE = { up: false, down: false, left: false, right: false, mx: 0, my: 0, attack: false, attackPressed: false, roll: false, cancel: false } as unknown as Input;
  let built: GameState | null = null, now = NOW;   // one run and one rising clock
  function hook(): { gs: GameState; r: RunState } {
    if (!built) built = buildQaSandbox('fresh', 'female', NOW).gs;
    const gs = built, r = gs.run!; setActiveLayout(r.layoutId!);
    const [cx, cy] = windowOrigin(r);
    if (cx !== 2496 || cy !== 576) expect(shiftVeyraWindowBy(gs, 2496 - cx, 576 - cy, markDirty)).toBe(true);
    expect(windowOrigin(r)).toEqual([2496, 576]); return { gs, r };
  }
  /** A lamp post of the village with open ground two tiles round it. */
  function lamp(r: RunState): [number, number] {
    const g = blockGrid(r), art = propArtGrid(r), ww = getWindowWorld(r.layoutId!);
    for (const l of [...ww.landmarks, ...ww.floors.ground.props.map(q => ({ tx: q.x, ty: q.y, kind: q.kind }))]) {
      if (l.kind !== 'lantern' || !art.has(l.ty * WW + l.tx) || l.tx < 40 || l.ty < 40 || l.tx > WW - 40 || l.ty > WH - 40) continue; let ok = true;
      for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2 && ok; dx++) if ((dx || dy) && g[(l.ty + dy) * WW + l.tx + dx] !== 0) ok = false;
      if (ok) return [l.tx, l.ty];
    }
    throw new Error('no lamp post with open ground round it');
  }
  /** Is the walker's body (the 6 px the collision probes span) inside the lamp's art? */
  const inArt = (r: RunState, tx: number, ty: number) => { const p = r.player; return p.x + 3 >= tx * TILE + 5 && p.x - 3 < tx * TILE + 11 && p.y + 3 >= ty * TILE && p.y - 3 < ty * TILE + 15; };

  it('the tile stays claimed for everything else; the player is measured against the art', () => {
    const { r } = hook(); const [tx, ty] = lamp(r), i = ty * WW + tx;
    expect(blockGrid(r)[i]).toBe(2); expect(blockedAt(r, tx, ty)).toBe(true);
    expect(getWindowWorld(r.layoutId!).floors.ground.solidProps[i]).toBe(1);
    expect(propArtGrid(r).get(i)).toEqual([5, 0, 11, 15]);
    const y = ty * TILE + 8;
    for (const [x, art] of [[2, false], [4, false], [5, true], [8, true], [10, true], [11, false], [14, false]] as const) {
      expect(solidFor(r, tx * TILE + x, y, 'player'), `player at x ${x}`).toBe(art);
      expect(solidFor(r, tx * TILE + x, y, 'creature'), `creature at x ${x}`).toBe(true);
      expect(solidFor(r, tx * TILE + x, y, 'cart'), `cart at x ${x}`).toBe(true);
    }
    expect(solidFor(r, tx * TILE + 8, ty * TILE + 15, 'player')).toBe(false);     // the bottom pixel row of the tile is bare
    // every measured tile of the window: it is a prop tile, and nothing else stands on it
    const g = blockGrid(r), solid = getWindowWorld(r.layoutId!).floors.ground.solidProps; let n = 0;
    for (const [j] of propArtGrid(r)) { n++; expect(g[j]).toBe(2); expect(solid[j]).toBe(1); }
    expect(n).toBeGreaterThan(100);
  }, 300_000);

  it('walking past: the player now brushes the post, where a whole tile used to push them 5 px off', () => {
    const { gs, r } = hook(); const [tx, ty] = lamp(r), p = r.player;
    // Walk north along the left side of the post, body 1 px clear of the art (art starts at x = 5, body right edge at 4).
    p.x = tx * TILE; p.y = (ty + 2) * TILE + 8; p.vx = p.vy = 0;
    for (let t = 0; t < 3000 && p.y > (ty - 1) * TILE; t += 50) { tick(gs, { ...IDLE, up: true }, 50, now += 50); expect(inArt(r, tx, ty)).toBe(false); }
    expect(p.y).toBeLessThanOrEqual((ty - 1) * TILE);
    expect(p.x).toBe(tx * TILE);                                   // straight through, not a pixel aside: there is nothing there
    // The same on the right side.
    p.x = tx * TILE + 15; p.y = (ty + 2) * TILE + 8;
    for (let t = 0; t < 3000 && p.y > (ty - 1) * TILE; t += 50) { tick(gs, { ...IDLE, up: true }, 50, now += 50); expect(inArt(r, tx, ty)).toBe(false); }
    expect(p.y).toBeLessThanOrEqual((ty - 1) * TILE); expect(p.x).toBe(tx * TILE + 15);
  }, 300_000);

  it('walking into it: the post still stops the player, right at the post', () => {
    const { gs, r } = hook(); const [tx, ty] = lamp(r), p = r.player;
    p.x = (tx - 2) * TILE + 8; p.y = ty * TILE + 8; p.vx = p.vy = 0;
    // 100 ms after contact the walk assist has not started (it waits 70 ms on a square hit; one 50 ms step is inside that): the player stands against the art
    let touched = -1;
    for (let t = 0; t < 2000; t += 50) {
      const x0 = p.x; tick(gs, { ...IDLE, right: true }, 50, now += 50); expect(inArt(r, tx, ty)).toBe(false);
      if (p.x === x0) { touched = p.x; break; }
    }
    expect(touched).toBeGreaterThan(tx * TILE - 4);                // closer than the edge of the tile allowed (x + 4 < tile)
    expect(touched + 4).toBeLessThan(tx * TILE + 5);               // and not into the post
    expect(tx * TILE + 5 - (touched + 4)).toBeLessThanOrEqual(5);  // within one step of touching it
  }, 300_000);

  it('held longer, the walk assist takes the player round the post and never through it', () => {
    const { gs, r } = hook(); const [tx, ty] = lamp(r), p = r.player;
    p.x = (tx - 2) * TILE + 8; p.y = ty * TILE + 8; p.vx = p.vy = 0;
    for (let t = 0; t < 4000 && p.x < (tx + 2) * TILE; t += 50) { tick(gs, { ...IDLE, right: true }, 50, now += 50); expect(inArt(r, tx, ty)).toBe(false); }
    expect(p.x).toBeGreaterThanOrEqual((tx + 2) * TILE);
  }, 300_000);

  it('a step longer than the post is thick cannot jump it', () => {
    const { r } = hook(); const [tx, ty] = lamp(r), y = ty * TILE + 8;
    // a strip a leading edge can sweep in one long step (a roll covers 9.5 px in a 50 ms tick), from left of the post to right of it
    expect(solidFor(r, tx * TILE + 2, y - 3, 'player') || solidFor(r, tx * TILE + 2, y + 3, 'player')).toBe(false);      // start is free
    expect(solidFor(r, tx * TILE + 15, y - 3, 'player') || solidFor(r, tx * TILE + 15, y + 3, 'player')).toBe(false);    // end is free
    expect(propArtInRect(r, tx * TILE + 2, y - 3, tx * TILE + 15, y + 3)).toBe(true);                                    // the post is between
    expect(propArtInRect(r, tx * TILE - 12, y - 3, tx * TILE + 4, y + 3)).toBe(false);                                   // up to the post: clear
    expect(propArtInRect(r, tx * TILE + 11, y - 3, tx * TILE + 24, y + 3)).toBe(false);                                  // leaving it: clear
    // a body narrower than its probes are apart cannot straddle it either: probes at x = 4 and x = 12, post between
    expect(propArtInRect(r, tx * TILE + 4, y + 20, tx * TILE + 12, y + 20)).toBe(false);
    expect(propArtInRect(r, tx * TILE + 4, y - 12, tx * TILE + 12, y + 4)).toBe(true);
  }, 300_000);

  it('an arrow flies past the post through the bare part of its tile, and stops on the post itself', () => {
    const { gs, r } = hook(); const [tx, ty] = lamp(r), p = r.player;
    p.x = (tx - 6) * TILE + 8; p.y = (ty + 6) * TILE + 8; p.vx = p.vy = 0;         // out of the way
    /** Fires north from two tiles below the post at tile-local x; returns the highest point (smallest y) the arrow was seen at, and whether it is still flying. */
    const shoot = (lx: number) => {
      PROJ.length = 0; const a = { x: tx * TILE + lx, y: (ty + 2) * TILE + 8, vx: 0, vy: -260, life: 0.85, dmg: 1, from: 'player', owner: 'player', kind: 'arrow', r: 3 } as (typeof PROJ)[number];
      PROJ.push(a); let top = a.y;
      for (let t = 0; t < 300 && PROJ.includes(a); t += 50) { tick(gs, IDLE, 50, now += 50); if (PROJ.includes(a)) top = Math.min(top, a.y); }
      const flying = PROJ.includes(a); PROJ.length = 0; return { top, flying };
    };
    tick(gs, IDLE, 50, now += 50);   // the first tick after the player is moved clears shots in flight
    // open ground two tiles up, then whatever is beyond: an arrow that passes is last seen above the post's tile
    for (const lx of [-24, 2, 13, 40]) expect(shoot(lx).top, `x ${lx} passes`).toBeLessThan(ty * TILE - 8);
    for (const lx of [6, 8, 10]) { const { top, flying } = shoot(lx); expect(flying, `x ${lx}`).toBe(false); expect(top, `x ${lx} stops under the post`).toBeGreaterThanOrEqual(ty * TILE + 15); }
  }, 300_000);

  it('rolling at the post: the roll ends against it', () => {
    const { gs, r } = hook(); const [tx, ty] = lamp(r), p = r.player;
    p.x = (tx - 3) * TILE + 8; p.y = ty * TILE + 8; p.vx = p.vy = 0; p.action = null as never;
    let rolled = false;
    for (let t = 0; t < 1500; t += 50) {
      tick(gs, { ...IDLE, right: true, roll: t === 0, mx: p.x + 100, my: p.y }, 50, now += 50);
      if ((p.action as { kind?: string } | null)?.kind === 'roll') rolled = true; else if (rolled) break;
      expect(inArt(r, tx, ty)).toBe(false); expect(p.x + 4).toBeLessThan(tx * TILE + 5);
    }
    expect(rolled).toBe(true);
    expect(p.x).toBeGreaterThan(tx * TILE - 4 - 10);              // it got to the post (within one roll step, 9.5 px, of the old tile edge)
  }, 300_000);
});
