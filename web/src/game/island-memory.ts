// Island Memory: what the Adventurer has learned about Veyra by meeting it, kept across runs.
//
// Bible basis: U6 (money and understanding accumulate across runs; items and recipes do not), J20 (the run ends, the
// memory stays, the gear does not), K8 (the profile keeps history). The island is the same island every run, so what
// was learned about it stays true: where a creature lives, how it attacks, what it left behind, which gate asks for
// what. Nothing here is an item, a recipe, a score or a coin, and no game rule reads it. It only shows the player
// what they already found out, so that knowledge is not lost when the run is wiped.
//
// A fact is written only by something that happened to the player in the world:
//   met     a living creature stood in clear sight
//   struck  its attack landed on the player
//   kills   the player saw it die (with the items that actually fell that time)
//   tamed   the player tamed one
// Places and gate requirements are taken from the run's own records (poiSeen, intel) when the run ends.
// Stock seen in containers is not remembered: sources are renewed each run (K3).
import type { Profile, RunState } from './core';
import { CREATURES, ELDERS, ITEMS, lookupElderDef } from './catalog';
import { TAMING_SPECIES } from './husbandry';

export interface LoreEntry { met: 1; struck?: number; kills?: number; tamed?: number; drops?: string[] }
/** Run-local observations (RunState.lore). Additive: absent in old saves. */
export interface RunLore { v: 1; subjects: Record<string, LoreEntry> }
/** Cross-run memory (Profile.memory). Additive: absent in old profiles. */
export interface IslandMemory { v: 1; runs: string[]; subjects: Record<string, LoreEntry>; places: Record<string, number>; gates: string[] }

export const MAX_SUBJECTS = 64, MAX_DROPS = 24, MAX_COUNT = 9999, MAX_PLACES = 256, MAX_GATES = 256, MAX_RUNS = 40;
const SUBJECT_RE = /^[ce]:[a-z0-9_]{1,40}$/;
const ITEM_RE = /^[a-z0-9_]{1,48}$/;
const PLACE_RE = /^[A-Za-z0-9_-]{1,64}$/;
const GATE_RE = /^gate:[A-Za-z0-9_-]{1,64}:(power|keycard_[a-z0-9_]{1,24})$/;
/** How far the player can recognise a creature: a little inside the 640x360 view, so it was on screen. */
export const SIGHT_PX = 150;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown): boolean => v === undefined || (Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_COUNT);

function validEntry(e: unknown): e is LoreEntry {
  if (!isObj(e) || e.met !== 1 || !count(e.struck) || !count(e.kills) || !count(e.tamed)) return false;
  if (Object.keys(e).some(k => !['met', 'struck', 'kills', 'tamed', 'drops'].includes(k))) return false;
  if (e.drops === undefined) return true;
  const d = e.drops;
  // Something can only have been seen to fall from a creature that was seen to die.
  return Array.isArray(d) && d.length >= 1 && d.length <= MAX_DROPS && d.every(k => typeof k === 'string' && ITEM_RE.test(k)) && new Set(d).size === d.length && !!e.kills;
}
function validSubjects(s: unknown): s is Record<string, LoreEntry> {
  if (!isObj(s)) return false;
  const keys = Object.keys(s);
  return keys.length <= MAX_SUBJECTS && keys.every(k => SUBJECT_RE.test(k) && validEntry(s[k]));
}
export function validRunLore(v: unknown): v is RunLore {
  return isObj(v) && v.v === 1 && Object.keys(v).length === 2 && validSubjects(v.subjects);
}
export function validIslandMemory(v: unknown): v is IslandMemory {
  if (!isObj(v) || v.v !== 1 || Object.keys(v).length !== 5 || !validSubjects(v.subjects)) return false;
  const { runs, places, gates } = v;
  if (!Array.isArray(runs) || runs.length > MAX_RUNS || !runs.every(x => typeof x === 'string' && !!x && x.length <= 80) || new Set(runs).size !== runs.length) return false;
  if (!isObj(places) || Object.keys(places).length > MAX_PLACES) return false;
  if (!Object.entries(places).every(([k, n]) => PLACE_RE.test(k) && Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_COUNT)) return false;
  return Array.isArray(gates) && gates.length <= MAX_GATES && gates.every(g => typeof g === 'string' && GATE_RE.test(g)) && new Set(gates).size === gates.length;
}

export const emptyMemory = (): IslandMemory => ({ v: 1, runs: [], subjects: {}, places: {}, gates: [] });

// ---------------------------------------------------------------- subjects

export function subjectOfCreature(m: { type: string; elder?: { key: string } }): string {
  return m.elder ? `e:${m.elder.key}` : `c:${m.type}`;
}
let byName: Map<string, string> | null = null;
/** The subject a damage cause names. Creature attacks are booked under the creature's display name. */
export function subjectOfCause(cause: string): string | undefined {
  if (!byName) {
    byName = new Map();
    for (const [k, d] of Object.entries(CREATURES)) byName.set(d.name, `c:${k}`);
    for (const [k, d] of Object.entries(ELDERS)) byName.set(d.name, `e:${k}`);
  }
  return byName.get(cause);
}
function subjectExists(id: string): boolean {
  return id.startsWith('c:') ? !!CREATURES[id.slice(2)] : !!lookupElderDef(id.slice(2));
}

// ---------------------------------------------------------------- writing (run-local)

export type LoreFact = 'met' | 'attack' | 'kill' | 'drop' | 'tame';
function entry(r: RunState, id: string): { e: LoreEntry; fresh: boolean } | null {
  if (!SUBJECT_RE.test(id) || !subjectExists(id)) return null;
  const lore = (r.lore ??= { v: 1, subjects: {} });
  const had = lore.subjects[id];
  if (had) return { e: had, fresh: false };
  if (Object.keys(lore.subjects).length >= MAX_SUBJECTS) return null;
  return { e: (lore.subjects[id] = { met: 1 }), fresh: true };
}
const bump = (n: number | undefined): number => Math.min(MAX_COUNT, (n ?? 0) + 1);

/** A living creature stood in clear sight. Returns true only the first time this run. */
export function noteMet(r: RunState, id: string): boolean {
  return !!entry(r, id)?.fresh;
}
/** Its attack landed on the player. */
export function noteStruck(r: RunState, id: string): LoreFact[] {
  const x = entry(r, id); if (!x) return [];
  const first = !x.e.struck && !x.e.kills;
  x.e.struck = bump(x.e.struck);
  return [...(x.fresh ? ['met' as const] : []), ...(first ? ['attack' as const] : [])];
}
/** The player saw it die; `fell` holds the item keys that actually dropped this time. */
export function noteKill(r: RunState, id: string, fell: readonly string[]): LoreFact[] {
  const x = entry(r, id); if (!x) return [];
  const out: LoreFact[] = x.fresh ? ['met'] : [];
  if (!x.e.kills) out.push('kill');
  x.e.kills = bump(x.e.kills);
  let added = false;
  for (const k of fell) {
    if (!ITEM_RE.test(k) || !ITEMS[k]) continue;
    const list = (x.e.drops ??= []);
    if (list.includes(k) || list.length >= MAX_DROPS) continue;
    list.push(k); added = true;
  }
  if (added) out.push('drop');
  return out;
}
/** The player tamed one. */
export function noteTamed(r: RunState, id: string): LoreFact[] {
  const x = entry(r, id); if (!x) return [];
  const first = !x.e.tamed;
  x.e.tamed = bump(x.e.tamed);
  return [...(x.fresh ? ['met' as const] : []), ...(first ? ['tame' as const] : [])];
}

// ---------------------------------------------------------------- joining

function joinEntry(a: LoreEntry | undefined, b: LoreEntry): LoreEntry {
  const sum = (x?: number, y?: number) => (x || y ? Math.min(MAX_COUNT, (x ?? 0) + (y ?? 0)) : undefined);
  const out: LoreEntry = { met: 1 };
  const struck = sum(a?.struck, b.struck), kills = sum(a?.kills, b.kills), tamed = sum(a?.tamed, b.tamed);
  if (struck) out.struck = struck;
  if (kills) out.kills = kills;
  if (tamed) out.tamed = tamed;
  const drops = [...new Set([...(a?.drops ?? []), ...(b.drops ?? [])])].slice(0, MAX_DROPS);
  if (drops.length && kills) out.drops = drops;
  return out;
}
function joinSubjects(a: Record<string, LoreEntry>, b: Record<string, LoreEntry>): Record<string, LoreEntry> {
  const out: Record<string, LoreEntry> = {};
  for (const [k, e] of Object.entries(a)) out[k] = joinEntry(undefined, e);
  for (const [k, e] of Object.entries(b)) {
    if (!out[k] && Object.keys(out).length >= MAX_SUBJECTS) continue;
    out[k] = joinEntry(out[k], e);
  }
  return out;
}

/** Folds a finished run into the profile's memory, once per run id. A QA run (clock was moved by hand) teaches
 *  nothing that lasts. Returns whether the profile changed. */
export function rememberRun(profile: Profile, r: RunState): boolean {
  if (r.qaUsed) return false;
  const mem = validIslandMemory(profile.memory) ? profile.memory : emptyMemory();
  if (mem.runs.includes(r.id)) return false;
  const next: IslandMemory = {
    v: 1,
    runs: [...mem.runs, r.id].slice(-MAX_RUNS),
    subjects: joinSubjects(mem.subjects, validRunLore(r.lore) ? r.lore.subjects : {}),
    places: { ...mem.places },
    gates: [...mem.gates],
  };
  for (const id of new Set(r.poiSeen ?? [])) {
    if (!PLACE_RE.test(id)) continue;
    if (next.places[id] === undefined && Object.keys(next.places).length >= MAX_PLACES) continue;
    next.places[id] = Math.min(MAX_COUNT, (next.places[id] ?? 0) + 1);
  }
  for (const k of r.intel ?? []) {
    if (!GATE_RE.test(k) || next.gates.includes(k) || next.gates.length >= MAX_GATES) continue;
    next.gates.push(k);
  }
  profile.memory = next;
  return true;
}

// ---------------------------------------------------------------- reading

export type Temper = 'hostile' | 'calm';
export interface BookEntry {
  id: string; kind: 'creature' | 'boss' | 'elder'; name: string; sprite: string;
  /** learned for the first time in the current run */
  fresh: boolean;
  struck: number; kills: number; tamed: number;
  /** after meeting */
  habitat: string; night: boolean; title?: string;
  /** after fighting (struck or killed) */
  temper?: Temper; style?: string; tellMs?: number; damage?: number;
  /** after seeing one die */
  hp?: number; drops?: { key: string; name: string }[]; stone?: { key: string; name: string };
  /** after taming one */
  foods?: { key: string; name: string }[]; feedings?: number;
}
export interface PlaceMemory { id: string; visits: number; gates: { requirement: 'power' | 'keycard'; cardClass?: string }[] }
export interface MemoryBook { entries: BookEntry[]; known: number; freshCount: number; runs: number; places: number }

const itemRef = (key: string) => ({ key, name: ITEMS[key]?.name ?? key.replace(/_/g, ' ') });

function bookEntry(id: string, e: LoreEntry, fresh: boolean): BookEntry | null {
  const fought = !!(e.struck || e.kills), slain = !!e.kills;
  if (id.startsWith('e:')) {
    const key = id.slice(2), d = lookupElderDef(key); if (!d) return null;
    const out: BookEntry = { id, kind: 'elder', name: d.name, sprite: key, fresh, struck: e.struck ?? 0, kills: e.kills ?? 0, tamed: 0, habitat: d.region, night: false, title: d.title };
    if (fought) { out.temper = 'hostile'; out.damage = d.dmg; }
    if (slain) { out.hp = d.hpAwake; out.stone = itemRef(d.stone); }
    return out;
  }
  const key = id.slice(2), d = CREATURES[key]; if (!d) return null;
  const out: BookEntry = { id, kind: key.startsWith('boss_') ? 'boss' : 'creature', name: d.name, sprite: key, fresh, struck: e.struck ?? 0, kills: e.kills ?? 0, tamed: e.tamed ?? 0, habitat: d.biome, night: !!d.night };
  if (fought) { out.temper = d.aggro ? 'hostile' : 'calm'; out.style = d.style; out.tellMs = d.tell; out.damage = d.dmg; }
  if (slain) { out.hp = d.hp; out.drops = (e.drops ?? []).map(itemRef); }
  if (e.tamed) { const s = TAMING_SPECIES[key]; if (s) { out.foods = s.preferredFoods.map(itemRef); out.feedings = s.feedingsToTame; } }
  return out;
}

const ORDER = { creature: 0, boss: 1, elder: 2 } as const;
/** What the player knows now: the profile's memory joined with the current run's observations. */
export function memoryBook(profile: Profile, r?: RunState | null): MemoryBook {
  const mem = validIslandMemory(profile.memory) ? profile.memory : emptyMemory();
  const live = r && validRunLore(r.lore) && !mem.runs.includes(r.id) ? r.lore.subjects : {};
  const all = joinSubjects(mem.subjects, live);
  const entries: BookEntry[] = [];
  for (const [id, e] of Object.entries(all)) {
    const b = bookEntry(id, e, !mem.subjects[id]); if (b) entries.push(b);
  }
  entries.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.name.localeCompare(b.name));
  return { entries, known: entries.length, freshCount: entries.filter(e => e.fresh).length, runs: mem.runs.length, places: Object.keys(mem.places).length };
}

/** What earlier runs recorded about one place: how many runs reached it and what its gates asked for. */
export function placeMemory(profile: Profile, placeId: string): PlaceMemory | null {
  const mem = validIslandMemory(profile.memory) ? profile.memory : null; if (!mem) return null;
  const visits = mem.places[placeId] ?? 0;
  const gates: PlaceMemory['gates'] = [];
  for (const g of mem.gates) {
    if (!g.startsWith(`gate:${placeId}:`)) continue;
    const req = g.slice(`gate:${placeId}:`.length);
    gates.push(req === 'power' ? { requirement: 'power' } : { requirement: 'keycard', cardClass: req.slice('keycard_'.length) });
  }
  return visits || gates.length ? { id: placeId, visits, gates } : null;
}
