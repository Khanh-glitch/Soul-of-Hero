// Play test 2026-11-29, Creator decision "vanish, then return at random":
// a looted world chest is gone (no empty box, no restock clock), and what returns to its spot is rolled again.
import { describe, it, expect } from 'vitest';
import { G1bRun, HOUR } from './helpers/g1b-kit';
import { C, blockGrid, stepG1b } from '../src/game/engine';
import { findInteract } from '../src/game/sim';
import { WW, TILE } from '../src/game/core';
import { G1B_CHESTS, G1B_SITES, G1B_SOURCE_SITES, G1B_SHUFFLE, g1bVariantAt, g1bVariantOf, g1bRefreshHours, g1bHidden, g1bRoll } from '../src/game/g1b';

describe('chest type is rolled per run and per cycle, inside the surveyed grade', () => {
  it('first layout: never vacant, always the surveyed grade, and not the same family everywhere', () => {
    let kept = 0, changed = 0;
    for (const s of G1B_SOURCE_SITES) {
      const v = g1bVariantAt('run-a', s.id, 0, true); expect(v, s.id).not.toBeNull();
      expect(G1B_CHESTS[v!].grade, s.id).toBe(G1B_CHESTS[s.variant].grade);
      if (v === s.variant) kept++; else changed++;
    }
    expect(changed).toBeGreaterThan(G1B_SOURCE_SITES.length * 0.3);   // 60 % roll another family (where the grade has one)
    expect(kept).toBeGreaterThan(G1B_SOURCE_SITES.length * 0.25);
  });
  it('two runs do not lay out the same chests, and one run always lays out the same ones', () => {
    const a = G1B_SOURCE_SITES.map(s => g1bVariantAt('run-a', s.id, 0, true)), b = G1B_SOURCE_SITES.map(s => g1bVariantAt('run-b', s.id, 0, true));
    expect(a).toEqual(G1B_SOURCE_SITES.map(s => g1bVariantAt('run-a', s.id, 0, true)));
    expect(a.filter((v, i) => v !== b[i]).length).toBeGreaterThan(G1B_SOURCE_SITES.length * 0.3);
  });
  it('later cycles: about a quarter of the returns are vacant; the rest keep the grade', () => {
    let vacant = 0, n = 0;
    for (const s of G1B_SOURCE_SITES) for (let c = 1; c <= 6; c++) { n++; const v = g1bVariantAt('run-a', s.id, c, true); if (v === null) vacant++; else expect(G1B_CHESTS[v].grade).toBe(G1B_CHESTS[s.variant].grade); }
    expect(vacant / n).toBeGreaterThan(G1B_SHUFFLE.vacantPct / 100 - 0.05); expect(vacant / n).toBeLessThan(G1B_SHUFFLE.vacantPct / 100 + 0.05);
  });
  it('a run from before this rule keeps the surveyed chest in every cycle', () => {
    for (const s of G1B_SOURCE_SITES.slice(0, 40)) for (let c = 0; c < 4; c++) expect(g1bVariantAt('old', s.id, c, false)).toBe(s.variant);
  });
  it('the roll pays from the pool of the type that stands there', () => {
    const s = G1B_SOURCE_SITES.find(v => g1bVariantAt('run-a', v.id, 0, true) !== v.variant)!; const v = g1bVariantAt('run-a', s.id, 0, true)!;
    const pool = new Set([...G1B_CHESTS[v].anchor, ...G1B_CHESTS[v].regular, ...G1B_CHESTS[v].bonus].map(r => r.item));
    const roll = g1bRoll('run-a', s.id, 0, () => 99, v); expect(roll.stacks.length).toBeGreaterThan(0);
    for (const st of roll.stacks) if (st.from !== 'core') expect(pool.has(st.key), `${st.key} from ${v}`).toBe(true);
  });
});

describe('a looted chest on the real island', () => {
  const k = new G1bRun(101); const r = k.r;
  // a ground-floor chest that can be stood beside
  const site = G1B_SOURCE_SITES.find(s => (s.level ?? 0) === 0 && s.zone === 'ROAD') ?? G1B_SOURCE_SITES.find(s => (s.level ?? 0) === 0)!;
  const cellOf = (e: { tx?: number; ty?: number }) => e.ty! * WW + e.tx!;

  it('a new run rolls its chests: the entity carries the type and its label', () => {
    expect(r.g1b!.shuffle).toBe(1);
    const e = k.ent(site.id); expect(e.g1b!.variant).toBe(g1bVariantAt(r.id, site.id, 0, true));
    expect(G1B_CHESTS[g1bVariantOf(e.g1b!)].grade).toBe(G1B_CHESTS[G1B_SITES[site.id].variant].grade);
  });

  it('opened and emptied: it is gone at once — not solid, not drawn as a target, no clock — and the save is valid', () => {
    k.standBy(site.gx, site.gy); const e = k.live(site.id);
    expect(blockGrid(r)[cellOf(e)]).not.toBe(0);
    expect(k.act('g1bOpen', { eid: e.id }).ok).toBe(true);
    const c = C(r, e.c!); expect(c.slots.some(Boolean)).toBe(true);
    for (let i = 0; i < c.slots.length; i++) c.slots[i] = null;          // the survivor takes everything
    k.step(50);
    expect(e.g1b!.state).toBe('empty'); expect(g1bHidden(e.g1b!)).toBe(true);
    expect(blockGrid(r)[cellOf(e)], 'its tile is free ground').toBe(0);
    const hit = findInteract(k.gs, k.now); expect(hit?.eid === e.id).toBe(false);
    expect(k.act('g1bOpen', { eid: e.id }).ok).toBe(false);
    expect(k.valid()).toBe(true);
  }, 300_000);

  it('it does not come back while the survivor is near, and comes back (or stays away) once they have left', () => {
    const e = k.live(site.id); const due = e.g1b!.refillAt!; expect(due - k.now).toBeLessThanOrEqual(g1bRefreshHours(site.id) * HOUR);
    k.now = due + 1000; stepG1b(r, k.now);
    expect(e.g1b!.state, 'the survivor is standing beside the spot').toBe('empty'); expect(e.g1b!.cycle).toBe(0);
    // walk a screen and a half away inside the same window
    const p = r.player; const far = 30 * TILE; p.x = e.x + (e.x > WW * TILE / 2 ? -far : far);
    k.now += 1000; stepG1b(r, k.now);
    expect(e.g1b!.cycle).toBe(1);
    const v = g1bVariantAt(r.id, site.id, 1, true);
    if (v === null) { expect(e.g1b!.state).toBe('empty'); expect(e.g1b!.refillAt).toBeGreaterThan(k.now); expect(blockGrid(r)[cellOf(e)]).toBe(0); }
    else { expect(e.g1b!.state).toBe('closed'); expect(e.g1b!.variant).toBe(v); expect(e.g1b!.refillAt).toBeUndefined(); expect(blockGrid(r)[cellOf(e)]).not.toBe(0); }
    expect(k.valid()).toBe(true);
  }, 300_000);

  it('over many returns one spot shows more than one kind of chest and is sometimes bare', () => {
    const seen = new Set<string>(); for (let c = 0; c < 40; c++) seen.add(String(g1bVariantAt(r.id, site.id, c, true)));
    expect(seen.has('null')).toBe(true); expect(seen.size).toBeGreaterThanOrEqual(3);
  });
});
