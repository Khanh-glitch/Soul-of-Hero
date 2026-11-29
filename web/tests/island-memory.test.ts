// Island Memory: what the Adventurer learned about the island's creatures and places is written only by things
// that happened to them in the world, and it outlives the run wipe as knowledge and nothing else.
//
// Bible: U6 (understanding accumulates across runs, items and recipes do not), J20, K8 (profile history).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buildQaSandbox } from '../src/game/qa-sandbox';
import { TILE, type Creature, type GameState, type Profile, type RunState } from '../src/game/core';
import { endRun, killCreature, newProfile } from '../src/game/engine';
import { setActiveLayout } from '../src/game/world';
import { tick, hurtPlayer, type Input } from '../src/game/sim';
import { validate, serializeSnapshot } from '../src/game/persist';
import { CREATURES } from '../src/game/catalog';
import {
  SIGHT_PX, emptyMemory, memoryBook, noteKill, noteMet, noteStruck, noteTamed, placeMemory, rememberRun,
  subjectOfCause, subjectOfCreature, validIslandMemory, validRunLore, type IslandMemory,
} from '../src/game/island-memory';

const NOW = 1_800_000_000_000;
const idle: Input = { up: false, down: false, left: false, right: false, mx: 0, my: 0, attack: false, attackPressed: false, roll: false, cancel: false } as Input;

function sandbox(): { gs: GameState; r: RunState } {
  const q = buildQaSandbox('fresh', 'female', NOW);
  const gs = q.gs; const r = gs.run!;
  setActiveLayout(r.layoutId!);
  // The first tick streams the island's own creatures in around the player. Take it, then empty the ground so that
  // only the creatures a test places are there, and forget anything that first tick met.
  tick(gs, idle, 50, NOW + 50);
  r.creatures.length = 0;
  delete r.lore;
  r.receipts = r.receipts.filter(x => x.kind !== 'lore.note');
  return { gs, r };
}
function creature(r: RunState, type: string, dx: number, dy: number, id = `t:${type}:${r.creatures.length}`): Creature {
  const d = CREATURES[type];
  const m = { id, type, x: r.player.x + dx, y: r.player.y + dy, hp: d.hp, maxHp: d.hp, homeX: r.player.x + dx, homeY: r.player.y + dy,
    state: 'idle', t: 0, tx: r.player.x + dx, ty: r.player.y + dy, angle: 0, dir: 0, knows: null, path: null, pathT: 0, cd: 0, kbx: 0, kby: 0, flash: 0 } as unknown as Creature;
  r.creatures.push(m);
  return m;
}
/** Runs the world for a while with one rising clock. */
function run(gs: GameState, ms: number, from = NOW + 50): number {
  let now = from;
  for (let t = 0; t < ms; t += 50) { now += 50; tick(gs, idle, 50, now); }
  return now;
}
const notes = (r: RunState) => r.receipts.filter(x => x.kind === 'lore.note').map(x => x.detail);

describe('facts are written by what happened', () => {
  it('meeting: an entry appears once; later facts add to it', () => {
    const { r } = sandbox();
    expect(noteMet(r, 'c:wolf')).toBe(true);
    expect(noteMet(r, 'c:wolf')).toBe(false);
    expect(noteStruck(r, 'c:wolf')).toEqual(['attack']);
    expect(noteStruck(r, 'c:wolf')).toEqual([]);
    expect(noteKill(r, 'c:wolf', ['meat', 'fur'])).toEqual(['kill', 'drop']);
    expect(noteKill(r, 'c:wolf', ['meat'])).toEqual([]);
    expect(noteKill(r, 'c:wolf', ['wolf_fang'])).toEqual(['drop']);
    expect(r.lore!.subjects['c:wolf']).toEqual({ met: 1, struck: 2, kills: 3, drops: ['meat', 'fur', 'wolf_fang'] });
    expect(validRunLore(r.lore)).toBe(true);
  });
  it('a kill or a taming of something never met also records the meeting', () => {
    const { r } = sandbox();
    expect(noteKill(r, 'c:hare', [])).toEqual(['met', 'kill']);
    expect(noteTamed(r, 'c:boar')).toEqual(['met', 'tame']);
    expect(noteStruck(r, 'c:fox')).toEqual(['met', 'attack']);
  });
  it('an unknown creature, an unknown item and a malformed id record nothing', () => {
    const { r } = sandbox();
    expect(noteMet(r, 'c:dragon_of_nowhere')).toBe(false);
    expect(noteMet(r, 'wolf')).toBe(false);
    expect(noteKill(r, 'c:wolf', ['not_an_item', '../x'])).toEqual(['met', 'kill']);
    expect(r.lore!.subjects).toEqual({ 'c:wolf': { met: 1, kills: 1 } });
  });
  it('a damage cause names its creature; fire and hazards name none', () => {
    expect(subjectOfCause(CREATURES.wolf.name)).toBe('c:wolf');
    expect(subjectOfCause('Glacier Matron')).toBe('e:frost');
    for (const c of ['fire', 'lava', 'projectile', 'hazard', 'gave up']) expect(subjectOfCause(c)).toBeUndefined();
    expect(subjectOfCreature({ type: 'wolf' })).toBe('c:wolf');
    expect(subjectOfCreature({ type: 'elder', elder: { key: 'tide' } })).toBe('e:tide');
  });
});

describe('in the world', () => {
  it('a creature standing in clear sight is met, with one receipt; one far away is not', () => {
    const { gs, r } = sandbox();
    creature(r, 'deer', 3 * TILE, 0);
    creature(r, 'fox', SIGHT_PX + 6 * TILE, 0);
    run(gs, 1500);
    expect(Object.keys(r.lore?.subjects ?? {})).toEqual(['c:deer']);
    expect(notes(r)).toEqual(['c:deer:met']);
    expect(r.log.some(l => l.msg === `Island Memory: ${CREATURES.deer.name} recorded.`)).toBe(true);
    run(gs, 1500, NOW + 2000);                  // seeing it again adds nothing
    expect(notes(r)).toEqual(['c:deer:met']);
  });
  it('a dead body in sight is not a meeting', () => {
    const { gs, r } = sandbox();
    const m = creature(r, 'hare', 2 * TILE, 0); m.state = 'dead'; m.hp = 0; (m as any).deadAt = r.clock.simMs / 1000;
    run(gs, 1200);
    expect(r.creatures.some(c => c.id === m.id)).toBe(true);   // the body was there the whole time
    expect(r.lore).toBeUndefined();
  });
  it('seeing one die records the death and only what actually fell', () => {
    const { gs, r } = sandbox();
    const before = new Set(Object.keys(r.entities));
    const m = creature(r, 'boar', 2 * TILE, 0);
    killCreature(gs, m, NOW + 100);
    const fell = Object.values(r.entities).filter(e => !before.has(e.id) && e.kind === 'bag' || !before.has(e.id) && (e as any).c).map(e => r.custody[(e as any).c]?.slots[0]?.key).filter(Boolean) as string[];
    const e = r.lore!.subjects['c:boar'];
    expect(e.kills).toBe(1);
    expect(new Set(e.drops ?? [])).toEqual(new Set(fell));
    // every recorded drop is one the catalog can produce for a boar; a 100 % drop is always there
    for (const k of e.drops ?? []) expect(CREATURES.boar.drops.map(d => d[0])).toContain(k);
    expect(e.drops).toContain('meat');
    expect(notes(r)[0]).toBe('c:boar:met+kill+drop');
  });
  it('a death out of sight teaches nothing', () => {
    const { gs, r } = sandbox();
    const m = creature(r, 'boar', SIGHT_PX + 4 * TILE, 0);
    killCreature(gs, m, NOW + 100);
    expect(m.state).toBe('dead');
    expect(r.lore).toBeUndefined();
    expect(notes(r)).toEqual([]);
  });
  it('a blow that lands teaches the attack; a blow from fire teaches nothing', () => {
    const { gs, r } = sandbox();
    run(gs, 100);
    r.player.invuln = 0;
    expect(hurtPlayer(gs, 3, r.player.x + 10, r.player.y, 'fire', NOW + 200)).toBe(true);
    expect(r.lore).toBeUndefined();
    r.player.invuln = 0;
    expect(hurtPlayer(gs, 3, r.player.x + 10, r.player.y, CREATURES.wolf.name, NOW + 300)).toBe(true);
    expect(r.lore!.subjects['c:wolf']).toEqual({ met: 1, struck: 1 });
    // a dodged blow lands nothing and teaches nothing
    r.player.invuln = 500;
    expect(hurtPlayer(gs, 3, r.player.x + 10, r.player.y, CREATURES.fox.name, NOW + 400)).toBe(false);
    expect(r.lore!.subjects['c:fox']).toBeUndefined();
  });
});

describe('the book shows a fact only after its evidence', () => {
  const book = (lore: Record<string, any>) => memoryBook({ ...newProfile() }, { id: 'run-x', lore: { v: 1, subjects: lore } } as unknown as RunState).entries[0];
  it('met: name, habitat and whether it walks at night, nothing about fighting it', () => {
    const b = book({ 'c:fox': { met: 1 } });
    expect(b).toMatchObject({ name: CREATURES.fox.name, habitat: 'forest', night: true, kind: 'creature', fresh: true });
    expect([b.temper, b.style, b.tellMs, b.damage, b.hp, b.drops, b.foods]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
  });
  it('struck: temper, attack and wind-up, still not its toughness or its drops', () => {
    const b = book({ 'c:wolf': { met: 1, struck: 1 } });
    expect(b).toMatchObject({ temper: 'hostile', style: 'lunge', tellMs: CREATURES.wolf.tell, damage: CREATURES.wolf.dmg });
    expect([b.hp, b.drops]).toEqual([undefined, undefined]);
  });
  it('seen to die: toughness, and the drops that were seen, not the catalog list', () => {
    const b = book({ 'c:wolf': { met: 1, kills: 2, drops: ['fur'] } });
    expect(b.hp).toBe(CREATURES.wolf.hp);
    expect(b.drops!.map(d => d.key)).toEqual(['fur']);
    expect(CREATURES.wolf.drops.length).toBeGreaterThan(1);
  });
  it('tamed: the foods it takes', () => {
    expect(book({ 'c:boar': { met: 1 } }).foods).toBeUndefined();
    const b = book({ 'c:boar': { met: 1, tamed: 1 } });
    expect(b.foods!.length).toBeGreaterThan(0); expect(b.feedings).toBe(2);
  });
  it('an Elder: region and title on sight, its stone only after it fell', () => {
    const seen = book({ 'e:frost': { met: 1 } });
    expect(seen).toMatchObject({ kind: 'elder', name: 'Glacier Matron', habitat: 'Frostcrown Peaks' });
    expect([seen.stone, seen.hp, seen.temper]).toEqual([undefined, undefined, undefined]);
    expect(book({ 'e:frost': { met: 1, kills: 1 } }).stone!.key).toBe('stone_frost');
  });
});

describe('across the wipe', () => {
  const finished = (id: string, patch: Partial<RunState>): RunState => ({ id, qaUsed: false, poiSeen: [], intel: [], ...patch } as unknown as RunState);
  it('a finished run is folded in once', () => {
    const p: Profile = newProfile();
    const r = finished('run-1', { lore: { v: 1, subjects: { 'c:wolf': { met: 1, kills: 2, drops: ['fur'] } } }, poiSeen: ['po_archive', 'po_hook'], intel: ['gate:factory:power', 'loot:factory:fuel_can', 'gen:factory'] });
    expect(rememberRun(p, r)).toBe(true);
    expect(rememberRun(p, r)).toBe(false);
    expect(p.memory).toEqual({ v: 1, runs: ['run-1'], subjects: { 'c:wolf': { met: 1, kills: 2, drops: ['fur'] } }, places: { po_archive: 1, po_hook: 1 }, gates: ['gate:factory:power'] });
    expect(validIslandMemory(p.memory)).toBe(true);
  });
  it('container stock is not remembered: sources are renewed each run', () => {
    const p = newProfile();
    rememberRun(p, finished('run-1', { intel: ['loot:factory:fuel_can', 'loot:factory:bp_iron_pick', 'opened:factory'] }));
    expect(p.memory!.gates).toEqual([]);
    expect(JSON.stringify(p.memory)).not.toContain('fuel_can');
  });
  it('a second run adds its counts and its new drops', () => {
    const p = newProfile();
    rememberRun(p, finished('run-1', { lore: { v: 1, subjects: { 'c:wolf': { met: 1, kills: 2, drops: ['fur'] } } }, poiSeen: ['po_hook'] }));
    rememberRun(p, finished('run-2', { lore: { v: 1, subjects: { 'c:wolf': { met: 1, struck: 1, kills: 1, drops: ['meat', 'fur'] }, 'c:deer': { met: 1 } } }, poiSeen: ['po_hook'] }));
    expect(p.memory!.subjects).toEqual({ 'c:wolf': { met: 1, struck: 1, kills: 3, drops: ['fur', 'meat'] }, 'c:deer': { met: 1 } });
    expect(p.memory!.places).toEqual({ po_hook: 2 });
    expect(placeMemory(p, 'po_hook')).toEqual({ id: 'po_hook', visits: 2, gates: [] });
    expect(placeMemory(p, 'po_never')).toBeNull();
  });
  it('a QA run (hand-moved clock) leaves no memory', () => {
    const p = newProfile();
    expect(rememberRun(p, finished('run-qa', { qaUsed: true, lore: { v: 1, subjects: { 'c:wolf': { met: 1 } } } }))).toBe(false);
    expect(p.memory).toBeUndefined();
  });
  it('the book marks what this run found first, and does not count a finished run twice', () => {
    const p = newProfile();
    rememberRun(p, finished('run-1', { lore: { v: 1, subjects: { 'c:wolf': { met: 1, kills: 1, drops: ['fur'] } } } }));
    const live = finished('run-2', { lore: { v: 1, subjects: { 'c:wolf': { met: 1, kills: 1 }, 'c:deer': { met: 1 } } } });
    const b = memoryBook(p, live);
    // listed by name: Greyfang Wolf, then Meadow Deer
    expect(b.entries.map(e => [e.id, e.fresh, e.kills])).toEqual([['c:wolf', false, 2], ['c:deer', true, 0]]);
    expect([b.known, b.freshCount, b.runs]).toEqual([2, 1, 1]);
    rememberRun(p, live);
    expect(memoryBook(p, live).entries.find(e => e.id === 'c:wolf')!.kills).toBe(2);
    expect(memoryBook(p, null).known).toBe(2);
  });
  it('ending a real run keeps the memory and nothing else from the run', () => {
    const { gs, r } = sandbox();
    r.qaUsed = false;
    creature(r, 'deer', 3 * TILE, 0);
    const now = run(gs, 1200);
    const cash = gs.profile.securedCash, receiptsBefore = [...gs.profile.profileReceipts];
    const id = r.id, seen = [...r.poiSeen];
    expect(endRun(gs, 'abandoned', now + 10).ok).toBe(true);
    expect(gs.run).toBeNull();
    expect(gs.profile.memory!.runs).toEqual([id]);
    expect(gs.profile.memory!.subjects).toEqual({ 'c:deer': { met: 1 } });
    expect(Object.keys(gs.profile.memory!.places).sort()).toEqual([...seen].sort());
    expect(gs.profile.securedCash).toBe(cash);
    expect(gs.profile.profileReceipts).toEqual([...receiptsBefore, `end:${id}:abandoned`]);
    // and it survives the save file's own checks
    const back = validate(JSON.parse(JSON.parse(serializeSnapshot(gs)).payload));
    expect(back?.profile.memory).toEqual(gs.profile.memory);
  });
});

describe('a forged or broken record is refused', () => {
  const ok: IslandMemory = { v: 1, runs: ['a'], subjects: { 'c:wolf': { met: 1, kills: 1, drops: ['fur'] } }, places: { po_hook: 1 }, gates: ['gate:po_hook:keycard_vault'] };
  it('accepts a sound record and an empty one', () => {
    expect(validIslandMemory(ok)).toBe(true);
    expect(validIslandMemory(emptyMemory())).toBe(true);
    expect(validRunLore({ v: 1, subjects: {} })).toBe(true);
  });
  const bad: [string, unknown][] = [
    ['drops without a death', { ...ok, subjects: { 'c:wolf': { met: 1, drops: ['fur'] } } }],
    ['a zero count', { ...ok, subjects: { 'c:wolf': { met: 1, kills: 0 } } }],
    ['a count past the cap', { ...ok, subjects: { 'c:wolf': { met: 1, kills: 10_000 } } }],
    ['an entry without the meeting', { ...ok, subjects: { 'c:wolf': { kills: 1 } } }],
    ['an extra field on an entry', { ...ok, subjects: { 'c:wolf': { met: 1, coins: 5 } } }],
    ['an extra field on the record', { ...ok, cash: 5 }],
    ['a malformed subject id', { ...ok, subjects: { wolf: { met: 1 } } }],
    ['a repeated drop', { ...ok, subjects: { 'c:wolf': { met: 1, kills: 1, drops: ['fur', 'fur'] } } }],
    ['a repeated run id', { ...ok, runs: ['a', 'a'] }],
    ['a place with no visit', { ...ok, places: { po_hook: 0 } }],
    ['container stock in the gates', { ...ok, gates: ['loot:po_hook:fuel_can'] }],
    ['a wrong version', { ...ok, v: 2 }],
  ];
  for (const [name, v] of bad) it(`refuses ${name}`, () => expect(validIslandMemory(v)).toBe(false));
  it('a save carrying a forged memory or run record does not load', () => {
    const { gs, r } = sandbox();
    noteMet(r, 'c:wolf');
    const raw = () => JSON.parse(JSON.parse(serializeSnapshot(gs)).payload);
    expect(validate(raw())).not.toBeNull();
    const a = raw(); a.run.lore.subjects['c:wolf'].drops = ['fur'];
    expect(validate(a)).toBeNull();
    const b = raw(); b.profile.memory = { ...ok, cash: 5 };
    expect(validate(b)).toBeNull();
    const c = raw(); c.profile.memory = ok;
    expect(validate(c)).not.toBeNull();
  });
});

describe('knowledge only: no game rule reads the memory', () => {
  const SRC = join(__dirname, '..', 'src');
  const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f) ? [p] : []; });
  const all = files(SRC).map(p => ({ p: p.slice(SRC.length + 1).replace(/\\/g, '/'), s: readFileSync(p, 'utf8') }));
  it('only the engine writes it, only the save check validates it, only the interface reads it', () => {
    const importers = all.filter(f => /from '\.\.?\/(game\/)?island-memory'/.test(f.s)).map(f => f.p).sort();
    expect(importers).toEqual(['game/engine.ts', 'game/persist.ts', 'game/sim.ts', 'ui/ExpeditionMap.tsx', 'ui/IslandMemory.tsx', 'ui/Journey.tsx', 'ui/Title.tsx'].sort());
    // the two read models are used by interface files only
    for (const f of all) if (/\b(memoryBook|placeMemory)\b/.test(f.s) && f.p !== 'game/island-memory.ts') expect(f.p.startsWith('ui/')).toBe(true);
    // the engine and the simulation take only the writers
    for (const p of ['game/engine.ts', 'game/sim.ts']) {
      const line = all.find(f => f.p === p)!.s.split('\n').find(l => l.includes("from './island-memory'"))!;
      expect(line).not.toMatch(/memoryBook|placeMemory|validIslandMemory/);
    }
  });
  it('profile.memory is touched in the game code by the run end and the save check alone', () => {
    const touching = all.filter(f => f.p.startsWith('game/') && /\.memory\b/.test(f.s) && f.p !== 'game/island-memory.ts').map(f => f.p).sort();
    expect(touching).toEqual(['game/persist.ts']);
  });
});
