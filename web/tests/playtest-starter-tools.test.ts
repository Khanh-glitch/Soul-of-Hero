// Play test 2026-11-29, Creator decision "full package" for the Stone Axe:
// no Rope in the recipe, mended by hand from the pack, bare hands can always gather wood and stone (slowly), 240 uses.
import { describe, it, expect } from 'vitest';
import { G1bRun, count } from './helpers/g1b-kit';
import { C, harvestHit, sourceAt } from '../src/game/engine';
import { ITEMS, RECIPES, SOURCES } from '../src/game/catalog';
import { WW, WH } from '../src/game/core';

describe('starter tools never strand the survivor', () => {
  it('the Stone Axe recipe asks for fiber, not Rope, and the axe lasts 240 uses', () => {
    expect(RECIPES.stone_axe.ins).toEqual([['wood', 3], ['stone', 3], ['fiber', 3]]);
    expect(RECIPES.stone_axe.station).toBeNull(); expect(RECIPES.stone_axe.base).toBe(true);
    expect(ITEMS.stone_axe.dur).toBe(240);
    expect(ITEMS.stone_axe.repair).toMatchObject({ hand: true, cost: [['stone', 1], ['wood', 1]] });
    expect(ITEMS.knife.repair).toMatchObject({ hand: true });
    for (const k of ['iron_axe', 'cleaver', 'machete']) expect(ITEMS[k]?.repair?.hand, `${k} still needs a bench`).toBeFalsy();
  });

  const k = new G1bRun(101); const r = k.r; k.step(50);
  const slotOf = (key: string) => C(r, 'inv').slots.findIndex(s => s?.key === key);

  it('a broken Stone Axe is mended from the pack with 1 Stone + 1 Wood and no station', () => {
    const i = slotOf('stone_axe'); expect(i).toBeGreaterThanOrEqual(0); const axe = C(r, 'inv').slots[i]!;
    axe.dur = 0;
    const short = k.act('repairByHand', { slot: i, uid: axe.uid }); expect(short.ok).toBe(false); expect(String(short.reason)).toMatch(/Missing repair materials/);
    k.give('stone', 2); k.give('wood', 2);
    const rc = k.act('repairByHand', { slot: i, uid: axe.uid }); expect(rc.ok, JSON.stringify(rc)).toBe(true);
    expect(axe.dur).toBe(240); expect(count(r, 'stone')).toBe(1); expect(count(r, 'wood')).toBe(1);
    expect(k.act('repairByHand', { slot: i, uid: axe.uid }).ok, 'a whole tool is not mended again').toBe(false);
    expect(count(r, 'stone')).toBe(1);
    expect(k.valid()).toBe(true);
  });

  it('a tool that needs a bench is refused, and a wrong uid is refused', () => {
    k.give('iron_axe', 1); const i = slotOf('iron_axe'); const s = C(r, 'inv').slots[i]!; s.dur = 10; k.give('iron_ingot', 1);
    expect(k.act('repairByHand', { slot: i, uid: s.uid }).ok).toBe(false); expect(s.dur).toBe(10);
    const a = slotOf('stone_axe'); C(r, 'inv').slots[a]!.dur = 5;
    expect(k.act('repairByHand', { slot: a, uid: 'nope' }).ok).toBe(false);
  });

  it('bare hands take wood from a tree and stone from a rock at a sixth of the axe\'s pace; ore still needs a tool', () => {
    const find = (mat: string) => { for (let y = 20; y < WH - 20; y++) for (let x = 20; x < WW - 20; x++) { const s = sourceAt(r, x, y, k.now); if (s && s.stock > 0 && s.def.mat === mat && !s.def.harvestBy) return [x, y, s.key] as [number, number, string]; } throw new Error('no ' + mat); };
    const fists = { plant: 1, wood: 0.5, stone: 0.5 };
    for (const mat of ['wood', 'stone'] as const) {
      const [x, y, key] = find(mat), def = SOURCES[key], per = def.hp / def.stock; let blows = 0, got = 0;
      while (!got && blows < 100) { const h = harvestHit(k.gs, x, y, fists, k.now, x * 16, y * 16); expect(h.result).toBe('yield'); got = h.got ?? 0; blows++; }
      expect(blows, `${key}: blows for the first unit`).toBe(Math.ceil(per / 0.5));
      expect(blows).toBe(Math.ceil(per / (ITEMS.stone_axe.power![mat] as number)) * 6);
    }
    const [ox, oy] = find('ore'); expect(harvestHit(k.gs, ox, oy, fists, k.now, ox * 16, oy * 16).result).toBe('nopower');
  });
});
