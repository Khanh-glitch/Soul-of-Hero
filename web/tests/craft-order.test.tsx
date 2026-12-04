/**
 * The order of the recipe tiles on the Survivor screen (play test 01/12/2026):
 *   - what the character has NOT unlocked yet stands last, under its own heading;
 *   - each part is ordered by tier, lowest first;
 *   - "unlocked" is about the stations the run holds (kind and level, wherever they stand), not about the pack
 *     and not about where the character stands, so tiles do not jump about as materials come and go.
 * The fixture is a real shelter (tests/helpers/shelter.ts); stations are placed with the game's own build command.
 */
// The icons are drawn on a canvas; in Node a canvas that draws nothing is enough for the markup.
const noopCtx: any = new Proxy(function () {}, { get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : noopCtx), apply: () => noopCtx, set: () => true });
(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => noopCtx, toDataURL: () => 'data:image/png;base64,' }) };
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { TILE, type GameState, type RunState } from '../src/game/core';
import { addItem, C } from '../src/game/engine';
import { ITEMS, RECIPES, STRUCTS, isRecipeKnown, requiredStationLevel } from '../src/game/catalog';
import { craftLock, craftReadiness, ownedStationLevels } from '../src/game/action-readiness';
import { craftSections, lockLine, orderCraft, shownTier } from '../src/ui/craft-order';
import { SurvivorScreen } from '../src/ui/SurvivorScreen';
import { translateVi } from '../src/game/i18n-vi';
import { shelter, shelterAct, SHELTER_T as T } from './helpers/shelter';

vi.setConfig({ testTimeout: 180000 });

const STATION_ORDER = [null, 'campfire', 'workbench', 'furnace', 'refinery', 'oil_pump'];
const known = (r: RunState) => Object.keys(RECIPES).filter(k => isRecipeKnown(r.knowledge.recipes, k));
const entries = (r: RunState, ids = known(r)) => { const owned = ownedStationLevels(r); return ids.map(id => ({ id, lock: craftLock(r, id, owned) })); };
const ids = (r: RunState) => orderCraft(entries(r)).map(e => e.id);
/** Place a station beside the shelter with the build command; returns the entity. */
function place(g: GameState, struct: string) {
  const r = g.run!;
  // The shelter is walled in; step outside it once (four tiles east of the bed), then build next to the character.
  if (!(r as any).__outside) { r.player.x += 4 * TILE; (r as any).__outside = true; }
  const px = Math.floor(r.player.x / TILE), py = Math.floor(r.player.y / TILE);
  const before = new Set(Object.keys(r.entities)); const why = new Set<string>();
  for (let d = 1; d <= 3; d++) for (let dy = -d; dy <= d; dy++) for (let dx = 0; dx <= d; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
    const res = shelterAct(g, 'build', { struct, tx: px + dx, ty: py + dy });
    if (res.ok) return Object.values(r.entities).find(e => !before.has(e.id) && e.type === struct)!;
    why.add((res as any).reason);
  }
  throw new Error(`no place for ${struct}: ${[...why].join(' | ')}`);
}
const api = (g: GameState, now = T): any => ({
  gs: g, now: () => now, act: () => ({ ok: true }), toast: () => {}, open: () => {}, panel: { kind: 'craft' }, sel: null, setSel: () => {},
  setBuild: () => {}, buildType: null, reclaim: false, setReclaim: () => {}, repairMode: false, setRepairMode: () => {}, setUpgradeMode: () => {}, sfx: () => {}, rerender: () => {},
});
/** Tiles and headings of the rendered recipe list, in document order. */
function listed(html: string) {
  const body = html.slice(html.indexOf('class="sv-tiles'), html.indexOf('class="sv-state-key'));
  return [...body.matchAll(/data-section="([^"]+)"|<button[^>]*data-recipe="([^"]+)"[^>]*>/g)]
    .map(m => m[1] ? { heading: m[1], recipe: undefined, locked: false } : { heading: undefined, recipe: m[2], locked: /data-locked=/.test(m[0]) });
}

describe('craft order: the rule itself', () => {
  it('orders every recipe of the catalog by tier, then station, then station level, then catalog order', () => {
    const all = Object.keys(RECIPES).map(id => ({ id, lock: null }));
    const out = orderCraft([...all].reverse()).map(e => e.id);
    expect(out).toHaveLength(all.length);
    const key = (id: string) => [RECIPES[id].tier, STATION_ORDER.indexOf(RECIPES[id].station), requiredStationLevel(RECIPES[id]), Object.keys(RECIPES).indexOf(id)];
    for (let i = 1; i < out.length; i++) {
      const a = key(out[i - 1]), b = key(out[i]); const d = a.findIndex((v, n) => v !== b[n]);
      expect(a[d], `${out[i - 1]} before ${out[i]}`).toBeLessThan(b[d]);
    }
    // every station a recipe can name has a place in the order
    for (const rc of Object.values(RECIPES)) expect(STATION_ORDER, String(rc.station)).toContain(rc.station);
    // the catalog has more than one tier, or the rule would order nothing
    expect(new Set(Object.values(RECIPES).map(rc => rc.tier)).size).toBeGreaterThanOrEqual(3);
  });

  it('puts every locked recipe after every unlocked one, whatever its tier, and orders the locked ones by tier too', () => {
    const low = Object.keys(RECIPES).filter(k => RECIPES[k].tier === 0).slice(0, 4), high = Object.keys(RECIPES).filter(k => RECIPES[k].tier >= 2).slice(0, 4);
    const mixed = [...low.map(id => ({ id, lock: 'station' as const })), ...high.map(id => ({ id, lock: null }))];
    const out = orderCraft(mixed);
    expect(out.slice(0, 4).every(e => !e.lock)).toBe(true);
    expect(out.slice(4).every(e => e.lock)).toBe(true);
    const sections = craftSections([...mixed, { id: Object.keys(RECIPES).find(k => RECIPES[k].tier === 1)!, lock: 'level' as const }]);
    const open = sections.filter(s => !s.locked), locked = sections.filter(s => s.locked);
    expect(sections.findIndex(s => s.locked)).toBe(open.length);   // one switch from unlocked to locked, never back
    for (const part of [open, locked]) for (let i = 1; i < part.length; i++) expect(part[i].tier).toBeGreaterThan(part[i - 1].tier);
    expect(locked.map(s => s.tier)).toEqual([1, 2]);
    // the player counts tiers from 1
    expect(shownTier(RECIPES[low[0]])).toBe(1);
  });

  it('does not change the list it is given', () => {
    const list = Object.keys(RECIPES).slice(0, 20).reverse().map(id => ({ id, lock: null }));
    const copy = list.map(e => e.id);
    orderCraft(list); craftSections(list);
    expect(list.map(e => e.id)).toEqual(copy);
  });
});

describe('craft order: what counts as unlocked', () => {
  it('on a new run only hand recipes are unlocked; each station that is built unlocks its recipes', () => {
    const { g, r } = shelter(611);
    expect(ownedStationLevels(r)).toEqual({});
    for (const id of known(r)) {
      const lock = craftLock(r, id);
      if (!RECIPES[id].station) expect(lock === null || lock === 'oil' || lock === 'source', id).toBe(true);
      else expect(lock, id).not.toBeNull();
    }
    const campfireRecipes = known(r).filter(k => RECIPES[k].station === 'campfire');
    expect(campfireRecipes.length).toBeGreaterThan(3);
    expect(campfireRecipes.map(k => craftLock(r, k))).toEqual(campfireRecipes.map(() => 'station'));

    place(g, 'campfire');
    expect(ownedStationLevels(r)).toEqual({ campfire: 1 });
    expect(campfireRecipes.map(k => craftLock(r, k))).toEqual(campfireRecipes.map(() => null));
    // … and they move in front of everything still locked, into their tier
    const order = orderCraft(entries(r));
    const firstLocked = order.findIndex(e => e.lock);
    for (const k of campfireRecipes) expect(order.findIndex(e => e.id === k), k).toBeLessThan(firstLocked);
  });

  it('a station level that is too low keeps the recipe locked until the station is upgraded', () => {
    const { g, r } = shelter(612);
    const bench = place(g, 'workbench');
    const l1 = known(r).filter(k => RECIPES[k].station === 'workbench' && requiredStationLevel(RECIPES[k]) === 1);
    const l2 = known(r).filter(k => RECIPES[k].station === 'workbench' && requiredStationLevel(RECIPES[k]) === 2);
    expect(l1.length).toBeGreaterThan(0); expect(l2.length).toBeGreaterThan(0);
    expect(l1.every(k => craftLock(r, k) === null)).toBe(true);
    expect(l2.every(k => craftLock(r, k) === 'level')).toBe(true);
    expect(lockLine('level', RECIPES[l2[0]])).toBe(`Upgrade a ${STRUCTS.workbench.name} to level 2 first`);
    bench.station!.level = 2;
    expect(l2.every(k => craftLock(r, k) === null)).toBe(true);
    const l3 = known(r).filter(k => requiredStationLevel(RECIPES[k]) === 3);
    expect(l3.length).toBeGreaterThan(0);
    expect(l3.every(k => craftLock(r, k) === 'level')).toBe(true);
  });

  it('is about owning the station, not standing beside it; a ruined or foreign station unlocks nothing', () => {
    const { g, r } = shelter(613);
    const fire = place(g, 'campfire');
    const recipe = known(r).find(k => RECIPES[k].station === 'campfire')!;
    const here = ids(r);
    // walk far away: the recipe cannot be worked there, but it is still unlocked and the order is the same
    r.player.x += 60 * TILE;
    expect(craftReadiness(r, recipe, T).station).toBeNull();
    expect(craftLock(r, recipe)).toBeNull();
    expect(ids(r)).toEqual(here);
    r.player.x -= 60 * TILE;
    const hp = fire.hp; fire.hp = 0;
    expect(craftLock(r, recipe)).toBe('station');
    fire.hp = hp; fire.owner = 'npc-settlement';
    expect(craftLock(r, recipe)).toBe('station');
    fire.owner = 'player';
    expect(craftLock(r, recipe)).toBeNull();
  });

  it('missing materials never move a tile: the order is the same with an empty pack and a full one', () => {
    const { g, r } = shelter(614);
    place(g, 'campfire');
    for (let i = 0; i < C(r, 'inv').slots.length; i++) C(r, 'inv').slots[i] = null;
    const empty = ids(r);
    const readyBefore = known(r).filter(k => craftReadiness(r, k, T).state === 'ready').length;
    for (const k of ['wood', 'stone', 'fiber', 'meat', 'berries', 'mushroom']) if (ITEMS[k]) addItem(r, 'inv', k, 20);
    const readyAfter = known(r).filter(k => craftReadiness(r, k, T).state === 'ready').length;
    expect(readyAfter).toBeGreaterThan(readyBefore);   // the pack did change what can be made …
    expect(ids(r)).toEqual(empty);                      // … and not one tile moved
  });

  it('names every missing input in crafting guidance instead of hiding all but the first', () => {
    const { r } = shelter(617);
    const campfire = known(r).find(k => RECIPES[k].alias === 'Campfire' || ITEMS[RECIPES[k].out]?.name === 'Campfire')!;
    C(r, 'inv').slots = Array(C(r, 'inv').slots.length).fill(null);
    addItem(r, 'inv', 'wood', 3);
    const readiness = craftReadiness(r, campfire, T);
    expect(readiness.next).toBe('Get 2 Wood · Get 3 Stone');
    expect(translateVi(readiness.next)).toBe('Kiếm 2 Wood · Kiếm 3 Stone');
  });
});

describe('craft order: on the Survivor screen', () => {
  it('draws unlocked tiers first, then one "Not unlocked yet" heading, then the locked tiers', () => {
    const { g, r } = shelter(615);
    place(g, 'campfire');
    const html = renderToString(<SurvivorScreen api={api(g)} initialView="work" />);
    const rows = listed(html);
    const tiles = rows.filter(x => x.recipe) as { recipe: string; locked: boolean }[];
    expect(tiles.map(t => t.recipe)).toEqual(ids(r));
    expect(tiles.length).toBe(known(r).length);
    const firstLocked = tiles.findIndex(t => t.locked);
    expect(firstLocked).toBeGreaterThan(0);
    expect(tiles.slice(firstLocked).every(t => t.locked)).toBe(true);
    expect(tiles.map(t => t.locked)).toEqual(tiles.map(t => craftLock(r, t.recipe) !== null));
    // tiers never go down inside a part
    for (const part of [tiles.slice(0, firstLocked), tiles.slice(firstLocked)])
      for (let i = 1; i < part.length; i++) expect(RECIPES[part[i].recipe].tier, part[i].recipe).toBeGreaterThanOrEqual(RECIPES[part[i - 1].recipe].tier);
    // headings: tier headings in order, exactly one lock heading, placed right before the first locked tile
    const headings = rows.filter(x => x.heading).map(x => x.heading);
    expect(headings.filter(h => h === 'locked')).toHaveLength(1);
    expect(headings[0]).toBe('open-1');
    const lockAt = rows.findIndex(x => x.heading === 'locked');
    expect(rows.slice(0, lockAt).some(x => x.locked)).toBe(false);
    expect(rows[lockAt + 1].heading).toMatch(/^locked-\d$/);
    expect(rows[lockAt + 2].locked).toBe(true);
    const lockedCount = tiles.length - firstLocked;
    expect(html).toContain(`Not unlocked yet · ${lockedCount}`);
    expect(html).toContain('>Tier 1<');
    // a locked tile says what unlocks it
    const bench = tiles.find(t => t.locked && RECIPES[t.recipe].station === 'workbench')!;
    expect(html).toMatch(new RegExp(`data-recipe="${bench.recipe}"[^>]*title="[^"]*Build a ${STRUCTS.workbench.name} first"`));
  });

  it('opens on something that can be made now when there is one, and names the lock of a locked recipe', () => {
    const { g, r } = shelter(616);
    const ready = ids(r).find(k => craftReadiness(r, k, T).state === 'ready');
    const html = renderToString(<SurvivorScreen api={api(g)} initialView="work" />);
    if (ready) expect(html).toMatch(new RegExp(`class="sv-tile on [^"]*"[^>]*data-recipe="${ready}"`));
    expect(html).not.toContain('data-testid="recipe-locked"');
    const lockedRecipe = ids(r).find(k => craftLock(r, k) === 'station')!;
    const focused = renderToString(<SurvivorScreen api={api(g)} focusRecipe={lockedRecipe} />);
    expect(focused).toContain('data-testid="recipe-locked"');
    expect(focused).toContain('× Not unlocked yet');
    expect(focused).toContain(lockLine('station', RECIPES[lockedRecipe]));
    expect(focused).toContain(`>Tier ${shownTier(RECIPES[lockedRecipe])}<`);
  });

  it('the "work now" filter and the search keep the same rule; stations and devices are not given tiers', () => {
    const source = readFileSync(new URL('../src/ui/SurvivorScreen.tsx', import.meta.url), 'utf8');
    // one ordering authority; the old "ready first" sort is gone
    expect(source).toContain('craftSections(listed)');
    expect(source).not.toContain('{ ready: 3, waiting: 2, blocked: 1 }');
    expect(source).toContain("isStructCat ? [{ key: 'structs'");
  });

  it('has a Vietnamese line for every new sentence', () => {
    const lines = ['Tier 1', 'Tier 4', 'Not unlocked yet', '× Not unlocked yet', 'No oil site in this world', 'An ingredient has no source on this island',
      ...['campfire', 'workbench', 'furnace', 'refinery', 'oil_pump'].flatMap(st => { const rc = Object.values(RECIPES).find(x => x.station === st)!; return [lockLine('station', rc), lockLine('level', { ...rc, stationLevel: 2 })]; })];
    for (const line of lines) expect(translateVi(line), line).toBeTruthy();
    expect(translateVi('Tier 2')).toBe('Bậc 2');
    expect(translateVi('Not unlocked yet')).toBe('Chưa mở khóa');
    expect(lockLine('station', Object.values(RECIPES).find(x => x.station === 'oil_pump')!)).toBe(`Build an ${STRUCTS.oil_pump.name} first`);
  });
});
