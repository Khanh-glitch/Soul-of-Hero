// Soul of Hero — core types, constants, seeded RNG. Pure TS, no DOM.
import balanceJson from './balance.v1.json';
export const BAL = balanceJson as any;

export const TILE = 16;
export const WW = 200; // world width in tiles
export const WH = 200;
export const VIEW_W = 640;
export const VIEW_H = 360;
export const WORLD_SEED = 0x50f1; // LOCKED_CANON: stable geography across runs
export const SAVE_VERSION = 3;
export const HOUR = 3600_000;

// Committed physical combat effects are run-local and resume after an offline gap.
/** `from` is the ORIGIN AUTHORITY of a projectile: the player's weapon, a creature, or a living
 *  survivor's bow. A human arrow is identified by `owner` (the shooter's actorId) so no arrow can
 *  be attributed to a body that did not fire it. */
export interface Proj { x: number; y: number; vx: number; vy: number; life: number; dmg: number; from: 'player' | 'enemy' | 'human'; kind: string; r: number; delay?: number; homing?: number; owner?: string;
  /** A survivor's declared victim: a human actorId, 'player', or a creature id. A shot that misses is a miss. */
  victim?: string; coreUid?: string; floor?:number; summonTornadoNext?:number }
export interface Haz { floor?:number; kind: 'circle' | 'line' | 'ring' | 'wave' | 'sweep' | 'pool'; x: number; y: number; r?: number; angle?: number; len?: number; w?: number; t: number; tell: number; dur: number; dmg: number; style: string; effect?: string; hit?: boolean; tickAcc?: number; a0?: number; a1?: number; done?: boolean; owner?: string; coreUid?:string; victim?:string; elder?: string; expiresSimMs?:number }

// ---------- Seeded RNG ----------
export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash2(x: number, y: number, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Stateful RNG stored inside GameState so simulation stays deterministic across saves. */
export function rngNext(st: { rng: number }) {
  st.rng = (st.rng + 0x6d2b79f5) >>> 0;
  let t = st.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------- Terrain ----------
export const enum T {
  DEEP = 0, SHALLOW, SAND, GRASS, MEADOW, FOREST, MARSH, HILL, CLIFF, SNOW, ASH, TOXIC, ROAD, BRIDGE, FLOOR, PWALL, LAVA, BURNT, ICE, RIVER,
}
export const TERRAIN_NAME = ['deep', 'shallow', 'sand', 'grass', 'meadow', 'forest', 'marsh', 'hill', 'cliff', 'snow', 'ash', 'toxic', 'road', 'bridge', 'floor', 'wall', 'lava', 'burnt', 'ice', 'shallow'];

// ---------- Items & custody ----------
export interface CoreReserve { basic: number; refined: number; signature: number }
/** Creator Core V2 (G1B): `lvl` 1-3 lives on the physical instance, `cd` holds the three per-UID ready-at timestamps,
 *  `upg` is a running same-UID upgrade. `reserves` exists only in pre-V2 saves and is converted on load into `owed`: the exact items that energy was
 *  loaded from, handed back to the Core's own container as soon as there is room. A cast never draws on it. */
export interface Stack { production?: { jobId: string; workerId: string; recipe?:string; inputs?:{uid:string;key:string;qty:number;containerId:string}[]; stationId?:string }; uid: string; key: string; qty: number; dur?: number; charge?: number; meta?: string; upgrade?: 'freight'; reserves?: CoreReserve; owed?: Record<string, number>; lvl?: 1 | 2 | 3; cd?: { basic?: number; refined?: number; signature?: number }; upg?: { to: 2 | 3; readyAt: number };
  /** Creator Core only: this Core came out of a station job the survivor ran in this run. A Core from a chest, a body or a trade never carries it. */
  made?: true }
export interface Container { id: string; kind: string; slots: (Stack | null)[]; origin?: { authority: 'REGIONAL_HUMAN_ECONOMY'; sourceId: string } }

export type Dir = 0 | 1 | 2 | 3; // down, left, right, up

export interface Player {
  /** The bag the engine formed at the latest death (null: nothing was carried) and what killed. */
  deathBag?: { id: string | null; cause: string };
  x: number; y: number; vx: number; vy: number; dir: Dir; aim: number;
  hp: number; stamina: number; hunger: number; thirst: number; warmth: number; rad: number;
  active: number; // quickbar index 0..7
  action: null | { kind: 'swing' | 'cast' | 'roll' | 'hurt'; t: number; dur: number; contact?: number; done?: boolean; angle: number; slot?: number; coreUid?: string; mode?: 'basic' | 'refined' | 'signature'; targetX?: number; targetY?: number; viewX?: number; viewY?: number };
  invuln: number; iceUntil?: number; channelUntil?:number; primordialSlowMul?: number; primordialSlowUntil?: number; dead: boolean; deadT: number; pulling: string | null; vehicle?: string;
  skills: Record<string, number>; // xp
  stepAcc: number; lastTraceX: number; lastTraceY: number;
  regionName: string; sheltered: boolean;
}

export interface AmbientWoundStub {
  type: string;
  gx: number;
  gy: number;
  floor: number;
  hp: number;
  maxHp: number;
  leashPx?: number;
}

export interface Creature {
  id: string; type: string; x: number; y: number; hp: number; maxHp: number;
  homeX: number; homeY: number; state: 'idle' | 'wander' | 'chase' | 'track' | 'tell' | 'attack' | 'recover' | 'flee' | 'sleep' | 'dead';
  t: number; tx: number; ty: number; angle: number; dir: Dir;
  /** knowledge is limited to what it physically sensed */
  knows: null | { kind: 'sight' | 'trace' | 'stimulus'; x: number; y: number; at: number; traceId?: string; chainId?: string; sourceId?: string; eventIndex?: number; expiresAt?: number; goalX?: number; goalY?: number };
  /** Last completed/lost chain, preventing repeated reacquisition of the same marks. */
  traceIgnore?: string;
  /** Most recently sensed world event, so arrival/reload cannot retrigger it. */
  stimulusIgnore?: string;
  stimulusRouteAt?: number;
  /** Last justified physical checkpoint after offline activity was deferred. */
  offlineUnresolvedAt?: number;
  path: number[] | null; pathT: number; cd: number; kbx: number; kby: number; flash: number;
  animTime?: number; animClip?: 'idle' | 'walk' | 'run' | 'attack' | 'attack2' | 'hurt' | 'death';
  hurtUntil?: number; deadAt?: number; leashPx?: number; floor?: -1 | 0 | 1 | 2; ephemeral?: boolean;
  sideBoss?: { key: string; phase: number; moveIdx: number; leashPx: number };
  husbandry?: {
    tamed: boolean; following: boolean; penned?: boolean;
    stage: 'juvenile' | 'adult'; hunger: number; hydration: number;
    growth: number; breedProgress: number; produceProgress: number; sex?: 'f' | 'm';
  };
  elder?: { key: string; awake: boolean; phase: number; pattern: number; special: number; shield?: number; submerged?: boolean };
  patternKey?: string; atk?: any; slow?: number; signatureBurnNext?: number; tornadoNext?: number; frozenUntil?: number; rootedUntil?:number; rootHitNext?:number; beamHitNext?:number;
}

export interface Entity {
  /** Global floor provenance for persistent objects; legacy ground objects omit it. */
  floor?: number;
  /** B04: provenance of an emergency motorbike cargo bag (optional; absent on all older saves and other bags). */
  vehicleSource?: { vehicleId: string; vehicleUid: string };
  /** B05-R freight: a paid-once vendor parcel (kind 'bag'). purchaseId binds it to one paid intent; item is the sold good. */
  parcel?: { purchaseId: string; item: string };
  id: string; kind: 'drop' | 'struct' | 'bag' | 'cart' | 'vehicle' | 'loot' | 'cash' | 'vendor' | 'evac' | 'door' | 'gen' | 'recycler' | 'airdrop';
  x: number; y: number; // px for drops/carts, tile*16+8 for structures
  tx?: number; ty?: number; type?: string; hp?: number; maxHp?: number;
  /** Edge piece (thin wall, window, door, fence, gate): stands on the north or the west border of tile (tx, ty). See edges.ts. */
  edge?: 'n' | 'w';
  /** A door installed into a paid wooden frame retains frame material ancestry.
   * Refund uses both paid contributions; not an inventory door-frame item. */
  framePaid?: true;
  c?: string; // container id
  open?: boolean; locked?: string; poi?: string; label?: string; stock?: Record<string, number>;
  station?: { queue: Job[]; burn: number; fuelC: string; outC: string; level?: 1 | 2 | 3; upgrade?: 'kiln_lining'; stateCode?: string };
  garden?: { crop: string | null; growth: number; water: number; coldFrame?: boolean; sowing?: {id:string;inputs:NonNullable<Job['inputProvenance']>} };
  farm?: { enabled: boolean; crop: 'crop' | 'herb' | 'berry'; energy: number; gardenId?: string; barrelId?: string; chestId?: string; lastCode?: string };
  irSensor?: { version: 'ir-v1'; enabled: boolean };
  /** Item set v3: a placed ladder covers `len` cliff tiles from its own tile in direction `dir`. */
  ladder?: { dir: [number, number]; len: number };
  /** Item set v3: the door type a Powered Door module was fitted into (reclaim hands that door back). */
  poweredHost?: string;
  bearTrap?: { version: 'trap-v1'; state: 'unarmed' | 'armed' | 'spent' | 'worn'; uses: number; snapAt?: number };
  workLight?: {generatorId:string;cableId:string};
  basePower?: { workLightId?:string; enabled: boolean; energy: number; capacity?: 2; priority?: 'defense' | 'production'; network?: 'wire-v1' };
  wireSwitch?: {version:'wire-v1'; on:boolean};
  electricDoor?: {version:'wire-v1'; interior:[number,number]; releaseUntil?:number};
  cabinet?: { credit: Record<string, number>; legacy: boolean };
  maintenance?: { enabled: boolean; chestId?: string }; // opt-in claim reserve
  industrial?: { enabled: boolean; generatorId?: string }; // optional paid workbench module
  turret?: { enabled: boolean; generatorId?: string; cooldown: number; angle: number; tracking?: boolean };
  water?: number; minted?: boolean; claim?: string; vx?: number; vy?: number; born?: number; owner?: string;
  power?: number; fire?: number;
  /** The original deployable instance, retained until reclaim or destruction. */
  deployed?: Stack;
  /** G1B: a creator-approved world chest, access-card case or circuit generator (kind 'loot'; never an authored Shipping cache). */
  g1b?: { sid: string; kind: 'chest' | 'card' | 'gen'; state: 'closed' | 'opened' | 'empty'; cycle: number; /** chest type rolled for this cycle (shuffled runs; absent = the surveyed type) */ variant?: string; refillAt?: number; roll?: { rev: string; seed: number; at: number }; poweredUntil?: number };
  /** G1B: put down on purpose by the player; never magnet-collected, picked up with F. */
  manual?: boolean;
  vehicle?: { fuel:number; angle:number; odometer:number; geometry:'vehicle-geometry-v1'; lube?: number };
  /** Deterministic local identity marker for station types that must not be relabeled (refinery-v1). */
  identity?: 'refinery-v1';
  airdrop?: { index:number; phase:'signal'|'descending'|'locked'|'open'|'partial'; signalAt:number; descentAt:number; landAt:number; unlockAt:number; expiresAt:number };
  poiPower?: {version:'poi-access-v1'; fueledAt:number; expiresAt:number; budgetMs:number; runAt:number; runMs:number; pausedMs?:number};
  poiDoor?: {version:'poi-access-v1'; closeAt:number; scans:number; lastCardUid?:string};
  /** Legacy jobs with unknowable paid inputs, preserved after station destruction. */
  legacyJobs?: { stationType: string; queue: Job[] };
}
/** Undefined reserved means an older save whose paid inputs cannot be reconstructed safely. */
/** PA1 R1: `rv` pins the catalog revision the job was paid under, so a later recipe
 *  cutover can neither reject the save nor change what the job pays out. Absent = a save
 *  from before stamping; the migration ledger resolves those to revision 1. */
export interface Job { inputProvenance?:{uid:string;key:string;qty:number;containerId:string}[]; workerId?: string; id: string; recipe: string; left: number; total: number; reserved?: Stack[]; rv?: number }

export interface WorldStimulus { version:'world-stimulus-v1'; id:string; sourceId:string; eventIndex:number; kind:'airdrop-landing'|'combat-sound'; modality:'sound'; eligibility:'audible-landing-v1'|'audible-ranged-v1'|'audible-melee-v1'; x:number; y:number; at:number; expiresAt:number; range:number; strength:number }

export interface Trace { x: number; y: number; t: number; life: number; a: number; s: number; id?: string; chainId?: string; prevId?: string }
/** Run-local movement continuity; absent in legacy saves. */
export interface TraceWalk { x: number; y: number; at: number; distance: number; lastId?: string; chainId?: string }

export interface Receipt { id: string; seq: number; at: number; kind: string; detail: string }

export interface DailyRerollRecord {
  from: string;
  to: string;
  at: number;
  seq: number;
  intentId: string;
}

export interface DailyCapabilityDates {
  learnedKeys: string[];
  recipe1Date?: string;
  recipe2Date?: string;
  anyStructDate?: string;
  bedDate?: string;
  stationDate?: string;
  researchDate?: string;
}

export interface DailyLedgerObjective {
  id: string;
  progress: number;
  done: boolean;
  doneAt?: number;
  seen: string[];
}

export interface DailyLedgerDay {
  date: string;
  baseIds: string[];
  reroll?: DailyRerollRecord;
  objectives: DailyLedgerObjective[];
  points: number;
  milestones: string[];
}

export interface DailyLedger {
  v: 1;
  seed: number;
  lastSeq: number;
  capabilities: DailyCapabilityDates;
  days: Record<string, DailyLedgerDay>;
}

/** Run-authoritative Survivor Handbook ledger (Journey · Fieldcraft chapters).
 * Progress is folded from committed receipts at commit time (so the 250-entry receipt ring cannot lose it)
 * and steps count in ANY order. `claimed` holds the chapter ids whose one-time supply bundle was issued
 * in this run. Absent on older saves; rebuilt from surviving receipts on first use. */
export interface HandbookLedger {
  v: 1;
  lastSeq: number;
  /** `<chapter>.<step>` -> progress (capped at the step target). */
  steps: Record<string, number>;
  /** `<chapter>.<step>` ids that reached their target. */
  done: string[];
  /** chapter ids whose reward bundle has been issued in this run. */
  claimed: string[];
}

export interface RunRecord {
  runId: string; character: string; startedAt: number; endedAt: number; ending: 'evacuated' | 'abandoned' | 'expired';
  score: number; stones: number; deposited: number; achievements: string[]; qa: boolean; verified: 'LOCAL/UNVERIFIED';
}
export interface Profile {
  humanRunHistory?: {runId:string; ending:RunRecord['ending']; schema:string; outcomes:import('./humanworld').HumanOutcomeSummary}[];
  securedCash: number; achievements: Record<string, { at: number; score: number; runId: string }>;
  /** Additive: what earlier runs learned about the island (U6/J20). No item, recipe, score or coin. See island-memory.ts. */
  memory?: import('./island-memory').IslandMemory;
  history: RunRecord[]; settings: { volume: number; muted: boolean }; profileReceipts: string[];
}
/** Physically supplied bed rest (SOH_PROVISIONAL). Reserve stacks are real custody, not copies. */
export interface RestState { version: 'rest-v1'; bedId: string; chestId: string; reserveId: string; startedAt: number; targetAt: number; eatenHunger: number; drunkThirst: number; }
export interface RunState {
  rest?: RestState;
  id: string; seed: number; character: 'male' | 'female'; startedAt: number; qaOffset: number; qaUsed: boolean;
  /** Added additively; absent legacy saves are interpreted as the canonical shipping layout. */
  layoutId?: string;
  /** Run-pinned additive source overlay; absent legacy runs keep v1 placements. */
  sourceLayoutVersion?: 2 | 3;
  /** Source map identity is mandatory for v3; older runs retain their own layout. */
  sourceMap?: { id: string; revision: number; seed: number; /** 3 = legacy placement (scrap/wreck); 4 = G1A Veyra placement (three industrial salvage sources + POI slots); 5 = 4 with denser roadside salvage (play test 29/11/2026). */ rules: 3 | 4 | 5; digest: string; mapDigest?: string; veyra?: import('./veyra/projection').VeyraViewIdentity };
  /** Additive, pinned when a run is created or first resumed/saved. */
  airdrops?: {version:'airdrop-v1'; mapDigest:string; seed:number; runId:string; startedAt:number; nextIndex:number};
  wreckEconomy?: 'direct-v1' | 'recycler-v1';
  spawnChoice?: { x:number; y:number; contract:'seeded-geographic-v1' };
  /** Veyra U=0.5 multi-storey & seamless window continuity ledgers (additive, absent on non-Veyra runs). */
  veyraFloor?: -1 | 0 | 1 | 2;
  veyraFloorState?: Record<number, { sources: Record<number, any>; doors: Record<string, boolean>; depletedLootSites?: number[]; lootRespawnAt?: Record<number, number> }>;
  veyraGlobalFloorState?: Record<number, { sources: Record<number, RunState['sources'][number]>; doors: Record<number, boolean> }>;
  veyraGlobalSources?: Record<number, RunState['sources'][number]>;
  veyraGlobalTerrain?: Record<number, RunState['terrain'][number] & { by?: string }>;
  veyraGlobalDoors?: Record<number, boolean>;
  veyraGlobalDiscovered?: Record<string, number>;
  veyraGlobalDepletedLoot?: Record<string, number>;
  veyraOffscreenEntities?: Record<string, Entity>;
  veyraOffscreenCreatures?: Record<string, Creature>;
  /** Compact bounded wound stubs (`<= 512`) for injured ambient creatures evicted past `MAX_OFFSCREEN_AMBIENT = 96` so revisits never resurrect full-HP actors. */
  veyraAmbientWounds?: Record<string, AmbientWoundStub>;
  veyraSpawnedHabitats?: Record<string, number>;
  veyraEcologyCooldowns?: Record<string, number>;
  sideBossDefeated?: Record<string, number>;
  elderSchemaVersion?: 1 | 2;
  spawnRegion: number; ended: null | string;
  player: Player; creatures: Creature[];
  /** B05-R: oil sources keyed `oil:tx:ty`. Only a labelled test fixture authority exists today; production Map oil sites are NOT authorized (see balance oilPumpV1). */
  oilSources?: Record<string, { tx: number; ty: number; stock: number; authority: 'test-fixture-v1' | 'veyra-seep-v1' }>;
  /** Item set v3: Veyra crude seeps by seep cell (`cx:cy`), in GLOBAL tiles. The chosen tile and the stock left; see oil-seeps.ts. */
  oilSeeps?: Record<string, { gx: number; gy: number; stock: number }>;
  /** Window origin (`ox,oy`) the `veyra-seep-v1` rows of `oilSources` are projected for. */
  oilSeepWindow?: string;
  /** Domain marker: set ONLY by the test-only fixture registrar. A run without it cannot hold or validate oil sources.
   *  Future production sources must bind to a versioned Map site + map revision (authority not yet defined). */
  oilTestFixture?: true;
  sources: Record<number, { stock: number; hp: number; regrowAt?: number; regrowFrom?: number; regrowAcc?: number; regrowDoneAt?: number; burnt?: boolean; fire?: number; fireSpreadAt?: number; fireDepth?: number }>; // K3 deltas over base world
  /** Authored public loot sites emptied in this run (tile index). Absent on older saves. */
  depletedLootSites?: number[];
  /** Absolute due times for renewable authored loot; absent W00 entries migrate conservatively. */
  lootRespawnAt?: Record<number, number>;
  /** Gameplay-owned initial unique rewards, only on explicitly versioned fresh Web layouts. */
  creatorLootV1?: true;
  renewedLootSites?: number[];
  /** New-run pinned authored-site economy; old runs retain their original tables. */
  lootEcology?: { version: 'w06-v1'; cycles: Record<string,number>; /** B01 family×grade grammar; absent on pre-B01 runs (no reroll). */ grammar?: 'b01-v1' | 'b04-v1' | 'b05-v1'; /** B05 only: digest-pinned physical source contract measured at run start. */ sourceContract?: import('./loot-source-spec').LootSourceContract };
  poiAccessVersion?: 'poi-access-v1';
  poiAccessDigest?: string;
  /** G1B chest system of this run (absent on every older save: no chest is retro-fitted). `doors` = pending auto-close of gated doors. */
  /** G1B approved chest system. `far` holds the chests / card cases / generators outside the streamed window, in
   *  GLOBAL tile coordinates. It is a table of its own (not `veyraOffscreenEntities`) so the 136 world objects never
   *  enter the structure scans that run inside every settlement slice. */
  g1b?: { version: 'g1b-v1'; rev: string; /** 1: chest types are rolled per run and per cycle (g1b.ts g1bVariantAt) */ shuffle?: 1; /** source-layout revision the run was last brought up to (absent = 1: the 130 round-1 sources) */ layout?: number; doors: Record<string, { closeAt: number }>; far: Record<string, Entity> };
  /** THE LAST HUMANITY: authoritative run-local human society ledger (additive; absent = legacy solo run). */
  humanWorld?: import('./humanworld').HumanWorld;
  natureTrees?: {tx:number;ty:number;until:number}[];
  spiritTransit?: { x:number; y:number; arriveAt:number; uid:string };
  terrain: Record<number, { t: number; until?: number; untilAt?: number }>; // K2 terrain mutations (burns, ice)
  entities: Record<string, Entity>;
  custody: Record<string, Container>;
  knowledge: { recipes: string[]; studied: string[] };
  /** PA1 R1 (additive): paid research-family ledger + the catalog revision the run uses.
   *  Absent on older runs, which keep every recipe they already knew. */
  tech?: { families: string[]; recipeRev: number };
  /** PA1 R1 (additive): count of knowledge entries removed by an explicit save migration,
   *  so the load note can tell the player what changed. Never a material grant. */
  /** Building kit stamp (legacy-walls.ts). Absent = written before thin walls; block walls are converted once on load. */
  buildKit?: number;
  migrated?: { retiredRecipes?: number; retiredNoticeShown?: true; /** Item set v2: stacks converted from a retired id on load (durable evidence). */ retiredItems?: number; /** not yet reported to the player; cleared by the load receipt */ retiredItemsUnseen?: number; /** block walls turned into thin walls on load (legacy-walls.ts) */ thinWalls?: number; /** not yet reported to the player; cleared by the load receipt */ thinWallsUnseen?: number };
  /** Final item set stamp (final-item-set.ts). Absent = written before the cutover; converted once on load. */
  itemSetVersion?: number;
  traces: Trace[];
  /** Bounded, ephemeral real event impulses; absent in legacy runs. */
  worldStimuli?: WorldStimulus[];
  /** Additive: absent in old saves; physical combat remains unresolved while away. */
  combat?: { projectiles: Proj[]; hazards: Haz[] };
  /** Committed Dragon collection continues only during physical combat frames. */
  dragonDive?: { owner?:string;coreUid?:string;floor?:number;ids: string[]; x: number; y: number; left: number; route?: { id:string; x:number; y:number }[]; index?: number; dragonX?:number; dragonY?:number; phase?: 'traverse'|'gather'|'dive'; hitIds?:string[] };
  traceWalk?: TraceWalk;
  discovered: number[]; // 4x4-tile cells
  poiSeen: string[];
  /** Additive: physically observed expedition facts; absent in old saves. See expedition-intel.ts. */
  intel?: string[];
  /** Additive: creatures this run has met, been struck by, seen die or tamed; absent in old saves. See island-memory.ts. */
  lore?: import('./island-memory').RunLore;
  elderStones: string[];
  achievements: string[]; score: number; deposited: number;
  clock: { lastSimAt: number; simMs: number; respawnAcc: number; weatherSlot: number; defenseFrames?: number };
  /** CAL-01 world_calendar_v1 derived observation ledger (see calendar.ts).
   * It is NOT a time authority: the season is always recomputed from startedAt/qaOffset
   * and this record only prevents a season event from being announced twice.
   * Absent on pre-season saves, which are reconstructed from the run clock. */
  calendar?: import('./calendar').CalendarLedgerV1;
  rng: number; nextId: number;
  receipts: Receipt[]; seenIntents: string[]; seq: number;
  /** Additive run-authoritative UTC-day-scoped once-per-day daily waypoint rerolls (`YYYY-MM-DD -> DailyRerollRecord`). */
  dailyRerolls?: Record<string, DailyRerollRecord>;
  /** Additive bounded run-authoritative daily waypoint ledger (pinned slate, progress, reroll cutover, capability dates). */
  dailyLedger?: DailyLedger;
  /** Additive run-authoritative Survivor Handbook ledger (chapter step progress + one-time reward claims). */
  handbook?: HandbookLedger;
  vendorStock: Record<string, number>;
  log: { t: number; msg: string; tone?: string }[];
}
export interface GameState { version: number; revision: number; profile: Profile; run: RunState | null; lastIntentAt?: number }

export function uid(run: RunState, p = 'i') { return `${p}${(run.nextId++).toString(36)}`; }
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
export function angDiff(a: number, b: number) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
export function dirFromAngle(a: number): Dir {
  const c = Math.cos(a), s = Math.sin(a);
  if (Math.abs(c) > Math.abs(s)) return c > 0 ? 2 : 1;
  return s > 0 ? 0 : 3;
}

/** The source placement a run was created under. A run never changes it: old runs keep 3 or 4, new Veyra runs are 5. */
export const sourceRulesOf = (m: { rules?: number } | null | undefined): 3 | 4 | 5 => m?.rules === 5 ? 5 : m?.rules === 4 ? 4 : 3;
