// Same goods share a slot in a community store (Creator decision 2026-11-21).
// Before: every delivery took an empty slot first, so a 12-slot store filled with single logs and
// fibres, and the next harvest stayed in the worker's pack (Hook, 2 of 6 seeds tried).
import { describe, it, expect } from 'vitest';
import { joinStoredStacks } from '../src/game/human-pantry';
import { ITEMS } from '../src/game/catalog';
import type { Container, Stack } from '../src/game/core';
import { naturalHookGarden } from './helpers/hook-garden-run';

const bin = (...slots: (Stack | null)[]): Container => ({ id: 'c', kind: 'store', slots });
const st = (uid: string, key: string, qty: number, more: Partial<Stack> = {}): Stack => ({ uid, key, qty, ...more });

describe('a delivered lot joins the stack of the same item', () => {
  it('pours a plain lot onto the stack already there and leaves the empty slot empty', () => {
    const c = bin(st('a', 'fiber', 1), null);
    expect(joinStoredStacks(c, st('b', 'fiber', 2), 2)).toBe(true);
    expect(c.slots).toEqual([st('a', 'fiber', 3), null]);
  });
  it('fills several stacks in order when one is not enough', () => {
    const max = ITEMS.fiber.max; const c = bin(st('a', 'fiber', max - 1), st('b', 'fiber', 1), null);
    expect(joinStoredStacks(c, st('x', 'fiber', 3), 3)).toBe(true);
    expect(c.slots.map(s => s?.qty ?? null)).toEqual([max, 3, null]);
  });
  it('changes nothing when the whole lot does not fit on the stacks there: a lot is never split', () => {
    const max = ITEMS.fiber.max; const c = bin(st('a', 'fiber', max - 1), null), before = JSON.stringify(c);
    expect(joinStoredStacks(c, st('x', 'fiber', 2), 2)).toBe(false); expect(JSON.stringify(c)).toBe(before);
    const none = bin(st('a', 'wood', 1), null); expect(joinStoredStacks(none, st('x', 'fiber', 1), 1)).toBe(false);
  });
  it('never mixes a lot that carries its own record or state, in either direction', () => {
    const claim = { jobId: 'j1', workerId: 'h1' };
    // a paid meal keeps its bill: it does not join, and nothing joins it
    const paid = bin(st('a', 'grilled_mushroom', 1), null);
    expect(joinStoredStacks(paid, st('m', 'grilled_mushroom', 1, { production: claim }), 1)).toBe(false);
    const host = bin(st('a', 'grilled_mushroom', 1, { production: claim }), null);
    expect(joinStoredStacks(host, st('m', 'grilled_mushroom', 1), 1)).toBe(false);
    // a flask has a charge, a tool has wear
    const flask = Object.keys(ITEMS).find(k => ITEMS[k].charge)!, tool = Object.keys(ITEMS).find(k => ITEMS[k].dur)!;
    expect(joinStoredStacks(bin(st('a', flask, 1, { charge: 3 })), st('b', flask, 1, { charge: 3 }), 1)).toBe(false);
    expect(joinStoredStacks(bin(st('a', tool, 1)), st('b', tool, 1), 1)).toBe(false);
    // something that does not stack at all
    const single = Object.keys(ITEMS).find(k => ITEMS[k].max === 1 && !ITEMS[k].dur && !ITEMS[k].charge);
    if (single) expect(joinStoredStacks(bin(st('a', single, 1)), st('b', single, 1), 1)).toBe(false);
  });
});

describe('Hook: the harvest reaches the store', () => {
  // The two seeds whose store was full at harvest time before this rule (the crop stayed in the pack for the whole run).
  for (const seed of [7609, 2]) it(`seed ${seed}: 3 crop and the seed back are delivered, and no plain item takes two slots`, () => {
    let slots: (Stack | null)[] = [];
    const run = naturalHookGarden(r => { slots = r.custody[r.humanWorld!.communities['com:po_hook'].storeContainers[0]].slots; }, seed);
    expect(run.output.map(row => [row.key, row.qty]).sort()).toEqual([['crop', 3], ['seed_sunroot', 1]]);
    const plain = slots.filter((s): s is Stack => !!s && Object.entries(s).every(([k, v]) => v === undefined || ['uid', 'key', 'qty'].includes(k)) && s.qty < ITEMS[s.key].max);
    const twice = [...new Set(plain.map(s => s.key))].filter(k => plain.filter(s => s.key === k).length > 1);
    expect(twice).toEqual([]);
  }, 600_000);
});
