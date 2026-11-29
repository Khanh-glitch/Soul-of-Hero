// Walk assist: pressed straight into something, the walker slips past its nearest edge (src/game/slide.ts).
// Part 1 checks the rule on drawn maps. Part 2 walks the real player through the real tick at Meridian.
import { describe, it, expect } from 'vitest';
import { SLIDE, slideOffset, slideMove, slideRoll, type SlideMemory } from '../src/game/slide';
import { buildQaSandbox } from '../src/game/qa-sandbox';
import { TILE, WW, WH, type GameState, type RunState } from '../src/game/core';
import { blockGrid, markDirty } from '../src/game/engine';
import { setActiveLayout } from '../src/game/world';
import { tick, type Input } from '../src/game/sim';
import { shiftVeyraWindowBy, windowOrigin } from '../src/veyra05/continuity';

const RAD = 4;
/** A map drawn with '#': each character is one 16 px tile. */
const mapOf = (rows: string[]) => (x: number, y: number) => { const tx = Math.floor(x / 16), ty = Math.floor(y / 16); return ty < 0 || tx < 0 || ty >= rows.length || tx >= rows[0].length || rows[ty][tx] === '#'; };
/** The game's own step: x then y, two corner probes each (sim.ts moveBody). */
function step(solid: (x: number, y: number) => boolean, o: { x: number; y: number }, dx: number, dy: number) {
  const nx = o.x + dx; if (!solid(nx + Math.sign(dx) * RAD, o.y - RAD + 1) && !solid(nx + Math.sign(dx) * RAD, o.y + RAD - 1)) o.x = nx;
  const ny = o.y + dy; if (!solid(o.x - RAD + 1, ny + Math.sign(dy) * RAD) && !solid(o.x + RAD - 1, ny + Math.sign(dy) * RAD)) o.y = ny;
}
/** Hold one direction for `ms` at 60 frames a second, 80 px a second. */
function walk(rows: string[], from: [number, number], mx: number, my: number, ms: number, assist = true) {
  const solid = mapOf(rows), o = { x: from[0], y: from[1] }, mem: SlideMemory = { dir: 0, ms: 0 }, dt = 1000 / 60, l = Math.hypot(mx, my), sp = 80 * dt / 1000;
  for (let t = 0; t < ms; t += dt) {
    const x0 = o.x, y0 = o.y; step(solid, o, mx / l * sp, my / l * sp);
    if (!assist) continue;
    const [sx, sy] = slideMove(solid, mem, o.x, o.y, mx / l, my / l, o.x !== x0 || o.y !== y0, sp, RAD, dt); if (sx || sy) step(solid, o, sx, sy);
    expect(solid(o.x - RAD + 1, o.y - RAD + 1) || solid(o.x + RAD - 1, o.y + RAD - 1) || solid(o.x - RAD + 1, o.y + RAD - 1) || solid(o.x + RAD - 1, o.y - RAD + 1), 'never inside a wall').toBe(false);
  }
  return o;
}

describe('walk assist on drawn maps', () => {
  const ROCK = ['.......', '.......', '...#...', '.......', '.......', '.......'];
  it('without it, a walker who hits a rock square on stays there', () => {
    const o = walk(ROCK, [56, 88], 0, -1, 2000, false);
    expect(o.x).toBe(56); expect(o.y).toBeGreaterThan(48);
  });
  it('with it, the same walker goes round the rock and carries on', () => {
    const o = walk(ROCK, [56, 88], 0, -1, 2000);
    expect(o.y).toBeLessThan(32);                                     // past the rock (rows 0-1)
    expect(Math.abs(o.x - 56)).toBeGreaterThanOrEqual(11);            // by stepping just clear of it...
    expect(Math.abs(o.x - 56)).toBeLessThanOrEqual(13);               // ...and no further
  });
  it('all four directions, and it goes round the nearer side', () => {
    expect(walk(ROCK, [56, 8], 0, 1, 2000).y).toBeGreaterThan(64);
    expect(walk(ROCK, [8, 40], 1, 0, 2000).x).toBeGreaterThan(80);
    expect(walk(ROCK, [104, 40], -1, 0, 2000).x).toBeLessThan(32);
    expect(walk(ROCK, [53, 88], 0, -1, 2000).x).toBeLessThan(48);     // 3 px left of centre: round the left
    expect(walk(ROCK, [59, 88], 0, -1, 2000).x).toBeGreaterThan(64);  // 3 px right of centre: round the right
  });
  it('a clipped corner gives way at once; a square hit waits for the key to be held', () => {
    const solid = mapOf(ROCK), mem: SlideMemory = { dir: 0, ms: 0 };
    // body centred 8 px right of the rock's centre: 3 px of it overlap the rock, so the way is free 3 px over
    expect(slideOffset(solid, 64, 53, 0, -1, 1.3, RAD)).toBe(3);
    expect(slideMove(solid, mem, 64, 53, 0, -1, false, 1.3, RAD, 16)).toEqual([1.3 * SLIDE.sideMul, 0]);
    // square on: 11 px to either side, so nothing until the hold has run
    const m2: SlideMemory = { dir: 0, ms: 0 };
    expect(slideOffset(solid, 56, 53, 0, -1, 1.3, RAD)).toBe(11);
    let frames = 0; while (slideMove(solid, m2, 56, 53, 0, -1, false, 1.3, RAD, 16)[0] === 0 && frames < 100) frames++;
    expect(frames * 16).toBeGreaterThanOrEqual(SLIDE.holdMs - 16); expect(frames * 16).toBeLessThan(SLIDE.holdMs + 32);
    // letting go (a free step) forgets the hold
    slideMove(solid, m2, 56, 80, 0, -1, true, 1.3, RAD, 16); expect(m2.ms).toBe(0);
  });
  it('a roll gets the same slip with no wait; a diagonal roll and a long wall get none', () => {
    const solid = mapOf(ROCK);
    expect(slideRoll(solid, 56, 53, 0, -1, false, 4, RAD)).not.toEqual([0, 0]);             // square on, first frame
    expect(slideRoll(solid, 56, 53, 0, -1, true, 4, RAD)).toEqual([0, 0]);                  // the roll is moving: leave it alone
    expect(slideRoll(solid, 56, 53, Math.SQRT1_2, -Math.SQRT1_2, false, 4, RAD)).toEqual([0, 0]);
    const WALL = ['.........', '.........', '#########', '.........', '.........'];
    expect(slideRoll(mapOf(WALL), 72, 53, 0, -1, false, 4, RAD)).toEqual([0, 0]);
    const [sx] = slideRoll(solid, 56, 53, 0, -1, false, 4, RAD); expect(Math.abs(sx)).toBeLessThanOrEqual(4);   // never faster than the roll
  });
  it('a long wall is still a wall, and so is a corner pressed with two keys', () => {
    const WALL = ['.........', '#########', '.........', '.........'];
    const o = walk(WALL, [72, 56], 0, -1, 2000); expect(o.x).toBe(72); expect(o.y).toBeGreaterThan(32);
    const NOOK = ['#####', '#...#', '#...#', '#####'];
    const c = walk(NOOK, [40, 40], -1, -1, 2000); expect(c.x).toBeGreaterThan(16); expect(c.y).toBeGreaterThan(16); expect(c.x).toBeLessThan(24); expect(c.y).toBeLessThan(24);
  });
  it('near the end of a wall, or beside a doorway, it finds the way; an end out of reach is no way', () => {
    const END = ['.........', '####.....', '.........', '.........'];
    expect(walk(END, [56, 56], 0, -1, 2500).y).toBeLessThan(16);       // 12 px from the end of the wall
    const DOOR = ['.........', '###.#####', '.........', '.........'];
    const d = walk(DOOR, [72, 56], 0, -1, 2500); expect(d.y).toBeLessThan(16); expect(Math.floor(d.x / 16)).toBe(3);
    const FAR = ['.........', '#######..', '.........', '.........'];
    expect(walk(FAR, [40, 56], 0, -1, 2500).x).toBe(40);               // the end is 4 tiles away: out of reach
  });
  it('it does not go sideways through something to reach an opening', () => {
    // the opening is up and to the right, but a post stands in the way sideways; the left is a long wall
    const POST = ['.........', '####.####', '....#....', '.........'];
    const o = walk(POST, [56, 40], 0, -1, 2000); expect(o.x).toBe(56); expect(o.y).toBeGreaterThan(32);
  });
});

describe('walk assist in the game', () => {
  const NOW = 1_800_000_000_000;
  const IDLE = { up: false, down: false, left: false, right: false, mx: 0, my: 0, attack: false, attackPressed: false, roll: false, cancel: false } as unknown as Input;
  let built: GameState | null = null, now = NOW;   // one run and one clock for both walks
  function runAt(ox: number, oy: number): { gs: GameState; r: RunState } {
    if (!built) built = buildQaSandbox('fresh', 'female', NOW).gs;
    const gs = built, r = gs.run!; setActiveLayout(r.layoutId!);
    const [cx, cy] = windowOrigin(r);
    if (cx !== ox || cy !== oy) expect(shiftVeyraWindowBy(gs, ox - cx, oy - cy, markDirty)).toBe(true);
    expect(windowOrigin(r)).toEqual([ox, oy]); return { gs, r };
  }
  it('the player walks north into a lone tree or rock and comes out the other side', () => {
    const { gs, r } = runAt(2112, 1280), g = blockGrid(r), free = (x: number, y: number) => g[y * WW + x] === 0;
    // lone blockers: one solid cell (a source or a prop) with open ground all round it, two tiles deep
    const lone: [number, number][] = [];
    for (let y = 40; y < WH - 40 && lone.length < 6; y++) for (let x = 40; x < WW - 40 && lone.length < 6; x++) {
      if (g[y * WW + x] !== 2) continue; let ok = true;
      for (let dy = -4; dy <= 4 && ok; dy++) for (let dx = -3; dx <= 3 && ok; dx++) if ((dx || dy) && !free(x + dx, y + dy)) ok = false;
      if (ok && lone.every(([lx, ly]) => Math.hypot(lx - x, ly - y) > 10)) lone.push([x, y]);
    }
    expect(lone.length).toBeGreaterThanOrEqual(3);
    for (const [tx, ty] of lone) {
      const p = r.player; p.x = tx * TILE + 8; p.y = (ty + 3) * TILE + 8; p.vx = p.vy = 0;
      for (let t = 0; t < 4000 && p.y > (ty - 2) * TILE; t += 50) tick(gs, { ...IDLE, up: true }, 50, now += 50);
      expect(p.dead).toBe(false);
      expect(p.y, `past the blocker at ${tx},${ty}`).toBeLessThanOrEqual((ty - 2) * TILE);
      expect(Math.abs(p.x - (tx * TILE + 8)), 'only as far aside as needed').toBeLessThanOrEqual(14);
    }
  }, 300_000);
  it('a roll into a lone tree or rock slips past it too, and the roll plus the walk get through sooner than the walk alone', () => {
    const { gs, r } = runAt(2112, 1280), g = blockGrid(r), free = (x: number, y: number) => g[y * WW + x] === 0;
    const lone: [number, number][] = [];
    for (let y = 40; y < WH - 40 && lone.length < 4; y++) for (let x = 40; x < WW - 40 && lone.length < 4; x++) {
      if (g[y * WW + x] !== 2) continue; let ok = true;
      for (let dy = -4; dy <= 4 && ok; dy++) for (let dx = -3; dx <= 3 && ok; dx++) if ((dx || dy) && !free(x + dx, y + dy)) ok = false;
      if (ok && lone.every(([lx, ly]) => Math.hypot(lx - x, ly - y) > 10)) lone.push([x, y]);
    }
    expect(lone.length).toBeGreaterThanOrEqual(2);
    for (const [tx, ty] of lone) {
      const p = r.player; const through = (roll: boolean) => {
        p.x = tx * TILE + 8; p.y = (ty + 1) * TILE + 8; p.vx = p.vy = 0; p.action = null as any; p.stamina = 100; (p as any).rollCd = 0;
        let ms = 0, rolled = false, aside = 0;
        for (; ms < 4000 && p.y > (ty - 1) * TILE; ms += 16) {
          tick(gs, { ...IDLE, up: true, roll: roll && ms === 0 }, 16, now += 16);
          if (p.action?.kind === 'roll') { rolled = true; aside = Math.max(aside, Math.abs(p.x - (tx * TILE + 8))); }
        }
        return { ms, rolled, aside };
      };
      const walked = through(false), rolledRun = through(true);
      expect(rolledRun.rolled, 'the roll started').toBe(true);
      expect(rolledRun.aside, `the roll itself moved aside at ${tx},${ty}`).toBeGreaterThan(3);
      expect(rolledRun.ms, 'past the blocker').toBeLessThan(4000);
      expect(rolledRun.ms).toBeLessThan(walked.ms);
      expect(p.dead).toBe(false);
    }
  }, 300_000);
  it('the archive wall still stops the player dead', () => {
    const { gs, r } = runAt(2112, 1280), g = blockGrid(r);
    // a wall cell with wall three tiles to either side and open ground below it
    let spot: [number, number] | null = null;
    for (let y = 40; y < WH - 40 && !spot; y++) for (let x = 40; x < WW - 40 && !spot; x++) {
      let ok = true; for (let dx = -3; dx <= 3 && ok; dx++) if (g[y * WW + x + dx] !== 1 || g[(y + 1) * WW + x + dx] !== 0 || g[(y + 2) * WW + x + dx] !== 0) ok = false;
      if (ok) spot = [x, y];
    }
    expect(spot).not.toBeNull(); const [tx, ty] = spot!; const p = r.player; p.x = tx * TILE + 8; p.y = (ty + 2) * TILE + 8;
    for (let t = 0; t < 3000; t += 50) tick(gs, { ...IDLE, up: true }, 50, now += 50);
    expect(p.x).toBe(tx * TILE + 8);                                  // not a pixel sideways
    expect(p.y).toBeGreaterThan((ty + 1) * TILE); expect(p.y).toBeLessThan((ty + 1) * TILE + 12);   // standing against the wall
  }, 300_000);
});
