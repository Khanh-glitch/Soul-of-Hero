// Play test 2026-11-29: "animals walk backwards, look laggy, and follow me".
// Measured on the real island before the fix: a deer, hare or grouse with the survivor in view switched between running
// AT them and running away 17 to 19 times a second, and trailed whoever walked off. These are the rules that replaced it.
import { describe, it, expect } from 'vitest';
import { G1bRun } from './helpers/g1b-kit';
import { blockGrid, mkCreature } from '../src/game/engine';
import { CREATURES } from '../src/game/catalog';
import { TILE, WW, WH, type Creature } from '../src/game/core';
import { steadyDir } from '../src/game/sim';

const DV = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // engine Dir: 0 down, 1 left, 2 right, 3 up

describe('wildlife facing and flight', () => {
  const k = new G1bRun(101); const r = k.r; k.step(50); r.creatures = [];
  const g = blockGrid(r), p = r.player;
  // the widest open square near the start, so nothing but the animal's own mind decides where it goes
  let best: [number, number, number] = [0, 0, -1];
  const ptx = Math.floor(p.x / TILE), pty = Math.floor(p.y / TILE);
  for (let ty = Math.max(12, pty - 40); ty < Math.min(WH - 12, pty + 40); ty++) for (let tx = Math.max(12, ptx - 40); tx < Math.min(WW - 12, ptx + 40); tx++) {
    let n = 0; for (let s = 1; s <= 10; s++) { let ok = true; for (let dy = -s; dy <= s && ok; dy++) for (let dx = -s; dx <= s; dx++) if (g[(ty + dy) * WW + tx + dx] !== 0) { ok = false; break; } if (!ok) break; n = s; }
    if (n > best[2]) best = [tx, ty, n];
  }
  const cx = best[0] * TILE + 8, cy = best[1] * TILE + 8;
  const put = (type: string, dx: number, dy = 0): Creature => {
    r.creatures = []; r.traces = []; (r as any).worldStimuli = []; p.hp = 100;
    const m = mkCreature(r, type, cx, cy, CREATURES[type].hp); m.homeX = cx; m.homeY = cy; r.creatures.push(m);
    p.x = cx + dx; p.y = cy + dy; return m;
  };
  /** Run `ticks` steps of 50 ms; count facing changes, steps taken against the facing, and time spent hunting. */
  const watch = (m: Creature, ticks: number, input: (i: number) => any = () => ({})) => {
    let flips = 0, back = 0, moved = 0, hunting = 0, last = (m.dir ?? 0) & 3;
    for (let i = 0; i < ticks; i++) {
      const ox = m.x, oy = m.y; p.hp = 100; k.step(50, input(i));
      if (!r.creatures.includes(m) || m.state === 'dead') break;
      const d = (m.dir ?? 0) & 3; if (d !== last) { flips++; last = d; }
      const dx = m.x - ox, dy = m.y - oy, sp = Math.hypot(dx, dy);
      if (sp > 0.4) { moved++; if ((dx * DV[d][0] + dy * DV[d][1]) / sp < -0.3) back++; }
      if (m.state === 'chase' || m.state === 'track' || m.state === 'tell' || m.state === 'attack') hunting++;
    }
    return { flipsPerSec: flips / (ticks * 0.05), back, moved, hunting };
  };

  it('the open square was found', () => { expect(best[2]).toBeGreaterThanOrEqual(5); });

  for (const type of ['deer', 'hare', 'grouse']) {
    it(`${type}: with the survivor beside it, it leaves once and keeps its facing`, () => {
      const m = put(type, 64); const start = Math.hypot(m.x - p.x, m.y - p.y);
      const w = watch(m, 200);
      expect(w.hunting, 'a grazer never hunts').toBe(0);
      expect(w.flipsPerSec, 'facing changes a second (was 17 to 19)').toBeLessThan(3);
      expect(w.back, 'steps taken against its facing').toBe(0);
      expect(Math.hypot(m.x - p.x, m.y - p.y), 'it ends further away than it began').toBeGreaterThan(start);
    }, 300_000);
    it(`${type}: it does not come after a survivor who walks away`, () => {
      const m = put(type, 100);                       // in view, outside the 72 px that startles it
      let nearest = Infinity;
      for (let i = 0; i < 120; i++) { p.hp = 100; k.step(50, { right: i > 20 }); nearest = Math.min(nearest, Math.hypot(m.x - p.x, m.y - p.y)); expect(['chase', 'track']).not.toContain(m.state); }
      expect(nearest, 'never closer than it was, less its own grazing').toBeGreaterThan(40);
      expect(Math.hypot(m.x - cx, m.y - cy), 'still on its own ground').toBeLessThan(110);
    }, 300_000);
  }

  it('no animal or monster ever steps against the way it faces', () => {
    for (const type of ['boar', 'fox', 'wolf', 'crab', 'toad', 'orc_1', 'slime_1']) {
      const w = watch(put(type, 64), 160);
      expect(w.back, `${type} steps against its facing`).toBe(0);
      expect(w.flipsPerSec, `${type} facing changes a second`).toBeLessThan(3);
    }
  }, 300_000);

  it('facing is sticky near a diagonal and still turns when the heading really changes', () => {
    // heading 45 degrees (down-right): whichever facing it has, it keeps
    expect(steadyDir(2, Math.PI / 4)).toBe(2); expect(steadyDir(0, Math.PI / 4)).toBe(0);
    // wobbling a few degrees either side of the diagonal no longer flips the row
    let d = steadyDir(undefined, Math.PI / 4 + 0.05), flips = 0;
    for (let i = 0; i < 40; i++) { const n = steadyDir(d, Math.PI / 4 + (i % 2 ? 0.08 : -0.08)); if (n !== d) flips++; d = n; }
    expect(flips).toBe(0);
    // a real turn (heading straight down while facing right, or the opposite way) is followed at once
    expect(steadyDir(2, Math.PI / 2)).toBe(0); expect(steadyDir(2, Math.PI)).toBe(1); expect(steadyDir(3, Math.PI / 2)).toBe(0);
  });
});
