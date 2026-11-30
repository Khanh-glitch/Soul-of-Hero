import { afterEach, expect, it, vi } from 'vitest';
import { dispatch, markDirty, newGame } from '../src/game/engine';
import { settle } from '../src/game/sim';
import legacyPair from './fixtures/3b37ae9-legacy-pair.json';
import { ITEM_SET_VERSION, liveItemId, liveItemPer, liveRecipeId } from '../src/game/final-item-set';

// Loading a pre-policy save pins its compatible fallback without changing the raw fixture.
// B01-D: loading a pre-B01 save migrates the always-known recipe keys into run.knowledge.recipes (same visible behaviour as the old static path).
import { ALWAYS_KNOWN_RECIPES, EQ_SLOTS, starterKnowledge } from '../src/game/catalog';
import { RETIRED_RECIPES } from '../src/game/recipe-migration';
// PA1 WP3: the load-path grant is starterKnowledge(), which is the always-known list plus every
// packable-device formula (all base:true today, so the visible behaviour is unchanged) and it is
// routed through the family gate so an approved `enforce` would be honoured on legacy loads too.
const legacyKnew: string[] = legacyPair.later.run.knowledge.recipes;
const migratedRecipes = [...legacyKnew, ...starterKnowledge().filter(k => !legacyKnew.includes(k))]
  .filter(k => !RETIRED_RECIPES.includes(k));
// The migration contract this fixture exists to protect: a legacy save never loses a formula it
// already knew, and the only id the load path may take away is one the paper retired.
expect(migratedRecipes.filter(k => !legacyKnew.includes(k)).every(k => starterKnowledge().includes(k))).toBe(true);
expect(legacyKnew.filter(k => !migratedRecipes.includes(k)).every(k => RETIRED_RECIPES.includes(k))).toBe(true);
expect(migratedRecipes.length).toBeGreaterThanOrEqual(ALWAYS_KNOWN_RECIPES.length);
// Item set v2 (ARENA 1): the load path also exchanges LIVE-retired stacks for their successor, in place — same uid,
// same count, same slot. In this fixture that is exactly one stack (6 Wild Seeds in the mill crate → Sunroot Seed).
const liveCustody = (custody: Record<string, { kind?: string; slots: ({ key: string; qty: number; meta?: string } | null)[] }>) => {
  const out = structuredClone(custody); let swapped = 0;
  for (const c of Object.values(out)) for (const st of c.slots) if (st && liveItemId(st.key) !== st.key) { st.qty = Math.ceil(st.qty * liveItemPer(st.key)); st.key = liveItemId(st.key); swapped++; }
  // a blueprint that teaches a retired formula now teaches its successor (Brick -> Glass): counted as one more exchange
  for (const c of Object.values(out)) for (const st of c.slots) if (st?.key === 'blueprint' && st.meta && liveRecipeId(st.meta) !== st.meta) { st.meta = liveRecipeId(st.meta) ?? undefined; swapped++; }
  // armour v3: the equipment container grew from 3 to 5 slots (legs, feet)
  for (const c of Object.values(out)) if (c.kind === 'eq') while (c.slots.length < EQ_SLOTS.length) c.slots.push(null);
  return { out, swapped };
};
const laterLive = liveCustody(legacyPair.later.run.custody as never);
// Item set v3 retired 12 more ids (Scrap, Coal, Machine Parts, ...): this old save holds five such stacks, each exchanged
// in place at the roster ratio (count rounded up).
expect(laterLive.swapped).toBe(6);   // five stacks + one Brick blueprint
const laterWithPolicy = { ...legacyPair.later, run: { ...legacyPair.later.run, custody: laterLive.out, itemSetVersion: ITEM_SET_VERSION, buildKit: 2 /* stamped on load: the legacy base was checked for block walls */, migrated: { retiredRecipes: legacyKnew.filter(k => RETIRED_RECIPES.includes(k)).length, retiredItems: laterLive.swapped, retiredNoticeShown: true }, wreckEconomy: 'direct-v1', knowledge: { ...legacyPair.later.run.knowledge, recipes: migratedRecipes } } };

function fakeStorage() {
  const map = new Map<string, string>(); let failWrites = false, failReads = false;
  return { map, getItem: (k: string) => { if (failReads) throw Error('read failed'); return map.get(k) ?? null; }, setItem: (k: string, v: string) => { if (failWrites) throw Error('quota'); map.set(k, v); }, removeItem: (k: string) => map.delete(k), fail: (v: boolean) => { failWrites = v; }, failRead: (v: boolean) => { failReads = v; } };
}
function fakeIDB() {
  const state: { value: string | null; failWrite: boolean; failRead: boolean; failOpen: boolean } = { value: null, failWrite: false, failRead: false, failOpen: false };
  const database = { transaction: (_store: string, mode: string) => {
    const tx: any = { objectStore: () => ({
      get: () => { const rq: any = {}; queueMicrotask(() => { if (state.failRead) rq.onerror?.(); else { rq.result = state.value; rq.onsuccess?.(); } }); return rq; },
      put: (v: string) => { queueMicrotask(() => { if (state.failWrite) tx.onabort?.(); else { state.value = v; tx.oncomplete?.(); } }); },
      delete: () => { queueMicrotask(() => { state.value = null; tx.oncomplete?.(); }); },
    }) };
    return tx;
  } };
  const indexedDB = { open: () => { const rq: any = { result: database }; queueMicrotask(() => state.failOpen ? rq.onerror?.() : rq.onsuccess?.()); return rq; } };
  return { state, indexedDB };
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
it('selects latest local snapshot after an interrupted IDB write, quarantines corrupt bytes, and reports dual-write failure', async () => {
  const local = fakeStorage(), idb = fakeIDB(); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist');
  const gs = newGame(); markDirty(); expect(dispatch(gs, { id: 'start-storage', type: 'startRun', character: 'male', region: 0, seed: 123 }, 100000).ok).toBe(true);
  idb.state.value = p.serializeSnapshot(gs); gs.run!.player.hunger = 33; expect(p.saveSync(gs)).toBe(true);
  expect((await p.load()).gs!.run!.player.hunger).toBe(33);
  idb.state.value = '{not a snapshot';
  const recovered = await p.load(); expect(recovered.gs!.run!.player.hunger).toBe(33); expect(recovered.note).toContain('quarantined');
  expect([...local.map.entries()].some(([key, value]) => key.startsWith('soh.quarantine.') && value === '{not a snapshot')).toBe(true);
  local.fail(true); gs.run!.player.hunger = 22;
  expect(await p.save(gs)).toBe(true); // IDB succeeds when localStorage is full
  expect((await p.load()).gs!.run!.player.hunger).toBe(22);
  idb.state.failWrite = true; gs.run!.player.hunger = 11;
  expect(await p.save(gs)).toBe(false);
  expect((await p.load()).gs!.run!.player.hunger).toBe(22);
});
it('does not open a new game or overwrite copies when IDB cannot be read', async () => {
  const local = fakeStorage(), idb = fakeIDB(); idb.state.failRead = true;
  local.setItem('soh.state.v3', 'preserve me'); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist'); const result = await p.load();
  expect(result.gs).toBeNull(); expect(result.note).toContain('could not be read'); expect(local.getItem('soh.state.v3')).toBe('preserve me');
});

// These raw v3 fixtures were generated by the 3b37ae9 engine, including a paid
// research job with no reservation record and two saves around an ordinary tick.
it('continues an actual original save with its profile, inventory and queued job intact through autosave and catch-up', async () => {
  const local = fakeStorage(), idb = fakeIDB(); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  idb.state.value = JSON.stringify(legacyPair.earlier);
  const p = await import('../src/game/persist');
  const loaded = await p.load(); expect(loaded.gs).not.toBeNull();
  expect(loaded.gs!.profile).toEqual(legacyPair.earlier.profile); expect(loaded.gs!.profile.securedCash).toBe(17); expect(loaded.gs!.profile.history).toHaveLength(1);
  expect(loaded.gs!.run!.custody).toEqual(liveCustody(legacyPair.earlier.run!.custody as never).out);
  const research = Object.values(loaded.gs!.run!.entities).find(e => e.type === 'research')!;
  expect(research.station!.queue[0].reserved).toBeUndefined();
  expect(await p.save(loaded.gs!)).toBe(true);
  const continued = (await p.load()).gs!; expect(continued.run!.custody).toEqual(liveCustody(legacyPair.earlier.run!.custody as never).out);
  settle(continued, continued.run!.clock.lastSimAt + 60000);
  expect(continued.run!.clock.lastSimAt).toBe(legacyPair.earlier.run!.clock.lastSimAt + 60000);
  expect(await p.save(continued)).toBe(true); expect((await p.load()).gs!.run!.clock.lastSimAt).toBe(continued.run!.clock.lastSimAt);
});
it.each([true, false])('continues a real same-revision legacy pair, preserving the alternative (later is local: %s)', async laterIsLocal => {
  const local = fakeStorage(), idb = fakeIDB(); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const older = JSON.stringify(legacyPair.earlier), later = JSON.stringify(legacyPair.later);
  idb.state.value = laterIsLocal ? older : later; local.setItem('soh.state.v3', laterIsLocal ? later : older);
  const p = await import('../src/game/persist'); const result = await p.load();
  expect(result.gs).toEqual(laterWithPolicy); expect(result.note).toContain('older save copy was preserved');
  expect([...local.map.entries()].some(([key, value]) => key.startsWith('soh.quarantine.') && value === older)).toBe(true);
  expect(await p.save(result.gs!)).toBe(true);
  expect([...local.map.values()]).toContain(older);
});
it('uses readable local fallback if IDB read fails, without writing the unreadable store', async () => {
  const local = fakeStorage(), idb = fakeIDB(); idb.state.value = 'original IDB bytes'; idb.state.failRead = true;
  local.setItem('soh.state.v3', JSON.stringify(legacyPair.later)); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist'); const loaded = await p.load();
  expect(loaded.gs).toEqual(laterWithPolicy); expect(loaded.note).toContain('will not be overwritten');
  loaded.gs!.run!.player.hunger = 42; expect(await p.save(loaded.gs!)).toBe(true);
  await new Promise(resolve => setTimeout(resolve, 0)); expect(idb.state.value).toBe('original IDB bytes');
  expect((await p.load()).gs!.run!.player.hunger).toBe(42);
});
it('continues from local storage when IndexedDB cannot open, leaving its contents untouched', async () => {
  const local = fakeStorage(), idb = fakeIDB(); idb.state.value = 'unreadable IDB'; idb.state.failOpen = true;
  local.setItem('soh.state.v3', JSON.stringify(legacyPair.later)); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist'); const loaded = await p.load(); expect(loaded.gs).toEqual(laterWithPolicy);
  expect(await p.save(loaded.gs!)).toBe(true); expect(idb.state.value).toBe('unreadable IDB');
});
it('uses readable IDB if local storage cannot be read, without touching local storage', async () => {
  const local = fakeStorage(), idb = fakeIDB(); idb.state.value = JSON.stringify(legacyPair.later);
  local.setItem('soh.state.v3', 'original local bytes'); local.failRead(true); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist'); const loaded = await p.load(); expect(loaded.gs).toEqual(laterWithPolicy);
  loaded.gs!.run!.player.hunger = 43; expect(await p.save(loaded.gs!)).toBe(true); expect(local.map.get('soh.state.v3')).toBe('original local bytes');
  expect((await p.load()).gs!.run!.player.hunger).toBe(43);
});
it('leaves genuinely ambiguous same-time copies untouched and starts new only when both stores are empty', async () => {
  const local = fakeStorage(), idb = fakeIDB(); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist'); expect((await p.load()).gs!.run).toBeNull();
  const old = JSON.stringify(legacyPair.later); const other = JSON.parse(old); other.run.player.hunger -= 1;
  idb.state.value = old; local.setItem('soh.state.v3', JSON.stringify(other)); const result = await p.load();
  expect(result.gs).toBeNull(); expect(result.note).toContain('same sequence');
  expect(idb.state.value).toBe(old); expect(local.getItem('soh.state.v3')).toBe(JSON.stringify(other));
});
it('does not overwrite the alternate legacy copy when preservation fails', async () => {
  const local = fakeStorage(), idb = fakeIDB(); const older = JSON.stringify(legacyPair.earlier), later = JSON.stringify(legacyPair.later);
  idb.state.value = older; local.setItem('soh.state.v3', later); local.fail(true); vi.stubGlobal('localStorage', local); vi.stubGlobal('indexedDB', idb.indexedDB);
  const p = await import('../src/game/persist'); const result = await p.load(); expect(result.gs).toBeNull();
  expect(idb.state.value).toBe(older); expect(local.getItem('soh.state.v3')).toBe(later);
});
