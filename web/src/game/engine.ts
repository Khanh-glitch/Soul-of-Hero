import {timedWorldWork} from './world-work';
import {countWorldWork} from './world-work';
import { landingStimulus } from './stimulus';
import { VFX_TEST_KIT, VFX_TEST_CORES } from './vfx/testkit';
import { G1B_VERSION, G1B_LOOT_REVISION, G1B_CHEST_SLOTS, G1B_SOURCE_SITES, G1B_LAYOUT_REVISION, G1B_FIXTURES, G1B_GATES, G1B_SITES, G1B_FIXTURE_BY_ID, g1bGateAtDoor, g1bRoll, g1bRefreshHours, g1bChestName, g1bVariantAt, g1bHidden, CORE_V2, CORE_SPECS, CORE_REPAIR_BILL, coreAmmo, coreLevel, coreDur, type CoreMode, type G1bGate } from './g1b';
import { supportsAirdrops, airdropArea, airdropTimes, airdropRewards, chooseAirdropSite, airdropStaticEligible } from './airdrop';
import { recoveryPlan, recoveryPlanFor, recoveryFits, COMPONENT_RECIPES } from './recycler';
import { recordIntel, gateKey, placeOfPoi } from './expedition-intel';
import { noteKill, noteTamed, rememberRun, subjectOfCreature, SIGHT_PX, type LoreFact } from './island-memory';
import { BUILD_KIT_VERSION } from './legacy-walls';
import { invalidateEdges, hasEdges, isEdgeEntity, edgeKindOf, canonEdge, edgeCells, edgePos, edgeRect, edgeAt, edgeBetween, edgesAround, edgeBlocksStep, edgeBlocksMove, type CellSide } from './edges';
import { poiPowerMissingReason, poiDoorContract, poiGeneratorContract, poiGenerator, poiPowered, interiorRelease, doorwayOccupied, advancePoiAccess, poiContractDigest } from './poi-access';
import { vehicleClear, vehicleExitPoint } from './motorbike';
import { LOOT_ECOLOGY_VERSION, LOOT_GRAMMAR_CURRENT, lootSlots, LOOT_CLASSES, lootClass, lootRoll, lootSiteIndex, lootSourceId } from './loot-ecology';
import { buildLootSourceContract, specForSite, type PhysicalAccess } from './loot-source-spec';
import { creatorLootV1 } from './creator-loot';
// Authoritative game engine: GameState + dispatch(intent) → committed state + receipt | rejection.
// Rule: validate EVERYTHING first, then commit. Failed preconditions never partially debit.
import { BAL, TILE, WW, WH, HOUR, SAVE_VERSION, WORLD_SEED, T, uid, rngNext, dist, clamp,
  type GameState, type Profile, type RunState, type Stack, type Container, type Entity, type Creature, sourceRulesOf } from './core';
import { OIL_SEEP_AUTHORITY, syncOilSeeps } from './oil-seeps';
import { qualityTierFor, type ExtractionCapability, type SourceDef } from './catalog';
import { LEGACY_BLOCK_GEOMETRY, LADDER_SPAN, LARGE_FURNACE, POWERED_DOOR_HOSTS, EQ_SLOTS, ALWAYS_KNOWN_RECIPES, isGardenCrop, gardenClimateClass, type GardenCrop, starterKnowledge, stationBurnable, ITEMS, SOURCES, RECIPES, STRUCTS, CREATURES, ELDERS, lookupElderDef, elderStoneDomain, VENDOR_SECURED, VENDOR_SPARES, SALVAGED_OIL_WRECK_CHANCE, ACHIEVEMENTS, CORE_STUDY, WORKBENCH_UPGRADE, WORKBENCH_UPGRADE_III, CART_FREIGHT_UPGRADE, GENERATOR_CAPACITY_UPGRADE, INDUSTRIAL_MODULE, GARDEN_CROPS, GARDEN_FRAME_COST, FURNACE_LINING, STRUCTURE_UPGRADES, PA1_UPGRADE_ONLY_GEOMETRY, PA1_BASE_GEOMETRY, permitsDirectedResearch, requiredStationLevel, isRecipeKnown, recipeForJob, RECIPE_REVISION, familyOfRecipe, familyMembers, RESEARCH_FAMILIES, RECIPE_FAMILY } from './catalog';
import { liveItemId, liveItemPer, liveRecipeId, ITEM_SET_VERSION, isAccessCard, isRetiredLive, cardItemForClass } from './final-item-set';
import { latestLegacyDefinition, RETIRED_RECIPES, purchasableFamilies } from './recipe-migration';
import { getWorld, getActiveLayout, setActiveLayout, SRC_KEYS, tileAt, VEYRA_RECYCLER_SITE, webRecyclerSite, type StaticEnt } from './world';
import { sourceDigest } from './world-economy';
import { wreckBonuses, wreckEconomy } from './wreck-economy';
import { mapDigest } from './map-package';
import { U05_WORLD_LAYOUT_ID, isVeyra05Layout, layoutIdAt } from '../veyra05/scenes';
import { globalWindowOrigins, unverifiedOffshoreExcluded } from '../veyra05/global-start-discovery';
import { localSpawnScreen } from '../veyra05/global-spawn-eligibility';
import { FRAME_W, FRAME_H, globalIndex } from '../veyra05/frame';
import { globalBaseGeometry, globalBaseWaterCell, globalBaseFreshMask, getWindowWorld, resetWindowToGround, setVeyraPlacementRules, syncVeyraPlacement } from '../veyra05/window';
import { activeFloor, applyFloor, authoredGlobalStatic, authoredPlan, onActiveFloor, syncDepletedLootToGlobal } from '../veyra05/floors';
import { propBoxes, type CellBox } from '../veyra05/prop-collision';
import { windowOrigin } from '../veyra05/continuity';
import {
  commitDailyLedgerReroll, computeAuthoritativeDailyPoints, dailySaltFor, dateKey,
  generateDaily, isValidDateKey, MAX_DAILY_LEDGER_DAYS, measureDailyObjectiveProgress,
  recordDailyReceipt, resolveRerollReplacement, syncRunDailyLedger,
} from './journey';
import { beginNpcReceipt, endNpcReceipt, handbookClaimable, isNpcReceipt, recordHandbookReceipt } from './handbook';
import { syncVeyraEcosystemActors, VEYRA_PRIMORDIAL_SITES, resolvePrimordialGlobalTile } from '../veyra05/ecosystem';
import { cleanupPrimordialBoss } from './primordials/host-bridge';
import { TAMING_SPECIES, BUTCHER_YIELDS, createTamedState, deterministicAnimalSex, inspectPenAt } from './husbandry';
import { repairHumanGear, humanContact, newHumanWorld, seedPopulation, tickNeeds, advanceElderPressure, defeatElder, finalizeHumanOutcomes, humanHistoryAggregate, playerBoardEvac, leaveEvacBerth, playerAtSea, serviceAtBeacon, startHumanAid, commandHuman, talkToHuman, threatenHuman, recruitHuman, setFollowing, observeRobbedDeposit, commitHumanBarter, exchangeHumanStacks, lootHuman, type HumanWorld, type HumanDemand, type HumanTalkTopic } from './humanworld';
import { NPC_POI_CENSUS } from './npc-census';
// CAL-01: one authoritative two-year/eight-season calendar (pure; engine-free module).
import { CALENDAR_VERSION, runClockMs, calendarAt, climateAt, climateAtPx, climateFromCell, cropSeasonFactor, normalizeCalendarLedger, phaseBoundaryAt, phaseMs, phaseCount, seasonTransitionsBetween, seasonWeatherWeights, seasonLabel, calendarView, seasonOfPhase, type Season, type CalendarLedgerV1 } from './calendar';

export type Intent = { id: string; type: string; [k: string]: any };
export type Result = { ok: true; receipt: string; msg?: string } | { ok: false; reason: string; dup?: boolean };

// ---------------- time & phases (K8, CAL-01) ----------------
// CAL-01: the run clock formula itself lives in calendar.ts (`runClockMs`) so that
// the two-year/eight-season calendar and the fixed run clock can never disagree.
export const runElapsedMs = (r: RunState, now: number) => runClockMs(r, now);
export const runHours = (r: RunState, now: number) => runElapsedMs(r, now) / HOUR;
export function phaseOf(r: RunState, now: number): 'calm' | 'danger' | 'awakening' | 'expired' {
  const h = runHours(r, now); const max = BAL.run.maxRunHours;
  if (h >= max) return 'expired';
  if (h >= (BAL.run.eldersAwakenDay - 1) * 24) return 'awakening';
  if (h >= max - BAL.run.ragnarokFinalHours) return 'danger';
  return 'calm';
}
export const isRagnarok = (r: RunState, now: number) => { const p = phaseOf(r, now); return p === 'danger' || p === 'awakening'; };
/** Fictional day/night — separate adjustable clock. Returns 0..1 (0 = midnight, .5 = noon). */
export function dayTime(r: RunState, now: number) { const len = BAL.dayNight.dayLengthMinutes * 60000; return (((runElapsedMs(r, now) + len * 0.3) % len) + len) % len / len; }
export function darkness(r: RunState, now: number) { const t = dayTime(r, now); const s = Math.cos((t - 0.5) * Math.PI * 2); return clamp(0.5 - s * 0.85, 0, 0.78); }
export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog';
/** CAL-01: the weather family for a run-clock instant is chosen with the CURRENT
 * SEASON's weights (SOH_PROVISIONAL, spring == the legacy flat weights). The slot
 * index, the seed mixing and the five families are unchanged, so this stays one
 * weather authority anchored to the one run clock.
 * `season` is passed explicitly by chronological callers (settle/advanceWorld) so a
 * long settlement cannot sample the wrong season's distribution mid-slice. */
export function weatherAt(r: RunState, at: number): Weather {
  const slot = Math.floor(runElapsedMs(r, at) / (BAL.weather.slotMinutes * 60000));
  return weatherSlot(r.seed, slot, calendarAt(r, at).season);
}
export function weatherSlot(seed: number, slot: number, season: Season = 'spring'): Weather {
  const w = seasonWeatherWeights(season); const keys = Object.keys(w) as Weather[]; const tot = keys.reduce((a, k) => a + w[k], 0);
  let h = ((slot * 2654435761) ^ seed) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; let x = (h % 10000) / 10000 * tot;
  for (const k of keys) { x -= w[k]; if (x < 0) return k; } return 'clear';
}
export const isWet = (w: Weather) => w === 'rain' || w === 'storm';
/** K2 exit outlook. Bible: "dự báo chứ không toàn tri" — the outlook never reads the realized weather beyond its exact
 * horizon. The first `forecastSlots` weather slots (the slot containing `now` onward) are the exact current schedule;
 * every later instant is a SEASONAL PROBABILITY: the wet share of the season weights that apply at that instant. So the
 * far-horizon number depends only on the calendar, not on the seed's realized weather, and it is labelled as such. */
export function wetOutlook(r: RunState, now: number) {
  const end = Math.min(now + 24 * HOUR, r.startedAt - r.qaOffset + BAL.run.maxRunHours * HOUR);
  const slotMs = BAL.weather.slotMinutes * 60000, origin = r.startedAt - r.qaOffset;
  const slotEnd = (t: number) => origin + (Math.floor(runElapsedMs(r, t) / slotMs) + 1) * slotMs;
  const exactEnd = Math.min(end, slotEnd(now) + (Math.max(1, BAL.weather.forecastSlots ?? 1) - 1) * slotMs);
  let t = now, exactWet = 0, exactHours = 0, seasonalWet = 0;
  while (t < end) {
    const next = Math.min(end, slotEnd(t)); if (!(next > t)) break;
    if (t < exactEnd) {
      const seg = Math.min(next, exactEnd) - t;
      exactHours += seg; if (isWet(weatherAt(r, t))) exactWet += seg;
    }
    if (next > exactEnd) {
      const from = Math.max(t, exactEnd), len = next - from;
      if (len > 0) {
        const w = seasonWeatherWeights(calendarAt(r, from).season);
        const total = Object.values(w).reduce((a, b) => a + b, 0);
        seasonalWet += len * ((w.rain + w.storm) / total);
      }
    }
    t = next;
  }
  return {
    hours: Math.max(0, end - now) / HOUR,
    wetHours: (exactWet + seasonalWet) / HOUR,
    exactHours: exactHours / HOUR, exactWetHours: exactWet / HOUR,
    seasonalWetHours: seasonalWet / HOUR,
    reliability: 'exact-near-term+seasonal-probability' as const,
  };
}

// ---------------- CAL-01 calendar read model for other owners ----------------
/** Typed, read-only calendar view (season/year/progress + local climate). Grants nothing. */
export function calendarViewForRun(r: RunState, at: number, tile?: { tx: number; ty: number }) {
  return calendarView(r, at, tile ?? { tx: Math.floor(r.player.x / TILE), ty: Math.floor(r.player.y / TILE) }, weatherAt(r, at));
}
/** Minimal season read model used by panels/reports; the same single authority. */
export function seasonInfo(r: RunState, at: number) {
  const c = calendarAt(r, at);
  return { season: c.season, year: c.year, phaseIndex: c.phaseIndex, phaseRemainingMs: c.phaseRemainingMs, ragnarok: c.ragnarok };
}

// ---------------- creation ----------------
export function newProfile(): Profile { return { securedCash: 0, achievements: {}, history: [], settings: { volume: 0.6, muted: false }, profileReceipts: [] }; }
export function newGame(): GameState { return { version: SAVE_VERSION, revision: 0, profile: newProfile(), run: null }; }

export function mkStack(r: RunState, key: string, qty: number, meta?: string): Stack {
  // Item set v2: the ONE minting choke point. A LIVE-retired id resolves to its successor here, so no loot table,
  // legacy job, fixture or stale caller can put a retired item into any container of any run.
  qty = Math.ceil(qty * liveItemPer(key)); key = liveItemId(key); if (key === 'blueprint' && meta) meta = liveRecipeId(meta) ?? meta;
  const d = ITEMS[key]; const s: Stack = { uid: uid(r, 's'), key, qty };
  if (d?.creatorCore) { s.lvl = 1; s.dur = CORE_V2.maxDur; } // Core V2: a new Core is Lv1 at full durability and has no magazine
  if (d?.dur) s.dur = d.dur; if (d?.charge) s.charge = d.initialCharge ?? d.charge; if(isAccessCard(key) && qty===1 && r.poiAccessVersion==='poi-access-v1') s.charge=BAL.poiAccess.cardUses; if (meta) s.meta = meta; return s;
}
export function mkContainer(r: RunState, kind: string, n: number): Container { const c = { id: uid(r, 'c'), kind, slots: Array(n).fill(null) }; r.custody[c.id] = c; return c; }

/** Random eligible cell, using real collision, current hazards and reachable local sources.
 * Compiler reachability anchors and Map sp_* are never player spawn authorities. */
export function chooseLegalSpawn(r:RunState, candidateMask?:Uint8Array): {tx:number;ty:number;name:string}|null {
  if (candidateMask && candidateMask.length!==WW*WH) throw Error('SPAWN_CANDIDATE_MASK_SIZE');
  const w=getWorld(), fl=activeFloor(r); markDirty();const grid=blockGrid(r), n=WW*WH;
  const safe=(x:number,y:number)=>{const i=y*WW+x;return x>2&&y>2&&x<WW-3&&y<WH-3&&grid[i]===0&&w.economyMap.walkable[i]&&![T.TOXIC,T.ASH,T.SNOW].includes(effTile(r,x,y))&&!r.sources[i]?.fire&&!Object.values(r.entities).some(e=>onActiveFloor(r,e)&&e.type==='spikes'&&e.tx===x&&e.ty===y)&&!r.creatures.some(m=>m.state!=='dead'&&((m as any).floor??0)===fl&&Math.hypot(m.x-(x*TILE+8),m.y-(y*TILE+8))<10*TILE);};
  const mask=candidateMask ?? w.spawnEligible;
  const eligible=(tx:number,ty:number)=>{if(mask&&!mask[ty*WW+tx])return false;if(!safe(tx,ty))return false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(!safe(tx+dx,ty+dy))return false;
    const seen=new Uint8Array(n),q=new Int32Array(n),depth=new Uint8Array(n);let head=0,tail=0;const start=ty*WW+tx;q[tail++]=start;seen[start]=1;let wood=false,stone=false,food=false,water=false,sites=0;
    while(head<tail){const i=q[head++],x=i%WW,y=Math.floor(i/WW);if(w.economyMap.buildable[i]&&!sourceAt(r,x,y))sites++;for(const [dx,dy]of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<1||ny<1||nx>=WW-1||ny>=WH-1)continue;const j=ny*WW+nx;if(w.fresh[j])water=true;const src=sourceAt(r,nx,ny);if(src&&src.stock>0&&!src.fire){if(['oak','pine','snowpine','palm','willow'].includes(src.key))wood=true;if(src.key==='rock')stone=true;if(['bush','mushroom'].includes(src.key))food=true;}
      if((dx||dy)&&depth[i]<30&&!seen[j]&&grid[j]===0&&w.economyMap.walkable[j]){seen[j]=1;depth[j]=depth[i]+1;q[tail++]=j;}}
      if(wood&&stone&&food&&water&&sites>=9)return true;
    }return false;
  };
  // Seed determines a full, non-repeating traversal; no fixed fallback or spawn beacon.
  const count=(WW-6)*(WH-6),start=Math.floor(rngNext(r)*count),step=1+2*Math.floor(rngNext(r)*(count/2));let stride=step;while((function gcd(a:number,b:number):number{return b?gcd(b,a%b):a})(stride,count)!==1)stride+=2;
  for(let k=0;k<count;k++){const i=(start+k*stride)%count,tx=3+i%(WW-6),ty=3+Math.floor(i/(WW-6));if(eligible(tx,ty))return{tx,ty,name:w.veyra?(w.zoneNames?.[0]||'Veyra region'):'the island'};}return null;
}

/** The main landmass is only a *necessary* first-run travel condition.
 * The real player collision graph must also reach the sliding window's interior
 * edge. This is not an assertion of a complete 14-day mainland itinerary. */
function spawnWindowExitReachMask(grid:Uint8Array):Uint8Array {
  const n=WW*WH,seen=new Uint8Array(n),queue=new Int32Array(n);
  let head=0,tail=0;
  for(let y=1;y<WH-1;y++)for(let x=1;x<WW-1;x++){
    if(x>24&&y>24&&x<WW-25&&y<WH-25)continue;
    const i=y*WW+x;
    if(grid[i]===0||grid[i]===4){seen[i]=1;queue[tail++]=i;}
  }
  while(head<tail){
    const i=queue[head++],x=i%WW,y=(i/WW)|0;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy;
      if(nx<1||ny<1||nx>=WW-1||ny>=WH-1)continue;
      const j=ny*WW+nx;
      if(!seen[j]&&(grid[j]===0||grid[j]===4)){seen[j]=1;queue[tail++]=j;}
    }
  }
  return seen;
}

/** GLOBAL fresh-run selector (new games only), with no hardcoded four-region
 * fallback. The 64-tile origin grid is a search order, never spawn authority.
 * Every successful result passes the same exact chooseLegalSpawn BFS after an
 * efficient stock+collision necessary screen, an offshore veto, and a local
 * physical route to the next window-slide edge. Budget is a performance limit,
 * NOT a fixed number of acceptable spawn regions or a claim of full coverage.
 * If the bounded search finds none, fail closed and preserve the old layout. */
function chooseGlobalVeyraStart(r:RunState, seed:number):{sp:{tx:number;ty:number;name:string};layout:string}|null {
  const original=getActiveLayout();
  let attempted=0;
  for(const candidate of globalWindowOrigins(seed)){
    // Until a real vehicle/ferry/evac and return route passes, no offshore
    // landmass may become a *random starting* destination.
    if(!unverifiedOffshoreExcluded(candidate.originTx+Math.floor(WW/2), candidate.originTy+Math.floor(WH/2)))continue;
    if(attempted++>=24)break;
    const id=layoutIdAt(candidate.originTx,candidate.originTy);
    let ww;
    try{ww=getWindowWorld(id);resetWindowToGround(ww);}
    catch(e){
      // A non-walkable/malformed window is an ineligible candidate. Other
      // source/asset integrity failures must fail CLOSED, never cause a grant.
      const message=String(e);
      if(!message.includes('No walkable terrain')){setActiveLayout(original);r.layoutId=original;markDirty();return null;}
      continue;
    }
    if(!setActiveLayout(id))continue;
    r.layoutId=id;
    if(!ww.world.fresh.some(x=>x!==0))continue;
    markDirty();
    const physicalGrid=blockGrid(r);
    const screen=localSpawnScreen(ww.world,physicalGrid,(tx,ty)=>sourceAt(r,tx,ty),unverifiedOffshoreExcluded);
    if(!screen.candidates)continue;
    const exits=spawnWindowExitReachMask(physicalGrid);
    let localCandidateCount=0;
    for(let i=0;i<screen.mask.length;i++){
      if(screen.mask[i]&&!exits[i])screen.mask[i]=0;
      if(screen.mask[i])localCandidateCount++;
    }
    if(!localCandidateCount)continue;
    const sp=chooseLegalSpawn(r,screen.mask); // exact 30-step + 9 build cells
    if(sp)return {sp,layout:id};
  }
  setActiveLayout(original);r.layoutId=original;markDirty();
  return null;
}

// Run ids must be unique per run: seed alone repeats across runs with the same seed, which made
// profile history and achievement attribution ambiguous. Older saves keep their stored id untouched.
function runIdFor(gs: GameState, seed: number, now: number): string {
  const base = 'run_' + seed.toString(36) + '_' + Math.floor(now).toString(36);
  const used = new Set((gs.profile.history || []).map((h: any) => h.runId));
  let id = base, k = 1;
  while (used.has(id)) id = base + '_' + (k++).toString(36);
  return id;
}

export const VEYRA_SPAWN_LAYOUTS = ['veyra05-westmouth', U05_WORLD_LAYOUT_ID, 'veyra05-hook', 'veyra05-gulf'] as const;

export function startRun(gs: GameState, character: 'male' | 'female', now: number, region: number | null = null, seedOverride?: number, inspectAt?: { tx: number; ty: number }): Result {
  if (gs.run && !gs.run.ended) return { ok: false, reason: 'A run is already active.' };
  if(getActiveLayout()==='shipping')setActiveLayout('shipping_fresh');
  if(getActiveLayout()==='dev_delta')setActiveLayout('dev_delta_fresh');
  if(getActiveLayout()==='veyra-greywater-u16')setActiveLayout('veyra-greywater-lr02-u16');
  if(getActiveLayout()==='veyra-greywater-u20')setActiveLayout('veyra-greywater-lr02-u20');
  if(getActiveLayout()==='veyra-oasis-u20')setActiveLayout('veyra-oasis-lr02-u20');
  const seed = seedOverride ?? ((now ^ 0x9e3779b9) >>> 0);
  let chosenVeyraReg = 0;
  if (getActiveLayout() === U05_WORLD_LAYOUT_ID && !inspectAt && region !== null) {
    chosenVeyraReg = (region !== null && Number.isInteger(region) && region >= 0 && region < VEYRA_SPAWN_LAYOUTS.length)
      ? region
      : (seed >>> 0) % VEYRA_SPAWN_LAYOUTS.length;
    setActiveLayout(VEYRA_SPAWN_LAYOUTS[chosenVeyraReg]);
  } else if (isVeyra05Layout(getActiveLayout())) {
    const idx = (VEYRA_SPAWN_LAYOUTS as readonly string[]).indexOf(getActiveLayout());
    if (idx >= 0) chosenVeyraReg = idx;
  }
  // Every NEW Veyra run is created under placement rules 5: the three industrial salvage sources of rules 4, with about
  // three times as much salvage along the roads (play test 29/11/2026). Old saves keep rules 3 or 4.
  const placementRules: 3 | 4 | 5 = isVeyra05Layout(getActiveLayout()) ? 5 : 3;
  if (placementRules === 5) setVeyraPlacementRules(5);
  if (isVeyra05Layout(getActiveLayout())) resetWindowToGround(getWindowWorld(getActiveLayout()));
  let w = getWorld();
  const r: RunState = {
    id: runIdFor(gs, seed, now), seed, character, startedAt: now, qaOffset: 0, qaUsed: false, layoutId: getActiveLayout(), sourceLayoutVersion: 3, sourceMap: { id: w.economyMap.id, revision: w.economyMap.revision, seed: w.economyMap.seed, rules: placementRules, digest: sourceDigest(w.sourceV3), mapDigest: mapDigest(w), ...(w.veyra ? {veyra:w.veyra} : {}) }, spawnRegion: chosenVeyraReg, ended: null,
    // PA1 WP3: starter knowledge comes from one place, so an approved family gate can withhold
    // a formula without ever touching a recipe a run already paid for or was given.
    player: null as any, creatures: [], sources: {}, terrain: {}, entities: {}, custody: {}, knowledge: { recipes: starterKnowledge(), studied: [] },
    // PA1 R1: additive research-family ledger. `recipeRev` pins the catalog revision the run
    // was created under; every family other than the priced ENERGY study is OPEN_DESIGN and
    // therefore imposes no gate. Legacy saves without this field keep all knowledge they hold.
    tech: { families: [], recipeRev: RECIPE_REVISION },
    traces: [], discovered: [], poiSeen: [], intel: [], elderStones: [], achievements: [], score: 0, deposited: 0,
    buildKit: BUILD_KIT_VERSION,
    clock: { lastSimAt: now, simMs: 0, respawnAcc: 0, weatherSlot: -1 }, rng: seed, nextId: 1, receipts: [], seenIntents: [], seq: 0,
    dailyLedger: { v: 1, seed, lastSeq: 0, capabilities: { learnedKeys: [] }, days: {} },
    handbook: { v: 1, lastSeq: 0, steps: {}, done: [], claimed: [] },
    vendorStock: { escrow_chest: 4, ...Object.fromEntries(Object.entries(VENDOR_SECURED).map(([k, v]) => [k, v.stock])), ...Object.fromEntries(Object.entries(VENDOR_SPARES).map(([k,v]) => [`spares:${k}`,v.stock])) }, log: [],
  };
  // NULL region from unified Veyra means geographic random spawn, not one of
  // the previous four demo windows. Explicit 0..3 remains a regression/QA
  // compatibility route; inspector windows and non-Veyra modes are unchanged.
  let globalFirstSpawn: {tx:number;ty:number;name:string}|null = null;
  if (getActiveLayout()===U05_WORLD_LAYOUT_ID && !inspectAt && region===null) {
    const selected=chooseGlobalVeyraStart(r,seed);
    if(!selected)return {ok:false,reason:'No verified safe Veyra starting window found within the bounded global search.'};
    globalFirstSpawn=selected.sp;
    w=getWorld();
    r.layoutId=selected.layout;
    r.spawnRegion=-1; // no fabricated region index for a global cell
    r.sourceMap={id:w.economyMap.id,revision:w.economyMap.revision,seed:w.economyMap.seed,rules:placementRules,
      digest:sourceDigest(w.sourceV3),mapDigest:mapDigest(w),...(w.veyra?{veyra:w.veyra}:{})};
    r.poiAccessDigest=poiContractDigest(w);
  }
  if (supportsAirdrops(r.layoutId!)) r.airdrops={version:'airdrop-v1',mapDigest:r.sourceMap!.mapDigest!,seed:r.seed,runId:r.id,startedAt:r.startedAt,nextIndex:0};
  r.poiAccessVersion='poi-access-v1';
  r.itemSetVersion=ITEM_SET_VERSION;
  r.poiAccessDigest=poiContractDigest(w);
  if (getActiveLayout()==='shipping_fresh' || getActiveLayout()==='dev_delta_fresh') { r.creatorLootV1=true; r.lootEcology={version:LOOT_ECOLOGY_VERSION,cycles:{},grammar:LOOT_GRAMMAR_CURRENT}; }
  let inspectTile: { tx: number; ty: number; name: string } | null = null;
  if (inspectAt && Number.isInteger(inspectAt.tx) && Number.isInteger(inspectAt.ty)) {
    for (let radius = 0; radius <= 20 && !inspectTile; radius++) {
      for (let dy = -radius; dy <= radius && !inspectTile; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const tx = inspectAt.tx + dx, ty = inspectAt.ty + dy;
          if (tx <= 2 || ty <= 2 || tx >= WW - 3 || ty >= WH - 3) continue;
          const i = ty * WW + tx;
          const veyraSolid = isVeyra05Layout(getActiveLayout()) ? getWindowWorld(getActiveLayout()).floors.ground.solidProps[i] : 0;
          if (!veyraSolid && w.economyMap.walkable[i] && ![T.DEEP, T.SHALLOW, T.RIVER, T.CLIFF, T.PWALL, T.LAVA].includes(w.tiles[i])) {
            inspectTile = { tx, ty, name: 'Creator Inspection (QA only)' };
            break;
          }
        }
      }
    }
  }
  if (inspectAt && !inspectTile) return { ok: false, reason: 'Creator inspection landing is blocked by actual map collision.' };
  const sp = inspectTile ?? globalFirstSpawn ?? chooseLegalSpawn(r);
  if(!sp)return {ok:false,reason:'No safe, resource-accessible spawn in this region.'};
  if(inspectAt) r.qaUsed = true;
  r.spawnChoice={x:sp.tx,y:sp.ty,contract:'seeded-geographic-v1'};
  r.custody.inv = { id: 'inv', kind: 'inv', slots: Array(24).fill(null) };
  r.custody.eq = { id: 'eq', kind: 'eq', slots: EQ_SLOTS.map(() => null) };
  r.custody.inv.slots[0] = mkStack(r, STARTER_TOOL, 1);
  const fl = mkStack(r, 'water_flask', 1); fl.charge = 2; r.custody.inv.slots[1] = fl;
  r.custody.inv.slots[2] = mkStack(r, 'berries', 3);
  if (VFX_TEST_KIT) { const inv = r.custody.inv.slots; inv[8] = inv[1]; inv[9] = inv[2]; VFX_TEST_CORES.forEach((k, i) => { const s = mkStack(r, k, 1); s.lvl = 3; inv[1 + i] = s; }); r.qaUsed = true; }
  r.player = { x: sp.tx * TILE + 8, y: sp.ty * TILE + 8, vx: 0, vy: 0, dir: 0, aim: Math.PI / 2, hp: BAL.player.maxHp, stamina: BAL.player.maxStamina, hunger: 85, thirst: 85, warmth: 100, rad: 0, active: 0, action: null, invuln: 0, dead: false, deadT: 0, pulling: null, skills: { gather: 0, combat: 0, craft: 0, survival: 0 }, stepAcc: 0, lastTraceX: 0, lastTraceY: 0, regionName: sp.name, sheltered: false };
  // statics → physical entities with real finite loot
  const pendingRolls: [StaticEnt, Container][] = [];
  for (const s of w.statics) {
    const e: Entity = { id: uid(r, 'e'), kind: s.kind as any, x: s.tx * TILE + 8, y: s.ty * TILE + 8, tx: s.tx, ty: s.ty, poi: s.poi, label: s.label };
    if (s.kind === 'loot') {
      const c = mkContainer(r, 'loot', lootSlots(r));
      s.loot!.forEach(([k, q], i) => {
        if (k.startsWith('blueprint:')) c.slots[i] = mkStack(r, 'blueprint', 1, k.slice(10));
        else c.slots[i]=mkStack(r,k,q); // Core V2: a found Core is Lv1 with full durability and no pre-loaded energy
      });
      const unique=r.creatorLootV1 && creatorLootV1(s);
      if(unique){const free=c.slots.findIndex(x=>!x);if(free>=0)c.slots[free]=mkStack(r,unique,1);}
      // Initial rolls are deferred until the physical source contract is measured (B05 needs it).
      pendingRolls.push([s,c]);
      e.c = c.id;
    }
    if (s.kind === 'cash') { e.c = mkContainer(r, 'cash', 2).id; e.minted = false; e.stock = { cash: s.cash! }; }
    if (s.kind === 'door') { e.locked = s.locked; e.open = false; }
    if (s.kind === 'gen') e.power = 0;
    r.entities[e.id] = e;
  }
  // Authoritative physical Foundry Recycler placement: shipping Foundry OR canonical Veyra po_slag (active window or offscreen).
  const activeLayoutName = getActiveLayout();
  const site=webRecyclerSite(w,activeLayoutName);
  if(site){
    const e:Entity={id:uid(r,'e'),kind:'recycler',x:site.tx*TILE+8,y:site.ty*TILE+8,tx:site.tx,ty:site.ty,poi:'factory',label:'Foundry Recycler',station:{queue:[],burn:0,fuelC:mkContainer(r,'fuel',0).id,outC:mkContainer(r,'out',4).id}};
    r.entities[e.id]=e;
  } else if (isVeyra05Layout(activeLayoutName)) {
    const e:Entity={id:uid(r,'e'),kind:'recycler',x:VEYRA_RECYCLER_SITE.tx*TILE+8,y:VEYRA_RECYCLER_SITE.ty*TILE+8,tx:VEYRA_RECYCLER_SITE.tx,ty:VEYRA_RECYCLER_SITE.ty,poi:'factory',label:'Foundry Recycler',station:{queue:[],burn:0,fuelC:mkContainer(r,'fuel',0).id,outC:mkContainer(r,'out',4).id}};
    (r.veyraOffscreenEntities ??= {})[e.id]=e;
  }
  if (isVeyra05Layout(activeLayoutName)) seedG1b(r);
  if (isVeyra05Layout(activeLayoutName)) seedHumanWorld(r);
  // B05 (loot-source-v2): measure physical access once from the real collision grid, record it, then roll initial stock.
  if (r.lootEcology?.grammar === LOOT_GRAMMAR_CURRENT) r.lootEcology.sourceContract = buildLootSourceContract(w, site => lootSiteAccess(r, site));
  for (const [s, c] of pendingRolls) {
    for (const [key,qty] of lootRoll(r,s,0)) {
      const i=c.slots.findIndex(v=>!v); if(i<0)throw new Error('Loot ecology exceeded authored container capacity');
      c.slots[i]=mkStack(r,key,qty);
    }
    if(r.lootEcology && lootClass(s)) c.slots.forEach((stack,i)=>{
      if(stack)receipt(r,now,'loot.roll',`${lootSourceId(r,s)}:${LOOT_ECOLOGY_VERSION}:cycle0:slot${i}:${stack.key}${stack.meta?':'+stack.meta:''}x${stack.qty}:${stack.uid}`);
    });
  }
  r.wreckEconomy = wreckEconomy(r);
  // creatures (deterministic per run seed) + elders
  if (r.layoutId && isVeyra05Layout(r.layoutId)) {
    r.elderSchemaVersion = 2;
    r.veyraOffscreenCreatures = {};
    r.veyraSpawnedHabitats = {};
    r.sideBossDefeated = {};
    const [ox, oy] = windowOrigin(r);
    const vww = getWindowWorld(r.layoutId);
    syncVeyraEcosystemActors(r, vww, ox, oy, ox, oy);
  } else {
    for (let k = 0; k < 900 && r.creatures.length < 150; k++) trySpawnCreature(r, now, sp.tx * TILE, sp.ty * TILE, 16);
    for (const p of w.elders) {
      const d = ELDERS[p.id];
      r.creatures.push(mkCreature(r, 'elder_' + p.id, p.tx * TILE + 8, p.ty * TILE + 8, d.hpLatent, { key: p.id, awake: false, phase: 0, pattern: 0, special: 0 }));
    }
  }
  gs.run = r; markDirty(); gs.revision++;
  // the open world's zone name is a technical label ("VEYRA · U=0.5"); the log names the land
  pushLog(r, now, `You wash up near ${/^VEYRA · /.test(sp.name) ? 'Veyra' : sp.name}. No one is coming to tell you what to do.`, 'gold');
  const startRc = receipt(r, now, 'run.start', `${character}@${sp.name}`);
  syncRunDailyLedger(r, dateKey(now));
  return { ok: true, receipt: startRc };
}
export function mkCreature(r: RunState, type: string, x: number, y: number, hp: number, elder?: Creature['elder']): Creature {
  return { id: uid(r, 'm'), type, x, y, hp, maxHp: hp, homeX: x, homeY: y, state: elder ? 'sleep' : 'wander', t: 0, tx: x, ty: y, angle: 0, dir: 0, knows: null, path: null, pathT: 0, cd: 0, kbx: 0, kby: 0, flash: 0, elder };
}
const BIOME_CREATURE: Record<number, string[]> = { [T.FOREST]: ['wolf', 'boar'], [T.GRASS]: ['boar'], [T.MEADOW]: ['boar'], [T.MARSH]: ['toad'], [T.TOXIC]: ['crawler'], [T.ASH]: ['beetle'], [T.SAND]: ['crab'], [T.SNOW]: ['wolf'], [T.HILL]: ['wolf'] };
const VEYRA_BIOME_CREATURE: Record<number, string[]> = {
  [T.FOREST]: ['vampire_1', 'boar', 'deer', 'fox'],
  [T.GRASS]: ['boar', 'hare', 'grouse', 'deer'],
  [T.MEADOW]: ['deer', 'hare', 'grouse', 'boar'],
  [T.MARSH]: ['slime_1', 'slime_2', 'grouse'],
  [T.TOXIC]: ['slime_2', 'vampire_2', 'crawler'], // ARENA 1 repair order B: Scrap Crawler lives on the toxic flats (Crawler Optic, Electronic Parts)
  [T.ASH]: ['slime_3', 'orc_2', 'beetle'], // ARENA 1 repair order A: Cinder Beetle on volcanic ash (Ash Chitin, Beetle Horn)
  [T.SAND]: ['orc_1', 'slime_1'],
  [T.SNOW]: ['vampire_3', 'orc_3', 'wolf'], // ARENA 1 repair order C: Greyfang Wolf kept off the first-hour forest (Wolf Fang)
  [T.HILL]: ['orc_2', 'orc_3', 'deer'],
};
export function trySpawnCreature(r: RunState, _now: number, avoidX: number, avoidY: number, avoidTiles: number) {
  const isVeyra = !!r.layoutId && isVeyra05Layout(r.layoutId);
  if (isVeyra) {
    if (activeFloor(r) !== 0) return false;
    const activeWild = r.creatures.filter(m => m.state !== 'dead' && !m.elder && !m.sideBoss && !m.husbandry?.tamed).length;
    if (activeWild >= 28) return false;
  }
  const w = getWorld();
  const tx = 3 + Math.floor(rngNext(r) * (WW - 6)), ty = 3 + Math.floor(rngNext(r) * (WH - 6));
  const t = effTile(r, tx, ty);
  const opts = (isVeyra ? VEYRA_BIOME_CREATURE : BIOME_CREATURE)[t];
  if (!opts) return false;
  if (Math.hypot(tx * TILE - avoidX, ty * TILE - avoidY) < avoidTiles * TILE) return false;
  for (const s of w.starts) if (Math.hypot(s.tx - tx, s.ty - ty) < 12) return false;
  if (blockedAt(r, tx, ty)) return false;
  for (const e of Object.values(r.entities)) if (e.kind === 'struct' && e.type === 'claim' && Math.hypot(e.tx! - tx, e.ty! - ty) < BAL.economy.claimSpawnExclusionTiles) return false;
  const type = opts[Math.floor(rngNext(r) * opts.length)];
  const d = CREATURES[type];
  if (!d) return false;
  const cr = mkCreature(r, type, tx * TILE + 8, ty * TILE + 8, d.hp);
  if (isVeyra) {
    cr.floor = 0;
    cr.ephemeral = true;
  }
  r.creatures.push(cr);
  return true;
}

// ---------------- receipts, log, idempotency ----------------
/** Ephemeral read-model sink: while a settle window is open, every committed receipt is
 * also appended here (not persisted). The 250-entry receipt log can drop old entries; this cannot. */
let receiptSink: { id: string; at: number; kind: string; detail: string }[] | null = null;
export function beginReceiptSink(): void { receiptSink = []; }
export function endReceiptSink(): { id: string; at: number; kind: string; detail: string }[] { const out = receiptSink ?? []; receiptSink = null; return out; }
export function receipt(r: RunState, now: number, kind: string, detail: string) {
  const id = `r${++r.seq}`;
  const rc = { id, seq: r.seq, at: now, kind, detail };
  recordDailyReceipt(r, rc);
  recordHandbookReceipt(r, rc);
  r.receipts.push(rc);
  if (r.receipts.length > 250) r.receipts.splice(0, r.receipts.length - 250);
  if (receiptSink) receiptSink.push({ id, at: now, kind, detail });
  return id;
}
export function pushLog(r: RunState, now: number, msg: string, tone?: string) { r.log.push({ t: now, msg, tone }); if (r.log.length > 40) r.log.shift(); }

// ---------------- terrain / world queries ----------------
export function effTile(r: RunState, tx: number, ty: number) {
  const m = r.terrain[ty * WW + tx]; if (m && (!m.until || m.until > r.clock.simMs)) return m.t; return tileAt(getWorld(), tx, ty);
}
/** R10: ONE soil-fertility authority for gardens and wild plants. Biome substrate + moisture band + slope, clamped [0.3,1].
 *  Gardens pass their cold-frame bonus; wild plants pass 0. Numbers are the former gardenEnvironment values. */
export function soilFertility(biome: string, moisture: number, slope: number, frameBonus = 0): number {
  const ground: Record<string, number> = { snow: 0.65, sand: 0.8, ash: 0.55, toxic: 0.4, hill: 0.8, marsh: 0.8 };
  return Math.min(1, Math.max(0.3, (ground[biome] ?? 1) + frameBonus - (moisture < 0.3 || moisture > 0.75 ? 0.1 : 0) - Math.min(0.2, slope * 0.3)));
}
/** R10: terrain state of tile index i at an ABSOLUTE instant. Timed entries carry `untilAt`; legacy entries use `until`. */
export function terrainAtAbs(r: RunState, i: number, at: number): number {
  const m = r.terrain[i];
  if (m && (m.untilAt !== undefined ? m.untilAt > at : (!m.until || m.until > r.clock.simMs))) return m.t;
  return tileAt(getWorld(), i % WW, Math.floor(i / WW));
}
/** R10 PHYSICAL SUPPRESSION (hard stop, distinct from slow factors): frozen, walled, molten or burnt ground cannot re-establish. */
export function regrowSuppressed(r: RunState, tx: number, ty: number, at: number): boolean {
  const t = terrainAtAbs(r, ty * WW + tx, at);
  return t === T.ICE || t === T.PWALL || t === T.LAVA || t === T.BURNT;
}
/** R10: accrue a depleted source's regrowth up to `now` BEFORE any terrain write on its tile, so a new terrain state never
 *  applies to time that happened earlier. Idempotent: sourceAt already advances and gates on the current state. */
export function settleRegrowthAt(r: RunState, tx: number, ty: number, now: number) {
  const st = r.sources[ty * WW + tx];
  if (!st || st.stock > 0) return;
  if (st.regrowFrom === undefined && st.regrowAt === undefined && st.regrowDoneAt === undefined) return;
  sourceAt(r, tx, ty, now);
}
/** R9/R10: wild regrowth rate at a tile and instant. Suppression -> 0. Otherwise max(minRate, seasonal climate x crop/herb
 *  season factor) x shared soil fertility at the SEASONAL local moisture (wild plants feel drought; gardens are watered).
 *  Weather is not an input. Bounded [0.15, 2]. */
export function wildRegrowRate(r: RunState, tx: number, ty: number, def: SourceDef, at: number): number {
  const cls = def.regrowClass; if (!cls) return 0;
  if (regrowSuppressed(r, tx, ty, at)) return 0;
  const cfg = BAL.wildRegrowth, band = cfg.temperatureBand[cls];
  const local = climateAt(r, tx, ty, at, 'clear'), t = local.temperature;
  const climate = Math.max(cfg.climateFloor, Math.min(1, t < band.low ? 1 - (band.low - t) * cfg.coldSlope : t > band.high ? 1 - (t - band.high) * cfg.heatSlope : 1));
  const m = getWorld().economyMap, i = ty * WW + tx;
  const soil = soilFertility(m.biome[i], local.moisture, m.slope[i], 0);
  return Math.max(cfg.minRate, climate * cropSeasonFactor(local.season, cls)) * soil;
}
/** R9: a regrowing site is physically free only when no entity stands on the tile (structures, doors, loot, machines...). */
function regrowSiteFree(r: RunState, tx: number, ty: number) { return entsAt(r, tx, ty).length === 0; }
/** R9: integrate the growth rate piecewise over season boundaries from `st.regrowFrom` to `now`. Exact because the rate is
 *  constant inside one phase. Idempotent and additive: any number or pattern of reads gives the same completion instant. */
function advanceRegrowth(r: RunState, st: { regrowFrom?: number; regrowAcc?: number; regrowDoneAt?: number }, def: SourceDef, tx: number, ty: number, now: number, spatial?: {terrain:RunState['terrain'][number]|undefined;rate:(at:number)=>number}) {
  if (st.regrowDoneAt !== undefined || st.regrowFrom === undefined || !(now > st.regrowFrom)) return;
  const need = def.regrow! * 1000; let acc = st.regrowAcc ?? 0, t = st.regrowFrom;
  const tm = spatial?spatial.terrain:r.terrain[ty * WW + tx];
  const termCut = tm && tm.untilAt !== undefined && tm.untilAt > st.regrowFrom && tm.untilAt < now ? [tm.untilAt] : [];
  const cuts = [...seasonTransitionsBetween(r, st.regrowFrom, now).map(x => x.at), ...termCut].sort((a, b) => a - b);
  for (const b of [...cuts, now]) {
    if (!(b > t)) continue;
    const rate = spatial?spatial.rate(t):wildRegrowRate(r, tx, ty, def, t), gain = rate * (b - t);
    if (rate > 0 && acc + gain >= need) { st.regrowDoneAt = t + (need - acc) / rate; st.regrowAcc = need; st.regrowFrom = now; return; }
    acc += gain; t = b;
  }
  st.regrowAcc = acc; st.regrowFrom = now;
}
/** R9: the player-facing note for an exhausted source (pixel-free text, same toast channel). */
export function regrowNote(r: RunState, tx: number, ty: number, now: number): string | null {
  const s = sourceAt(r, tx, ty, now); if (!s || !s.def.regrow || s.stock > 0) return null;
  if (!regrowSiteFree(r, tx, ty)) return 'Exhausted — it can regrow once the tile is clear again.';
  if (regrowSuppressed(r, tx, ty, now)) return 'Exhausted — frozen or scorched ground; it can regrow once the ground recovers.';
  const rate = wildRegrowRate(r, tx, ty, s.def, now);
  return rate < 0.9 ? 'Exhausted — growth is slowed by the season here.' : rate > 1.05 ? 'Exhausted — growth is quick this season.' : 'Exhausted — this plant can regrow.';
}
export function sourceAt(r: RunState, tx: number, ty: number, now?: number) {
  if (tx < 0 || ty < 0 || tx >= WW || ty >= WH) return null;
  const i = ty * WW + tx; const w = getWorld();
  const k = w.src[i] >= 0 ? w.src[i] : r.sourceLayoutVersion === 2 ? w.sourceOverlayV2[i] : -1;
  let key = r.sourceLayoutVersion === 3 ? w.sourceV3[i] : k >= 0 ? SRC_KEYS[k] : null; if (!key) return null;
  const st = r.sources[i];
  if (st?.burnt) key = 'deadtree';
  const def = SOURCES[key];
  let stock = st ? st.stock : def.stock, hp = st ? st.hp : def.hp;
  // R9 lifecycle: only renewable wild plants regrow. A pre-R9 fixed timer (regrowAt, no regrowFrom) is honoured as saved.
  // Completion needs the tile clear: a structure over a dormant plant delays its emergence; it never refills under the building.
  if (st && stock <= 0 && def.regrow && now !== undefined) {
    if (st.regrowFrom === undefined && st.regrowAt !== undefined) {
      if (now >= st.regrowAt && regrowSiteFree(r, tx, ty) && !regrowSuppressed(r, tx, ty, now)) { st.stock = def.stock; st.hp = def.hp; delete st.regrowAt; }
    } else if (st.regrowFrom !== undefined) {
      advanceRegrowth(r, st, def, tx, ty, now);
      if (st.regrowDoneAt !== undefined && now >= st.regrowDoneAt && regrowSiteFree(r, tx, ty) && !regrowSuppressed(r, tx, ty, now)) {
        st.stock = def.stock; st.hp = def.hp; delete st.regrowAt; delete st.regrowFrom; delete st.regrowAcc; delete st.regrowDoneAt;
      }
    }
    if (st.stock !== stock) { stock = st.stock; hp = st.hp; }
  }
  return { i, key, def, stock, hp, st, fire: (st as any)?.fire as number | undefined };
}
const protectedReadAnchors=new WeakMap<RunState,Set<string>>();
function protectedSourceAnchor(r:RunState,gx:number,gy:number,floor:number){
 let anchors=protectedReadAnchors.get(r);
 if(!anchors){anchors=new Set<string>();for(const e of allRunEntities(r))if(e.g1b||e.kind==='loot'){const p=entityGlobalCoords(r,e);anchors.add(`${p.floor}:${p.gtx},${p.gty}`);}
   if(scopedEntityViews.has(r))protectedReadAnchors.set(r,anchors);
 }
 return anchors.has(`${floor}:${gx},${gy}`);
}
const GLOBAL_EXPLORATION_SOURCE_CELLS=new Set(G1B_SOURCE_SITES.map(e=>`${e.level??0}:${e.gx},${e.gy}`));
/** Global source ledger adapter. Coordinates are always physical/global; the
 * active camera delegates to sourceAt, never a second stock authority. This read
 * can advance canonical regrowth; extraction still needs an actor transaction. */
export function globalSourceAt(r:RunState,gx:number,gy:number,floor:number,now:number){return timedWorldWork('globalSourceAt',()=>{
  countWorldWork('sourceLookups');
  const [ox,oy]=windowOrigin(r),lx=gx-ox,ly=gy-oy,inside=lx>=0&&ly>=0&&lx<WW&&ly<WH;
  const protectedAt=(statics:readonly {kind:string;tx:number;ty:number}[],x:number,y:number)=>
    GLOBAL_EXPLORATION_SOURCE_CELLS.has(`${floor}:${gx},${gy}`)||statics.some(e=>e.kind==='loot'&&e.tx===x&&e.ty===y)||protectedSourceAnchor(r,gx,gy,floor);
  if(inside&&floor===activeFloor(r)&&r.layoutId===getActiveLayout()){
    const s=sourceAt(r,lx,ly,now);if(!s)return null;
    return {...s,sourceId:`${floor}:${gy*FRAME_W+gx}`,states:r.sources,localSources:undefined as RunState['sources']|undefined,localIndex:s.i,protected:protectedAt(getWorld().statics,lx,ly)};
  }
  if(gx<0||gy<0||gx>=FRAME_W||gy>=FRAME_H||r.sourceLayoutVersion!==3)return null;
  const base=globalBaseGeometry(gx,gy,floor,sourceRulesOf(r.sourceMap),inside?r.layoutId:undefined);
  if(!base?.source)return null;
  const x=gx-base.originTx,y=gy-base.originTy,i=y*WW+x,gi=gy*FRAME_W+gx;
  const localSources=inside?r.veyraFloorState?.[floor]?.sources:undefined;
  const states=floor===0?(r.veyraGlobalSources??={}):((r.veyraGlobalFloorState??={})[floor]??={sources:{},doors:{}}).sources;
  const st=localSources?.[i]??states[gi];
  // Preserve the same object when a saved inactive local floor also has a
  // global record. A source cannot have independently debit-able copies.
  if(st){states[gi]=st;if(localSources)localSources[i]=st;}
  const key=st?.burnt?'deadtree':base.source,def=SOURCES[key];if(!def)return null;
  const terrain=floor===0?r.veyraGlobalTerrain?.[gi]:undefined;
  const tileAt=(at:number)=>terrain&&(terrain.untilAt!==undefined?at<terrain.untilAt:!terrain.until||terrain.until>r.clock.simMs)?terrain.t:base.tile;
  const suppressed=(at:number)=>[T.ICE,T.PWALL,T.LAVA,T.BURNT].includes(tileAt(at));
  const rate=(at:number)=>{
    const cls=def.regrowClass;if(!cls||suppressed(at))return 0;
    const cfg=BAL.wildRegrowth,band=cfg.temperatureBand[cls];
    const local=climateFromCell(r,{cacheKey:`veyra-g|${gi}`,biome:base.biome,mapTemperature:base.temperature,mapMoisture:base.moisture,tile:base.tile},at,'clear'),t=local.temperature;
    const climate=Math.max(cfg.climateFloor,Math.min(1,t<band.low?1-(band.low-t)*cfg.coldSlope:t>band.high?1-(t-band.high)*cfg.heatSlope:1));
    return Math.max(cfg.minRate,climate*cropSeasonFactor(local.season,cls))*soilFertility(base.biome,local.moisture,base.slope,0);
  };
  const siteFree=()=>!base.statics.length&&!base.solidProp&&!allRunEntities(r).some(e=>{const p=entityGlobalCoords(r,e);return p.floor===floor&&p.gtx===gx&&p.gty===gy;});
  if(st&&st.stock<=0&&def.regrow){
    const refill=()=>{st.stock=def.stock;st.hp=def.hp;delete st.regrowAt;delete st.regrowFrom;delete st.regrowAcc;delete st.regrowDoneAt;};
    if(st.regrowFrom===undefined&&st.regrowAt!==undefined){if(now>=st.regrowAt&&!suppressed(now)&&siteFree())refill();}
    else if(st.regrowFrom!==undefined){advanceRegrowth(r,st,def,x,y,now,{terrain,rate});if(st.regrowDoneAt!==undefined&&now>=st.regrowDoneAt&&!suppressed(now)&&siteFree())refill();}
  }
  return {i:gi,sourceId:`${floor}:${gi}`,key,def,stock:st?.stock??def.stock,hp:st?.hp??def.hp,st,states,localSources,localIndex:i,fire:st?.fire,protected:protectedAt(base.statics,x,y)};
});}
// collision cache — rebuilt when structures/sources/terrain change
// B04-P4: keyed by the RunState object itself (not run.id), like entsAt: a copied run with the same id must never reuse another copy's collision grid.
let blockCache: { run: RunState; layout: string; sourceVersion: number; floor: number; arr: Uint8Array; art: Map<number, CellBox> } | null = null; let blockDirty = true;
export function markDirty() { blockDirty = true; tileIndex = null; roomCache = null; invalidateEdges(); }
/** 0 free, 1 terrain wall, 2 source, 3 structure, 4 shallow/river (wade), 5 lava, 6 ladder over a cliff (foot only) */
let baseGrid: Uint8Array | null = null; let baseGridLayout = '';
function tileClass(t: number) { return (t === T.DEEP || t === T.CLIFF || t === T.PWALL) ? 1 : t === T.LAVA ? 5 : (t === T.SHALLOW || t === T.RIVER) ? 4 : 0; }
/** On the ground floor of a Veyra window the tile on screen decides where feet, carts and wheels may go, not the economy masks.
 *  The masks (`walkable`, `cargoPassable`, `slope`) are compiled against the generic kit layout of every place, and all 81
 *  places are hand-authored now: the kit building is never drawn, yet its wall ring stayed in the masks as a closed box of
 *  open-looking ground nobody could enter (2,755 such cells around the places, 141 of them on roads). The masks cannot simply be
 *  repaired: `mapDigest` covers them and a changed digest refuses every existing save. So movement asks here instead.
 *  True = this cell shows open ground (not deep water, cliff, wall, lava or wadeable water), so a mask must not block it.
 *  Other storeys keep the mask: there it is the only thing that stops a walk off the edge of the floor. */
export function veyraOpenGround(r: RunState | null, i: number): boolean {
  if (!r?.layoutId || !isVeyra05Layout(r.layoutId) || activeFloor(r) !== 0) return false;
  return tileClass(getWorld().tiles[i]) === 0;
}
/** veyraOpenGround for a cell of the global frame (any window): ground storey, and the compiled tile shows open ground. */
export function globalOpenGround(cell: { tile: number }, floor: number): boolean { return floor === 0 && tileClass(cell.tile) === 0; }
function cellClass(r: RunState | null, tx: number, ty: number, props = true) {
  const w = getWorld(); const i = ty * WW + tx; const t = r ? effTile(r, tx, ty) : w.tiles[i]; let c = tileClass(t);
  if (c === 0 && !(t === T.ICE && [T.DEEP,T.SHALLOW,T.RIVER].includes(w.tiles[i])) && (w.packageContract || w.enforceMasks) && !w.economyMap.walkable[i] && !veyraOpenGround(r, i) && !w.statics.some(s => s.kind === 'door' && s.tx === tx && s.ty === ty)) c = 1;
  // Off the floor of an upper or lower storey nothing is standable, and the ground far below still shows: where that ground
  // is a river, the wade class used to win over the mask and a walk off the deck carried on along the river, one storey up.
  if (c === 4 && r?.layoutId && isVeyra05Layout(r.layoutId) && activeFloor(r) !== 0 && !w.economyMap.walkable[i]) c = 1;
  if (c === 0) { if (r) { const s = sourceAt(r, tx, ty); if (s && s.def.block && (s.stock > 0 || s.key === 'wreck')) c = 2; } else if (w.src[i] >= 0 && SOURCES[SRC_KEYS[w.src[i]]].block) c = 2; }
  if (props && (c === 0 || c === 4) && r?.layoutId && isVeyra05Layout(r.layoutId)) {
    const ww = getWindowWorld(r.layoutId);
    const layer = ww.floors.layers.get(activeFloor(r)) ?? ww.floors.ground;
    if (layer.solidProps[i]) c = 2;
  }
  return c;
}
export function blockGrid(r: RunState) {
  const layout = getActiveLayout(), fl = activeFloor(r);
  if (blockCache && blockCache.run === r && blockCache.layout === layout && blockCache.sourceVersion === (r.sourceLayoutVersion ?? 1) && blockCache.floor === fl && !blockDirty) return blockCache.arr;
  if (!baseGrid || baseGridLayout !== layout) { baseGrid = new Uint8Array(WW * WH); for (let i = 0; i < WW * WH; i++) baseGrid[i] = cellClass(null, i % WW, (i / WW) | 0); baseGridLayout = layout; }
  const arr = r.sourceLayoutVersion === 3 ? new Uint8Array(WW * WH) : baseGrid.slice();
  if (r.sourceLayoutVersion === 3) { for (let i = 0; i < arr.length; i++) arr[i] = cellClass(r, i % WW, (i / WW) | 0); }
  if (r.sourceLayoutVersion === 2) { const overlay = getWorld().sourceOverlayV2; for (let i = 0; i < overlay.length; i++) if (overlay[i] >= 0) arr[i] = cellClass(r, i % WW, (i / WW) | 0); }
  for (const k in r.terrain) { const i = +k; arr[i] = cellClass(r, i % WW, (i / WW) | 0); }
  for (const k in r.sources) { const i = +k; arr[i] = cellClass(r, i % WW, (i / WW) | 0); }
  for (const tree of r.natureTrees || []) arr[tree.ty * WW + tree.tx] = 2;
  for (const e of Object.values(r.entities)) {
    if (!onActiveFloor(r, e) || e.tx === undefined) continue; const i = e.ty! * WW + e.tx;
    if (e.kind === 'struct') { const d = STRUCTS[e.type!]; if (d.block && !e.edge && !(e.type!.startsWith('door') && e.open)) arr[i] = 3;
      if (e.ladder && (e.hp ?? 0) > 0) for (const j of ladderTiles(e)) if (arr[j] === 1) arr[j] = 6; }
    else if (e.kind === 'door') { if (!e.open) arr[i] = 3; else if (!r.terrain[i] && getWorld().tiles[i]===T.PWALL && getWorld().statics.some(s=>s.kind==='door'&&s.tx===e.tx&&s.ty===e.ty)) arr[i]=0; }
    else if (e.kind === 'airdrop' && (e.airdrop?.phase==='locked'||e.airdrop?.phase==='open'||e.airdrop?.phase==='partial')) arr[i] = 3;
    else if (e.kind === 'loot' && e.g1b && g1bHidden(e.g1b)) { /* a looted chest: gone until something returns to its spot */ }
    else if (e.kind === 'loot' || e.kind === 'cash' || e.kind === 'vendor' || e.kind === 'gen' || e.kind === 'evac' || e.kind === 'recycler') arr[i] = 3;
  }
  // Tiles that block for one reason only, a solid prop standing there: the walker is stopped by the prop's art, not by the
  // whole tile (prop-collision.ts). A tile that would block anyway (wall, water, rock, tree, built thing) is left out.
  const art = new Map<number, CellBox>();
  if (r.layoutId && isVeyra05Layout(r.layoutId)) {
    const ww = getWindowWorld(r.layoutId); const layer = ww.floors.layers.get(fl) ?? ww.floors.ground;
    for (const [i, box] of propBoxes(layer, ww.landmarks)) {
      if (arr[i] !== 2) continue; const c = cellClass(r, i % WW, (i / WW) | 0, false);
      if (c === 0 || c === 4) art.set(i, box);
    }
    if (art.size) for (const tree of r.natureTrees || []) art.delete(tree.ty * WW + tree.tx);
  }
  blockCache = { run: r, layout, sourceVersion: r.sourceLayoutVersion ?? 1, floor: fl, arr, art }; blockDirty = false; return arr;
}
/** Tile index -> the drawn part of a solid prop in that tile, for tiles nothing else blocks. Movement of the player on foot
 *  reads this; everything else keeps the whole tile (`blockGrid`). */
export function propArtGrid(r: RunState): Map<number, CellBox> { blockGrid(r); return blockCache!.art; }
export function blockedAt(r: RunState, tx: number, ty: number) { if (tx < 0 || ty < 0 || tx >= WW || ty >= WH) return true; const b = blockGrid(r)[ty * WW + tx]; return b === 1 || b === 2 || b === 3 || b === 5 || b === 6; }
/** Window-local tile indices a placed ladder covers. Derived from the entity each time, so a Veyra window shift cannot leave them stale. */
export function ladderTiles(e: Entity): number[] {
  const out: number[] = []; if (!e.ladder || e.tx === undefined || e.ty === undefined) return out;
  for (let k = 0; k < e.ladder.len; k++) { const x = e.tx + e.ladder.dir[0] * k, y = e.ty + e.ladder.dir[1] * k; if (x >= 0 && y >= 0 && x < WW && y < WH) out.push(y * WW + x); }
  return out;
}
/** Where a ladder of this type would go from the player's side, or the reason it cannot. */
export function ladderPlan(r: RunState, type: string, tx: number, ty: number): { dir: [number, number]; len: number } | string {
  const span = LADDER_SPAN[type] ?? 0; const p = r.player;
  if (activeFloor(r) !== 0) return 'A ladder only stands on open ground.';
  const ptx = Math.floor(p.x / TILE), pty = Math.floor(p.y / TILE);
  const dx = tx - ptx, dy = ty - pty;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return 'Stand right next to the cliff face and aim straight at it.';
  if (effTile(r, tx, ty) !== T.CLIFF) return 'A ladder needs a cliff face.';
  const g = blockGrid(r); let len = 0;
  for (let k = 0; k <= span; k++) {
    const x = tx + dx * k, y = ty + dy * k;
    if (x < 1 || y < 1 || x >= WW - 1 || y >= WH - 1) return 'This cliff is the edge of the world.';
    const i = y * WW + x;
    if (effTile(r, x, y) === T.CLIFF) { if (g[i] === 6) return 'A ladder already stands here.'; len++; continue; }
    if (g[i] !== 0 && g[i] !== 4) return 'The far side is blocked.';
    return { dir: [dx, dy], len };
  }
  return span === 1 ? 'This cliff is more than one tile thick. A Steel Folding Ladder reaches three.' : 'This cliff is too thick for any ladder.';
}
let tileIndex: Map<number, Entity[]> | null = null; let tileIndexRun: RunState | null = null; let tileIndexFloor = 0;
export function entsAt(r: RunState, tx: number, ty: number): Entity[] {
  const fl = activeFloor(r);
  if (!tileIndex || tileIndexRun !== r || tileIndexFloor !== fl) { tileIndex = new Map(); tileIndexRun = r; tileIndexFloor = fl; /* keyed by run object + active floor */ for (const e of Object.values(r.entities)) if (onActiveFloor(r, e) && e.tx !== undefined && e.kind !== 'drop' && e.kind !== 'bag' && e.kind !== 'cart') { const i = e.ty! * WW + e.tx; const l = tileIndex.get(i); if (l) l.push(e); else tileIndex.set(i, [e]); } }
  return tileIndex.get(ty * WW + tx) || [];
}
/** Authoritative SOH coverage: nearest valid owned cabinet, stable ID tie-break (unified across Veyra onscreen + offscreen ledgers). */
function territoryTileCoord(r: RunState, e: Entity, ox: number, oy: number): [number, number] {
  return r.entities[e.id] === e ? [ox + e.tx!, oy + e.ty!] : [e.tx!, e.ty!];
}
export function cabinetSupported(r: RunState, c: Entity) {
  if (!(c.type === 'claim' && c.kind === 'struct' && owned(c) && (c.hp ?? 0) > 0)) return false;
  if (c.cabinet?.legacy === true || !c.cabinet) return true;
  const [ox, oy] = r.layoutId && isVeyra05Layout(r.layoutId) ? windowOrigin(r) : [0, 0];
  const [cx, cy] = territoryTileCoord(r, c, ox, oy);
  const cfl = (c as any).floor ?? 0;
  const all = [...Object.values(r.entities), ...Object.values(r.veyraOffscreenEntities || {})];
  return all.some(e => e.kind === 'struct' && ['floor_wood', 'floor_stone'].includes(e.type || '') && owned(e) && (e.hp ?? 0) > 0 && ((e as any).floor ?? 0) === cfl && (() => { const [ex, ey] = territoryTileCoord(r, e, ox, oy); return ex === cx && ey === cy; })());
}
function nearestCabinetAtGlobal(r: RunState, cabinets: Entity[], gx: number, gy: number, fl: number, ox: number, oy: number) {
  let best: Entity | null = null, bestDistance = Infinity;
  for (const c of cabinets) {
    if (((c as any).floor ?? 0) !== fl) continue;
    const [cx, cy] = territoryTileCoord(r, c, ox, oy);
    const d = Math.hypot(cx - gx, cy - gy);
    if (d <= BAL.economy.claimRadius + 1e-9 && (d < bestDistance || (d === bestDistance && c.id.localeCompare(best!.id) < 0))) {
      best = c; bestDistance = d;
    }
  }
  return best;
}
export function claimAt(r: RunState, tx: number, ty: number) {
  const [ox, oy] = r.layoutId && isVeyra05Layout(r.layoutId) ? windowOrigin(r) : [0, 0];
  const all = [...Object.values(r.entities), ...Object.values(r.veyraOffscreenEntities || {})];
  return nearestCabinetAtGlobal(r, all.filter(e => cabinetSupported(r, e)), ox + tx, oy + ty, activeFloor(r), ox, oy);
}
/** Synchronize legacy ownership hints with the same geometric coverage authority. */
export function refreshTerritoryLinks(r:RunState) {
  for(const e of Object.values(r.entities)) if(e.kind==='struct' && owned(e) && e.tx!==undefined && e.ty!==undefined) {
    const c=claimAt(r,e.tx,e.ty); if(c && c.id!==e.id)e.claim=c.id; else delete e.claim;
  }
}
/** Add empty storage to existing totems without moving a single old stack. */
export function initializeCabinets(r: RunState) {
  for (const e of [...Object.values(r.entities), ...Object.values(r.veyraOffscreenEntities || {})]) if(e.kind==='struct' && e.type==='claim' && !e.cabinet) {
    if(!e.c) e.c=mkContainer(r,'chest',24).id;
    e.cabinet={credit:{},legacy:true};
  }
}
type TerritoryPlan = { structures:Entity[]; cabinets:Entity[]; assigned:Map<string,Entity|null>; forecast:Map<string,{rates:Record<string,number>;hours:number;funded:boolean;count:number}> };
export function planTerritory(r:RunState):TerritoryPlan {
  const [ox, oy] = r.layoutId && isVeyra05Layout(r.layoutId) ? windowOrigin(r) : [0, 0];
  const all=[...Object.values(r.entities), ...Object.values(r.veyraOffscreenEntities || {})];
  const structures=all.filter(e=>e.kind==='struct'&&owned(e)&&(e.hp??0)>0&&(e.maxHp??0)>0&&e.tx!==undefined&&e.ty!==undefined);
  const cabinets=structures.filter(e=>cabinetSupported(r,e)), assigned=new Map<string,Entity|null>();
  const forecast=new Map<string,{rates:Record<string,number>;hours:number;funded:boolean;count:number}>();
  for(const c of cabinets)forecast.set(c.id,{rates:{},hours:0,funded:false,count:0});
  for(const e of structures){const [gx,gy]=territoryTileCoord(r,e,ox,oy);const c=nearestCabinetAtGlobal(r,cabinets,gx,gy,(e as any).floor??0,ox,oy);assigned.set(e.id,c);if(!c)continue;const f=forecast.get(c.id)!;f.count++;for(const [key,q] of STRUCTS[e.type!]?.cost||[])if(BAL.territory.materials.includes(key))f.rates[key]=(f.rates[key]||0)+q*BAL.territory.upkeepFractionPerDay/(24*HOUR);}
  for(const c of cabinets){const f=forecast.get(c.id)!;if(!c.c||!c.cabinet)continue;const entries=Object.entries(f.rates),ms=entries.length?Math.min(...entries.map(([k,rate])=>(countItem(r,c.c!,k)+(c.cabinet!.credit[k]||0))/rate)):Infinity;f.hours=ms/HOUR;f.funded=ms>=0.001;}
  return {structures,cabinets,assigned,forecast};
}
export function territoryRates(r: RunState,c:Entity):Record<string,number> {return planTerritory(r).forecast.get(c.id)?.rates||{};}
export function territoryForecast(r: RunState,c: Entity) {return planTerritory(r).forecast.get(c.id)||{rates:{},hours:0,funded:false,count:0};}
/** Read-only home maintenance view. Derived from the same planTerritory authority as upkeep and decay; never a second ledger. */
export type HomeStructureState = 'uncovered' | 'unfunded' | 'funded';
export type HomeCabinetState = 'idle' | 'unfunded' | 'low' | 'funded';
export const HOME_LOW_HOURS = 24;
export function homeStatus(r: RunState) {
  const plan = planTerritory(r);
  const cabinets = plan.cabinets.map(c => {
    const f = plan.forecast.get(c.id)!;
    const stock: Record<string, number> = {}, prepaid: Record<string, number> = {};
    for (const k of BAL.territory.materials) { const q = countItem(r, c.c!, k); if (q > 0) stock[k] = q; }
    for (const [k, q] of Object.entries(c.cabinet?.credit || {})) if (q > 1e-9) prepaid[k] = q;
    const per24h: Record<string, number> = {};
    for (const [k, rate] of Object.entries(f.rates)) per24h[k] = rate * 24 * HOUR;
    // The Cabinet is itself assigned to itself by planTerritory and pays its own upkeep (kept, not silently re-billed).
    // 'idle' means no OTHER structure is covered; self-only Cabinets therefore never report 'idle' while a foundation stands alone.
    const external = plan.structures.filter(e => e.id !== c.id && !(e.tx === c.tx && e.ty === c.ty) && plan.assigned.get(e.id)?.id === c.id).length; // foundation under the Cabinet supports it, it is not covered
    const state: HomeCabinetState = external === 0 ? 'idle' : !f.funded ? 'unfunded' : f.hours < HOME_LOW_HOURS ? 'low' : 'funded';
    return { id: c.id, tx: c.tx!, ty: c.ty!, state, hours: f.hours, funded: f.funded, count: f.count, external, selfOnly: external === 0, per24h, stock, prepaid };
  });
  const structures = plan.structures.map(e => {
    const c = plan.assigned.get(e.id) ?? null;
    const f = c ? plan.forecast.get(c.id)! : null;
    const funded = !!(c && f?.funded);
    const state: HomeStructureState = !c ? 'uncovered' : funded ? 'funded' : 'unfunded';
    const collapseHours = c ? BAL.territory.unfundedCollapseHours : BAL.territory.unprotectedCollapseHours;
    const hoursToCollapse = funded ? null : (e.hp! / e.maxHp!) * collapseHours;
    return { id: e.id, type: e.type!, name: STRUCTS[e.type!]?.name || e.type!, tx: e.tx!, ty: e.ty!, hp: e.hp!, maxHp: e.maxHp!, damaged: e.hp! < e.maxHp!, state, cabinetId: c?.id ?? null, hoursToCollapse, repairCost: structureRepairCost(e) };
  });
  return { cabinets, structures, uncoveredCount: structures.filter(s => s.state === 'uncovered').length };
}
/** Nearest owned structure to a tile, for the contextual HUD. */
export function nearestHomeStructure(r: RunState, tx: number, ty: number, maxTiles = 6) {
  let best: Entity | null = null, bestD = Infinity;
  for (const e of Object.values(r.entities)) {
    if (e.kind !== 'struct' || (e.owner !== undefined && e.owner !== 'player') || e.tx === undefined || e.ty === undefined || e.hp === undefined || STRUCTS[e.type!]?.item) continue;
    const d = Math.hypot(e.tx - tx, e.ty - ty);
    if (d <= maxTiles && (d < bestD || (d === bestD && e.id.localeCompare(best!.id) < 0))) { best = e; bestD = d; }
  }
  return best;
}
/** Bound at the first exhaustion or real structure collapse. */
export function territoryBoundary(r:RunState,limit:number) {
  let dt=limit;const plan=planTerritory(r);
  for(const f of plan.forecast.values()) if(f.funded && Number.isFinite(f.hours))dt=Math.min(dt,f.hours*HOUR);
  for(const e of plan.structures){const c=plan.assigned.get(e.id);if(!c||!plan.forecast.get(c.id)?.funded)dt=Math.min(dt,e.hp!/(e.maxHp!/(BAL.territory[c?'unfundedCollapseHours':'unprotectedCollapseHours']*HOUR)));}
  return dt;
}
const stationByProp:Record<string,string>={hearth:'campfire',forge:'furnace',furnace_big:'large_furnace',anvil:'workbench'};
/** Replacing a destroyed station reuses its authored hearth/anvil, a solid prop
 * under the original working entity. This is not permission to build on trees. */
export function authoredStationFootprint(poi:string,type:string,tx:number,ty:number,floor:number){
  return authoredPlan(poi)?.plan.props.some(p=>p.level===floor&&p.x===tx&&p.y===ty&&stationByProp[p.kind]===type)??false;
}
/** Keep the address of a destroyed, community-owned working site, never its
 * old fuel, paid queue or outputs. Those follow normal wreck custody. */
function noteLostWorksite(r:RunState,e:Entity,now:number){
  const c=e.owner?r.humanWorld?.communities[e.owner]:undefined;
  if(!c || !e.station || !c.workStations.includes(e.id) || !['campfire','workbench','furnace'].includes(e.type??''))return;
  const p=entityGlobalCoords(r,e);(c.lostWorksites??={})[e.id]={type:e.type!,tx:p.gtx,ty:p.gty,floor:p.floor};
  for(const id of c.memberIds){const h=r.humanWorld!.people[id];if(h?.occupation==='builder'&&h.state==='IDLE')h.nextThinkAt=now;}
  receipt(r,now,'human.worksite.lost',`${c.id}:${e.id}:${e.type}`);
}
export function destroyOffscreenStructure(r: RunState, e: Entity, now: number) {
  const off = r.veyraOffscreenEntities;
  if (!off || off[e.id] !== e || e.kind !== 'struct') return null;
  noteLostWorksite(r,e,now);
  const efl = (e as any).floor ?? 0;
  if (STRUCTS[e.type!]?.layer === 'floor') {
    for (const other of Object.values(off)) {
      if (other.id === e.id || other.tx !== e.tx || other.ty !== e.ty || ((other as any).floor ?? 0) !== efl) continue;
      if (other.type === 'claim' && other.cabinet?.legacy !== true) { destroyOffscreenStructure(r, other, now); receipt(r, now, 'territory.collapse', `${other.id}:lost foundation`); }
      else if (other.kind === 'struct' && STRUCTS[other.type!]?.layer === 'roof') { destroyOffscreenStructure(r, other, now); receipt(r, now, 'struct.destroyed', `${other.type}:lost support`); }
    }
  }
  const bag = bagStation(r, e, now, 'Wreckage');
  if (bag && r.entities[bag.id]) {
    if (efl) (bag as any).floor = efl;
    off[bag.id] = bag;
    delete r.entities[bag.id];
  }
  for (const other of allRunEntities(r)) {
    if (other.maintenance?.chestId === e.id) { delete other.maintenance.chestId; other.maintenance.enabled = false; }
    if (e.basePower) {
      if (other.turret?.generatorId === e.id) delete other.turret.generatorId;
      if (other.industrial?.generatorId === e.id) delete other.industrial.generatorId;
    }
  }
  delete off[e.id];
  for (const cid of [e.c, e.station?.fuelC, e.station?.outC]) if (cid) delete r.custody[cid];
  if (!Object.keys(off).length) delete r.veyraOffscreenEntities;
  return bag;
}
/** Integrate one bounded interval, debiting whole stacks against fractional prepaid credit. */
export function stepTerritory(r:RunState,dt:number,now:number,report?:string[]) {
  if(dt<=0)return false; const plan=planTerritory(r);
  const funded=new Set<string>();
  for(const c of plan.cabinets) { const f=plan.forecast.get(c.id)!; if(!f.funded || !c.c || !c.cabinet)continue; funded.add(c.id);
    for(const [key,rate] of Object.entries(f.rates)) {const need=rate*dt, old=c.cabinet.credit[key]||0, n=Math.max(0,Math.ceil(need-old-1e-9));
      if(n>0){removeItem(r,c.c,key,n);receipt(r,now-dt,'territory.upkeep',`${c.id}:${key}x${n}`);if(report){const prefix=`Cabinet ${c.tx},${c.ty}: ${ITEMS[key].name} spent `;const i=report.findIndex(line=>line.startsWith(prefix));const total=n+(i>=0?Number(report[i].slice(prefix.length)):0);if(i>=0)report[i]=prefix+total;else report.push(prefix+total);}}
      const credit=Math.max(0,old+n-need); if(credit<1e-9) delete c.cabinet.credit[key];else c.cabinet.credit[key]=credit;
    }
  }
  const collapsed:Entity[]=[];
  for(const e of plan.structures) {const c=plan.assigned.get(e.id);if(c&&funded.has(c.id))continue;const before=e.hp!;e.hp=Math.max(0,before-e.maxHp!*dt/(BAL.territory[c?'unfundedCollapseHours':'unprotectedCollapseHours']*HOUR));if(e.hp<=1e-7)collapsed.push(e);}
  const reasons=new Map(collapsed.map(e=>[e.id,plan.assigned.get(e.id)?'unfunded upkeep':'no cabinet coverage']));
  const directlyReported=new Set<string>();
  for(const e of collapsed) {
    if(r.entities[e.id]){directlyReported.add(e.id);const name=STRUCTS[e.type!]?.name||e.type,reason=reasons.get(e.id)!;destroyStructure(r,e,now);receipt(r,now,'territory.collapse',`${e.id}:${name}:${reason}`);if(report)report.push(`${name} collapsed: ${reason}.`);}
    else if(r.veyraOffscreenEntities?.[e.id]){directlyReported.add(e.id);const name=STRUCTS[e.type!]?.name||e.type,reason=reasons.get(e.id)!;destroyOffscreenStructure(r,e,now);receipt(r,now,'territory.collapse',`${e.id}:${name}:${reason}`);if(report)report.push(`${name} collapsed: ${reason}.`);}
  }
  if(report)for(const e of plan.structures)if(!r.entities[e.id]&&!r.veyraOffscreenEntities?.[e.id]&&!directlyReported.has(e.id))report.push(`${STRUCTS[e.type!]?.name||e.type} was lost with its foundation.`);
  return collapsed.length>0;
}
/** Same materials and HP restored as manual repair; never pays for a destroyed structure. */
export function structureRepairCost(e: Entity): [string, number][] {
  return (STRUCTS[e.type!]?.cost || []).map(([k,q]) => [k, Math.max(1, Math.ceil(q * 0.25))]);
}
/** Rough neutral-exposure forecast; not a safety guarantee or a simulation of combat/environment.
 *
 * CAL-01 / CAL-01.1: thirst is drained at the SAME season-dependent rate the offline settle
 * loop applies — `BAL.player.offlineThirstPerHour x climateAt(player tile).thirstMultiplier` —
 * and the forecast walks that rate across every calendar phase boundary inside the run.
 * CAL-01 C3 keeps the ORIGINAL meaning of the two depletion fields: `hungerHours` and
 * `thirstHours` are "hours until that meter would empty", never "hours left in the run". A
 * logout at h334 with full meters therefore reports ~24 h / ~16 h of depletion and an
 * `emptiesBeforeRunEnd: false` status, because the run expires first — capping them at the
 * 2 h remaining would make the menu claim "hunger empty ~2 h" when nothing empties.
 * Only `survivalHours` is bounded by the remaining run clock, since settlement itself stops
 * at expiry. The estimate is still APPROXIMATE and still ignores what it always ignored:
 * combat, fire, cold/radiation damage, supplies eaten or drunk, weather-driven local events,
 * changing shelter and everything else that can end a run earlier. */
export function offlineSurvivalEstimate(r: RunState) {
  const p=r.player, sheltered=isSheltered(r,p.x,p.y), b=BAL.player;
  const tx=Math.floor(p.x/TILE), ty=Math.floor(p.y/TILE);
  const expiry=r.startedAt-r.qaOffset+BAL.run.maxRunHours*HOUR;
  const runHoursLeft=Math.max(0,(expiry-r.clock.lastSimAt)/HOUR);
  // Depletion time of hunger: the stationarity assumption is unchanged by the calendar.
  const hungerHours=Math.max(0,p.hunger)/b.offlineHungerPerHour;
  // Depletion time of thirst: integrate the real per-phase rate inside the run, then — if the
  // meter would need longer — continue at the rate of the FINAL season phase (the calendar is
  // clamped at phase 7, so no imaginary ninth season is invented and nothing is granted).
  const logoutMultiplier=climateAt(r,tx,ty,r.clock.lastSimAt,'clear').thirstMultiplier;
  let thirst=Math.max(0,p.thirst), at=r.clock.lastSimAt, withinRunHours=0;
  let multiplier=logoutMultiplier, worstMultiplier=logoutMultiplier, leftHours=runHoursLeft;
  for (let guard=0; guard<phaseCount()+2 && thirst>1e-9 && leftHours>1e-9; guard++) {
    multiplier=climateAt(r,tx,ty,at,'clear').thirstMultiplier;
    if (multiplier>worstMultiplier) worstMultiplier=multiplier;
    const rate=b.offlineThirstPerHour*multiplier;           // points per hour, this phase
    if (!(rate>0)) break;
    const boundaryAt=phaseBoundaryAt(r,calendarAt(r,at).phaseIndex+1);
    const hoursHere=Math.min(leftHours, boundaryAt>at ? (boundaryAt-at)/HOUR : leftHours, thirst/rate);
    if (hoursHere<=0) break;
    thirst-=rate*hoursHere; leftHours-=hoursHere; withinRunHours+=hoursHere; at+=hoursHere*HOUR;
  }
  // Counterfactual tail: the meter does not empty before expiry, so its depletion time is
  // extrapolated at the final phase's own rate and reported as beyond the run end.
  const finalMultiplier=climateAt(r,tx,ty,Math.max(r.clock.lastSimAt,expiry-1),'clear').thirstMultiplier;
  const thirstHours=withinRunHours+(thirst>1e-9 && finalMultiplier>0 ? thirst/(b.offlineThirstPerHour*finalMultiplier) : 0);
  const damagePerHour=b.starveDamagePerMin*b.offlineDrainFactor*60;
  let survivalHours: number;
  if (!sheltered) survivalHours=Math.min(hungerHours,thirstHours)+Math.max(0,p.hp)/damagePerHour;
  else { const hpAtThirst=hungerHours<thirstHours ? Math.max(1,p.hp-(thirstHours-hungerHours)*damagePerHour) : p.hp; survivalHours=thirstHours+Math.max(0,hpAtThirst)/damagePerHour; }
  const tolerance=1e-9;
  return {hungerHours,thirstHours,
    // Settlement ends at the fixed 336 h wall time, so survival can never exceed it.
    survivalHours:p.dead?0:Math.min(survivalHours,runHoursLeft),sheltered,
    /** Local seasonal water demand at logout (1 = neutral season, >=1 in a hot season). */
    thirstMultiplier:logoutMultiplier,
    /** Highest local water demand anywhere in the forecast window (1 when no boundary is crossed). */
    thirstMultiplierHorizon:worstMultiplier,
    /** Hours of run clock that remain at logout (the forecast never outlives it). */
    runHoursLeft,
    /** True when the meter would really reach zero before the run's own end. */
    hungerEmptiesBeforeRunEnd:hungerHours<=runHoursLeft+tolerance,
    thirstEmptiesBeforeRunEnd:thirstHours<=runHoursLeft+tolerance,
    /** Depletion extends past the run end: the reported hours are counterfactual, not capped. */
    depletionBeyondRunEnd:Math.min(hungerHours,thirstHours)>runHoursLeft+tolerance,
    /** Explicit scope note for UI/owner handoff; this estimate models thirst and hunger only. */
    scope:'thirst+hunger only; ignores combat, fire, cold/radiation, supplies and season events beyond thirst' as const};
}
/** Both adapters supply roof coverage to the same room traversal. */
export function roofAt(r: RunState, x: number, y: number) {
  if (x < 0 || y < 0 || x >= WW || y >= WH) return false;
  return entsAt(r, x, y).some(e => e.kind === 'struct' && !!STRUCTS[e.type!]?.shelter) ||
    getWorld().buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
}
function roomWall(r: RunState, x: number, y: number) {
  if (x < 0 || y < 0 || x >= WW || y >= WH) return false;
  const t = effTile(r, x, y); if (t === T.PWALL || t === T.CLIFF) { const door=entsAt(r,x,y).find(e=>e.kind==='door'&&e.open);if(t!==T.PWALL||!door||r.terrain[y*WW+x]||!getWorld().statics.some(s=>s.kind==='door'&&s.tx===x&&s.ty===y))return true; }
  return entsAt(r,x,y).some(e => e.kind === 'struct' && !e.edge &&
    STRUCTS[e.type!]?.layer==='wall' && STRUCTS[e.type!]?.sealsRoom!==false &&
    !(e.type!.startsWith('door')&&e.open) || e.kind==='door'&&!e.open);
}
let roomCache: { run: RunState; start: number; cells: Set<number>; enclosed: boolean } | null = null;
/** Roofed connected room, bounded by world cells rather than an arbitrary size limit.
 * Closed physical walls/doors split rooms; open doors connect or expose them. */
export function roofRoom(r: RunState, px: number, py: number, fresh=false) {
  if(fresh)tileIndex=null; // explicit physical read after direct room-topology edits
  const sx = Math.floor(px / TILE), sy = Math.floor(py / TILE), start = sy * WW + sx;
  if (!fresh && roomCache?.run === r && roomCache.start === start) return roomCache;
  const cells = new Set<number>(); let enclosed = roofAt(r, sx, sy) && !roomWall(r, sx, sy);
  if (enclosed) {
    const queue = [start]; cells.add(start);
    for (let n = 0; n < queue.length; n++) {
      const i = queue[n], x = i % WW, y = Math.floor(i / WW);
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= WW || ny >= WH) { enclosed = false; continue; }
        if (edgeBlocksStep(r, x, y, dx, dy, 'seal')) continue;   // a thin wall, window or closed door on the border
        if (roomWall(r, nx, ny)) continue;
        if (!roofAt(r, nx, ny)) { enclosed = false; continue; }
        const j = ny * WW + nx; if (!cells.has(j)) { cells.add(j); queue.push(j); }
      }
    }
  }
  return roomCache = { run: r, start, cells, enclosed };
}
export function isSheltered(r: RunState, px: number, py: number) { return roofRoom(r, px, py).enclosed; }

/** Built wire-v1 nodes are physical tiles, not proximity links or POI circuits.
 * Player-only pressure plates are evaluated from actual position (same floor only), including the
 * stationary saved player during offline settlement. No speculative AI movement. */
function wireNodeBaseOn(r: RunState, e: Entity, entityBlockMap?: Map<string, number>, circuitOwner?:string): boolean {
  if (e.kind !== 'struct' || !['power_cable', 'power_switch', 'pressure_switch', 'ir_sensor'].includes(e.type || '') || (circuitOwner?e.owner!==circuitOwner:!owned(e)) || (e.hp ?? 0) <= 0 || e.tx === undefined || e.ty === undefined) return false;
  const np = entityGlobalCoords(r, e);
  if (np.onscreen && np.floor === activeFloor(r) && (!isVeyra05Layout(r.layoutId || '') || r.layoutId === getActiveLayout())) {
    const t = effTile(r, e.tx, e.ty), i = e.ty * WW + e.tx;
    if ([T.DEEP, T.SHALLOW, T.RIVER, T.ICE, T.LAVA, T.CLIFF, T.PWALL].includes(t) || [1, 2, 3, 4, 5].includes(blockGrid(r)[i])) return false;
  } else {
    const cell = globalCellTileAndClass(r, np.gtx, np.gty, np.floor, circuitOwner&&!entityBlockMap?allRunEntities(r):undefined, entityBlockMap);
    if ([T.DEEP, T.SHALLOW, T.RIVER, T.ICE, T.LAVA, T.CLIFF, T.PWALL].includes(cell.tile) || [1, 2, 3, 4, 5].includes(cell.cls)) return false;
  }
  if (e.type === 'power_switch') return !!e.wireSwitch?.on;
  if (e.type === 'pressure_switch') {
    if (r.player.dead || np.floor !== activeFloor(r)) return false;
    if (np.onscreen && (!isVeyra05Layout(r.layoutId || '') || r.layoutId === getActiveLayout())) {
      return Math.hypot(r.player.x - e.x, r.player.y - e.y) <= BAL.homeCircuit.plateRadius;
    }
    const [ox, oy] = isVeyra05Layout(r.layoutId || '') ? windowOrigin(r) : [0, 0];
    return Math.hypot(ox * TILE + r.player.x - np.gx, oy * TILE + r.player.y - np.gy) <= BAL.homeCircuit.plateRadius;
  }
  return true;
}

function wireNodeOn(r: RunState, e: Entity, entityBlockMap?: Map<string, number>, floorGraph?: FloorPowerGraph): boolean {
  if (!wireNodeBaseOn(r, e, entityBlockMap)) return false;
  if (e.type === 'ir_sensor') {
    const np = entityGlobalCoords(r, e);
    return np.onscreen && np.floor === activeFloor(r) ? irSensorConducts(r, e, floorGraph) : false;
  }
  return true;
}

type FloorPowerGraph = {
  all: Entity[];
  blockMap: Map<string, number>;
  generators: Entity[];
  gensByTile: Map<string, Entity[]>;
  relayCells: Map<string, Entity>;
  allNodeCells: Map<string, Entity>;
  touchByTile: Map<string, Entity[]>;
  irSensors: Entity[];
  doors: Entity[];
  turrets: Entity[];
  benches: Entity[];
};

function buildFloorPowerGraph(r: RunState, floor: number, entities?: Entity[], entityBlockMap?: Map<string, number>): FloorPowerGraph {
  const all = entities ?? allRunEntities(r);
  const blockMap = entityBlockMap ?? buildEntityBlockMap(r, all);
  const gph: FloorPowerGraph = {
    all,
    blockMap,
    generators: [],
    gensByTile: new Map(),
    relayCells: new Map(),
    allNodeCells: new Map(),
    touchByTile: new Map(),
    irSensors: [],
    doors: [],
    turrets: [],
    benches: [],
  };

  for (const e of all) {
    if (!owned(e) || (e.hp ?? 0) <= 0 || e.tx === undefined || e.ty === undefined) continue;
    const p = entityGlobalCoords(r, e);
    if (p.floor !== floor) continue;
    const tk = `${p.gtx},${p.gty}`;
    if (e.kind === 'struct' && e.basePower?.network === 'wire-v1') {
      gph.generators.push(e);
      const list = gph.gensByTile.get(tk);
      if (list) list.push(e); else gph.gensByTile.set(tk, [e]);
      continue;
    }
    if (e.kind === 'struct' && ['power_cable', 'power_switch', 'pressure_switch', 'ir_sensor'].includes(e.type || '')) {
      if (e.type === 'ir_sensor') {
        gph.irSensors.push(e);
      } else if (wireNodeBaseOn(r, e, blockMap)) {
        gph.allNodeCells.set(tk, e);
        gph.relayCells.set(tk, e);
      }
      continue;
    }
    if (e.type === 'door_powered' || e.type === 'arrow_turret' || e.type === 'workbench') {
      if (e.type === 'door_powered') gph.doors.push(e);
      else if (e.type === 'arrow_turret') gph.turrets.push(e);
      else gph.benches.push(e);
      const list = gph.touchByTile.get(tk);
      if (list) list.push(e); else gph.touchByTile.set(tk, [e]);
    }
  }
  // Pass 2: evaluate IR sensors using gph (relays never include ir_sensors, so zero recursion).
  for (const s of gph.irSensors) {
    if (!s.irSensor?.enabled) continue;
    const sp = entityGlobalCoords(r, s);
    if (sp.onscreen && sp.floor === activeFloor(r) && wireNodeBaseOn(r, s, blockMap) && irSensorConducts(r, s, gph)) {
      gph.allNodeCells.set(`${sp.gtx},${sp.gty}`, s);
    }
  }
  return gph;
}

function collectTouchingGens(
  gtx: number,
  gty: number,
  gensByTile: Map<string, Entity[]>,
  out: Entity[],
  seenGen: Set<string>,
) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const gs = gensByTile.get(`${gtx + dx},${gty + dy}`);
    if (!gs) continue;
    for (const g of gs) if (!seenGen.has(g.id)) { seenGen.add(g.id); out.push(g); }
  }
}

/** B02-P1 infrared sensor (ir-v1). Cable-only relay BFS: sensors never relay for each other, so claim, path and
 * conduction never depend on each other (no recursion). Values are SOH_PROVISIONAL in balance irSensorV1. */
function wireRelayOn(r: RunState, n: Entity, entityBlockMap?: Map<string, number>): boolean {
  return n.type !== 'ir_sensor' && wireNodeOn(r, n, entityBlockMap);
}
/** The generator whose cable path reaches this sensor (ignores sensor conduction). Prefers a fuelled, enabled one. */
export function sensorGenerator(r: RunState, sensor: Entity, floorGraph?: FloorPowerGraph): Entity | undefined {
  if (sensor.tx === undefined || sensor.ty === undefined) return undefined;
  const sp = entityGlobalCoords(r, sensor);
  const gph = floorGraph ?? buildFloorPowerGraph(r, sp.floor);
  const found: Entity[] = [];
  const seenGen = new Set<string>();
  const q: Entity[] = [];
  const seen = new Set<string>();
  collectTouchingGens(sp.gtx, sp.gty, gph.gensByTile, found, seenGen);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = gph.relayCells.get(`${sp.gtx + dx},${sp.gty + dy}`);
    if (nx && !seen.has(nx.id)) { seen.add(nx.id); q.push(nx); }
  }
  for (let h = 0; h < q.length; h++) {
    const n = q[h], np = entityGlobalCoords(r, n);
    collectTouchingGens(np.gtx, np.gty, gph.gensByTile, found, seenGen);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = gph.relayCells.get(`${np.gtx + dx},${np.gty + dy}`);
      if (nx && !seen.has(nx.id)) { seen.add(nx.id); q.push(nx); }
    }
  }
  found.sort((a, b) => a.id.localeCompare(b.id));
  return found.find(g => g.basePower?.enabled && hasPowerFuel(r, g)) ?? found[0];
}
/** Enabled sensors on this generator claim capacity in ID order, up to the generator's capacity. Fuel-gated. */
export function sensorClaims(r: RunState, g: Entity, floorGraph?: FloorPowerGraph): Entity[] {
  if (!g.basePower?.enabled || !owned(g) || (g.hp ?? 1) <= 0 || !hasPowerFuel(r, g) || g.tx === undefined || g.ty === undefined) return [];
  const gp = entityGlobalCoords(r, g);
  const gph = floorGraph ?? buildFloorPowerGraph(r, gp.floor);
  if (!gph.irSensors.length) return [];
  // BFS from generator over relayCells to gather candidate sensors on this component
  const sensorCoords = new Map<string, Entity[]>();
  for (const s of gph.irSensors) {
    if (!s.irSensor?.enabled) continue;
    const sp = entityGlobalCoords(r, s);
    const k = `${sp.gtx},${sp.gty}`;
    const list = sensorCoords.get(k);
    if (list) list.push(s); else sensorCoords.set(k, [s]);
  }
  if (!sensorCoords.size) return [];
  const cand: Entity[] = [];
  const seenCand = new Set<string>();
  const q: Entity[] = [];
  const seen = new Set<string>();
  const harvestSensorsNear = (tx: number, ty: number) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const list = sensorCoords.get(`${tx + dx},${ty + dy}`);
      if (list) for (const s of list) if (!seenCand.has(s.id)) { seenCand.add(s.id); cand.push(s); }
    }
  };
  harvestSensorsNear(gp.gtx, gp.gty);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = gph.relayCells.get(`${gp.gtx + dx},${gp.gty + dy}`);
    if (nx && !seen.has(nx.id)) { seen.add(nx.id); q.push(nx); }
  }
  for (let h = 0; h < q.length; h++) {
    const n = q[h], np = entityGlobalCoords(r, n);
    harvestSensorsNear(np.gtx, np.gty);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = gph.relayCells.get(`${np.gtx + dx},${np.gty + dy}`);
      if (nx && !seen.has(nx.id)) { seen.add(nx.id); q.push(nx); }
    }
  }
  return cand
    .filter(e => sensorGenerator(r, e, gph)?.id === g.id)
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, Math.floor((g.basePower.capacity ?? 1) / BAL.irSensorV1.capacitySlots));
}
/** Line of sight and range only: walls and solid blocks stop it; sleeping and offline-unresolved monsters are never sensed. */
export function irSensorSees(r: RunState, e: Entity): { visible: boolean; blockedInRange: boolean } {
  const range = BAL.irSensorV1.rangeTiles * TILE; let visible = false, blockedInRange = false;
  const ep = entityGlobalCoords(r, e);
  const check = (p: { x: number; y: number }) => {
    if (dist(e.x, e.y, p.x, p.y) > range) return;
    if (clearPhysicalLine(r, e, p, true, true)) visible = true; else blockedInRange = true;
  };
  if (!r.player.dead && activeFloor(r) === ep.floor && ep.onscreen) check(r.player);
  for (const m of r.creatures) {
    if (m.state !== 'dead' && m.state !== 'sleep' && m.offlineUnresolvedAt === undefined && ((m as any).floor ?? 0) === ep.floor && (CREATURES[m.type]?.aggro || (m as any).prov)) {
      if (ep.onscreen && ep.floor === activeFloor(r)) check(m);
    }
  }
  return { visible, blockedInRange };
}
export function irSensorConducts(r: RunState, e: Entity, floorGraph?: FloorPowerGraph): boolean {
  if (!e.irSensor?.enabled) return false;
  const g = sensorGenerator(r, e, floorGraph); if (!g) return false;
  if (!sensorClaims(r, g, floorGraph).some(x => x.id === e.id)) return false;
  return irSensorSees(r, e).visible;
}
export function irSensorStatus(r: RunState, e: Entity): string {
  if (!e.irSensor) return 'Not installed'; if (!e.irSensor.enabled) return 'Off';
  const g = sensorGenerator(r, e); if (!g) return 'No cable to a generator';
  if (!g.basePower?.enabled) return 'Generator off'; if (!hasPowerFuel(r, g)) return 'No fuel';
  if (!sensorClaims(r, g).some(x => x.id === e.id)) return 'Capacity full';
  const v = irSensorSees(r, e); return v.visible ? 'Target in clear line: conducting' : v.blockedInRange ? 'Blocked by wall: not conducting' : 'Watching: clear';
}
/** B04-P3 downstream readout for the sensor prompt: only real powered doors on the same wire-v1 network, and only while conducting. */
/** B04-P4 sprite state for the sensor: same branches as irSensorStatus, returned as a key. */
export function irSensorVisual(r: RunState, e: Entity): 'off' | 'unpowered' | 'ready' | 'detect' | 'blocked' {
  if (!e.irSensor || !e.irSensor.enabled) return 'off';
  const g = sensorGenerator(r, e);
  if (!g || !g.basePower?.enabled || !hasPowerFuel(r, g) || !sensorClaims(r, g).some(x => x.id === e.id)) return 'unpowered';
  const v = irSensorSees(r, e); return v.visible ? 'detect' : v.blockedInRange ? 'blocked' : 'ready';
}
export function irSensorDownstream(r: RunState, e: Entity): string {
  if (!irSensorConducts(r, e)) return '';
  // B04-P4: count only doors fed by THIS sensor's generator network (not any powered door in the run).
  const g = sensorGenerator(r, e);
  const doors = allRunEntities(r).filter(d => d.type === 'door_powered' && owned(d) && (d.hp ?? 0) > 0 && electricDoorGenerator(r, d)?.id === g?.id && electricDoorPowered(r, d)).length;
  return doors ? `, powers ${doors} door${doors > 1 ? 's' : ''}` : ', no powered door on this network';
}
export function wireReachable(r: RunState, g: Entity, e: Entity, floorGraph?: ReturnType<typeof buildFloorPowerGraph>): boolean {
  if (!g.basePower || g.basePower.network !== 'wire-v1' || !owned(g) || !owned(e) || (g.hp ?? 0) <= 0 || (e.hp ?? 0) <= 0 || g.tx === undefined || g.ty === undefined || e.tx === undefined || e.ty === undefined) return false;
  const gp = entityGlobalCoords(r, g), ep = entityGlobalCoords(r, e);
  if (gp.floor !== ep.floor) return false;
  const cells = floorGraph?.allNodeCells ?? (() => {
    const all = allRunEntities(r);
    const blockMap = buildEntityBlockMap(r, all);
    const map = new Map<string, Entity>();
    for (const n of all) {
      if (!wireNodeOn(r, n, blockMap)) continue;
      const p = entityGlobalCoords(r, n);
      if (p.floor === gp.floor) map.set(`${p.gtx},${p.gty}`, n);
    }
    return map;
  })();
  const q: Entity[] = [], seen = new Set<string>();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = cells.get(`${gp.gtx + dx},${gp.gty + dy}`);
    if (n && !seen.has(n.id)) { seen.add(n.id); q.push(n); }
  }
  for (let head = 0; head < q.length; head++) {
    const n = q[head], np = entityGlobalCoords(r, n);
    if (Math.abs(np.gtx - ep.gtx) + Math.abs(np.gty - ep.gty) === 1) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = cells.get(`${np.gtx + dx},${np.gty + dy}`);
      if (next && !seen.has(next.id)) { seen.add(next.id); q.push(next); }
    }
  }
  return false;
}
/** An electric door is assigned to the lowest stable connected generator ID. */
export function electricDoorGenerator(r: RunState, e: Entity, floorGraph?: ReturnType<typeof buildFloorPowerGraph>): Entity | undefined {
  if (!owned(e) || (e.hp ?? 0) <= 0 || e.tx === undefined || e.ty === undefined) return undefined;
  const ep = entityGlobalCoords(r, e);
  const gph = floorGraph ?? buildFloorPowerGraph(r, ep.floor);
  const found: Entity[] = [], seenGen = new Set<string>();
  const q: Entity[] = [], seen = new Set<string>();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = gph.allNodeCells.get(`${ep.gtx + dx},${ep.gty + dy}`);
    if (n && !seen.has(n.id)) { seen.add(n.id); q.push(n); }
  }
  for (let head = 0; head < q.length; head++) {
    const n = q[head], np = entityGlobalCoords(r, n);
    collectTouchingGens(np.gtx, np.gty, gph.gensByTile, found, seenGen);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = gph.allNodeCells.get(`${np.gtx + dx},${np.gty + dy}`);
      if (next && !seen.has(next.id)) { seen.add(next.id); q.push(next); }
    }
  }
  found.sort((a, b) => a.id.localeCompare(b.id));
  return found[0];
}
export function electricDoorPowered(r: RunState, e: Entity, online = true): boolean {
  const g = electricDoorGenerator(r, e); return !!g && powerAllocation(r, g, online).includes(e);
}
export function electricInterior(r: RunState, e: Entity): boolean {
  if (((e as any).floor ?? 0) !== activeFloor(r) || r.entities[e.id] !== e) return false;
  const v = e.electricDoor?.interior; if (!v) return false; const dx = r.player.x - e.x, dy = r.player.y - e.y;
  return dx * v[0] + dy * v[1] >= TILE * BAL.homeCircuit.interiorDepthTiles && Math.abs(dx * v[1] - dy * v[0]) < TILE * BAL.homeCircuit.interiorHalfWidthTiles;
}
export function syncElectricDoors(r: RunState, now: number, online = true): string[] {
  const closed: string[] = [];
  for (const e of allRunEntities(r)) {
    if (e.electricDoor && e.open && !electricDoorPowered(r, e, online) && (e.electricDoor.releaseUntil ?? 0) <= now && !doorwayOccupied(r, e)) {
      e.open = false; closed.push(e.id);
    }
  }
  if (closed.length) markDirty();
  return closed;
}

/** Optional industrial power shares real capacity with existing turret loads.
 * Both wire-v1 and legacy pre-wire links enforce Map-owned and runtime obstacles across floors and offscreen boundaries. */
export function connectedPower(r: RunState, g: Entity, e: Entity, floorGraph?: ReturnType<typeof buildFloorPowerGraph>) {
  if (!g.basePower || g.type !== 'base_generator' || !owned(g) || (g.hp ?? 0) <= 0) return false;
  if (g.basePower.network === 'wire-v1') return wireReachable(r, g, e, floorGraph);
  if (!owned(e) || (e.hp ?? 1) <= 0) return false;
  const gp = entityGlobalCoords(r, g), ep = entityGlobalCoords(r, e);
  if (gp.floor !== ep.floor || dist(gp.gx, gp.gy, ep.gx, ep.gy) > BAL.industrialPower.connectionTiles * TILE) return false;
  return clearGlobalPhysicalLine(r, e, g, floorGraph?.all, floorGraph?.blockMap);
}
export function hasPowerFuel(r: RunState, g: Entity) {
  return !!g.basePower && !!g.c && (g.basePower.energy > 1e-8 || C(r, g.c).slots.some(s => s && !s.production && !!ITEMS[s.key]?.fuel));
}
/** A dedicated three-terminal yard circuit, electrically isolated from player wiring. */
export function connectedWorkLight(r:RunState,g:Entity){
  const light=findRunEntity(r,g.basePower?.workLightId);
  const wire=findRunEntity(r,light?.workLight?.cableId);
  if(g.type!=='base_generator' || g.basePower?.network!=='wire-v1' || !g.owner?.startsWith('com:') ||
    light?.type!=='torch_post' || light.workLight?.generatorId!==g.id || wire?.type!=='power_cable')return undefined;
  if([g,wire,light].some(e=>e.owner!==g.owner || (e.hp??0)<=0))return undefined;
  const [a,b,c]=[g,wire,light].map(e=>entityGlobalCoords(r,e));
  const adjacent=(p:typeof b)=>p.floor===b.floor && Math.abs(p.gtx-b.gtx)+Math.abs(p.gty-b.gty)===1;
  return adjacent(a)&&adjacent(c)&&wireNodeBaseOn(r,wire,undefined,g.owner)?light:undefined;
}
export function workLightPowered(r:RunState,e:Entity){
  const g=findRunEntity(r,e.workLight?.generatorId);
  return !!g?.basePower?.enabled && hasPowerFuel(r,g) && connectedWorkLight(r,g)===e;
}
/** Stable allocation order; priority is a player choice, not a magic extra load. */
export function powerAllocation(r: RunState, g: Entity, _online = true, floorGraph?: FloorPowerGraph): Entity[] {
  if (!g.basePower?.enabled || (g.hp ?? 1) <= 0 || !hasPowerFuel(r, g)) return [];
  if (!owned(g)){const lamp=connectedWorkLight(r,g);return lamp?[lamp]:[];}
  const gp = entityGlobalCoords(r, g);
  const gph = floorGraph ?? buildFloorPowerGraph(r, gp.floor);
  const sensors = g.basePower.network === 'wire-v1' ? sensorClaims(r, g, gph) : [];
  const freeCapacity = (g.basePower.capacity ?? 1) - sensors.length;
  // W07 Network A: an armed, supplied, wired turret reserves capacity and burns fuel whether or not the player is online.
  // Firing stays online-only (tickTurrets), but the draw must not vanish when the player leaves: offline and online share one allocation.
  const choices: Entity[] = [];
  if (g.basePower.network === 'wire-v1') {
    // Single component BFS discovers every reachable turret, industrial bench, and powered door in O(component).
    const q: Entity[] = [], seen = new Set<string>(), reachedSet = new Set<string>();
    const addTouch = (tx: number, ty: number) => {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const list = gph.touchByTile.get(`${tx + dx},${ty + dy}`);
        if (list) for (const item of list) reachedSet.add(item.id);
      }
    };
    addTouch(gp.gtx, gp.gty);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = gph.allNodeCells.get(`${gp.gtx + dx},${gp.gty + dy}`);
      if (n && !seen.has(n.id)) { seen.add(n.id); q.push(n); }
    }
    for (let head = 0; head < q.length; head++) {
      const n = q[head], np = entityGlobalCoords(r, n);
      addTouch(np.gtx, np.gty);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = gph.allNodeCells.get(`${np.gtx + dx},${np.gty + dy}`);
        if (next && !seen.has(next.id)) { seen.add(next.id); q.push(next); }
      }
    }
    for (const e of gph.turrets) {
      if (reachedSet.has(e.id) && e.turret?.enabled && e.turret.generatorId === g.id && !!e.c && countItem(r, e.c, 'arrow') > 0) choices.push(e);
    }
    for (const e of gph.benches) {
      if (reachedSet.has(e.id) && e.industrial?.enabled && e.industrial.generatorId === g.id && !!e.station?.queue[0] && e.station.queue[0].left > 0) choices.push(e);
    }
    for (const e of gph.doors) {
      if (reachedSet.has(e.id) && e.electricDoor && electricDoorGenerator(r, e, gph)?.id === g.id) choices.push(e);
    }
  } else {
    for (const e of [...gph.turrets, ...gph.benches]) {
      const isActive =
        (e.turret?.enabled && e.turret.generatorId === g.id && !!e.c && countItem(r, e.c, 'arrow') > 0) ||
        (e.type === 'workbench' && e.industrial?.enabled && e.industrial.generatorId === g.id && !!e.station?.queue[0] && e.station.queue[0].left > 0);
      if (isActive && connectedPower(r, g, e, gph)) choices.push(e);
    }
  }
  const priority = g.basePower.priority ?? 'defense';
  choices.sort((a, b) => {
    const rank = (e: Entity) => priority === 'defense' ? (e.turret ? 0 : e.electricDoor ? 1 : 2) : (e.industrial ? 0 : e.electricDoor ? 1 : 2);
    return rank(a) - rank(b) || a.id.localeCompare(b.id);
  });
  return [...sensors, ...choices.slice(0, Math.max(0, freeCapacity))];
}
export function industrialStatus(r:RunState,e:Entity):string {
  if(!e.industrial)return 'Not installed';if(!e.industrial.enabled)return 'Off';
  const g=findRunEntity(r,e.industrial.generatorId);
  if(!g?.basePower || g.type!=='base_generator' || !owned(g))return 'No generator';
  if(!connectedPower(r,g,e))return 'Connection blocked';if(!g.basePower.enabled)return 'Generator off';
  if(!hasPowerFuel(r,g))return 'No power';if(!e.station?.queue[0] || e.station.queue[0].left<=0)return 'Idle';
  return powerAllocation(r,g).includes(e)?'Powered':'Capacity allocated elsewhere';
}
export function turretStatus(r: RunState, e: Entity): string {
  const t=e.turret; if (!t?.enabled) return 'Off'; const g=findRunEntity(r,t.generatorId);
  if (!g?.basePower || g.type!=='base_generator' || !owned(g)) return 'No generator';
  if (!connectedPower(r,g,e)) return 'Connection blocked';
  if (!g.basePower.enabled) return 'Generator off'; if (!hasPowerFuel(r,g)) return 'No power';
  if (!e.c || countItem(r,e.c,'arrow')<1) return 'No arrows';
  if(!powerAllocation(r,g).includes(e))return 'Capacity allocated elsewhere'; return 'Ready';
}
/** Split the common timeline at the next generator fuel boundary. */
export function basePowerBoundary(r: RunState, limit: number, online = true): number {return timedWorldWork('basePowerBoundary',()=>{
  let result = limit;
  const all = allRunEntities(r);
  let blockMap: Map<string, number> | undefined;
  const graphs = new Map<number, FloorPowerGraph>();
  for (const g of all) {
    if (!g.basePower?.enabled || !g.c) continue;
    let fuel = g.basePower.energy;
    if (fuel <= 1e-8) {
      const s = C(r, g.c).slots.find(s => s && !s.production && ITEMS[s.key]?.fuel);
      fuel = s ? ITEMS[s.key].fuel! * 1000 : 0;
    }
    if (fuel > 1e-8) {
      const fl = entityGlobalCoords(r, g).floor;
      let gph = graphs.get(fl);
      if (!gph && owned(g)) {
        blockMap ??= buildEntityBlockMap(r, all);
        gph = buildFloorPowerGraph(r, fl, all, blockMap);
        graphs.set(fl, gph);
      }
      result = Math.min(result, fuel / Math.max(1, powerAllocation(r, g, online, gph).length));
    }
  }
  return result;
});}
/** Fuel is consumed exactly once over each chronological interval. */
export function stepBasePower(r: RunState, dt: number, now: number, online = true) {return timedWorldWork('stepBasePower',()=>{
  const all = allRunEntities(r);
  const gens = all.filter(e => e.basePower?.enabled && !!e.c);
  if (!gens.length) return;
  let blockMap:Map<string,number>|undefined;
  const graphs = new Map<number, FloorPowerGraph>();
  const dirtyFloors = new Set<number>();
  for (const e of gens) {
    const power = e.basePower;
    if (!power?.enabled || !e.c) continue;
    if(!hasPowerFuel(r,e))continue;
    const fl = entityGlobalCoords(r, e).floor;
    let gph = dirtyFloors.has(fl) ? undefined : graphs.get(fl);
    if (!gph && owned(e)) {
      blockMap??=buildEntityBlockMap(r,all);
      gph = buildFloorPowerGraph(r, fl, all, blockMap);
      graphs.set(fl, gph);
      dirtyFloors.delete(fl);
    }
    const load = Math.max(1, powerAllocation(r, e, online, gph).length);
    let left = dt * load;
    while (left > 1e-8) {
      if (power.energy <= 1e-8) {
        const slot = C(r, e.c).slots.find(s => s && !s.production && ITEMS[s.key]?.fuel);
        if (!slot) { power.energy = 0; break; }
        power.energy = ITEMS[slot.key].fuel! * 1000;
        const key = slot.key;
        if(--slot.qty===0){const slots=C(r,e.c).slots;slots[slots.indexOf(slot)]=null;}
        receipt(r, now - left / load, 'power.fuel', `${e.id}:${key}`);
        if(power.workLightId)receipt(r,now-left/load,'power.yard.burn',JSON.stringify({generator:e.id,tank:e.c,uid:slot.uid,key,ms:power.energy}));
      }
      const used = Math.min(left, power.energy);
      power.energy -= used;
      left -= used;
    }
    if (!hasPowerFuel(r, e)) dirtyFloors.add(fl);
  }
});}

// ---------------- custody (K1) ----------------
export const C = (r: RunState, id: string): Container => typeof id === 'string' && Object.prototype.hasOwnProperty.call(r.custody, id) ? r.custody[id] : undefined as unknown as Container;
export function countItem(r: RunState, cid: string, key: string) { return C(r, cid).slots.reduce((a, s) => a + (s && s.key === key ? s.qty : 0), 0); }
export function spaceFor(r: RunState, cid: string, key: string) {
  const d = ITEMS[key]; const uniqueCard=isAccessCard(key)&&r.poiAccessVersion==='poi-access-v1'; let n = 0; for (const s of C(r, cid).slots) { if (!s) n += uniqueCard?1:d.max; else if (!uniqueCard && s.key === key && d.max > 1 && s.production === undefined && s.meta === undefined && s.dur === undefined && s.charge === undefined && !d.dur && !d.charge) n += d.max - s.qty; } return n;
}
/** Adds qty; returns leftover that did not fit (caller decides what to do — never silently deleted). */
export function addItem(r: RunState, cid: string, key: string, qty: number, tmpl?: Partial<Stack>): number {
  qty = Math.ceil(qty * liveItemPer(key)); key = liveItemId(key);
  const d = ITEMS[key]; const c = C(r, cid);
  if (!(isAccessCard(key)&&r.poiAccessVersion==='poi-access-v1') && d.max > 1 && !d.dur && !d.charge && tmpl?.production === undefined && tmpl?.meta === undefined && tmpl?.dur === undefined && tmpl?.charge === undefined) for (const s of c.slots) if (s && s.key === key && s.production === undefined && s.meta === undefined && s.dur === undefined && s.charge === undefined && s.qty < d.max && qty > 0) { const m = Math.min(qty, d.max - s.qty); s.qty += m; qty -= m; }
  for (let i = 0; i < c.slots.length && qty > 0; i++) if (!c.slots[i]) { const m = Math.min(qty, isAccessCard(key)&&r.poiAccessVersion==='poi-access-v1'?1:d.max); const s = mkStack(r, key, m, tmpl?.meta); if (tmpl?.production) s.production = { ...tmpl.production }; if (tmpl?.charge !== undefined) s.charge = tmpl.charge; if (tmpl?.dur !== undefined) s.dur = tmpl.dur; if (tmpl?.made && d.creatorCore) s.made = true; c.slots[i] = s; qty -= m; }
  return qty;
}
/** K1 custody law: a whole stack moved into an EMPTY slot keeps its UID — the move is one custody
 * transfer, never a re-mint of the item. Only when no empty slot exists may a stackable stack merge
 * into receivers (receivers keep their UIDs; the source stack lineage retires entirely, never duplicated).
 * Sole caller: the pickup path (engine.ts, case 'pickup'). */
export function addStack(r: RunState, cid: string, s: Stack): boolean {
  const c = C(r, cid); const d = ITEMS[s.key];
  const i = c.slots.indexOf(null);
  if (i >= 0) { c.slots[i] = s; return true; }
  // No empty slot: legitimate merge-lineage for stackable stacks (exact material conservation;
  // the source stack is consumed by the caller after this returns true).
  if (!isAccessCard(s.key) && d.max > 1 && s.production === undefined && s.meta === undefined && s.dur === undefined && s.charge === undefined) { const room = spaceFor(r, cid, s.key); if (room >= s.qty) { addItem(r, cid, s.key, s.qty); return true; } }
  return false;
}
// Unique or stateful stacks must never be merged into a different instance.
function mergeable(a: Stack, b: Stack) {
  return a.key === b.key && !isAccessCard(a.key) && ITEMS[a.key].max > 1 && a.production === undefined && b.production === undefined && a.meta === undefined && b.meta === undefined &&
    a.dur === undefined && b.dur === undefined && a.charge === undefined && b.charge === undefined;
}
/** A stack with no per-instance state: safe to pour into another stack of the same item. */
function plainStackable(s: Stack) {
  return !isAccessCard(s.key) && ITEMS[s.key].max > 1 && s.production === undefined && s.meta === undefined && s.dur === undefined && s.charge === undefined;
}
function portion(r: RunState, s: Stack, qty: number): Stack {
  return { ...s, uid: uid(r, 's'), qty };
}
/** Reserve exactly the paid physical stacks; split only when part of a stack is paid. */
/** Every output a recipe commits together (single-output recipes return one entry). */
export function recipeOutputs(rc: { out: string; qty: number; outs?: [string, number][] }): [string, number][] {
  return rc.outs ?? [[rc.out, rc.qty]];
}
export function reserveInputs(r: RunState, ins: [string, number][], cid = 'inv', unclaimedOnly=false): Stack[] {
  const c = C(r, cid); const reserved: Stack[] = [];
  for (const [key, amount] of ins) {
    let left = amount;
    for (let i = c.slots.length - 1; i >= 0 && left > 0; i--) {
      const s = c.slots[i]; if (!s || (unclaimedOnly&&s.production) || s.key !== key) continue;
      const n = Math.min(left, s.qty);
      if (n === s.qty) { reserved.push(s); c.slots[i] = null; }
      else { reserved.push(portion(r, s, n)); s.qty -= n; }
      left -= n;
    }
    if (left) throw new Error('reservation underflow');
  }
  return reserved;
}
/** Return original instances without merging. Full inventories produce physical drops. */
/** Item set v3: a stack that sat inside a queued job (reserved input) was never in a container, so the save migration
 *  did not touch it. When it re-enters the world it becomes its successor IN PLACE — same uid, value-preserving count. */
export function liveStackInPlace(stack: Stack): Stack {
  if (!isRetiredLive(stack.key)) return stack;
  const from = ITEMS[stack.key], toKey = liveItemId(stack.key), to = ITEMS[toKey];
  stack.qty = Math.min(to.max, Math.ceil(stack.qty * liveItemPer(stack.key)));
  if (to.dur) stack.dur = from?.dur && Number.isFinite(stack.dur) ? Math.max(1, Math.min(to.dur, Math.round(stack.dur! / from.dur * to.dur))) : to.dur; else delete stack.dur;
  if (!to.charge && !isAccessCard(toKey)) delete stack.charge;
  delete stack.meta; stack.key = toKey; return stack;
}
function returnReservations(r: RunState, stacks: Stack[], x: number, y: number, now: number) {
  const inv = C(r, 'inv');
  for (const stack of stacks) {
    liveStackInPlace(stack);
    const slot = inv.slots.indexOf(null);
    if (slot >= 0) inv.slots[slot] = stack;
    else dropStackEntity(r, stack, x, y, now);
  }
}
export function removeItem(r: RunState, cid: string, key: string, qty: number) {
  const c = C(r, cid); for (let i = c.slots.length - 1; i >= 0 && qty > 0; i--) { const s = c.slots[i]; if (s && s.key === key) { const m = Math.min(qty, s.qty); s.qty -= m; qty -= m; if (s.qty <= 0) c.slots[i] = null; } }
  if (qty > 0) throw new Error('removeItem underflow — validation bug');
}
export function invWeight(r: RunState) { let w = 0; for (const cid of ['inv', 'eq']) for (const s of C(r, cid).slots) if (s) w += ITEMS[s.key].w * s.qty; return w; }
export function carryLimit(r: RunState) { return BAL.player.carryLimit + C(r, 'eq').slots.reduce((sum, s) => sum + (s ? ITEMS[s.key].carryBonus ?? 0 : 0), 0); }
export function cartLimit(e: Entity | undefined) { return e?.deployed?.upgrade === 'freight' ? BAL.cart.freightMaxWeight : BAL.cart.maxWeight; }
export function cartWeight(r: RunState, cid: string) { return C(r, cid).slots.reduce((a, s) => a + (s ? ITEMS[s.key].w * s.qty : 0), 0); }
export function hasAll(r: RunState, cid: string, ins: [string, number][]) { return ins.every(([k, q]) => countItem(r, cid, k) >= q); }
export function spawnDrop(r: RunState, key: string, qty: number, x: number, y: number, now: number, tmpl?: Partial<Stack>, burst = true): Entity {
  qty = Math.ceil(qty * liveItemPer(key)); key = liveItemId(key);
  if (loreFell && !loreFell.includes(key)) loreFell.push(key);
  const max = isAccessCard(key)&&r.poiAccessVersion==='poi-access-v1' ? 1 : ITEMS[key].max;
  if (qty > max) { const first = spawnDrop(r, key, max, x, y, now, tmpl, burst); spawnDrop(r, key, qty - max, x, y, now, tmpl, burst); return first; }
  const c = mkContainer(r, 'drop', 1); const s = mkStack(r, key, qty, tmpl?.meta); if (tmpl?.production) s.production = { ...tmpl.production }; if (tmpl?.charge !== undefined) s.charge = tmpl.charge; if (tmpl?.dur !== undefined) s.dur = tmpl.dur; c.slots[0] = s;
  const a = rngNext(r) * Math.PI * 2, sp = burst ? 30 + rngNext(r) * 40 : 0;
  const e: Entity = { id: uid(r, 'd'), kind: 'drop', x, y, c: c.id, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, born: now }; if (r.veyraFloor) (e as any).floor = r.veyraFloor; r.entities[e.id] = e; return e;
}
function dropStackEntity(r: RunState, s: Stack, x: number, y: number, now: number) { const c = mkContainer(r, 'drop', 1); c.slots[0] = s; const e: Entity = { id: uid(r, 'd'), kind: 'drop', x, y, c: c.id, vx: 0, vy: 0, born: now }; if (r.veyraFloor) (e as any).floor = r.veyraFloor; r.entities[e.id] = e; return e; }
function giveOrDrop(r: RunState, key: string, qty: number, now: number, tmpl?: Partial<Stack>) { const left = addItem(r, 'inv', key, qty, tmpl); if (left > 0) spawnDrop(r, key, left, r.player.x, r.player.y, now, tmpl); }
/** Move an entire container's contents into a physical bag at (x,y) — used for death/reclaim/destroyed chests. No deletion, no duplication. */
export function bagContainers(r: RunState, cids: string[], x: number, y: number, now: number, label: string, extra: Stack[] = [], legacyJobs?: Entity['legacyJobs'], force = false) {
  const stacks: Stack[] = [...extra]; for (const cid of cids) { const c = C(r, cid); if (!c) continue; for (let i = 0; i < c.slots.length; i++) if (c.slots[i]) { stacks.push(c.slots[i]!); c.slots[i] = null; } }
  if (!stacks.length && !legacyJobs?.queue.length && !force) return null;
  const bag = mkContainer(r, 'bag', Math.max(8, stacks.length)); stacks.forEach((s, i) => (bag.slots[i] = s));
  const e: Entity = { id: uid(r, 'b'), kind: 'bag', x, y, c: bag.id, label, born: now, legacyJobs }; if (r.veyraFloor) (e as any).floor = r.veyraFloor; r.entities[e.id] = e; return e;
}
/** Station-owned reservations and contents leave together on reclaim or destruction. */
export function bagStation(r: RunState, e: Entity, now: number, label: string) {
  const queue = e.station?.queue || [];
  const reserved = queue.flatMap(j => j.reserved || []).map(liveStackInPlace);
  const legacy = queue.filter(j => j.reserved === undefined);
  const bag = bagContainers(r, [e.c, e.station?.fuelC, e.station?.outC].filter(Boolean) as string[], e.x, e.y + 4, now, label, reserved,
    legacy.length ? { stationType: e.type!, queue: legacy } : undefined);
  if (bag?.c) for(const s of C(r,bag.c).slots) if(s) delete s.production;
  if (e.station) e.station.queue = [];
  return bag;
}
function removeEntity(r: RunState, e: Entity) {  if (r.rest && (e.id === r.rest.bedId || e.id === r.rest.chestId)) endRest(r, r.clock.lastSimAt, 'bed or chest removed');  for(const other of allRunEntities(r)) if(other.maintenance?.chestId===e.id) { delete other.maintenance.chestId; other.maintenance.enabled=false; } if(e.basePower)for(const other of allRunEntities(r)){if(other.turret?.generatorId===e.id)delete other.turret.generatorId;if(other.industrial?.generatorId===e.id)delete other.industrial.generatorId;} delete r.entities[e.id]; for (const cid of [e.c, e.station?.fuelC, e.station?.outC]) if (cid) delete r.custody[cid]; if(e.type==='claim' || STRUCTS[e.type!]?.layer==='floor')refreshTerritoryLinks(r); markDirty(); }

/** Chronological event authority shared by online and offline advancement. */
export function airdropBoundary(r:RunState,t:number,dt:number):number {
  for(const s of r.worldStimuli||[])if(s.expiresAt>t)dt=Math.min(dt,s.expiresAt-t);
  for(const m of r.creatures)if(m.knows?.kind==='stimulus'&&m.knows.expiresAt!>t)dt=Math.min(dt,m.knows.expiresAt!-t);
  if(!r.airdrops)return dt;
  if(r.airdrops.nextIndex<BAL.airdropV1.maxEvents){const n=airdropTimes(r,r.airdrops.nextIndex).signalAt;if(n>t)dt=Math.min(dt,n-t);}
  for(const e of Object.values(r.entities))if(e.kind==='airdrop'&&e.airdrop){const a=e.airdrop;for(const n of [a.descentAt,a.landAt,a.unlockAt,a.expiresAt])if(n>t)dt=Math.min(dt,n-t);}
  return dt;
}
export function stepAirdrops(r:RunState,at:number,report?:string[]) {
  if(r.worldStimuli)r.worldStimuli=r.worldStimuli.filter(s=>s.expiresAt>at);
  for(const m of r.creatures)if(m.knows?.kind==='stimulus' && m.knows.expiresAt!<=at){const id=m.knows.sourceId;m.knows=null;delete m.stimulusRouteAt;m.path=null;if(m.state==='track'){m.state='wander';m.t=0;}receipt(r,at,'stimulus.lost',`${m.id}:${id}:expired`);}
  const d=r.airdrops;if(!d)return;
  const say=(msg:string)=>{pushLog(r,at,msg,'gold');if(report)report.push(msg);};
  while(d.nextIndex<BAL.airdropV1.maxEvents && airdropTimes(r,d.nextIndex).signalAt<=at){
    const index=d.nextIndex++, times=airdropTimes(r,index);markDirty();const site=chooseAirdropSite(r,index,blockGrid(r));
    if(!site){receipt(r,at,'airdrop.skipped',String(index));say(`Airdrop ${index+1} skipped: no reachable legal landing site.`);continue;}
    const c=mkContainer(r,'loot',3),e:Entity={id:uid(r,'e'),kind:'airdrop',tx:site.tx,ty:site.ty,x:site.tx*TILE+8,y:site.ty*TILE+8,c:c.id,airdrop:{index,phase:'signal',...times}};r.entities[e.id]=e;
    const zone=airdropArea(site.tx,site.ty);
    receipt(r,at,'airdrop.signal',`${index}:${zone}`);say(`Airdrop incoming near ${zone}; exact landing unknown.`);
  }
  for(const e of Object.values(r.entities)){if(e.kind!=='airdrop'||!e.airdrop)continue;const a=e.airdrop;
    if(a.phase==='signal'&&at>=a.descentAt){a.phase='descending';receipt(r,at,'airdrop.descent',String(a.index));}
    if(a.phase==='descending'&&at>=a.landAt){
      markDirty();const grid=blockGrid(r),rad=BAL.airdropV1.clearanceTiles,tx=e.tx!,ty=e.ty!;
      let clear=airdropStaticEligible(getWorld(r.layoutId||'shipping'),tx,ty);
      for(let dy=-rad;dy<=rad&&clear;dy++)for(let dx=-rad;dx<=rad;dx++){const i=(ty+dy)*WW+tx+dx;if([1,2,3,5].includes(grid[i])||Object.values(r.entities).some(v=>v.id!==e.id&&Math.floor(v.x/TILE)===tx+dx&&Math.floor(v.y/TILE)===ty+dy)||r.natureTrees?.some(v=>v.tx===tx+dx&&v.ty===ty+dy)){clear=false;break;}}
      if(!r.player.dead&&Math.abs(r.player.x-e.x)<(rad+1)*TILE&&Math.abs(r.player.y-e.y)<(rad+1)*TILE)clear=false;
      if(r.creatures.some(m=>m.state!=='dead'&&Math.abs(m.x-e.x)<(rad+1)*TILE&&Math.abs(m.y-e.y)<(rad+1)*TILE))clear=false;
      if(!clear){receipt(r,at,'airdrop.aborted',String(a.index));say(`Airdrop ${a.index+1} aborted: landing obstructed.`);removeEntity(r,e);continue;}
      const c=C(r,e.c!);airdropRewards(r,a.index).forEach(([key,qty],i)=>c.slots[i]=mkStack(r,key,qty));a.phase='locked';markDirty();receipt(r,at,'airdrop.landed',String(a.index));const cue=landingStimulus(r,e,a.landAt);r.worldStimuli??=[];if(!r.worldStimuli.some(s=>s.id===cue.id)){r.worldStimuli.push(cue);receipt(r,a.landAt,'stimulus.emit',`${cue.id}@${e.tx},${e.ty}`);}
    }
    if(a.phase==='locked'&&at>=a.unlockAt){a.phase='open';receipt(r,at,'airdrop.accessible',String(a.index));}
    if(at>=a.expiresAt){const missed=C(r,e.c!).slots.some(Boolean);receipt(r,at,'airdrop.expired',`${a.index}:${missed?'stock lost':'empty'}`);if(missed)say(`Airdrop ${a.index+1} expired with unclaimed stock.`);removeEntity(r,e);}
  }
}

/** Versioned SOH-only renewable stock policy. Unique technology, credentials,
 * equipment, and damaged drives remain finite; cash is never a loot site. */
export function renewableLoot(site: StaticEnt): [string, number][] {
  return (site.loot || []).filter(([k]) => k !== 'damaged_drive' && !!ITEMS[k] && ['res', 'food'].includes(ITEMS[k].cat));
}
/** Physical access to a static cache from the run spawn, using the real collision grid (blockedAt: terrain, buildings, closed doors).
 * 'open': a tile within interaction range is reachable with no door opened. 'door-required': only reachable if every door is opened.
 * 'unreachable': not reachable even then. Never grants access: this only measures geometry. */
export function lootSiteAccess(r: RunState, site: StaticEnt): PhysicalAccess {
  const doorTiles = new Set(Object.values(r.entities).filter(e => e.kind === 'door' && e.tx !== undefined && e.ty !== undefined).map(e => e.ty! * WW + e.tx!));
  const start = Math.floor(r.player.y / TILE) * WW + Math.floor(r.player.x / TILE);
  const near = (i: number) => { const x = i % WW, y = (i / WW) | 0; return Math.hypot(x - site.tx, y - site.ty) <= 2.2; };
  const reach = (allowDoors: boolean): boolean => {
    const seen = new Uint8Array(WW * WH); const q: number[] = [start]; seen[start] = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h]; if (near(i)) return true;
      const x = i % WW, y = (i / WW) | 0;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= WW || ny >= WH) continue;
        const j = ny * WW + nx; if (seen[j]) continue;
        if (blockedAt(r, nx, ny) && !(allowDoors && doorTiles.has(j))) continue;
        seen[j] = 1; q.push(j);
      }
    }
    return false;
  };
  if (reach(false)) return 'open';
  if (reach(true)) return 'door-required';
  return 'unreachable';
}
// ====================================================================================================
// G1B — creator-approved world chests (see g1b.ts). Chests are ordinary `loot` entities with a `g1b` block; they keep
// GLOBAL coordinates while off-window (the same ledger the Veyra recycler uses) so a window slide never touches them.
// ====================================================================================================
export function g1bEta(ms: number): string { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`; }
/** Every G1B entity of the run, in the window or not. */
const G1B_ID_CACHE = new WeakMap<RunState, string[]>(); // derived index only (never saved): entity ids are stable across window streaming
export function g1bEntities(r: RunState): Entity[] {
  const off = r.g1b?.far, ids = G1B_ID_CACHE.get(r);
  if (ids) { const out: Entity[] = []; let ok = true; for (const id of ids) { const e = r.entities[id] || off?.[id]; if (!e?.g1b) { ok = false; break; } out.push(e); } if (ok) return out; }
  const out: Entity[] = []; for (const e of Object.values(r.entities)) if (e.g1b) out.push(e); for (const e of Object.values(off || {})) if (e.g1b) out.push(e);
  out.sort((a, b) => a.g1b!.sid < b.g1b!.sid ? -1 : a.g1b!.sid > b.g1b!.sid ? 1 : 0); // one order whether scanned or indexed
  G1B_ID_CACHE.set(r, out.map(e => e.id)); return out;
}
function seedG1b(r: RunState) {
  r.g1b = { version: G1B_VERSION, rev: G1B_LOOT_REVISION, shuffle: 1, doors: {}, far: {} };
  g1bEnsureSources(r);
}

/** Derive global tile bounds from the authored POI architecture. G1B sites remain a
 *  compatibility fallback for un-authored spaces; source placement is not a building footprint. */
function derivePoiBboxes(): Record<string, [number, number, number, number]> {
  const bx: Record<string, [number, number, number, number]> = {};
  for (const poi of NPC_POI_CENSUS) {
    const plan = authoredPlan(poi.id);
    if (!plan) continue;
    const [x, y, w, h] = plan.bounds;
    bx[poi.id] = [x, y, x + w - 1, y + h - 1];
  }
  for (const s of G1B_SOURCE_SITES) {
    const site = s.site; if (s.zone !== 'POI' || authoredPlan(site)) continue;
    const cur = bx[site];
    const gx = s.gx, gy = s.gy;
    if (cur) { cur[0] = Math.min(cur[0], gx); cur[1] = Math.min(cur[1], gy); cur[2] = Math.max(cur[2], gx); cur[3] = Math.max(cur[3], gy); }
    else bx[site] = [gx, gy, gx, gy];
  }
  return bx;
}

/** Create and seed the authoritative run-local HumanWorld ledger from the 81-POI census. */
export function seedHumanWorld(r: RunState): void {
  const hw = newHumanWorld(r.id, r.clock.lastSimAt);
  r.humanWorld = hw;
  const bboxes = derivePoiBboxes();
  const sites = NPC_POI_CENSUS
    .filter(p => bboxes[p.id])
    .map(p => {
      const compiled = authoredPlan(p.id);
      const blocked = new Set<string>();
      if (compiled) {
        for (const v of [...compiled.plan.props, ...compiled.plan.doors, ...compiled.plan.stairs]) {
          if ('level' in v && v.level !== 0) continue;
          if ('from' in v && v.from !== 0 && v.to !== 0) continue;
          blocked.add(`${v.x},${v.y}`);
          if ('tx' in v && 'ty' in v) blocked.add(`${v.tx},${v.ty}`);
        }
      }
      const spawnTiles: [number, number][] = [];
      for (const room of compiled?.plan.rooms ?? []) {
        if (room.level !== 0) continue;
        for (const [x, y, w, h] of room.rects) for (let gy = y + 1; gy < y + h - 1; gy += 2) for (let gx = x + 1; gx < x + w - 1; gx += 2) {
          if (!blocked.has(`${gx},${gy}`)) spawnTiles.push([gx, gy]);
        }
      }
      const stationTiles = compiled?.plan.props.filter(v => v.level === 0 && stationByProp[v.kind]).map(v => ({ gx: v.x, gy: v.y, struct: stationByProp[v.kind] })) ?? [];
      const bedTiles = (compiled?.plan.props ?? []).filter(v=>v.kind==='bed').flatMap(v=>{
        const layer=compiled!.levels.get(v.level);
        const cell=v.y*FRAME_W+v.x;
        const room=layer?.rooms.find(q=>q.cells.includes(cell) && q.roof && !q.open && !q.hazard);
        const walkable=(x:number,y:number)=>{ const t=layer?.tiles.get(y*FRAME_W+x);return t!==undefined && ![T.PWALL,T.CLIFF,T.DEEP,T.SHALLOW,T.RIVER].includes(t) && !compiled!.plan.props.some(q=>q.level===v.level && q.x===x && q.y===y) && !layer!.doors.some(q=>q.x===x&&q.y===y); };
        const approach=[[v.x-1,v.y],[v.x+1,v.y],[v.x,v.y-1],[v.x,v.y+1]].find(([x,y])=>walkable(x,y));
        return room&&approach ? [{gx:v.x,gy:v.y,floor:v.level,approach:approach as [number,number]}] : [];
      });
      return { id: p.id, name: p.name, archetype: p.archetype, rooms: p.spaces, bbox: bboxes[p.id]!, spawnTiles, stationTiles, bedTiles };
    });
  const elderLairs = Object.fromEntries(VEYRA_PRIMORDIAL_SITES.map(site => {
    const loc = resolvePrimordialGlobalTile(site);
    return [site.key, { gx: loc.gx, gy: loc.gy, floor: loc.floor }];
  }));
  const evacSites = Object.fromEntries(['po_evac_west', 'po_evac_south', 'po_evac_hook'].flatMap(id => {
    const pos = authoredGlobalStatic(id, 'evac');
    return pos ? [[id, pos]] : [];
  }));
  seedPopulation(r, hw, sites, elderLairs, evacSites);
  seedHookGarden(r);
  seedOreYardLighting(r);
  seedGreywaterButtress(r);
}
/** New-run condition of the old north flood wall. The reinforcement is on the
 * dry village side, never in the entrance or on top of the map-owned wall. */
function seedGreywaterButtress(r:RunState){
  const hw=r.humanWorld!,comm=hw.communities['com:po_greywater'];
  const plan=authoredPlan('po_greywater');
  const north=plan?.plan.rooms.find(q=>q.id==='po_greywater.wall_n'),apron=plan?.levels.get(0)?.rooms.find(q=>q.id==='po_greywater.apron');
  if(!comm||!north||!apron)return;
  const all=allRunEntities(r),people=Object.values(hw.people);
  for(let gx=1623;gx>=1587;gx--){
    const gy=1161,i=gy*FRAME_W+gx;
    if(!north.rects.some(([x,y,w,h])=>gx>=x&&gx<x+w&&gy-1>=y&&gy-1<y+h)||!apron.cells.includes(i))continue;
    const b=globalBaseGeometry(gx,gy,0,sourceRulesOf(r.sourceMap));
    if(!b||b.source||b.solidProp||b.statics.length||globalCellTileAndClass(r,gx,gy,0,all).cls!==0||
      people.some(h=>h.floor===0&&h.gx===gx&&h.gy===gy)||all.some(e=>{const p=entityGlobalCoords(r,e);return p.floor===0&&p.gtx===gx&&p.gty===gy;}))continue;
    const [ox,oy]=windowOrigin(r),local=gx>=ox&&gx<ox+WW&&gy>=oy&&gy<oy+WH,tx=local?gx-ox:gx,ty=local?gy-oy:gy;
    const maxHp=STRUCTS.wall_stone.hp,e:Entity={id:uid(r,'e'),kind:'struct',type:'wall_stone',label:'North Flood Wall Buttress',owner:comm.id,poi:comm.poi,floor:0,tx,ty,x:(tx+.5)*TILE,y:(ty+.5)*TILE,hp:maxHp-Math.ceil(maxHp/4),maxHp};
    (local?r.entities:(r.veyraOffscreenEntities??={}))[e.id]=e;
    // Stage the mason's existing stone in the warehouse. At a full pantry
    // exchange it for one field flask, preserving both UIDs and slot counts.
    const builder=comm.memberIds.map(id=>hw.people[id]).find(h=>h.occupation==='builder'),store=findRunEntity(r,comm.storeEntityId);
    if(builder&&store?.c&&store.owner===comm.id){const bag=C(r,builder.inv.packId),stock=C(r,store.c),src=bag.slots.findIndex(s=>s?.key==='stone'&&!s.production);
      const empty=stock.slots.indexOf(null),dst=empty>=0?empty:stock.slots.findIndex(s=>s?.key==='water_flask'&&!s.production);
      if(src>=0&&dst>=0)[stock.slots[dst],bag.slots[src]]=[bag.slots[src],stock.slots[dst]];}
    return;
  }
}
/** Foundry-owned infrastructure at genesis. No stored fuel or prepaid energy. */
function seedOreYardLighting(r:RunState){
  const comm=r.humanWorld?.communities['com:po_ironmine'],room=authoredPlan('po_ironmine')?.levels.get(0)?.rooms.find(q=>q.id==='po_ironmine.ore_yard');
  if(!room||!comm)return;
  const all=allRunEntities(r),occupied=new Set(all.map(e=>{const p=entityGlobalCoords(r,e);return `${p.floor}:${p.gtx},${p.gty}`;}));
  // Choose an unobstructed three-cell strip on the authored yard, not a station,
  // doorway, resource, resident spawn or warehouse tile.
  for(const h of Object.values(r.humanWorld!.people))occupied.add(`${h.floor}:${h.gx},${h.gy}`);
  const clear=(x:number,y:number)=>{const b=globalBaseGeometry(x,y,0,sourceRulesOf(r.sourceMap));
    return room.cells.includes(y*FRAME_W+x)&&!occupied.has(`0:${x},${y}`)&&b&&!b.source&&!b.solidProp&&!b.statics.length&&globalCellTileAndClass(r,x,y,0,all).cls===0;};
  const [ox,oy]=windowOrigin(r);
  for(let y=2585;y>=2571;y--)for(let x=2365;x<2380;x++){
    if(![0,1,2].every(i=>clear(x+i,y)))continue;
    const install=(gx:number,type:string,label:string)=>{const local=gx>=ox&&gx<ox+WW&&y>=oy&&y<oy+WH,tx=local?gx-ox:gx,ty=local?y-oy:y;
      const e:Entity={id:uid(r,'e'),kind:'struct',type,label,owner:comm.id,poi:comm.poi,floor:0,tx,ty,x:(tx+.5)*TILE,y:(ty+.5)*TILE,hp:STRUCTS[type].hp,maxHp:STRUCTS[type].hp};
      (local?r.entities:(r.veyraOffscreenEntities??={}))[e.id]=e;return e;};
    const gen=install(x,'base_generator','Ore Yard Generator'),wire=install(x+1,'power_cable','Ore Yard Feed'),light=install(x+2,'torch_post','Ore Yard Work Light');
    gen.c=mkContainer(r,'chest',STRUCTS.base_generator.slots!).id;gen.basePower={workLightId:light.id,enabled:false,network:'wire-v1',energy:0};
    light.workLight={generatorId:gen.id,cableId:wire.id};comm.workStations.push(gen.id);return;
  }
}
/** One empty community plot in Hook's authored South Garden Plots. Genesis
 * only: the normal entity ledger streams/saves it; loading never sows or refills. */
function seedHookGarden(r:RunState){
  const comm=r.humanWorld?.communities['com:po_hook'];
  const layer=authoredPlan('po_hook')?.levels.get(0),gx=2586,gy=696;
  if(!comm || !layer?.rooms.some(room=>room.id==='po_hook.south_gardens' && room.open && room.cells.includes(gy*FRAME_W+gx)))return;
  const base=globalBaseGeometry(gx,gy,0,sourceRulesOf(r.sourceMap));
  if(!base || base.source || base.solidProp || base.statics.length || globalCellTileAndClass(r,gx,gy,0).cls!==0)return;
  const [ox,oy]=windowOrigin(r),local=gx>=ox && gy>=oy && gx<ox+WW && gy<oy+WH;
  const tx=local?gx-ox:gx,ty=local?gy-oy:gy;
  const e:Entity={id:uid(r,'e'),kind:'struct',type:'garden',owner:comm.id,poi:comm.poi,label:'Hook South Garden Plot',floor:0,
    tx,ty,x:(tx+.5)*TILE,y:(ty+.5)*TILE,hp:STRUCTS.garden.hp,maxHp:STRUCTS.garden.hp,garden:{crop:null,growth:0,water:0}};
  (local?r.entities:(r.veyraOffscreenEntities??={}))[e.id]=e;
  comm.workStations.push(e.id);
  // Fit two empty receiving bins (produce and seed) in the already physical
  // village store. New plot infrastructure only: no goods, no load-time resize.
  const store=findRunEntity(r,comm.storeEntityId);
  if(store?.owner===comm.id && store.c && comm.storeContainers.includes(store.c))C(r,store.c).slots.push(null,null);
}
/**
 * Brings a run up to the current source layout: every approved source id that the run does not have yet is created
 * CLOSED at cycle 0 (never rolled). Sources the run already has are not touched — their state, cycle, roll, contents and
 * restock time stay exactly as saved — so a new game, a reload and a layout migration can never re-roll or duplicate a
 * chest. Returns how many sources were added.
 */
export function g1bEnsureSources(r: RunState): number {
  if (!r.g1b) return 0;
  const have = new Set<string>(); for (const e of Object.values(r.entities)) if (e.g1b) have.add(e.g1b.sid); for (const e of Object.values(r.g1b.far)) if (e.g1b) have.add(e.g1b.sid);
  const o = r.sourceMap?.veyra?.originAu; const ox = o ? Math.round(o[0] / 0.5) : 0, oy = o ? Math.round(o[1] / 0.5) : 0; let added = 0;
  const put = (sid: string, kind: 'chest' | 'card' | 'gen', gx: number, gy: number, level: number, label: string, slots: number, fill?: string, variant?: string) => {
    if (have.has(sid)) return; added++;
    const c = mkContainer(r, 'loot', slots); if (fill) c.slots[0] = mkStack(r, fill, 1);
    const e: Entity = { id: uid(r, 'e'), kind: 'loot', x: gx * TILE + 8, y: gy * TILE + 8, tx: gx, ty: gy, c: c.id, label, g1b: { sid, kind, state: kind === 'card' ? 'opened' : 'closed', cycle: 0 } };
    if (variant) e.g1b!.variant = variant;
    if (level) (e as any).floor = level;                 // cellar / upper storey / roof: only drawn, solid and usable on its own storey
    const lx = gx - ox, ly = gy - oy;
    if (lx >= 1 && ly >= 1 && lx < WW - 1 && ly < WH - 1) { e.x = lx * TILE + 8; e.y = ly * TILE + 8; e.tx = lx; e.ty = ly; r.entities[e.id] = e; }
    else r.g1b!.far[e.id] = e;
  };
  for (const s of G1B_SOURCE_SITES) { const v = r.g1b.shuffle ? g1bVariantAt(r.id, s.id, 0, true) ?? s.variant : s.variant; put(s.id, 'chest', s.gx, s.gy, s.level ?? 0, g1bChestName(v), G1B_CHEST_SLOTS, undefined, r.g1b.shuffle ? v : undefined); }
  for (const f of G1B_FIXTURES) put(f.id, f.kind, f.gx, f.gy, 0, f.kind === 'card' ? 'Access-card case' : 'Circuit generator', 1, f.kind === 'card' ? f.card : undefined);
  r.g1b.layout = G1B_LAYOUT_REVISION; G1B_ID_CACHE.delete(r); G1B_BUSY.delete(r); if (added) markDirty();
  return added;
}
function g1bWindowOrigin(r: RunState): [number, number] { const o = r.sourceMap?.veyra?.originAu; return o ? [Math.round(o[0] / 0.5), Math.round(o[1] / 0.5)] : [0, 0]; }
/** The gate contract of a real POI door entity, by its global tile. Only runs that carry the chest system have gates. */
export function g1bGateOf(r: RunState, e: Entity): G1bGate | undefined {
  if (!r.g1b || e.kind !== 'door' || e.tx === undefined || e.ty === undefined || ((e as any).floor ?? 0) !== 0 || !r.layoutId || !isVeyra05Layout(r.layoutId)) return;
  const [ox, oy] = g1bWindowOrigin(r); return g1bGateAtDoor(ox + e.tx, oy + e.ty);
}
export function g1bPowered(r: RunState, gate: G1bGate, now: number): boolean { if (!gate.power) return true; const g = g1bEntities(r).find(e => e.g1b!.sid === gate.power); return (g?.g1b?.poweredUntil ?? 0) > now; }
export function g1bDoorLabel(r: RunState, e: Entity, gate: G1bGate, now: number): string {
  if (e.open) { const at = r.g1b?.doors[gate.id]?.closeAt; return at ? `Close door · auto-close ${Math.max(0, Math.ceil((at - now) / 1000))}s` : 'Close door'; }
  if (interiorRelease(r, e, { interior: gate.interior } as any)) return 'Interior exit handle';
  const need: string[] = [];
  if (gate.card) { const want = cardItemForClass(gate.card), card = r.custody.inv?.slots.find(s => s?.key === want && (s.charge === undefined || s.charge > 0)); need.push(card ? `${ITEMS[want].name} · ${card.charge ?? 1} uses` : `${ITEMS[want].name} required`); }
  if (gate.power) need.push(g1bPowered(r, gate, now) ? 'circuit live' : 'circuit dead · fuel the generator');
  if (gate.ppe) need.push(ITEMS[r.custody.eq?.slots[EQ_SLOTS.indexOf('head')]?.key || '']?.mask ? 'mask on' : 'Filter Mask required');
  return `Sealed door · ${need.join(' · ')}`;
}
/** Run-clock settlement (online and offline share it): EMPTY starts one timer; one refill; never a catch-up or a reroll. */
/**
 * Derived, never saved: the few sources that can change by time alone (opened, or empty and waiting to restock). A
 * closed chest cannot, so the per-slice settlement does not walk all of them. Rebuilt from the entities whenever a
 * chest is opened, the source set changes, or ten game minutes have passed.
 */
const G1B_BUSY = new WeakMap<RunState, { ids: string[]; at: number }>();
/** A chest does not come back within this distance of the survivor (px): a little more than half the widest view. */
const G1B_RETURN_CLEAR_PX = 26 * TILE;
const g1bBusyState = (g: NonNullable<Entity['g1b']>) => g.kind !== 'gen' && (g.state === 'opened' || (g.state === 'empty' && g.kind === 'chest' && g.refillAt !== undefined));
export function stepG1b(r: RunState, now: number) {return timedWorldWork('stepG1b',()=>{
  if (!r.g1b) return;
  let busy = G1B_BUSY.get(r);
  if (!busy || now < busy.at || now - busy.at >= 600_000) { busy = { ids: g1bEntities(r).filter(e => g1bBusyState(e.g1b!)).map(e => e.id), at: now }; G1B_BUSY.set(r, busy); }
  const far = r.g1b.far; let settled = false;
  for (const id of busy.ids) {
    const e = r.entities[id] || far?.[id]; if (!e?.g1b) { settled = true; continue; }
    const g = e.g1b!; if (g.kind === 'gen') continue;
    if (g.state === 'opened' && !r.custody[e.c!]?.slots.some(Boolean)) {
      g.state = 'empty';
      if (g.kind === 'chest') { g.refillAt = now + g1bRefreshHours(g.sid) * HOUR; receipt(r, now, 'g1b.empty', `${g.sid}:cycle${g.cycle}:refill=${g.refillAt}`); markDirty(); /* the looted chest is gone: its tile is free ground */ }
      else receipt(r, now, 'g1b.card.taken', g.sid); // finite: a card case never restocks
    }
    if (g.state === 'empty' && g.kind === 'chest' && g.refillAt !== undefined && now >= g.refillAt) {
      // Nothing appears where the survivor could watch it pop in or be standing: a chest in the loaded window on the
      // survivor's storey waits until they are a screen away. The clock is not restarted; it simply lands later.
      const here = !!r.entities[id] && onActiveFloor(r, e);
      if (here && Math.hypot(e.x - r.player.x, e.y - r.player.y) < G1B_RETURN_CLEAR_PX) continue;
      g.cycle += 1; delete g.roll;
      const v = g1bVariantAt(r.id, g.sid, g.cycle, !!r.g1b.shuffle);
      if (v === null) { g.refillAt = now + g1bRefreshHours(g.sid) * HOUR; receipt(r, now, 'g1b.vacant', `${g.sid}:cycle${g.cycle}:refill=${g.refillAt}`); }
      else {
        g.state = 'closed'; delete g.refillAt; if (r.g1b.shuffle) { g.variant = v; e.label = g1bChestName(v); }
        receipt(r, now, 'g1b.refill', `${g.sid}:cycle${g.cycle}${r.g1b.shuffle ? ':' + v : ''}`); if (here) markDirty();
      }
    }
    if (!g1bBusyState(g)) settled = true;
  }
  if (settled) G1B_BUSY.delete(r);
  const pending = Object.entries(r.g1b.doors); if (!pending.length) return;
  const [ox, oy] = g1bWindowOrigin(r);
  for (const [id, d] of pending) {
    if (d.closeAt > now) continue; const gate = G1B_GATES.find(q => q.id === id); if (!gate) { delete r.g1b.doors[id]; continue; }
    const e = Object.values(r.entities).find(v => v.kind === 'door' && ((v as any).floor ?? 0) === 0 && v.tx === gate.door[0] - ox && v.ty === gate.door[1] - oy);
    if (!e) { const gi = gate.door[1] * 4000 + gate.door[0]; if (r.veyraGlobalDoors && gi in r.veyraGlobalDoors) r.veyraGlobalDoors[gi] = false; delete r.g1b.doors[id]; continue; }
    if (!e.open) { delete r.g1b.doors[id]; continue; }
    if (doorwayOccupied(r, e)) continue; // never closes on a body; retried at the next settlement
    e.open = false; markDirty(); delete r.g1b.doors[id]; receipt(r, now, 'g1b.door.close', id);
  }
});}

// ---------- Creator Core V2 ----------
/** Finish a same-UID upgrade whose real-time timer has elapsed (also while the game was closed). */
export function settleCore(s: Stack, now: number) { if (s.upg && now >= s.upg.readyAt) { s.lvl = s.upg.to; delete s.upg; } }
/** Why this cast cannot start right now, or null. Never mutates anything except settling a finished upgrade. */
export function coreCastBlock(r: RunState, s: Stack, mode: CoreMode, now: number, packId = 'inv'): string | null {
  const d = ITEMS[s.key]; if (!d?.creatorCore) return 'Not a Creator Core.';
  if(packId!=='inv' && (!r.custody[packId]?.slots.includes(s) || s.production))return 'Core is not available in this pack.';
  if(s.key==='core_dragon' && mode==='signature' && r.dragonDive)return 'A dragon is already in flight.';
  const free=VFX_TEST_KIT && packId==='inv';
  settleCore(s, now);
  if (s.upg) return `${d.name} is being upgraded: ${Math.ceil((s.upg.readyAt - now) / 1000)}s left.`;
  if (coreLevel(s) < CORE_V2.modeLevel[mode]) return `${mode === 'refined' ? 'Q' : 'E'} needs ${d.name} Lv${CORE_V2.modeLevel[mode]}. Upgrade it at a Workbench.`;
  if (coreDur(s) <= 0) return `${d.name} is worn out. Repair it at a Workbench.`;
  // the whole wear of the skill must be payable: 3 points left never buys a 16-point cast
  const wear = CORE_SPECS[s.key]?.wear[mode] ?? 0; if (!free && coreDur(s) < wear) return `${d.name} is too worn for ${mode === 'basic' ? 'LMB' : mode === 'refined' ? 'Q' : 'E'}: needs ${wear} durability, ${coreDur(s)} left. Repair it at a Workbench.`;
  const ready = s.cd?.[mode] ?? 0; if (ready > now) return `${mode === 'basic' ? 'LMB' : mode === 'refined' ? 'Q' : 'E'} recharging: ${((ready - now) / 1000).toFixed(1)}s.`;
  if (free) return null;
  const missing = coreAmmo(mode, d.essence).filter(([k, q]) => r.custody[packId].slots.reduce((n,v)=>n+(v?.key===k&&!v.production?v.qty:0),0) < q);
  return missing.length ? `No ${missing.map(([k]) => ITEMS[k]?.name ?? k).join(' or ')} in your pack.` : null;
}
/**
 * Pre-V2 saves: a Core that had energy loaded carries `owed`, the exact items that energy was loaded from. They are
 * handed back into the PACK while the Core is carried there, as room allows, each unit exactly once, with a receipt
 * per transfer. A Core lying anywhere else (an unopened loot site, a storage box, a corpse) keeps its `owed` and is
 * paid when the player picks it up: no other container is ever written to. Nothing is cast from `owed`; nothing can
 * add to it.
 */
const CORE_OWED_RETRY = new WeakMap<RunState, number>();
export function settleCoreOwed(r: RunState, now: number): number {
  const inv = r.custody.inv; if (!inv || !inv.slots.some(s => s?.owed)) return 0;
  if (now < (CORE_OWED_RETRY.get(r) ?? 0)) return 0;
  let moved = 0;
  for (const s of inv.slots) {
    if (!s?.owed) continue;
    for (const [k, q] of Object.entries(s.owed)) {
      const left = addItem(r, 'inv', k, q), paid = q - left;
      if (paid > 0) { moved += paid; receipt(r, now, 'core.legacy.refund', `${s.uid}:${k}x${paid}->inv${left ? `:owed=${left}` : ''}`); }
      if (left > 0) s.owed[k] = left; else delete s.owed[k];
    }
    if (!Object.keys(s.owed).length) delete s.owed;
  }
  CORE_OWED_RETRY.set(r, now + 2000); if (moved) markDirty();
  return moved;
}
/** The accepted cast: ammunition, wear and the per-UID cooldown are charged together, or not at all. */
export function coreCastCommit(r: RunState, s: Stack, mode: CoreMode, now: number, packId = 'inv'): boolean {
  if (coreCastBlock(r, s, mode, now, packId)) return false;
  const d = ITEMS[s.key], sp = CORE_SPECS[s.key], free=VFX_TEST_KIT && packId==='inv';
  if (!free) for(const [k,q] of coreAmmo(mode,d.essence)) {
    const slots=r.custody[packId].slots;let left=q;
    for(let i=slots.length-1;i>=0&&left;i--){const v=slots[i];if(v?.key!==k||v.production)continue;const n=Math.min(left,v.qty);v.qty-=n;left-=n;if(!v.qty)slots[i]=null;}
  }
  if (sp) { if (!free) s.dur = coreDur(s) - sp.wear[mode]; (s.cd ??= {})[mode] = now + sp.cooldownMs[mode]; }
  return true;
}

export function lootCooldown(site: StaticEnt, r?:RunState): number {
  const spec = r?.lootEcology?.grammar === LOOT_GRAMMAR_CURRENT ? specForSite(site) : null; if (spec) return spec.cooldownHours*HOUR;
  const kind=r?.lootEcology && lootClass(site); if(kind)return LOOT_CLASSES[kind].hours*HOUR;
  const stock = renewableLoot(site);
  const industrial = stock.some(([k]) => ['spares', 'iron_ore', 'iron_ingot', 'charcoal', 'mechanical_gear', 'electronic_parts'].includes(liveItemId(k)));
  const food = stock.some(([k]) => ITEMS[k]?.cat === 'food');
  return (industrial ? BAL.lootRespawn.industrialHours : food ? BAL.lootRespawn.supplyHours : BAL.lootRespawn.otherHours) * HOUR;
}
/** Ordinary replenishment is the old authored renewable stock plus a bounded W06 roll. */
/** W06 class renewal is pinned and unchanged. B05 'finite' stock governs only the grammar pool (see lootGrammarRoll). */
export function renewableStock(r:RunState,site:StaticEnt,cycle:number):[string,number][] {return [...renewableLoot(site),...lootRoll(r,site,cycle)];}
/** Retire an authored public loot instance only after an actual final withdrawal. */
function retireEmptyLoot(r: RunState, cid: string, now: number) {
  const e = Object.values(r.entities).find(v => v.kind === 'loot' && v.c === cid && onActiveFloor(r, v));
  const c = r.custody[cid];
  if (!e || e.g1b || !c || c.slots.some(Boolean) || !Number.isInteger(e.tx) || !Number.isInteger(e.ty)) return;
  const w = getWorld(r.layoutId || 'shipping');
  const site = w.statics.find(s => s.kind === 'loot' && s.tx === e.tx && s.ty === e.ty);
  if (!site) return;
  const index = e.ty! * WW + e.tx!;
  (r.depletedLootSites ??= []).push(index);
  if (renewableStock(r,site,(r.lootEcology?.cycles[index]||0)+1).length) (r.lootRespawnAt ??= {})[index] = now + lootCooldown(site,r);
  if (r.layoutId && isVeyra05Layout(r.layoutId)) {
    const [ox, oy] = windowOrigin(r);
    syncDepletedLootToGlobal(r, ox, oy, activeFloor(r), w.statics);
  }
  removeEntity(r, e);
  receipt(r, now, 'loot.depleted', `${index}:${e.id}`);
}
/** W00 saves did not record depletion time: start a full cooldown at the
 * first observed time, not the old checkpoint time. */
export function migrateLootRespawn(r: RunState, now: number) {
  if (!r.depletedLootSites?.length) return;
  const world = getWorld(r.layoutId || 'shipping');
  for (const index of r.depletedLootSites) {
    const site = world.statics.find(s => s.kind === 'loot' && s.ty * WW + s.tx === index);
    if (!site || !renewableStock(r,site,(r.lootEcology?.cycles[index]||0)+1).length) continue;
    const timers = r.lootRespawnAt ??= {};
    if (timers[index] === undefined) timers[index] = now + lootCooldown(site,r);
  }
}
/** Called by the same run-clock settlement path for online and offline time. */
export function stepLootRespawn(r: RunState, now: number) {return timedWorldWork('stepLootRespawn',()=>{
  if (!r.depletedLootSites?.length) return;
  const world = getWorld(r.layoutId || 'shipping');
  for (const index of [...r.depletedLootSites]) {
    const site = world.statics.find(s => s.kind === 'loot' && s.ty * WW + s.tx === index);
    if (!site) continue;
    const cycle=(r.lootEcology?.cycles[index]||0)+1; const stock = renewableStock(r,site,cycle); if (!stock.length) continue;
    const timers = r.lootRespawnAt ??= {};
    if (timers[index] === undefined) continue;
    if (timers[index] > now) continue;
    // Never spawn on a newly built physical object; retry at later settlement.
    if (Object.values(r.entities).some(e => e.tx === site.tx && e.ty === site.ty && ['loot','struct','door','gen','recycler'].includes(e.kind))) continue;
    const e: Entity = { id: uid(r, 'e'), kind: 'loot', x: site.tx * TILE + 8, y: site.ty * TILE + 8, tx: site.tx, ty: site.ty, poi: site.poi, label: site.label };
    const c = mkContainer(r, 'loot', lootSlots(r)); e.c = c.id;
    if (r.veyraFloor) (e as any).floor = r.veyraFloor;
    stock.forEach(([key, qty], i) => { c.slots[i] = mkStack(r, key, qty); if(r.lootEcology && lootClass(site)) receipt(r,now,'loot.roll',`${lootSourceId(r,site)}:${LOOT_ECOLOGY_VERSION}:cycle${cycle}:slot${i}:${key}x${qty}:${c.slots[i]!.uid}`); });
    if(r.lootEcology && lootClass(site))r.lootEcology.cycles[lootSiteIndex(site)]=cycle;
    r.entities[e.id] = e; delete timers[index];
    if(r.creatorLootV1 && !(r.renewedLootSites||[]).includes(index)) (r.renewedLootSites ??= []).push(index);
    r.depletedLootSites = r.depletedLootSites.filter(i => i !== index);
    if (r.layoutId && isVeyra05Layout(r.layoutId)) {
      const [ox, oy] = windowOrigin(r);
      syncDepletedLootToGlobal(r, ox, oy, activeFloor(r), world.statics);
    }
    markDirty(); receipt(r, now, 'loot.respawn', `${index}:${e.id}`);
  }
});}
/** Destruction and reclaim share the same custody transition. */
export function destroyStructure(r: RunState, e: Entity, now: number) {
  if (e.kind !== 'struct') return null;
  if (r.entities[e.id] !== e) {
    return r.veyraOffscreenEntities?.[e.id] === e ? destroyOffscreenStructure(r, e, now) : null;
  }
  noteLostWorksite(r,e,now);
  if (r.rest && (e.id === r.rest.bedId || e.id === r.rest.chestId)) endRest(r, now, 'bed or chest destroyed');
  if (STRUCTS[e.type!]?.layer === 'floor') for (const cabinet of [...entsAt(r,e.tx!,e.ty!)]) if(cabinet.type==='claim' && cabinet.cabinet?.legacy!==true) { destroyStructure(r,cabinet,now); receipt(r,now,'territory.collapse',`${cabinet.id}:lost foundation`); }
  if (STRUCTS[e.type!]?.layer === 'floor') for (const roof of [...entsAt(r, e.tx!, e.ty!)]) if (roof.kind === 'struct' && STRUCTS[roof.type!]?.layer === 'roof') { destroyStructure(r, roof, now); receipt(r, now, 'struct.destroyed', `${roof.type}:lost support`); }
  const lostFloor = STRUCTS[e.type!]?.layer === 'floor' ? [e.tx!, e.ty!] as const : null;
  const bag = bagStation(r, e, now, 'Wreckage'); removeEntity(r, e);
  // A thin wall, window or door stands on a floor. When the last floor beside it goes, it goes too. Fences need none.
  if (lostFloor) { markDirty(); for (const piece of edgesAround(r, lostFloor[0], lostFloor[1])) if (!edgeSupported(r, piece)) { destroyStructure(r, piece, now); receipt(r, now, 'struct.destroyed', `${piece.type}:lost support`); } }
  return bag;
}
/** An intact floor stands on at least one of the two tiles this border separates. Fences and gates stand on bare ground. */
export function edgeSupported(r: RunState, e: Entity, without?: Entity): boolean {
  if (!isEdgeEntity(e)) return true; const kind = edgeKindOf(e); if (kind === 'fence' || kind === 'gate') return true;
  return edgeCells(e.tx!, e.ty!, e.edge).some(([x, y]) => entsAt(r, x, y).some(f => f !== without && f.kind === 'struct' && STRUCTS[f.type!]?.layer === 'floor' && (f.hp ?? 0) > 0));
}

// ---------------- achievements & score (C20/C21) ----------------
export function award(gs: GameState, key: string, now: number) {
  const r = gs.run!; if (r.achievements.includes(key)) return;
  const a = ACHIEVEMENTS[key]; r.achievements.push(key); r.score += a.score;
  if (!gs.profile.achievements[key]) gs.profile.achievements[key] = { at: now, score: a.score, runId: r.id };
  receipt(r, now, 'achievement', key); pushLog(r, now, `Achievement — ${a.name} (+${a.score} local score)`, 'gold');
}

// ---------------- combat / harvesting shared hit rules (C05) ----------------
export function harvestHit(gs: GameState, tx: number, ty: number, power: Partial<Record<string, number>>, now: number, fromX: number, fromY: number, opts?: { extraction?: ExtractionCapability; tool?: string }): { result: 'yield' | 'nopower' | 'empty' | 'none'; key?: string; got?: number; mat?: string; depleted?: boolean; quality?: number } {
  const r = gs.run!; const s = sourceAt(r, tx, ty, now); if (!s) return { result: 'none' };
  if (s.stock <= 0) return { result: 'empty', key: s.key, mat: s.def.mat };
  // G1A: a source with a `harvestBy` table is damaged by that table alone (per tool id); global tool power is not consulted beyond a capped fallback.
  const p = s.def.harvestBy ? (opts?.tool ? (s.def.harvestBy[opts.tool] ?? Math.min(1, power[s.def.mat] || 0)) : 0) : (power[s.def.mat] || 0); if (p <= 0) return { result: 'nopower', key: s.key, mat: s.def.mat };
  const st = r.sources[s.i] || (r.sources[s.i] = { stock: s.stock, hp: s.hp, burnt: s.st?.burnt });
  const per = s.def.hp / s.def.stock; const before = Math.ceil(st.hp / per - 1e-9);
  st.hp = Math.max(0, st.hp - p); const after = Math.ceil(st.hp / per - 1e-9); let units = Math.min(st.stock, before - after);
  let got = 0, richGot = 0; const cx = tx * TILE + 8, cy = ty * TILE + 8;
  const ox = (fromX - cx) * 0.3, oy = (fromY - cy) * 0.3;
  for (let u = 0; u < units; u++) {
    st.stock--; for (const [k, q] of s.def.yields) { spawnDrop(r, k, q, cx + ox, cy + oy, now); got += q; }
    for (const [k, ch] of (s.key === 'wreck' ? wreckBonuses(r) : s.def.bonus || [])) if (rngNext(r) < ch) { const drop=spawnDrop(r, k, 1, cx + ox, cy + oy, now); if(k==='damaged_drive')receipt(r,now,'harvest.component',`${s.key}@${tx},${ty}:${C(r,drop.c!).slots[0]!.uid}`); }
    // R8C: a player swing with an iron-class axe can also free high-grade ore from an iron vein (finite, one drop per unit, same RNG stream).
    // R8D: typed quality contract. One roll per unit only if the source grants this capability to the caller and the tool reaches a tier.
    const quality = opts?.extraction ? qualityTierFor(s.def, power, opts.extraction) : null;
    if (quality && rngNext(r) < quality.chance) { spawnDrop(r, quality.item, 1, cx + ox, cy + oy, now); richGot++; }
    // SOH_NEW_TUNED v1: only modern source layouts yield this additional,
    // finite wreck salvage; never modify legacy tables or invent new Map cells.
    /* Item set v2 r2: wrecks no longer leak Salvaged Oil. Crude Petroleum comes only from an oil seep under an Oil Pump. */
  }
  r.player.skills.gather += units;
  const depleted = st.stock <= 0;
  if (depleted) { if (st.fire) { st.fire = 0; delete st.fireSpreadAt; delete st.fireDepth; } if (s.def.regrow) { st.regrowFrom = now; st.regrowAcc = 0; delete st.regrowDoneAt; delete st.regrowAt; } markDirty(); }
  if (units) receipt(r, now, 'harvest', `${s.key}@${tx},${ty} -${units}`);
  return { result: 'yield', key: s.key, got, mat: s.def.mat, depleted, quality: richGot };
}

/** Items that fell from the creature now dying in front of the player (Island Memory); null outside such a kill. */
let loreFell: string[] | null = null;
/** Tells the player that the Island Memory gained a fact, and books it. */
export function loreAnnounce(r: RunState, now: number, id: string, facts: LoreFact[]) {
  if (!facts.length) return;
  receipt(r, now, 'lore.note', `${id}:${facts.join('+')}`);
  const name = id.startsWith('e:') ? lookupElderDef(id.slice(2))?.name : CREATURES[id.slice(2)]?.name;
  if (!name) return;
  pushLog(r, now, facts.includes('met') ? `Island Memory: ${name} recorded.` : `Island Memory: learned more about ${name}.`, facts.includes('met') ? 'gold' : undefined);
}
export function killCreature(gs: GameState, m: Creature, now: number, hunterId?:string) {
  if(m.state==='dead')return;
  // Island Memory: a death teaches only when the player was there to see it. A resident's kill elsewhere, or a
  // creature dying out of sight, records nothing.
  const r0 = gs.run!, p0 = r0.player;
  const watched = loreFell === null && !p0.dead && ((m as any).floor ?? 0) === activeFloor(r0) && Math.hypot(m.x - p0.x, m.y - p0.y) <= SIGHT_PX;
  if (!watched) { killCreatureNow(gs, m, now, hunterId); return; }
  loreFell = [];
  try { killCreatureNow(gs, m, now, hunterId); }
  finally {
    const fell = loreFell; loreFell = null;
    if ((m.state as string) === 'dead') loreAnnounce(r0, now, subjectOfCreature(m), noteKill(r0, subjectOfCreature(m), fell));
  }
}
function killCreatureNow(gs: GameState, m: Creature, now: number, hunterId?:string) {
  if(m.state==='dead')return;
  // A resident's kill writes the same audit receipts but is never the player's handbook / waypoint progress.
  if (hunterId && !isNpcReceipt()) { beginNpcReceipt(); try { killCreatureNow(gs, m, now, hunterId); } finally { endNpcReceipt(); } return; }
  const r = gs.run!; m.state = 'dead'; m.t = 0; m.deadAt = r.clock.simMs / 1000;
  if (m.elder) {
    const d = lookupElderDef(m.elder.key);
    cleanupPrimordialBoss(r, m.id, 'defeat');
    if (!d) return;
    spawnDrop(r, d.stone, 1, m.x, m.y, now);
    spawnDrop(r, 'spares', 6, m.x, m.y, now); spawnDrop(r, 'crystal', 2, m.x, m.y, now);
    if (r.humanWorld) defeatElder(r, r.humanWorld as HumanWorld, m.elder.key, now);
    else receipt(r, now, 'elder.defeat', m.elder.key);
    pushLog(r, now, `${d.name} falls. Its stone lies in the dust.`, 'gold'); award(gs, 'elder_1', now);
  } else {
    const d = CREATURES[m.type]; if (!d) return;
    // Journey: additive audit receipt only (no outcome change) so combat progress is receipt-backed.
    receipt(r, now, 'creature.kill', `${m.type}:${m.id}`);
    const rag = isRagnarok(r, now);
    if (m.sideBoss) {
      const defMap = (r.sideBossDefeated ??= {});
      const alreadyDefeated = (defMap[m.sideBoss.key] || 0) > 0;
      defMap[m.sideBoss.key] = (defMap[m.sideBoss.key] || 0) + 1;
      if (d.uniqueDrop && !alreadyDefeated) {
        spawnDrop(r, d.uniqueDrop, 1, m.x, m.y, now);
      }
      for (const [k, q, ch] of d.drops) {
        if (k === 'cash' && rag) continue;
        if (rngNext(r) < ch) spawnDrop(r, k, q, m.x, m.y, now);
      }
      receipt(r, now, 'boss.defeat', m.sideBoss.key);
      pushLog(r, now, `${d.name} has been slain.`, 'gold');
    } else {
      if (r.veyraAmbientWounds) {
        delete r.veyraAmbientWounds[m.id];
        if (!Object.keys(r.veyraAmbientWounds).length) delete r.veyraAmbientWounds;
      }
      if (m.id.startsWith('vy:') && !m.husbandry?.tamed) {
        const cdMap = (r.veyraEcologyCooldowns ??= {});
        const hours = m.id.startsWith('vy:wild:') ? 6 : 8;
        cdMap[m.id] = now + hours * HOUR;
        const cdKeys = Object.keys(cdMap);
        if (cdKeys.length > 1024) {
          cdKeys.sort((a, b) => cdMap[a] - cdMap[b]);
          for (let ci = 0; ci < cdKeys.length - 1024; ci++) delete cdMap[cdKeys[ci]];
        }
      }
      const grouseSex =
        m.type === 'grouse'
          ? m.husbandry?.sex ??
            ((m as any).sex === 'm' || (m as any).sex === 'f'
              ? (m as any).sex
              : deterministicAnimalSex(m.id, r.seed))
          : null;
      for (const [k, q, ch] of d.drops) {
        if (k === 'cash' && rag) continue;
        if (k === 'grouse_egg' && grouseSex === 'm') continue;
        if (rngNext(r) < ch) {
          const drop=spawnDrop(r,k,q,m.x,m.y,now);
          const guard=hunterId && r.humanWorld?.people[hunterId];
          if(k==='meat' && guard && guard.occupation==='guard' && !m.husbandry?.tamed && !guard.gameDrop){
            const stack=C(r,drop.c!).slots[0]!;
            guard.gameDrop={entityId:drop.id,stackUid:stack.uid,creatureId:m.id};
            receipt(r,now,'human.hunt.kill',`${guard.actorId}:${m.id}:${drop.id}:${stack.uid}`);
          }
        }
      }
    }
    r.player.skills.combat += 2;
  }
}

// ---------------- death & respawn (C10) ----------------
// ---------------- physically supplied bed rest (SOH_PROVISIONAL, restV1) ----------------
// Reserve stacks are REAL custody moved out of the chest with their UIDs and charges. Consumption happens
// only at the trigger threshold inside restStep(), which runs in the same chronological settle() path online
// and offline. Ending the rest always returns leftovers to the chest, or to a bag if the chest is gone.
/** Safe, real provisions only: no raw meat, no irradiated food. */
function restSafe(d: { food?: { hp?: number; rad?: number } }) { return ((d.food?.hp ?? 0) >= 0) && ((d.food?.rad ?? 0) <= 0); }
export function restEligible(s: Stack | null | undefined): 'food' | 'water' | null {
  if (!s) return null; const d = ITEMS[s.key]; if (!d?.food || !restSafe(d)) return null;
  if (d.waterContainer) return (s.charge ?? 0) > 0 ? 'water' : null;
  if ((d.food.hunger ?? 0) > 0) return 'food';
  if ((d.food.thirst ?? 0) > 0) return 'water';
  return null;
}
/** Hunger and thirst the given stacks can still supply. Flasks count per charge. */
export function restSupply(stacks: (Stack | null)[]) {
  let hunger = 0, thirst = 0;
  for (const s of stacks) {
    if (!s) continue; const d = ITEMS[s.key]; if (!d?.food || !restSafe(d)) continue;
    if (d.waterContainer) thirst += Math.max(0, s.charge ?? 0) * (d.food.thirst ?? 0);
    else { hunger += (d.food.hunger ?? 0) * s.qty; thirst += (d.food.thirst ?? 0) * s.qty; }
  }
  return { hunger, thirst };
}
/** Forecast from the same offline rates the simulator uses. Honest about its limit: a wake happens when supplies run out. */
export function restForecast(r: RunState, stacks: (Stack | null)[], hours: number) {
  const B = BAL.player, trig = BAL.restV1.triggerStat, sup = restSupply(stacks);
  const foodHours = (Math.max(0, r.player.hunger - trig) + sup.hunger) / B.offlineHungerPerHour;
  const waterHours = (Math.max(0, r.player.thirst - trig) + sup.thirst) / B.offlineThirstPerHour;
  const coveredHours = Math.min(hours, foodHours, waterHours);
  const limitedBy = hours <= Math.min(foodHours, waterHours) + 1e-9 ? 'duration' : foodHours <= waterHours ? 'food' : 'water';
  return { hungerSupply: sup.hunger, thirstSupply: sup.thirst, foodHours, waterHours, coveredHours, limitedBy };
}
export function endRest(r: RunState, now: number, reason: string) {
  const rs = r.rest; if (!rs) return; delete r.rest;
  const reserve = r.custody[rs.reserveId]; const chest = r.entities[rs.chestId]; const bed = r.entities[rs.bedId];
  let returned = 0, bagId = 'none';
  if (reserve) {
    const dest = chest?.c ? C(r, chest.c) : null;
    if (dest) for (let i = 0; i < reserve.slots.length; i++) {
      const st = reserve.slots[i]; if (!st) continue; const j = dest.slots.findIndex(x => x === null);
      if (j < 0) break; dest.slots[j] = st; reserve.slots[i] = null; returned++;
    }
    if (reserve.slots.some(Boolean)) { const at = bed ?? { x: r.player.x, y: r.player.y }; bagId = bagContainers(r, [reserve.id], at.x, at.y, now, 'Rest supplies')?.id ?? 'none'; }
    delete r.custody[reserve.id];
  }
  markDirty(); receipt(r, now, 'rest.end', `${reason}; returned=${returned}; bag=${bagId}`);
  pushLog(r, now, reason === 'rested' ? 'You wake rested. Leftover supplies are back in the chest.' : `You wake: ${reason}.`, 'gold');
}
/** Shared chronological step. Called after every settle slice and by the online tick while resting. */
export function restStep(r: RunState, now: number) {
  const rs = r.rest; if (!rs) return; const p = r.player, cfg = BAL.restV1, trig = cfg.triggerStat;
  if (p.dead) { endRest(r, now, 'death'); return; }
  const bed = r.entities[rs.bedId];
  if (!bed || bed.kind !== 'struct' || !((bed.hp ?? 0) > 0)) { endRest(r, now, 'bed lost'); return; }
  if (!roofRoom(r, bed.x!, bed.y!).enclosed) { endRest(r, now, 'shelter lost'); return; }
  if (dist(p.x, p.y, bed.x!, bed.y!) > cfg.wakeRadiusTiles * TILE) { endRest(r, now, 'left the bed'); return; }
  const rc = r.custody[rs.reserveId]; if (!rc) { endRest(r, now, 'supplies lost'); return; }
  let guard = 0;
  while (p.hunger <= trig + 1e-6 && guard++ < 20) {
    const i = rc.slots.findIndex(s => s && restEligible(s) === 'food');
    if (i < 0) { endRest(r, now, 'food out'); return; }
    const st = rc.slots[i]!, d = ITEMS[st.key].food!, before = p.hunger;
    p.hunger = clamp(p.hunger + (d.hunger || 0), 0, 100); p.thirst = clamp(p.thirst + (d.thirst || 0), 0, 100);
    p.hp = clamp(p.hp + (d.hp || 0), 1, BAL.player.maxHp); p.warmth = clamp(p.warmth + (d.warmth || 0), 0, 100); p.rad = clamp(p.rad + (d.rad || 0), 0, 100);
    rs.eatenHunger += p.hunger - before;
    if (st.qty > 1) st.qty--; else rc.slots[i] = null;
    receipt(r, now, 'rest.eat', `${st.uid}:${st.key}`);
  }
  guard = 0;
  while (p.thirst <= trig + 1e-6 && guard++ < 40) {
    let i = rc.slots.findIndex(s => s && ITEMS[s.key].waterContainer && restEligible(s) === 'water');
    if (i >= 0) {
      const st = rc.slots[i]!, before = p.thirst; p.thirst = clamp(p.thirst + (ITEMS[st.key].food?.thirst || 0), 0, 100);
      rs.drunkThirst += p.thirst - before; st.charge = (st.charge ?? 1) - 1;
      receipt(r, now, 'rest.drink', `${st.uid}:charge=${st.charge}`); continue;
    }
    i = rc.slots.findIndex(s => s && !ITEMS[s.key].waterContainer && restEligible(s) === 'water');
    if (i < 0) { endRest(r, now, 'water out'); return; }
    const st = rc.slots[i]!, before = p.thirst; p.thirst = clamp(p.thirst + (ITEMS[st.key].food?.thirst || 0), 0, 100);
    p.hunger = clamp(p.hunger + (ITEMS[st.key].food?.hunger || 0), 0, 100);
    rs.drunkThirst += p.thirst - before;
    if (st.qty > 1) st.qty--; else rc.slots[i] = null;
    receipt(r, now, 'rest.drink.food', `${st.uid}:${st.key}`);
  }
  if (now >= rs.targetAt) endRest(r, now, 'rested');
}
function startRest(gs: GameState, it: Intent, now: number): Result {
  const r = gs.run!, p = r.player, cfg = BAL.restV1;
  const ok = (kind: string, detail: string, msg?: string): Result => ({ ok: true, receipt: receipt(r, now, kind, detail), msg });
  if (r.rest) return { ok: false, reason: 'You are already resting.' };
  if (p.dead) return { ok: false, reason: 'You are dead.' };
  const bed = r.entities[it.eid];
  if (!bed || bed.kind !== 'struct' || bed.type !== 'bed_straw' || !owned(bed) || !((bed.hp ?? 0) > 0)) return { ok: false, reason: 'Use an intact owned straw bed.' };
  if (!near(r, bed, 2.2)) return { ok: false, reason: 'Too far from the bed.' };
  if (!roofRoom(r, bed.x!, bed.y!).enclosed) return { ok: false, reason: 'The bed needs an enclosed, roofed shelter.' };
  const chest = r.entities[it.chestId];
  if (!chest || chest.kind !== 'struct' || !['chest_small', 'chest_large'].includes(chest.type!) || !owned(chest) || !((chest.hp ?? 0) > 0) || !chest.c) return { ok: false, reason: 'Choose an intact owned chest.' };
  if (dist(chest.x!, chest.y!, bed.x!, bed.y!) > cfg.bedChestRadiusTiles * TILE) return { ok: false, reason: `The chest must be within ${cfg.bedChestRadiusTiles} tiles of the bed.` };
  const room = roofRoom(r, bed.x!, bed.y!);
  if (!room.cells.has(Math.floor(chest.y! / TILE) * WW + Math.floor(chest.x! / TILE))) return { ok: false, reason: 'The chest must be inside the same shelter.' };
  if (!cfg.durationsHours.includes(it.hours)) return { ok: false, reason: 'Choose 1, 8 or 24 hours.' };
  const ids: string[] = Array.isArray(it.items) ? it.items : [];
  if (!ids.length) return { ok: false, reason: 'Choose food or charged water from the chest.' };
  if (new Set(ids).size !== ids.length || ids.length > cfg.reserveSlots) return { ok: false, reason: `Choose up to ${cfg.reserveSlots} distinct stacks.` };
  const cc = C(r, chest.c);
  const picks: number[] = [];
  for (const uid of ids) {
    const i = cc.slots.findIndex(s => s && s.uid === uid);
    if (i < 0) return { ok: false, reason: 'That item is not in the chest.' };
    const s = cc.slots[i]!;
    if (!restEligible(s)) return { ok: false, reason: `${ITEMS[s.key].name} is not safe food or charged water.` };
    picks.push(i);
  }
  const rc = mkContainer(r, 'rest', cfg.reserveSlots);
  picks.forEach((i, k) => { rc.slots[k] = cc.slots[i]; cc.slots[i] = null; });
  r.rest = { version: 'rest-v1', bedId: bed.id, chestId: chest.id, reserveId: rc.id, startedAt: now, targetAt: now + it.hours * HOUR, eatenHunger: 0, drunkThirst: 0 };
  markDirty(); pushLog(r, now, `You lie down on the straw bed. ${ids.length} supply stack${ids.length === 1 ? '' : 's'} set beside you.`, 'gold');
  return ok('rest.start', `${bed.id}:${chest.id}:${it.hours}h:${ids.join(',')}`, `Resting ${it.hours} h.`);
}
export function killPlayer(gs: GameState, now: number, cause: string) {
  const r = gs.run!; const p = r.player; if (p.dead) return;
  if (r.rest) endRest(r, now, 'death'); // reserve returns to the chest before the bag is formed
  p.dead = true; p.deadT = 0; p.hp = 0; p.action = null; p.pulling = null; delete p.vehicle;
  const bag = bagContainers(r, ['inv', 'eq'], p.x, p.y, now, 'Your bag', [], undefined, true);
  // The binding is kept on the player, not only in the receipt ledger: that ledger keeps 250 entries
  // and a death from hours ago would otherwise lose its bag.
  p.deathBag = { id: bag?.id ?? null, cause };
  receipt(r, now, 'death', `${cause}; bag=${bag?.id ?? 'none'}`);
  pushLog(r, now, bag ? `You died (${cause}). Your belongings lie in a bag where you fell.` : `You died (${cause}). You were carrying nothing.`, 'red');
}
/** Creator ruling 2026-11-23 (follow Last Island): every wake-up comes with one Stone Axe, so a survivor who lost or broke
 *  every tool can always fell a tree again. Death has already moved the old gear to the ground bag, so this is the only
 *  tool in hand; a survivor who somehow still carries a working axe is not handed a second one. */
export const STARTER_TOOL = 'stone_axe';
function issueStarterTool(r: RunState, now: number) {
  const inv = C(r, 'inv');
  if (inv.slots.some(s => s && s.key === STARTER_TOOL && s.dur !== 0)) return;
  const at = inv.slots.findIndex(s => !s); if (at < 0) return;
  const s = mkStack(r, STARTER_TOOL, 1); inv.slots[at] = s; markDirty();
  receipt(r, now, 'respawn.kit', `${STARTER_TOOL}:${s.uid}`);
  pushLog(r, now, `You wake with a ${ITEMS[STARTER_TOOL].name} in hand.`, 'gold');
}
export function respawn(gs: GameState, now: number): Result {
  const r = gs.run!; const p = r.player; if (!p.dead) return { ok: false, reason: 'Not dead.' };
  const isVeyra = !!r.layoutId && isVeyra05Layout(r.layoutId);
  const ww = isVeyra ? getWindowWorld(r.layoutId!) : null;
  const beds = Object.values(r.entities).filter(e => e.kind === 'struct' && e.type === 'bed_straw' && owned(e) && (e.hp ?? 0) > 0);
  // Preserve the bed as the preferred wake point, switching to the bed's storey on Veyra so collision & hazards match.
  const safeBedPoint = (x: number, y: number) => {
    const w = getWorld(), fl = activeFloor(r), grid = blockGrid(r);
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
      const tx = Math.floor((x + dx) / TILE), ty = Math.floor((y + dy) / TILE);
      if (tx < 1 || ty < 1 || tx >= WW - 1 || ty >= WH - 1) return false;
      const i = ty * WW + tx, t = effTile(r, tx, ty);
      if ([1, 2, 3, 5].includes(grid[i]) || !w.economyMap.walkable[i] || [T.DEEP, T.LAVA, T.TOXIC].includes(t) || (r.sources[i]?.fire ?? 0) > r.clock.simMs || Object.values(r.entities).some(e => onActiveFloor(r, e) && e.type === 'spikes' && e.tx === tx && e.ty === ty)) return false;
    }
    return !r.creatures.some(m => m.state !== 'dead' && ((m as any).floor ?? 0) === fl && Math.hypot(m.x - x, m.y - y) < 12);
  };
  let wake: { x: number; y: number } | undefined;
  for (const bed of beds) {
    const bedFl = ((bed as any).floor ?? 0) as -1 | 0 | 1 | 2;
    if (ww && activeFloor(r) !== bedFl) applyFloor(gs, ww, ww.floors, bedFl, undefined, markDirty);
    else markDirty();
    for (const [dx, dy] of [[0, 10], [0, 0], [0, -16], [16, 0], [-16, 0], [0, 16]]) {
      const candidate = { x: bed.x + dx, y: bed.y + dy };
      if (safeBedPoint(candidate.x, candidate.y) && clearWallLine(r, bed, candidate)) { wake = candidate; break; }
    }
    if (wake) break;
  }
  if (!wake) {
    if (ww && activeFloor(r) !== 0) applyFloor(gs, ww, ww.floors, 0, undefined, markDirty);
    const s = chooseLegalSpawn(r);
    if (!s) return { ok: false, reason: 'No safe spawn is currently available.' };
    wake = { x: s.tx * TILE + 8, y: s.ty * TILE + 8 };
  }
  const { x, y } = wake;
  Object.assign(p, { x, y, dead: false, hp: 60, stamina: 60, hunger: Math.max(p.hunger, 40), thirst: Math.max(p.thirst, 40), warmth: 80, rad: Math.min(p.rad, 20), invuln: 2000 });
  const rc = receipt(r, now, 'respawn', `${Math.round(x)},${Math.round(y)}`);
  issueStarterTool(r, now);
  return { ok: true, receipt: rc };
}

/** Creator ruling on build 98ee24ac: "add a give-up button and wake somewhere safe". A survivor with every axe broken and
 *  no wood left had one way out, which was to wait for death. This is the same way out without the wait: the same fall
 *  (everything carried stays in a bag where the survivor stood) and the same wake-up (own straw bed, else a safe shore,
 *  with one Stone Axe in hand). It is booked as a fall with cause "gave up", so it gains nothing over dying. */
export function giveUp(gs: GameState, now: number): Result {
  const r = gs.run!; const p = r.player;
  if (p.dead) return { ok: false, reason: 'You have already fallen. Rise first.' };
  if (r.spiritTransit) return { ok: false, reason: 'Not during a spirit crossing.' };
  killPlayer(gs, now, 'gave up');
  const woke = respawn(gs, now);
  const rc = receipt(r, now, 'giveup', woke.ok ? 'woke' : 'no-safe-spawn');
  if (woke.ok) pushLog(r, now, 'You gave up and woke somewhere safe. Your bag lies where you stood.', 'gold');
  return { ok: true, receipt: rc, msg: woke.ok ? 'You wake somewhere safe.' : undefined };
}

// ---------------- run end (C22/C23) ----------------
export function endRun(gs: GameState, ending: 'evacuated' | 'abandoned' | 'expired', now: number): Result {
  const r = gs.run; if (!r || r.ended) return { ok: false, reason: 'No active run.' };
  if (ending === 'evacuated') award(gs, 'evacuated', now);
  if (ending === 'evacuated' && r.elderStones.length >= 6) award(gs, 'six_stones', now);
  if (r.humanWorld) {
    const summary = finalizeHumanOutcomes(r, r.humanWorld, now);
    const agg = humanHistoryAggregate(r.humanWorld);
    // Preserve the human outcome summary across the K8 wipe in profile history.
    gs.profile.humanRunHistory = [...(Array.isArray(gs.profile.humanRunHistory) ? gs.profile.humanRunHistory : []), { runId: r.id, ending, outcomes: summary, schema: agg.schema }].slice(-20);
  }
  r.ended = ending;
  // Island Memory (U6/J20): what this run learned about the island outlives the wipe. Knowledge only.
  rememberRun(gs.profile, r);
  gs.profile.history.unshift({ runId: r.id, character: r.character, startedAt: r.startedAt, endedAt: now, ending, score: r.score, stones: countStones(r), deposited: r.deposited, achievements: [...r.achievements], qa: r.qaUsed, verified: 'LOCAL/UNVERIFIED' });
  gs.profile.profileReceipts.push(`end:${r.id}:${ending}`);
  gs.run = null; // total run-local wipe: inventory, cores, recipes, buildings, cargo, physical cash, sources, bags, POIs, stones
  markDirty(); gs.revision++;
  return { ok: true, receipt: `end:${r.id}` };
}
export function countStones(r: RunState) {
  const seen = new Set<string>();
  for (const c of Object.values(r.custody)) {
    for (const s of c.slots) {
      if (!s) continue;
      const dom = elderStoneDomain(s.key);
      if (dom) seen.add(dom);
    }
  }
  return seen.size;
}

// ---------------- build validation (C07) ----------------

// ---------------- B05-R oil pump source adapter ----------------
/** Source key for the oil site on a tile. */
export const oilSourceKey = (tx: number, ty: number) => `oil:${tx}:${ty}`;
/** The authorized, non-empty oil source under a pump tile. Production placement has no authority (Map owner pending). */
/** Any run-local authorized (test-fixture) source with stock. Production Map sources will be added here only via a versioned Map site. */
/** Item set v3: bring the Veyra seep projection in line with the current window (no-op elsewhere and when already current). */
export function ensureOilSeeps(r: RunState): void {
  if (!r.layoutId || !isVeyra05Layout(r.layoutId)) return;
  const [ox, oy] = windowOrigin(r); if (r.oilSeepWindow === ox + ',' + oy) return;
  syncOilSeeps(r, getWindowWorld(r.layoutId).floors.ground, ox, oy);
}
const oilRowLive = (r: RunState, src: { authority: string }) => src.authority === 'test-fixture-v1' ? r.oilTestFixture === true : src.authority === OIL_SEEP_AUTHORITY ? !!r.layoutId && isVeyra05Layout(r.layoutId) : false;
/** True when the run can hold a working pump somewhere: a fixture with stock, or (Veyra) the world's seeps. */
export function anyAuthorizedOilSource(r: RunState): boolean {
  ensureOilSeeps(r);
  if (r.layoutId && isVeyra05Layout(r.layoutId)) return true;
  return Object.values(r.oilSources ?? {}).some(src => oilRowLive(r, src) && src.stock > 0);
}
export function authorizedOilSource(r: RunState, tx: number, ty: number) {
  ensureOilSeeps(r);
  const src = r.oilSources?.[oilSourceKey(tx, ty)];
  return src && oilRowLive(r, src) && src.tx === tx && src.ty === ty && src.stock > 0 ? src : null;
}
/** One function owns the player-facing oil states. On Veyra the world always has seeps, so the answer is never NO_SITE_IN_WORLD. */
export type OilAvailability = 'NO_SITE_IN_WORLD' | 'SITE_ELSEWHERE' | 'SITE_HERE' | 'SITE_DRY';
export function oilAvailability(r: RunState, tx?: number, ty?: number): OilAvailability {
  ensureOilSeeps(r);
  const veyra = !!r.layoutId && isVeyra05Layout(r.layoutId);
  const all = Object.values(r.oilSources ?? {}).filter(s => oilRowLive(r, s));
  if (!all.length) return veyra ? 'SITE_ELSEWHERE' : 'NO_SITE_IN_WORLD';
  if (tx === undefined || ty === undefined) return veyra || all.some(s => s.stock > 0) ? 'SITE_ELSEWHERE' : 'SITE_DRY';
  const here = all.find(s => s.tx === tx && s.ty === ty);
  return here ? (here.stock > 0 ? 'SITE_HERE' : 'SITE_DRY') : 'SITE_ELSEWHERE';
}
export const OIL_TEXT = {
  noSiteWorld: 'No oil seep exists in this world, so an Oil Pump cannot be placed or run here. Crude Petroleum has to be traded for.',
  noSiteWorldShort: 'No oil seep exists in this world',
  notOnSite: 'This tile is not an oil site. Stand the Oil Pump on a crude seep: a dark, shining pool on open ground.',
  dry: 'This oil site has no oil left. The pump cannot run.',
} as const;
/** TEST-ONLY FIXTURE: registers a labelled temporary oil source. Never called by any shipping action or map loader. */
export function registerTestOilSource(r: RunState, tx: number, ty: number, stock: number) {
  if (!Number.isInteger(stock) || stock < 0 || stock > BAL.oilPumpV1.maxSourceStock) throw new Error('bad fixture stock');
  r.oilSources = r.oilSources ?? {};
  r.oilTestFixture = true;
  r.oilSources[oilSourceKey(tx, ty)] = { tx, ty, stock, authority: 'test-fixture-v1' };
}

/** What it costs to turn the piece standing on a border into another piece of the same tier (wall, window, door; or
 *  fence, gate): only what the new piece costs MORE, material by material. `back` is what the old piece cost more. */
export function edgeSwap(existing: Entity, type: string): { pay: [string, number][]; back: [string, number][] } | null {
  const a = STRUCTS[existing.type!], b = STRUCTS[type]; if (!a?.edge || !b?.edge || existing.type === type || a.tier !== b.tier) return null;
  const family = (k: string) => k === 'fence' || k === 'gate' ? 'fence' : 'wall'; if (family(a.edge) !== family(b.edge)) return null;
  const pay: [string, number][] = [], back: [string, number][] = [];
  for (const k of new Set([...a.cost, ...b.cost].map(c => c[0]))) {
    const diff = (b.cost.find(c => c[0] === k)?.[1] ?? 0) - (a.cost.find(c => c[0] === k)?.[1] ?? 0);
    if (diff > 0) pay.push([k, diff]); else if (diff < 0) back.push([k, -diff]);
  }
  return { pay, back };
}
/** Why an edge piece cannot go on this border, or null. `side` names one of the four sides of tile (tx, ty). */
function edgeBuildReason(gs: GameState, type: string, tx: number, ty: number, side: unknown): string | null {
  const r = gs.run!, d = STRUCTS[type], p = r.player, w = getWorld();
  if (side !== 'n' && side !== 'e' && side !== 's' && side !== 'w') return 'Aim at the edge of a tile.';
  if (!Number.isInteger(tx) || !Number.isInteger(ty)) return 'Out of bounds.';
  const k = canonEdge(tx, ty, side), cells = edgeCells(k.tx, k.ty, k.side), pos = edgePos(k.tx, k.ty, k.side);
  if (cells.some(([x, y]) => x < 1 || y < 1 || x >= WW - 1 || y >= WH - 1)) return 'Out of bounds.';
  if (dist(p.x, p.y, pos.x, pos.y) > 4.6 * TILE) return 'Too far away.';
  if (!cells.some(([x, y]) => clearWallLine(r, p, { x: x * TILE + 8, y: y * TILE + 8 }))) return 'A wall blocks access to that edge.';
  const existing = edgeAt(r, k.tx, k.ty, k.side), swap = existing ? edgeSwap(existing, type) : null;
  if (existing && existing.type === type) return 'Already built here.';
  if (existing && (!swap || !owned(existing) || (existing.hp ?? 0) <= 0)) return 'This edge is taken.';
  const floorAt = (x: number, y: number) => entsAt(r, x, y).some(f => f.kind === 'struct' && STRUCTS[f.type!]?.layer === 'floor' && owned(f) && (f.hp ?? 0) > 0);
  if (d.edge === 'fence' || d.edge === 'gate') {
    // A fence stands on bare ground, so the ground on both sides must be ground one may build on.
    for (const [x, y] of cells) {
      const t = effTile(r, x, y), i = y * WW + x;
      if ([T.DEEP, T.SHALLOW, T.RIVER, T.CLIFF, T.PWALL, T.LAVA, T.FLOOR, T.ICE].includes(t)) return 'Ground is not buildable here.';
      if (floorAt(x, y)) continue;
      if (t === T.ROAD || t === T.BRIDGE) return 'Keep roads clear — build beside them.';
      if (w.economyMap.protected[i] || w.accessCorridors?.mask[i]) return 'Keep entrances, loading areas and routes clear.';
      if ((w.packageContract || w.enforceMasks) && !w.economyMap.buildable[i]) return 'This map does not permit building here.';
    }
  } else if (!cells.some(([x, y]) => floorAt(x, y))) return 'Lay a floor first: walls stand on the edge of a floor tile.';
  if (!existing || (existing.open && d.edge !== 'door' && d.edge !== 'gate')) {
    const [x0, y0, x1, y1] = edgeRect(k.tx, k.ty, k.side);
    const hits = (o: { x: number; y: number }, rad: number) => o.x - rad < x1 && o.x + rad > x0 && o.y - rad < y1 && o.y + rad > y0;
    if (hits(p, 4)) return 'You are standing there.';
    if (r.creatures.some(m => m.state !== 'dead' && hits(m, 4))) return 'A creature is in the way.';
  }
  const cost = swap ? swap.pay : d.cost;
  if (!hasAll(r, 'inv', cost)) return 'Missing materials: ' + cost.filter(([i, q]) => countItem(r, 'inv', i) < q).map(([i, q]) => `${ITEMS[i].name} ${countItem(r, 'inv', i)}/${q}`).join(', ');
  return null;
}
export function buildReason(gs: GameState, type: string, tx: number, ty: number, side?: CellSide): string | null {
  const r = gs.run!; if (typeof type !== 'string' || !Object.prototype.hasOwnProperty.call(STRUCTS, type)) return 'Unknown structure.'; const d = STRUCTS[type];
  if ((PA1_UPGRADE_ONLY_GEOMETRY as readonly string[]).includes(type))
    return 'Build the wooden form first, then upgrade the placed piece through a Territory Cabinet.';
  const w = getWorld(); const p = r.player;
  if(p.vehicle)return 'Exit the motorbike before building.';
  if (d.layer === 'edge') return edgeBuildReason(gs, type, tx, ty, side);
  if (LADDER_SPAN[type]) {
    if (!Number.isInteger(tx) || !Number.isInteger(ty)) return 'Out of bounds.';
    const plan = ladderPlan(r, type, tx, ty); if (typeof plan === 'string') return plan;
    const item = d.item!; const packs = C(r, 'inv').slots.filter(v => v?.key === item);
    if (!packs.length) return 'Missing materials: ' + ITEMS[item].name + ' 0/1';
    if (!packs.some(v => v?.qty === 1 && Number.isFinite(v.dur) && (v.dur ?? 0) > 0 && (v.dur ?? 0) <= d.hp)) return 'This ladder is broken.';
    return null;
  }
  if (type === 'door_powered') {
    if (!Number.isInteger(tx) || !Number.isInteger(ty) || tx < 1 || ty < 1 || tx >= WW - 1 || ty >= WH - 1) return 'Out of bounds.';
    if (dist(p.x, p.y, tx * TILE + 8, ty * TILE + 8) > 4.6 * TILE) return 'Too far away.';
    const onEdge = side ? edgeAt(r, tx, ty, side) : undefined;
    const host = onEdge && POWERED_DOOR_HOSTS.includes(onEdge.type || '') ? onEdge : entsAt(r, tx, ty).find(o => o.kind === 'struct' && POWERED_DOOR_HOSTS.includes(o.type || ''));
    if (!host) return 'Fit the lock module into a door you own.';
    if (!owned(host) || (host.hp ?? 0) <= 0) return 'That door is not yours or is broken.';
    // A block door fills its tile; a thin door is a strip on a border, so only a body on the strip is in the doorway.
    if (host.edge ? doorwayOccupied(r, host) : (Math.floor(p.x / TILE) === tx && Math.floor(p.y / TILE) === ty)) return 'Step out of the doorway first.';
    if (!hasAll(r, 'inv', d.cost)) return 'Missing materials: ' + d.cost.filter(([k, q]) => countItem(r, 'inv', k) < q).map(([k, q]) => `${ITEMS[k].name} ${countItem(r, 'inv', k)}/${q}`).join(', ');
    return null;
  }
  if (Object.values(r.entities).some(e=>e.kind==='vehicle' && Math.abs(e.x-(tx*TILE+8))<TILE && Math.abs(e.y-(ty*TILE+8))<TILE)) return 'Move the motorbike away before building here.';
  if (type === 'farm_controller' && !Object.values(r.entities).some(e=>e.kind==='struct' && e.type==='workbench' && e.station && owned(e) && (e.station.level ?? 1)>=2 && near(r,e,3) && dist(e.x,e.y,tx*TILE+8,ty*TILE+8)<=3*TILE)) return 'Build near your level 2 workbench.';
  if (type === 'oil_pump' && (activeFloor(r) !== 0 || !authorizedOilSource(r, tx, ty))) { const a = oilAvailability(r, tx, ty); return a === 'NO_SITE_IN_WORLD' ? OIL_TEXT.noSiteWorld : a === 'SITE_DRY' ? OIL_TEXT.dry : OIL_TEXT.notOnSite; }
  if (type === 'oil_pump' && !Object.values(r.entities).some(e=>e.kind==='struct' && e.type==='workbench' && e.station && owned(e) && (e.station.level ?? 1)>=BAL.oilPumpV1.requiresWorkbenchLevel && near(r,e,3) && dist(e.x,e.y,tx*TILE+8,ty*TILE+8)<=3*TILE)) return 'Build near your level 2 workbench.';
  if (type === 'refinery' && !Object.values(r.entities).some(e=>e.kind==='struct' && e.type==='workbench' && e.station && owned(e) && (e.station.level ?? 1)>=BAL.oilRefineryV1.requiresWorkbenchLevel && near(r,e,3) && dist(e.x,e.y,tx*TILE+8,ty*TILE+8)<=3*TILE)) return 'Build near your level 2 workbench.';
  if (!Number.isInteger(tx) || !Number.isInteger(ty) || tx < 1 || ty < 1 || tx >= WW - 1 || ty >= WH - 1) return 'Out of bounds.';
  if (dist(p.x, p.y, tx * TILE + 8, ty * TILE + 8) > 4.6 * TILE) return 'Too far away.';
  // A roof is laid on top of the walls, so it can go up from either side of them: the whole room can be roofed from outside.
  if (d.layer !== 'roof' && !clearWallLine(r, p, {x:tx*TILE+8,y:ty*TILE+8})) return 'A wall blocks access to that tile.';
  const t = effTile(r, tx, ty);
  if ([T.DEEP, T.SHALLOW, T.RIVER, T.CLIFF, T.PWALL, T.LAVA, T.FLOOR, T.ICE].includes(t)) return 'Ground is not buildable here.';
  if (t === T.ROAD || t === T.BRIDGE) return 'Keep roads clear — build beside them.';
  if (w.economyMap.protected[ty * WW + tx] || w.accessCorridors?.mask[ty * WW + tx]) return 'Keep entrances, loading areas and routes clear.';
  if ((w.packageContract || w.enforceMasks) && !w.economyMap.buildable[ty * WW + tx]) return 'This map does not permit building here.';
  const s = sourceAt(r, tx, ty); if (s && s.stock > 0) return `Clear the ${s.def.name} first.`;
  const here = entsAt(r, tx, ty);
  if (here.some(e => e.kind !== 'struct')) return 'Something is already here.';
  const layers = here.map(e => STRUCTS[e.type!].layer);
  if (d.layer === 'floor' && layers.includes('floor')) return 'Already floored.';
  if (d.layer === 'roof' && layers.includes('roof')) return 'Already roofed.';
  if (d.layer === 'roof' && !layers.includes('floor')) return 'A roof needs a floor beneath it.';
  const installInFrame=type==='door_wood' && here.some(e=>e.kind==='struct' &&
    e.type==='wall_doorframe_wood'&&owned(e)) && here.filter(e=>STRUCTS[e.type!]?.layer==='wall').length===1;
  if ((d.layer==='wall'||d.layer==='obj')&&(layers.includes('wall')||layers.includes('obj')) &&
    !(installInFrame&&!layers.includes('obj')))return 'Tile occupied.';
  if (d.block && Math.hypot(p.x - (tx * TILE + 8), p.y - (ty * TILE + 8)) < 11) return 'You are standing there.';
  if (d.block && r.creatures.some(m => m.state !== 'dead' && Math.hypot(m.x - (tx * TILE + 8), m.y - (ty * TILE + 8)) < 12)) return 'A creature is in the way.';
  if (type === 'escrow' && !claimAt(r,tx,ty)) return 'Escrow requires an owned territory cabinet.';
  if (type === 'claim' && !here.some(e=>e.kind==='struct' && ['floor_wood','floor_stone','floor_iron'].includes(e.type||'') && owned(e) && (e.hp??0)>0)) return 'Place the cabinet on an intact owned foundation.';
  if (d.need === 'free') {
    const claims = Object.values(r.entities).filter(e => e.kind === 'struct' && e.type === 'claim');
    if (claims.length >= BAL.economy.maxClaims) return `Claim limit reached (${BAL.economy.maxClaims}).`;
    if (claims.some(c => c.tx===tx && c.ty===ty)) return 'A cabinet already occupies this tile.';
  }
  const cost: [string,number][] = d.item ? [[d.item,1]] : d.cost;
  // Reject damaged or spoofed packed devices *before* reserveInputs can spend.
  if (d.item && ITEMS[d.item]?.dur) {
    const packs=C(r,'inv').slots.filter(v=>v?.key===d.item);
    if (!packs.some(v=>v?.qty===1&&Number.isFinite(v.dur)&&(v.dur??0)>0&&(v.dur??0)<=d.hp))
      return 'Need an intact packed device.';
  }
  if (!hasAll(r, 'inv', cost)) return 'Missing materials: ' + cost.filter(([k, q]) => countItem(r, 'inv', k) < q).map(([k, q]) => `${ITEMS[k].name} ${countItem(r, 'inv', k)}/${q}`).join(', ');
  return null;
}

// ---------------- research families (PA1 WP3) ----------------
/** A family is unlocked only by its own atomic paid unlock; never by crafting, never by tier. */
export function researchFamilyUnlocked(r: RunState, family: string): boolean {
  return !!r.tech && Array.isArray(r.tech.families) && r.tech.families.includes(family);
}
/** Recipes a family owns. Empty for a family with no members yet. */
export function recipesOfFamily(family: string): string[] {
  return Object.keys(RECIPES).filter(k => RECIPE_FAMILY[k] === family);
}
/** Buy a family once, at the Research Table. Payment and knowledge are one transaction:
 *  the materials leave the inventory in the same commit that adds the recipes, and a second
 *  purchase of an unlocked family is refused before anything is spent. */
function unlockFamily(r: RunState, it: Intent, now: number, ok: (k: string, d: string, m?: string) => Result): Result {
  const family = typeof it.family === 'string' ? it.family : '';
  const def = RESEARCH_FAMILIES[family];
  if (!def) return fail('Unknown research family.');
  if (!def.price) return fail(`The ${family} study has no authorized cost yet — it stays open design, not a paywall.`);
  // Never take materials for a formula the survivor already has: with enforcement not yet
  // approved, a family can legitimately have nothing to sell, and the honest answer is "nothing to buy".
  if (!recipesOfFamily(family).some(k => !isRecipeKnown(r.knowledge.recipes, k))) return fail(`Nothing is withheld behind the ${family} study in this build — its formulas are already known, so there is nothing to buy.`);
  const st = stationNear(r, 'research', it.eid); if (!st) return fail('Requires a Research Table within reach.');
  if (researchFamilyUnlocked(r, family)) return fail('That study is already complete.');
  const pending = st.station!.queue.some(j => j.recipe === 'F:' + family);
  if (pending) return fail('That study is already in progress.');
  if (st.station!.queue.length >= 3) return fail('Research queue is full.');
  const price = def.price as [string, number][];
  if (!hasAll(r, 'inv', price)) return fail('Missing: ' + price.filter(([k, q]) => countItem(r, 'inv', k) < q).map(([k, q]) => `${ITEMS[k].name} ${countItem(r, 'inv', k)}/${q}`).join(', '));
  const reserved = reserveInputs(r, price);
  st.station!.queue.push({ id: uid(r, 'j'), recipe: 'F:' + family, left: BAL.research.directedSeconds * 1000, total: BAL.research.directedSeconds * 1000, reserved, rv: RECIPE_REVISION });
  return ok('research.family.queue', family, `${family} study queued at the Research Table (${BAL.research.directedSeconds}s): ${price.map(([k, q]) => `${q} ${ITEMS[k].name}`).join(' + ')}.`);
}
/** Commit a finished family study: grant exactly the recipes it owns that are still unknown. */
function completeFamilyStudy(r: RunState, family: string, at: number, okId: string): string[] {
  const granted = recipesOfFamily(family).filter(k => !isRecipeKnown(r.knowledge.recipes, k));
  r.tech = r.tech ?? { families: [], recipeRev: RECIPE_REVISION };
  if (!r.tech.families.includes(family)) r.tech.families.push(family);
  for (const k of granted) r.knowledge.recipes.push(k);
  receipt(r, at, 'research.family.done', `${family}:${granted.join(',')}`);
  return granted;
}

// ---------------- dispatcher ----------------
export function dispatch(gs: GameState, it: Intent, now: number): Result {
  syncVeyraPlacement(gs.run);
  if (!it || typeof it.id !== 'string' || !it.id.trim() || typeof it.type !== 'string' || !Number.isFinite(now)) return { ok: false, reason: 'Invalid request.' };
  if (gs.profile.profileReceipts.includes(`intent:${it.id}`)) return { ok: false, reason: 'Duplicate request ignored.', dup: true };
  const r = gs.run;
  if (it.type === 'startRun') {
    if (!['male', 'female'].includes(it.character) || (it.region != null && (!Number.isInteger(it.region) || it.region < 0)) || (it.seed !== undefined && (!Number.isSafeInteger(it.seed) || it.seed < 0 || it.seed > 0xffffffff))) return { ok: false, reason: 'Invalid start.' };
    const res = startRun(gs, it.character, now, it.region ?? null, it.seed); if (res.ok) gs.profile.profileReceipts.push(`intent:${it.id}`); return res;
  }
  if (!r) return { ok: false, reason: 'No active run.' };
  if (r.seenIntents.includes(it.id)) return { ok: false, reason: 'Duplicate request ignored.', dup: true };
  if (r.rest && !['restCancel'].includes(it.type)) return { ok: false, reason: 'You are resting. Wake up first.' };
  if (now < r.clock.lastSimAt) return { ok: false, reason: 'Command predates the committed world clock.' };
  // No command can transact after the run boundary while the caller awaits settlement.
  if (phaseOf(r, now) === 'expired') return { ok: false, reason: 'Run has expired.' };
  if (playerAtSea(r) && it.type !== 'abandon') return { ok: false, reason: 'Already at sea. Island actions are unavailable during the voyage.' };
  const res = apply(gs, r, it, now);
  if (res.ok) {
    // Only a successful withdrawal/use/drop can empty a public crate. Its authored
    // site remains recorded even after the physical entity and container disappear.
    const source = it.type === 'move' ? it.from : (it.type === 'drop' || it.type === 'useItem') ? it.c : undefined;
    if (typeof source === 'string') { retireEmptyLoot(r, source, now); const e=Object.values(r.entities).find(e=>e.kind==='airdrop'&&e.c===source);if(e){if(!C(r,source).slots.some(Boolean)){receipt(r,now,'airdrop.empty',String(e.airdrop!.index));removeEntity(r,e);}else if(e.airdrop!.phase==='open'){e.airdrop!.phase='partial';receipt(r,now,'airdrop.partial',String(e.airdrop!.index));}} }
    // Keep elderStones synchronized immediately across every committed inventory mutation (pickup/move/drop/takeAll),
    // never lagging behind the 500ms discovery pulse.
    if (gs.run === r && r.custody['inv']) {
      r.elderStones = [];
      for (const s of r.custody['inv'].slots) {
        if (s && ITEMS[s.key]?.cat === 'stone' && !r.elderStones.includes(s.key)) {
          r.elderStones.push(s.key);
        }
      }
    }
    // The receipt ring is intentionally bounded for UI/history, but irreversible command
    // identity is durable run state and must never be evicted: an old replay is still a replay.
    r.seenIntents.push(it.id);
    if (['deposit', 'buy', 'abandon', 'evacuate', 'journeyRequisition'].includes(it.type)) gs.profile.profileReceipts.push(`intent:${it.id}`);
    gs.revision++;
  }
  return res;
}
const fail = (reason: string): Result => ({ ok: false, reason });
function near(r: RunState, e: { x: number; y: number }, tiles = 2.2) { return onActiveFloor(r, e as Entity) && dist(r.player.x, r.player.y, e.x, e.y) <= tiles * TILE && clearWallLine(r, r.player, e); }
/** Grid traversal visits every crossed cell, including both sides of a corner.
 * Interaction targets may themselves occupy a blocking cell; intervening cells never may. */
/** `artOpen`: prop tiles the caller tests itself, point by point, against the prop's art (`propArtGrid`); the ray lets them pass. */
export function clearPhysicalLine(r: RunState, p: { x: number; y: number }, e: { x: number; y: number }, blockTrees = true, excludeEnd = false, wallsOnly = false, artOpen?: { has(i: number): boolean }): boolean {
  const grid=blockGrid(r),ex=Math.floor(e.x/TILE),ey=Math.floor(e.y/TILE);
  // Edge pieces close the border between two tiles, not a tile. A look (`wallsOnly`) passes windows, fences and gates;
  // a reach or a shot does not. The piece being reached for never blocks the way to itself.
  const layer=wallsOnly?'sight':'move',self=excludeEnd&&isEdgeEntity(e as Entity)?e as Entity:null;
  const cross=!hasEdges(r)?undefined:(ax:number,ay:number,bx:number,by:number)=>
    edgeBlocksMove(r,ax,ay,bx,by,layer)&&!(self&&edgeBetween(r,ax,ay,bx,by)===self);
  return clearGridRay(p,e,(cx,cy)=>{
    if (excludeEnd && cx===ex && cy===ey)return true;
    if (cx < 0 || cy < 0 || cx >= WW || cy >= WH) return false;
    if (wallsOnly) {
      // Windows, railings and half walls are visible through in the 2D ray
      // layer; they still BLOCK physical movement and all collision rays.
      const transparent=entsAt(r,cx,cy).some(z=>z.kind==='struct' &&
        STRUCTS[z.type!]?.layer==='wall' &&
        STRUCTS[z.type!]?.visionTransparent===true);
      const raw=effTile(r,cx,cy);
      return (transparent || !roomWall(r,cx,cy)) && raw!==T.LAVA &&
        raw!==T.PWALL && raw!==T.CLIFF;
    }
    const b = grid[cy * WW + cx]; return b !== 1 && b !== 3 && b !== 5 && (!blockTrees || b !== 2 || !!artOpen?.has(cy * WW + cx));
  },cross);
}
/** Same corner rule for local physics and offscreen survivor perception. */
function clearGridRay(p:{x:number;y:number},e:{x:number;y:number},clear:(cx:number,cy:number)=>boolean,cross?:(ax:number,ay:number,bx:number,by:number)=>boolean){
  const sx = Math.floor(p.x / TILE), sy = Math.floor(p.y / TILE);
  const ex = Math.floor(e.x / TILE), ey = Math.floor(e.y / TILE);
  let x = sx, y = sy; const dx = e.x - p.x, dy = e.y - p.y, stepx = Math.sign(dx), stepy = Math.sign(dy);
  const txStep = dx ? TILE / Math.abs(dx) : Infinity, tyStep = dy ? TILE / Math.abs(dy) : Infinity;
  let tx = dx ? ((stepx > 0 ? (x + 1) * TILE : x * TILE) - p.x) / dx : Infinity;
  let ty = dy ? ((stepy > 0 ? (y + 1) * TILE : y * TILE) - p.y) / dy : Infinity;
  while (x !== ex || y !== ey) {
    if (Math.abs(tx - ty) < 1e-10) {
      if (!clear(x + stepx, y) || !clear(x, y + stepy)) return false;
      if (cross?.(x, y, x + stepx, y + stepy)) return false;
      x += stepx; y += stepy; tx += txStep; ty += tyStep;
    } else if (tx < ty) { if (cross?.(x, y, x + stepx, y)) return false; x += stepx; tx += txStep; }
    else { if (cross?.(x, y, x, y + stepy)) return false; y += stepy; ty += tyStep; }
    if (!clear(x, y)) return false;
  }
  return true;
}
export function clearSurvivorSight(r:RunState,from:{gx:number;gy:number;floor:number},to:{gx:number;gy:number;floor:number}){
  if(from.floor!==to.floor || !(Math.hypot(from.gx-to.gx,from.gy-to.gy)<=8))return false;
  const center=(p:typeof from)=>({x:(p.gx+.5)*TILE,y:(p.gy+.5)*TILE});
  return clearGridRay(center(from),center(to),(gx,gy)=>![1,2,3,5].includes(globalCellTileAndClass(r,gx,gy,from.floor).cls));
}
export function clearSegment(r: RunState, p: { x: number; y: number }, e: { x: number; y: number }) {
  return clearPhysicalLine(r, p, e, true, true);
}
export function clearWallLine(r: RunState, p: {x:number;y:number}, e: {x:number;y:number}) { return clearPhysicalLine(r, p, e, false, true, true); }
export function clearInteraction(r:RunState,e:{x:number;y:number}) { return clearSegment(r,r.player,e); }

/** A deposit-only offer for the last missing ingredient of a garden meal.
 * Read loose warehouse lots, not the historical freight ledger. Never grants
 * the donor access to the warehouse or to a cook's personal pack. */
export function kitchenShortfall(r:RunState,e:Entity|undefined){
  const hw=r.humanWorld,c=e?.owner?hw?.communities[e.owner]:undefined;
  if(!hw||!c||!e||e.kind!=='bag'||c.storeEntityId!==e.id||!e.c||!c.storeContainers.includes(e.c)||(e.hp??0)<=0)return;
  if(!c.workStations.some(id=>{const fire=findRunEntity(r,id);return fire?.type==='campfire'&&fire.owner===c.id&&fire.station&&(fire.hp??1)>0;}))return;
  const slots=C(r,e.c).slots,held=(key:string)=>slots.reduce((n,s)=>n+(s?.key===key&&!s.production?s.qty:0),0);
  for(const id of c.memberIds){const h=hw.people[id];if(h?.occupation!=='cook'||h.following||h.transit||['DEAD','DOWNED','EVACUATED','ON_VESSEL'].includes(h.state))continue;
    for(const recipe of h.knownRecipes??[]){const rc=RECIPES[recipe];if(rc?.station!=='campfire'||!rc.ins.some(([k,q])=>k==='crop'&&held(k)>=q))continue;
      const missing=rc.ins.filter(([k,n])=>held(k)<n);if(missing.length!==1)continue;
      const [key,n]=missing[0];return {recipe,key,qty:n-held(key)};
    }
  }
}
function apply(gs: GameState, r: RunState, it: Intent, now: number): Result {
  const p = r.player; const ok = (kind: string, detail: string, msg?: string): Result => ({ ok: true, receipt: receipt(r, now, kind, detail), msg });
  if (p.dead && !['respawn', 'abandon', 'qaAdvance'].includes(it.type)) return fail('You are dead.');
  switch (it.type) {
    case 'kitchenContribution': {
      const e=r.entities[it.eid],offer=kitchenShortfall(r,e);
      if(!e?.c||!offer||offer.recipe!==it.recipe||!near(r,e,2.2)||!clearInteraction(r,e))return fail('No matching kitchen request within reach.');
      const bag=C(r,'inv'),slot=bag.slots.findIndex(s=>s?.uid===it.stackUid),s=bag.slots[slot];
      if(!s||s.production||s.key!==offer.key)return fail('Bring the requested loose ingredient.');
      const dest=C(r,e.c),empty=dest.slots.indexOf(null),merge=dest.slots.find(v=>v&&mergeable(v,s)&&v.qty<ITEMS[v.key].max);
      let bin=empty;
      if(bin<0&&!merge){
        // No extra slots. Consolidate at most one whole plain lot of a co-ingredient;
        // never retire a delivered lot, a selected UID or a marked/claimed stack.
        const c=r.humanWorld!.communities[e.owner!],keys=new Set(RECIPES[offer.recipe].ins.map(([k])=>k));
        const plain=(v:Stack|null):v is Stack=>!!v&&keys.has(v.key)&&Object.keys(v).every(k=>['key','qty','uid'].includes(k));
        for(const [i,src] of dest.slots.entries()){
          if(!plain(src)||c.cargoLedger?.[src.uid]?.length||Object.values(r.humanWorld!.people).some(h=>h.intent?.work?.itemUid===src.uid||h.intent?.reserved.includes(src.uid)))continue;
          const dst=dest.slots.find(v=>v!==src&&plain(v)&&v.key===src.key&&v.qty+src.qty<=ITEMS[src.key].max);
          if(dst){dst.qty+=src.qty;dest.slots[i]=null;bin=i;receipt(r,now,'human.kitchen.repack',JSON.stringify({containerId:dest.id,key:src.key,qty:src.qty,fromUid:src.uid,intoUid:dst.uid}));break;}
        }
        if(bin<0)return fail('Pantry full. You keep the ingredient.');
      }
      const unit=bin<0?merge!:s.qty===1?s:portion(r,s,1);
      if(s.qty===1)bag.slots[slot]=null;else s.qty--;
      if(bin>=0)dest.slots[bin]=unit;else unit.qty++;
      for(const id of r.humanWorld!.communities[e.owner!].memberIds){const cook=r.humanWorld!.people[id];if(cook?.occupation==='cook'&&cook.state==='IDLE'&&!cook.intent) cook.nextThinkAt=Math.min(cook.nextThinkAt??now,now);}
      return ok('human.kitchen.contribute',JSON.stringify({recipe:offer.recipe,key:s.key,qty:1,from:bag.id,sourceUid:s.uid,into:dest.id,receivedUid:unit.uid}),'One ingredient delivered.');
    }
    case 'humanRepair': case 'humanAid': case 'humanOrder': case 'humanCargo': case 'humanTalk': case 'humanThreaten': case 'humanRecruit': case 'humanDismiss': case 'humanExchange': case 'humanLoot': {
      const hw = r.humanWorld as HumanWorld | undefined;
      const h = hw?.people[it.actorId];
      if (!hw || !h) return fail('Survivor is no longer here.');
      if (!humanContact(r, h, now)) return fail('Move closer; the survivor is not reachable from here.');
      const latestReceipt = () => r.receipts.at(-1)?.id ?? it.id;
      if(it.type==='humanRepair') {
        if (!repairHumanGear(r,hw,h,it.stackUid,it.eid,it.id,now)) return fail('No eligible damaged item, supplies or reachable station.');
        return {ok:true,receipt:latestReceipt(),msg:'Gear repaired with your materials.'};
      }
      if(it.type==='humanAid') {
        const out=startHumanAid(r,hw,h,it.id,typeof it.stackUid==='string'?it.stackUid:'',now);
        return out.ok?{ok:true,receipt:latestReceipt(),msg:out.msg}:fail(out.reason??'Cannot help.');
      }
      if(it.type==='humanOrder') {
        if(!['follow','hold','defend','engage','retreat','home','carry'].includes(it.order))return fail('Unknown companion order.');
        const out=commandHuman(r,hw,h,it.id,it.order,now,typeof it.target==='string'?it.target:undefined);
        return out.ok?{ok:true,receipt:latestReceipt(),msg:out.msg}:fail(out.reason??'Cannot execute.');
      }
      if(it.type==='humanCargo') {
        if(!h.following || h.transit || ['DOWNED','DEAD','ON_VESSEL','EVACUATED','FIGHTING'].includes(h.state))return fail('Companion cannot transfer cargo now.');
        if(h.intent?.delivery)return fail('Cancel the delivery with Hold before changing its load.');
        if(!['load','give','return'].includes(it.direction))return fail('Choose a cargo direction.');
        const unload=it.direction==='return';
        const from=C(r,unload?h.inv.cartId:'inv'),to=C(r,unload?'inv':h.inv.cartId);
        const s=from.slots.find(s=>s?.uid===it.stackUid);
        if(!s || s.production)return fail('That carried item is no longer available.');
        const qty=it.qty===undefined?s.qty:it.qty;
        if(!Number.isSafeInteger(qty)||qty<1||qty>s.qty || (qty<s.qty&&!mergeable(s,s)))return fail('Invalid cargo quantity.');
        const incoming=ITEMS[s.key].w*qty;
        if(unload?invWeight(r)+incoming>carryLimit(r)+1e-6:cartWeight(r,to.id)+incoming>BAL.cart.maxWeight+1e-6)return fail('This load is too heavy for the destination.');
        const staged={...to,slots:to.slots.map(v=>v?{...v}:null)},draft={...r,custody:{[to.id]:staged}};
        const moved=qty===s.qty?s:portion(draft,s,qty);
        if(!addStack(draft,to.id,moved))return fail('Destination is full.');
        const landed=staged.slots.flatMap((v,i)=>v && v.qty>(to.slots[i]?.qty??0)?[{uid:v.uid,qty:v.qty-(to.slots[i]?.qty??0)}]:[]);
        if(qty===s.qty)from.slots[from.slots.indexOf(s)]=null;else s.qty-=qty;
        to.slots=staged.slots;r.nextId=draft.nextId;
        return ok('human.cargo',JSON.stringify({actor:h.actorId,from:from.id,to:to.id,parent:s.uid,portion:moved.uid,qty,landed}),`${qty} ${ITEMS[s.key].name} transferred.`);
      }
      if (it.type === 'humanTalk') { const topic = (['activity', 'needs', 'place', 'goods', 'accompany'] as string[]).includes(it.topic) ? it.topic as HumanTalkTopic : undefined; const msg = talkToHuman(r, hw, h, now, topic); return { ok: true, receipt: latestReceipt(), msg }; }
      if (it.type === 'humanDismiss') {
        if (!h.following) return fail('This survivor is not your companion.');
        setFollowing(r, hw, h, false, now);
        return { ok: true, receipt: latestReceipt(), msg: `${h.name} is free to go.` };
      }
      if (it.type === 'humanThreaten') { const demand = (['item', 'disarm', 'back_off', 'stop_attack'] as string[]).includes(it.demand) ? it.demand as HumanDemand : 'back_off'; const out = threatenHuman(r, hw, h, now, demand, typeof it.stackUid === 'string' ? it.stackUid : undefined); return out.ok ? { ok: true, receipt: latestReceipt(), msg: out.msg } : fail(out.reason ?? 'Confrontation failed.'); }
      if (it.type === 'humanRecruit') { const out = recruitHuman(r, hw, h, now); return out.ok ? { ok: true, receipt: latestReceipt(), msg: `${h.name} joined you.` } : fail(out.reason ?? 'Recruitment refused.'); }
      if (it.type === 'humanExchange') {
        if ('offer' in it || 'ask' in it) {
          const result = commitHumanBarter(r,hw,h,it.offer,it.ask,now,it.revision);
          return result.ok ? {ok:true,receipt:latestReceipt(),msg:'Selected goods exchanged.'} : fail(result.reason ?? 'Trade refused.');
        }
        const out = exchangeHumanStacks(r, hw, h, Number(it.playerSlot), Number(it.humanSlot), now);
        return out.ok ? { ok: true, receipt: latestReceipt(), msg: 'Items exchanged; both stack identities were preserved.' } : fail(out.reason ?? 'Trade refused.');
      }
      const out = lootHuman(r, hw, h, now, 'inv');
      return out.taken ? { ok: true, receipt: latestReceipt(), msg: `Recovered ${out.taken} item${out.taken === 1 ? '' : 's'}.` } : fail(out.reason ?? 'Nothing recovered.');
    }
    case 'respawn': return respawn(gs, now);
    case 'giveUp': return giveUp(gs, now);
    case 'restStart': return startRest(gs, it, now);
    case 'restCancel': { if (!r.rest) return { ok: false, reason: 'You are not resting.' }; endRest(r, now, 'woke by choice'); return { ok: true, receipt: receipt(r, now, 'rest.cancel', it.id), msg: 'You wake up.' }; }
    case 'husbandry': {
      if (p.dead) return fail('You are dead.');
      const m = r.creatures.find(c => c.id === it.cid && c.state !== 'dead' && ((c as any).floor ?? 0) === activeFloor(r));
      if (!m) return fail('Animal is not here.');
      const op = it.op as string;
      const droppingLead = !!m.husbandry?.following && (op === 'release' || op === 'lead');
      if (dist(p.x, p.y, m.x, m.y) > 3.2 * TILE || (!droppingLead && !clearWallLine(r, p, m))) return fail('Move closer to the animal.');
      if (op === 'tame') {
        const spec = TAMING_SPECIES[m.type];
        if (!spec) return fail('That creature cannot be tamed.');
        if (m.husbandry?.tamed) return fail('Already tamed.');
        const feedKey = spec.preferredFoods.find((k: string) => countItem(r, 'inv', k) > 0);
        if (!feedKey) return fail(`Needs ${spec.preferredFoods.map((k: string) => ITEMS[k]?.name || k).join(' or ')}.`);
        removeItem(r, 'inv', feedKey, 1);
        const prevProg = typeof m.atk?.tameProg === 'number' ? m.atk.tameProg : 0;
        const nextProg = Math.min(1, prevProg + 1 / Math.max(1, spec.feedingsToTame));
        m.knows = null;
        m.state = 'idle';
        if (nextProg >= 0.999) {
          if (m.atk) delete m.atk.tameProg;
          const sex = m.husbandry?.sex ?? deterministicAnimalSex(m.id, r.seed);
          m.husbandry = createTamedState(sex, m.id, r.seed);
          const sexSym = sex === 'f' ? '♀' : '♂';
          pushLog(r, now, `Tamed ${CREATURES[m.type]?.name || m.type} ${sexSym}! Use a Taming Lead to bring a ♀+♂ pair to an enclosed pen.`, 'gold');
          loreAnnounce(r, now, subjectOfCreature(m), noteTamed(r, subjectOfCreature(m)));
          return ok('husbandry.tame', `${m.id}:tamed:${sex}:${feedKey}`, `Tamed ${CREATURES[m.type]?.name || m.type} ${sexSym}!`);
        }
        m.atk = { ...(m.atk || {}), tameProg: nextProg };
        return ok('husbandry.feed', `${m.id}:${Math.round(nextProg * 100)}:${feedKey}`, `Fed ${CREATURES[m.type]?.name || m.type} (${Math.round(nextProg * 100)}%).`);
      }
      if (!m.husbandry?.tamed) return fail('Tame the animal first.');
      if (op === 'lead') {
        if (!m.husbandry.following && countItem(r, 'inv', 'lead_rope') < 1) {
          return fail('Craft or hold a Lead Rope in your inventory to lead livestock.');
        }
        m.husbandry.following = !m.husbandry.following;
        if (m.husbandry.following) {
          m.husbandry.penned = false;
          return ok('husbandry.lead', `${m.id}:follow`, `${CREATURES[m.type]?.name || m.type} is following you.`);
        }
        const pen = inspectPenAt(r, Math.floor(m.x / TILE), Math.floor(m.y / TILE));
        m.husbandry.penned = pen.enclosed;
        m.homeX = m.x; m.homeY = m.y;
        if (pen.enclosed) {
          return ok('husbandry.release', `${m.id}:penned`, `Released into enclosed pen (${pen.tiles.size} tiles).`);
        }
        return ok('husbandry.release', `${m.id}:open`, 'Released outside an enclosed pen — build walls/fences and a closed gate to secure it!');
      }
      if (op === 'release') {
        m.husbandry.following = false;
        const pen = inspectPenAt(r, Math.floor(m.x / TILE), Math.floor(m.y / TILE));
        m.husbandry.penned = pen.enclosed;
        m.homeX = m.x; m.homeY = m.y;
        if (pen.enclosed) {
          return ok('husbandry.release', `${m.id}:penned`, `Penned safely (${pen.tiles.size} tiles).`);
        }
        return ok('husbandry.release', `${m.id}:open`, 'Area is not enclosed — animal may wander off!');
      }
      if (op === 'butcher') {
        const tbl = BUTCHER_YIELDS[m.type];
        const drops: [string, number][] = tbl ? (m.husbandry.stage === 'juvenile' ? tbl.juvenile : tbl.adult) : [['meat', 2]];
        m.state = 'dead'; m.hp = 0; m.t = 0; m.deadAt = r.clock.simMs / 1000;
        for (const [k, q] of drops) spawnDrop(r, k, q, m.x, m.y, now);
        return ok('husbandry.butcher', `${m.id}:${drops.map(([k, q]: [string, number]) => `${k}x${q}`).join(',')}`, `Butchered ${CREATURES[m.type]?.name || m.type}.`);
      }
      return fail('Unknown husbandry action.');
    }
    case 'loadCore': return fail('Creator Cores no longer reload. A cast takes its energy straight from your pack.');
    case 'pickup': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'drop' || !owned(e)) return fail('Nothing to pick up.');
      if (!near(r, e, 2.5)) return fail('Too far.');
      const s = C(r, e.c!).slots[0]; if (!s) return fail('Empty.');
      const room = ITEMS[s.key].max > 1 && s.production === undefined && s.meta === undefined && s.dur === undefined && s.charge === undefined ? spaceFor(r, 'inv', s.key) : (C(r, 'inv').slots.includes(null) ? s.qty : 0);
      if (room <= 0) return fail('Inventory full.');
      if (room >= s.qty) {
        // Plain stackables (wood, stone, fibre, berries…) top up the stacks already carried before
        // they take a new slot, so gathered wood becomes one stack of up to 60 instead of a slot
        // per log (Creator decision 2026-11-21). Receivers keep their UIDs and material is
        // conserved exactly; whatever does not fit an existing stack moves as ONE custody transfer
        // that keeps its own UID. Stateful or unique stacks are never merged.
        const picked = s.qty;
        if (plainStackable(s)) {
          const max = ITEMS[s.key].max;
          for (const have of C(r, 'inv').slots) {
            if (s.qty <= 0) break;
            if (!have || have === s || !mergeable(have, s) || have.qty >= max) continue;
            const moved = Math.min(s.qty, max - have.qty);
            have.qty += moved; s.qty -= moved;
          }
        }
        if (s.qty > 0 && !addStack(r, 'inv', s)) return fail('Inventory full.');
        removeEntity(r, e); return ok('pickup', `${s.key}x${picked}`);
      }
      addItem(r, 'inv', s.key, room); s.qty -= room; return ok('pickup', `${s.key}x${room} (partial)`);
    }
    case 'g1bOpen': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'loot' || !e.g1b || !r.g1b) return fail('No chest here.');
      if (!onActiveFloor(r, e) || !near(r, e, 2.8) || !clearInteraction(r, e)) return fail('Chest is out of reach or blocked.');
      G1B_BUSY.delete(r); stepG1b(r, now); // exact at the moment of interaction
      const g = e.g1b, c = C(r, e.c!);
      if (g.kind === 'gen') return fail('That is a generator.');
      if (g.state === 'empty') return fail(g.kind === 'chest' ? 'No chest here.' : 'Empty.');
      if (g.state === 'closed') {
        // rolled exactly once for this (run, source, cycle, table revision); the stacks are stored, never re-rolled
        const roll = g1bRoll(r.id, g.sid, g.cycle, key => ITEMS[liveItemId(key)]?.max ?? 1, g.variant);
        if (!roll.stacks.length || roll.stacks.length > c.slots.length) return fail('Chest contract missing for this source.');
        roll.stacks.forEach((st, i) => { const stack = mkStack(r, st.key, st.qty); if (st.level) stack.lvl = st.level; c.slots[i] = stack; receipt(r, now, 'g1b.roll', `${g.sid}:${G1B_LOOT_REVISION}:cycle${g.cycle}:seed${roll.seed}:slot${i}:${stack.key}${st.level ? ':lv' + st.level : ''}x${stack.qty}:${stack.uid}`); });
        g.state = 'opened'; g.roll = { rev: G1B_LOOT_REVISION, seed: roll.seed, at: now }; G1B_BUSY.delete(r);
        return ok('g1b.open', `${g.sid}:cycle${g.cycle}`);
      }
      return ok('g1b.search', g.sid);
    }
    case 'g1bGenerator': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'loot' || e.g1b?.kind !== 'gen' || !r.g1b) return fail('No generator here.');
      if (!near(r, e, 2.8) || !clearInteraction(r, e)) return fail('Generator is out of reach or blocked.');
      if ((e.g1b.poweredUntil ?? 0) > now) return fail(`Generator already running: ${Math.ceil((e.g1b.poweredUntil! - now) / 1000)}s left.`);
      if (countItem(r, 'inv', 'fuel_can') < 1) return fail('Generator needs one physical Fuel Canister.');
      removeItem(r, 'inv', 'fuel_can', 1); e.g1b.poweredUntil = now + BAL.poiAccess.fuelRuntimeMs;
      return ok('g1b.power', `${e.g1b.sid}:until=${e.g1b.poweredUntil}`, `Generator running for ${BAL.poiAccess.fuelRuntimeMs / 1000} seconds.`);
    }
    case 'coreUpgrade': {
      const inv = C(r, 'inv'), s = inv.slots.find(v => v?.uid === it.uid); if (!s || !ITEMS[s.key]?.creatorCore) return fail('Carry the Creator Core you want to upgrade.');
      settleCore(s, now); const sp = CORE_SPECS[s.key]; if (!sp) return fail('This Core has no upgrade path.');
      if (s.upg) return fail(`Upgrade in progress: ${Math.ceil((s.upg.readyAt - now) / 1000)}s left.`);
      const lvl = coreLevel(s); if (lvl >= 3) return fail('This Core is already Lv3.');
      const to = (lvl + 1) as 2 | 3, rule = CORE_V2.upgrade[to];
      const bench = Object.values(r.entities).find(e => e.kind === 'struct' && e.type === 'workbench' && e.station && owned(e) && (e.station.level ?? 1) >= rule.benchLevel && near(r, e, 3));
      if (!bench) return fail(`Stand at your level ${rule.benchLevel} Workbench.`);
      const bill = sp.bills[to]; const missing = bill.filter(([k, q]) => countItem(r, 'inv', k) < q);
      if (missing.length) return fail(`Missing ${missing.map(([k, q]) => `${ITEMS[k].name} ×${q - countItem(r, 'inv', k)}`).join(', ')}.`);
      for (const [k, q] of bill) removeItem(r, 'inv', k, q);
      s.upg = { to, readyAt: now + rule.ms }; // same physical UID; durability and cooldowns are untouched
      return ok('core.upgrade.start', `${s.uid}:${s.key}:lv${to}:ready=${s.upg.readyAt}`, `${ITEMS[s.key].name} → Lv${to} in ${rule.ms / 1000}s.`);
    }
    case 'coreRepair': {
      const inv = C(r, 'inv'), s = inv.slots.find(v => v?.uid === it.uid); if (!s || !ITEMS[s.key]?.creatorCore) return fail('Carry the Creator Core you want to repair.');
      settleCore(s, now); const sp = CORE_SPECS[s.key]; if (!sp) return fail('This Core cannot be repaired.');
      if (s.upg) return fail('Wait for the upgrade to finish.');
      if (coreDur(s) >= CORE_V2.maxDur) return fail('This Core is at full durability.');
      const bench = Object.values(r.entities).find(e => e.kind === 'struct' && e.type === 'workbench' && e.station && owned(e) && near(r, e, 3));
      if (!bench) return fail('Stand at your Workbench.');
      const bill = CORE_REPAIR_BILL[sp.tier]; const missing = bill.filter(([k, q]) => countItem(r, 'inv', k) < q);
      if (missing.length) return fail(`Missing ${missing.map(([k, q]) => `${ITEMS[k].name} ×${q - countItem(r, 'inv', k)}`).join(', ')}.`);
      for (const [k, q] of bill) removeItem(r, 'inv', k, q);
      s.dur = Math.min(CORE_V2.maxDur, coreDur(s) + CORE_V2.repairPoints);
      return ok('core.repair', `${s.uid}:${s.key}:dur=${s.dur}`, `${ITEMS[s.key].name} repaired to ${s.dur}/${CORE_V2.maxDur}.`);
    }
    case 'move': {
      const from = C(r, it.from), to = C(r, it.to);
      if (!from || !to || !canAccess(r, it.from) || !canAccess(r, it.to)) return fail('Invalid or out of reach container.');
      if (!validSlot(from, it.fs) || (it.ts !== undefined && !validSlot(to, it.ts))) return fail('Invalid slot.');
      const s = from.slots[it.fs]; if (!s) return fail('Empty slot.');
      if (s.production || (it.ts !== undefined && to.slots[it.ts]?.production)) return fail('Reserved production belongs to its worker; it is not public station output.');
      if (isStationFuel(r, to.id) && !stationBurnable(s.key)) return fail(s.key === 'fuel_can' ? 'Fuel Canisters are not station fuel: the station never burns them. Carry them to a generator or motorbike.' : 'That is not station fuel.');
      if (it.qty !== undefined && (!Number.isSafeInteger(it.qty) || it.qty <= 0 || it.qty > s.qty)) return fail('Invalid quantity.');
      const qty = it.qty ?? s.qty;
      if (from === to && (it.ts === undefined || it.ts === it.fs)) return fail('Choose a different slot.');
      if(to.kind==='vehicle' && from!==to) { const target=it.ts===undefined?null:to.slots[it.ts]; const swap=target && !mergeable(target,s) ? ITEMS[target.key].w*target.qty : 0; if(cartWeight(r,to.id)+ITEMS[s.key].w*qty-swap>BAL.motorbike.maxWeight+1e-9)return fail('Vehicle cargo exceeds weight capacity.'); }
      if(from.kind==='vehicle' && from!==to && it.ts!==undefined) { const target=to.slots[it.ts]; if(target && !mergeable(target,s) && cartWeight(r,from.id)-ITEMS[s.key].w*qty+ITEMS[target.key].w*target.qty>BAL.motorbike.maxWeight+1e-9)return fail('Vehicle cargo exceeds weight capacity.'); }
      if (it.ts !== undefined) {
        const tgt = to.slots[it.ts];
        if (!accepts(to, it.ts, s)) return fail('Cannot store item there.');
        if (!tgt) {
          if (qty === s.qty) { to.slots[it.ts] = s; from.slots[it.fs] = null; }
          else { to.slots[it.ts] = portion(r, s, qty); s.qty -= qty; }
        } else if (mergeable(tgt, s)) {
          const n = Math.min(qty, ITEMS[s.key].max - tgt.qty); if (n <= 0) return fail('Stack full.');
          tgt.qty += n; s.qty -= n; if (!s.qty) from.slots[it.fs] = null;
        } else {
          if (qty !== s.qty || !accepts(from, it.fs, tgt)) return fail('Cannot swap these items.');
          to.slots[it.ts] = s; from.slots[it.fs] = tgt;
        }
      } else {
        if (['loot', 'cash', 'out'].includes(to.kind)) return fail('Cannot store items there.');
        let remaining = qty;
        // Preflight capacity; never partially modify a failed request.
        let room = 0;
        for (let i = 0; i < to.slots.length; i++) {
          if (!accepts(to, i, s)) continue;
          const t = to.slots[i]; if (!t) room += ITEMS[s.key].max;
          else if (mergeable(t, s)) room += ITEMS[s.key].max - t.qty;
        }
        if (!room) return fail('No room.');
        remaining = Math.min(remaining, room); const moved = remaining;
        for (const t of to.slots) if (t && mergeable(t, s) && remaining > 0) {
          const n = Math.min(remaining, ITEMS[s.key].max - t.qty); t.qty += n; s.qty -= n; remaining -= n;
        }
        for (let i = 0; i < to.slots.length && remaining > 0; i++) if (!to.slots[i] && accepts(to, i, s)) {
          const n = Math.min(remaining, ITEMS[s.key].max);
          if (n === s.qty) { to.slots[i] = s; from.slots[it.fs] = null; }
          else { to.slots[i] = portion(r, s, n); s.qty -= n; }
          remaining -= n;
        }
        if (s.qty === 0) from.slots[it.fs] = null;
        if (to.kind === 'cart' && cartWeight(r, to.id) > cartLimit(Object.values(r.entities).find(e => e.kind === 'cart' && e.c === to.id))) pushLog(r, now, 'The cart is overloaded — it will crawl.', 'red');
        pruneEmptyBag(r, from.id);
        if(from.id==='inv'&&to!==from)observeRobbedDeposit(r,to.id,s.uid,now);
        return ok('move', `${s.key}x${moved} ${from.id}->${to.id}`);
      }
      pruneEmptyBag(r, from.id);
      if(from.id==='inv'&&to!==from)observeRobbedDeposit(r,to.id,s.uid,now);
      return ok('move', `${s.key} ${from.id}->${to.id}`);
    }
    case 'split': { const c = C(r, it.c); if (!c || !canAccess(r, it.c) || !validSlot(c, it.slot)) return fail('Invalid or out of reach container.');
      const s = c.slots[it.slot]; if (!s || s.production || s.qty < 2) return fail('Cannot split.'); const i = c.slots.findIndex((v, n) => !v && accepts(c, n, s)); if (i < 0) return fail('No free slot.'); const h = Math.floor(s.qty / 2); s.qty -= h; c.slots[i] = portion(r, s, h); return ok('split', `${s.key} ${h}`); }
    case 'sort': { const c = C(r, it.c); if (!c || !canAccess(r, it.c) || c.kind === 'eq') return fail('Cannot sort.'); const items = c.slots.filter(Boolean) as Stack[]; const merged: Stack[] = [];
      for (const s of items) { const m = merged.find(x => mergeable(x, s) && x.qty < ITEMS[s.key].max); if (m) { const k = Math.min(s.qty, ITEMS[s.key].max - m.qty); m.qty += k; s.qty -= k; if (s.qty > 0) merged.push(s); } else merged.push(s); }
      const keep = it.c === 'inv' ? c.slots.slice(0, 8) : []; const rest = merged.filter(s => !keep.includes(s));
      const order = ['tool', 'weapon', 'core', 'armor', 'food', 'res', 'kit', 'bp', 'misc', 'stone', 'cash'];
      rest.sort((a, b) => order.indexOf(ITEMS[a.key].cat) - order.indexOf(ITEMS[b.key].cat) || a.key.localeCompare(b.key));
      const out = it.c === 'inv' ? [...keep.map(s => (s && s.qty > 0 ? s : null))] : []; while (out.length < c.slots.length) out.push(rest.shift() || null); c.slots = out; return ok('sort', c.id); }
    case 'drop': { const c = C(r, it.c); const s = c && validSlot(c, it.slot) ? c.slots[it.slot] : null; if (!s || !canAccess(r, it.c)) return fail('Nothing to drop.'); if (s.production) return fail('Reserved output belongs to its worker.'); c.slots[it.slot] = null; if (p.pulling && s.key === 'x') p.pulling = null; dropStackEntity(r, s, p.x + Math.cos(p.aim) * 12, p.y + Math.sin(p.aim) * 12, now).manual = true; pruneEmptyBag(r, it.c); return ok('drop', `${s.key}x${s.qty}`); }
    case 'upgradeStructure': {
      const e = r.entities[it.eid];
      if (!e || e.kind !== 'struct' || !owned(e) || !near(r, e, 3)) return fail('Use your structure within reach.');
      const target = STRUCTURE_UPGRADES[e.type!], next = target && STRUCTS[target];
      const structural = (PA1_BASE_GEOMETRY as readonly string[]).includes(e.type!) || (LEGACY_BLOCK_GEOMETRY as readonly string[]).includes(e.type!) || (!!STRUCTS[e.type!]?.tier && !!STRUCTURE_UPGRADES[e.type!]);
      if (structural && (!Number.isInteger(e.tx) || !Number.isInteger(e.ty) ||
        !claimAt(r,e.tx!,e.ty!) || !cabinetSupported(r,claimAt(r,e.tx!,e.ty!)!)))
        return fail('Upgrade wooden construction only through a valid Territory Cabinet within its claim.');
      if (!next || e.station || e.farm || e.garden || !Number.isFinite(e.hp) || !Number.isFinite(e.maxHp) || e.hp! <= 0 || e.maxHp! <= 0) return fail('No in-place upgrade for this structure.');
      const chest = e.c ? C(r, e.c) : null;
      if (next.slots && (!chest || chest.kind !== 'chest' || chest.slots.length > next.slots)) return fail('Storage is invalid; no materials spent.');
      if (!hasAll(r, 'inv', next.cost)) return fail('Missing upgrade materials: ' + next.cost.filter(([k,q]) => countItem(r,'inv',k) < q).map(([k,q]) => `${ITEMS[k].name} ${countItem(r,'inv',k)}/${q}`).join(', '));
      for (const [k,q] of next.cost) removeItem(r, 'inv', k, q);
      const old = e.type, fraction = Math.min(1, e.hp! / e.maxHp!); e.type = target; e.maxHp = next.hp; e.hp = Math.max(1, next.hp * fraction);
      // A packed chest upgraded in-place changes its original chassis identity,
      // not its UID. The material upgrade payment was debited exactly once.
      if (e.deployed && next.item) {
        e.deployed.key = next.item;
        e.deployed.dur = e.hp;
      }
      if (chest && next.slots) while (chest.slots.length < next.slots) chest.slots.push(null);
      markDirty(); return ok('structure.upgrade', `${e.id}:${old}->${target}`, `${next.name}: ${Math.round(e.hp)}/${e.maxHp} HP (condition preserved).`);
    }
    case 'upgradeGenerator': {
      const e=r.entities[it.eid], bench=r.entities[it.benchId];
      if(!e || e.kind!=='struct' || e.type!=='base_generator' || !e.basePower || !owned(e) || !near(r,e,3)) return fail('Use your generator within reach.');
      if(e.basePower.capacity===2) return fail('Generator is already reinforced.');
      if(!bench || bench.kind!=='struct' || bench.type!=='workbench' || !bench.station || !owned(bench) || !near(r,bench,3) || dist(bench.x,bench.y,e.x,e.y)>3*TILE || (bench.station.level??1)<GENERATOR_CAPACITY_UPGRADE.benchLevel) return fail('A level 2 workbench must be within reach of you and the generator.');
      if(!hasAll(r,'inv',GENERATOR_CAPACITY_UPGRADE.cost)) return fail('Missing generator upgrade materials.');
      for(const [k,q] of GENERATOR_CAPACITY_UPGRADE.cost) removeItem(r,'inv',k,q);
      e.basePower.capacity=2;return ok('power.upgrade',e.id,'Generator reinforced for two linked turrets. Two active loads burn fuel twice as fast.');
    }
    case 'installIndustrial': {
      const e=r.entities[it.eid];if(!e || e.kind!=='struct' || e.type!=='workbench' || !e.station || !owned(e) || !near(r,e,3))return fail('Use your workbench within reach.');
      if(e.industrial)return fail('Industrial module already installed.');
      if((e.station.level??1)<INDUSTRIAL_MODULE.benchLevel)return fail('Requires a level 2 workbench.');
      if(!hasAll(r,'inv',INDUSTRIAL_MODULE.cost))return fail('Missing industrial module materials.');
      for(const [k,q] of INDUSTRIAL_MODULE.cost)removeItem(r,'inv',k,q);
      e.industrial={enabled:false};return ok('industrial.install',e.id,'Industrial workbench module installed. Manual production still works.');
    }
    case 'industrialConfigure': {
      const e=r.entities[it.eid];if(!e?.industrial || e.type!=='workbench' || !owned(e) || !near(r,e,3))return fail('Use your upgraded workbench within reach.');
      if(it.field==='enabled' && typeof it.value==='boolean')e.industrial.enabled=it.value;
      else if(it.field==='generatorId' && typeof it.value==='string'){
        if(it.value){const g=r.entities[it.value];if(!g?.basePower||g.type!=='base_generator'||!owned(g)||!connectedPower(r,g,e))return fail('Generator must be connected by a clear valid power route.');}
        e.industrial.generatorId=it.value||undefined;
      } else return fail('Invalid industrial setting.');
      return ok('industrial.configure',`${e.id}:${it.field}`);
    }
    case 'powerPriority': {
      const e=r.entities[it.eid];if(!e?.basePower||!owned(e)||!near(r,e,2.2))return fail('Use your generator within reach.');
      if(it.value!=='defense'&&it.value!=='production')return fail('Invalid power priority.');
      e.basePower.priority=it.value;return ok('power.priority',`${e.id}:${it.value}`);
    }
    case 'basePower': {
      const e = r.entities[it.eid]; if (!e?.basePower || e.type !== 'base_generator' || !owned(e) || !near(r,e,2.2)) return fail('Use your generator within reach.');
      if (typeof it.enabled !== 'boolean') return fail('Invalid power setting.');
      e.basePower.enabled = it.enabled; return ok('power.toggle', `${e.id}:${it.enabled}`, it.enabled ? 'Generator switched on.' : 'Generator switched off.');
    }
    case 'turretConfigure': {
      const e = r.entities[it.eid]; if (!e?.turret || e.type !== 'arrow_turret' || !owned(e) || !near(r,e,2.2)) return fail('Use your turret within reach.');
      if (it.field === 'enabled' && typeof it.value === 'boolean') e.turret.enabled = it.value;
      else if (it.field === 'generatorId' && typeof it.value === 'string') {
        if (it.value) { const gen = r.entities[it.value]; if (!gen?.basePower || gen.type !== 'base_generator' || !owned(gen) || !connectedPower(r,gen,e)) return fail('Generator must be connected by a clear valid power route.');
          if (gen.basePower.network!=='wire-v1' && Object.values(r.entities).filter(o=>o.id!==e.id && o.turret?.generatorId===gen.id).length >= (gen.basePower.capacity??1)) return fail('Generator capacity is full.'); }
        e.turret.generatorId = it.value || undefined;
      } else return fail('Invalid turret setting.');
      return ok('turret.configure', `${e.id}:${it.field}`);
    }
    case 'repairStructure': {
      const e = r.entities[it.eid];
      if (!e || e.kind !== 'struct' || !owned(e) || !near(r, e, 3)) return fail('Use your structure within reach.');
      const def = STRUCTS[e.type!];
      if (!def || def.item || !Number.isFinite(e.hp) || !Number.isFinite(e.maxHp) || e.hp! <= 0 || e.hp! >= e.maxHp!) return fail('This structure cannot be repaired.');
      // B01: one Iron Plate fully restores a wall-layer structure (reinforcement role, distinct from wood patching).
      if (it.material === 'iron_plate') {
        if (def.layer !== 'wall') return fail('Iron plate patches wall or door structures only.');
        if (countItem(r, 'inv', 'iron_plate') < 1) return fail('Missing repair materials: Iron Plate 0/1.');
        removeItem(r, 'inv', 'iron_plate', 1);
        const beforePlate = e.hp!; const patch = Math.min(e.maxHp! - beforePlate, Math.ceil(e.maxHp! * BAL.ironPlatePatchV1.fraction));
        e.hp = beforePlate + patch;
        return ok('structure.repair.plate', `${e.id}:${beforePlate}->${e.hp}:iron_platex1`, `${def.name} plate-patched: +${Math.round(patch)} HP, now ${Math.round(e.hp)}/${e.maxHp}. One plate is spent per patch (up to 25% of max HP).`);      }
      const cost = structureRepairCost(e);
      if (!hasAll(r, 'inv', cost)) return fail('Missing repair materials: ' + cost.filter(([key, qty]) => countItem(r, 'inv', key) < qty).map(([key, qty]) => `${ITEMS[key].name} ${countItem(r, 'inv', key)}/${qty}`).join(', '));
      for (const [key, qty] of cost) removeItem(r, 'inv', key, qty);
      const before = e.hp!; e.hp = Math.min(e.maxHp!, e.hp! + Math.ceil(e.maxHp! / 4));
      return ok('structure.repair', `${e.id}:${before}->${e.hp}`, `${def.name} repaired to ${Math.round(e.hp)}/${e.maxHp} HP.`);
    }
    case 'upgradeStation': {
      const e = r.entities[it.eid];
      if (!e || e.kind !== 'struct' || e.type !== 'workbench' || !e.station || !owned(e) || !near(r, e, 3)) return fail('Use your workbench within reach.');
      const level=e.station.level ?? 1;
      if (level >= 3) return fail('Workbench already at level 3.');
      const upgrade=level===1 ? WORKBENCH_UPGRADE : WORKBENCH_UPGRADE_III;
      if (!hasAll(r, 'inv', upgrade.cost)) return fail('Missing upgrade materials.');
      for (const [key, qty] of upgrade.cost) removeItem(r, 'inv', key, qty);
      e.station.level = upgrade.toLevel;
      return ok('station.upgrade', `${e.id}:${upgrade.toLevel}`, `Workbench improved to level ${upgrade.toLevel}. Knowledge is unchanged.`);
    }
    case 'upgradeFurnace': {
      const e = r.entities[it.eid], bench = r.entities[it.benchId];
      if (!e || e.kind !== 'struct' || e.type !== 'furnace' || !e.station || !owned(e) || !near(r, e, 3)) return fail('Use your furnace within reach.');
      if (e.station.upgrade) return fail('Furnace already lined.');
      if (!bench || bench.kind !== 'struct' || bench.type !== 'workbench' || !bench.station || !owned(bench) || !near(r, bench, 3) || dist(bench.x, bench.y, e.x, e.y) > 3 * TILE || (bench.station.level ?? 1) < FURNACE_LINING.benchLevel) return fail('A level 2 workbench must be within reach of you and the furnace.');
      if (!hasAll(r, 'inv', FURNACE_LINING.cost)) return fail('Missing lining materials.');
      for (const [key, qty] of FURNACE_LINING.cost) removeItem(r, 'inv', key, qty);
      e.station.upgrade = 'kiln_lining';
      return ok('furnace.upgrade', e.id, 'Furnace lined: future jobs use less fuel for the same work.');
    }
    case 'fieldRepair': return fail('Field Repair Kits were retired. Repair at a Workbench with the listed materials.');
    case 'repairByHand': {
      // Play test 2026-11-29: the two starter tools (Stone Axe, Survival Knife) are mended from the pack with no station.
      // Same bill and same result as the Workbench repair; only tools whose rule says `hand`.
      const inv = C(r, 'inv'); if (!validSlot(inv, it.slot)) return fail('Invalid inventory slot.');
      const item = inv.slots[it.slot]; if (!item || item.uid !== it.uid || item.qty !== 1) return fail('That item is no longer in this slot.');
      if (p.action) return fail('Finish your current action first.');
      const def = ITEMS[item.key], rule = def.repair;
      if (!rule?.hand || item.dur === undefined || !def.dur || item.dur < 0) return fail('This item cannot be mended by hand.');
      if (item.dur >= def.dur) return fail('It is not worn.');
      if (!hasAll(r, 'inv', rule.cost)) return fail('Missing repair materials: ' + rule.cost.filter(([k, q]) => countItem(r, 'inv', k) < q).map(([k, q]) => `${ITEMS[k].name} ${countItem(r, 'inv', k)}/${q}`).join(', '));
      for (const [key, qty] of rule.cost) removeItem(r, 'inv', key, qty);
      const old = item.dur; item.dur = def.dur;
      return ok('item.repair', `${item.uid}:${old}->${item.dur}:hand`, `${def.name} mended to ${item.dur}/${def.dur}.`);
    }
    case 'maintainItem': {
      const e = r.entities[it.eid], inv = C(r, 'inv');
      if (!e || e.kind !== 'struct' || !e.station || !owned(e) || !near(r, e, 3)) return fail('Use your station within reach.');
      if (!validSlot(inv, it.slot)) return fail('Invalid inventory slot.');
      const item = inv.slots[it.slot];
      if (!item || item.uid !== it.uid || item.qty !== 1) return fail('That item is no longer in this slot.');
      if (p.action && p.action.slot === it.slot) return fail('Finish your current action first.');
      const def = ITEMS[item.key];
      if (it.mode === 'repair') {
        const rule = def.repair;
        if (!rule || e.type !== rule.station || item.dur === undefined || !def.dur || item.dur < 0 || item.dur >= def.dur) return fail('This item cannot be repaired here.');
        if (!hasAll(r, 'inv', rule.cost)) return fail('Missing repair materials.');
        for (const [key, qty] of rule.cost) removeItem(r, 'inv', key, qty);
        const old = item.dur; item.dur = def.dur;
        return ok('item.repair', `${item.uid}:${old}->${item.dur}`, `${def.name} repaired to ${item.dur}/${def.dur}.`);
      }
      if (it.mode === 'salvage') {
        const rule = def.salvage;
        if (!rule || e.type !== rule.station) return fail('This item cannot be dismantled here.');
        inv.slots[it.slot] = null;
        for (const [key, qty] of rule.yields) giveOrDrop(r, key, qty, now);
        return ok('item.salvage', `${item.uid}:${item.key}`, `${def.name} dismantled. Materials are in your pack or on the ground.`);
      }
      return fail('Unknown maintenance action.');
    }
    case 'useItem': return useItem(gs, r, it, now, ok);
    case 'craft': return craft(gs, r, it, now, ok);
    case 'recycleDrive': case 'recycleItem': {
      const e=r.entities[it.eid];if(!e||e.kind!=='recycler'||!e.station||!near(r,e,2.8)||!clearInteraction(r,e))return fail('Stand at the Foundry Recycler with a clear path.');
      const inv=C(r,'inv');if(!validSlot(inv,it.slot))return fail('Choose a carried recyclable item.');const s=inv.slots[it.slot];
      if(!s||s.uid!==it.uid)return fail('That item is no longer carried.');
      const plan=recoveryPlan(s);if(!plan&&(s.key==='metal_pipe'||s.key==='metal_blade'||s.key==='mechanical_gear'||s.key==='iron_plate')&&s.qty!==1)return fail(`Split one ${ITEMS[s.key].name} off the stack first (Split in the inventory), then recycle that single part.`);
      if(!plan||it.type==='recycleDrive')return fail('This item is not an eligible Recycler input.');
      if(p.action?.slot===it.slot)return fail('Finish your current action.');if(e.station.queue.length>=1)return fail('Recycler is already processing an item.');
      if(!recoveryFits(C(r,e.station.outC),plan.outputs))return fail('Recycler output cannot hold all results; collect items first.');
      inv.slots[it.slot]=null;e.station.queue.push({id:uid(r,'j'),recipe:plan.recipe,left:plan.total,total:plan.total,reserved:[s]});
      return ok('recycle.start',`${s.uid}:${s.key}@${e.id}`,`Recycling ${ITEMS[s.key].name}: ${plan.total/1000} seconds.`);
    }
    case 'cancelJob': { const e = r.entities[it.eid]; if (!e?.station || !((e.kind === 'struct' && owned(e)) || (e.kind === 'recycler' && clearInteraction(r,e))) || !near(r, e, e.kind==='recycler'?2.8:3)) return fail('Not here.'); const j = e.station.queue.findIndex(q => q.id === it.jobId); if (j < 0) return fail('No such job.');
      const job = e.station.queue[j]; if (job.workerId) return fail('Reserved inputs belong to the worker who started this job.'); if (!job.reserved) return fail('Legacy job has no recoverable input record; let it finish.');
      e.station.queue.splice(j, 1); returnReservations(r, job.reserved, p.x, p.y, now); return ok('job.cancel', job.recipe, 'Reserved inputs returned to inventory or dropped nearby.'); }
    case 'recoverLegacyJobs': {
      const bag = r.entities[it.eid], station = r.entities[it.stationId];
      if (!bag || bag.kind !== 'bag' || !bag.legacyJobs || !near(r, bag, 2.8)) return fail('Recovery bag is out of reach.');
      if (!station || station.kind !== 'struct' || !owned(station) || !station.station || station.type !== bag.legacyJobs.stationType || !near(r, station, 3)) return fail('Use a matching station within reach.');
      const max = STRUCTS[station.type!].station === 'research' ? 3 : 6;
      if (station.station.queue.length + bag.legacyJobs.queue.length > max) return fail('Not enough queue space.');
      station.station.queue.push(...bag.legacyJobs.queue); delete bag.legacyJobs;
      return ok('job.legacy.restore', bag.id, 'Legacy jobs resumed at the matching station.');
    }
    case 'build': {
      const why = buildReason(gs, it.struct, it.tx, it.ty, it.side); if (why) return fail(why);
      const d = STRUCTS[it.struct];
      if (d.layer === 'edge') {
        const k = canonEdge(it.tx, it.ty, it.side), existing = edgeAt(r, k.tx, k.ty, k.side);
        if (existing) {
          // Wall <-> window <-> door on the same border: the same piece, the same share of damage; only the
          // difference in materials changes hands.
          const swap = edgeSwap(existing, it.struct)!;
          for (const [i, q] of swap.pay) removeItem(r, 'inv', i, q);
          for (const [i, q] of swap.back) giveOrDrop(r, i, q, now);
          const frac = Math.max(0.01, Math.min(1, (existing.hp ?? 0) / (existing.maxHp || 1))), old = existing.type;
          existing.type = it.struct; existing.maxHp = d.hp; existing.hp = Math.max(1, frac * d.hp);   // the exact share: a piece that was whole to the eye stays whole
          if (d.edge === 'door' || d.edge === 'gate') existing.open = false; else delete existing.open;
          markDirty(); return ok('build.swap', `${existing.id}:${old}->${it.struct}`);
        }
        for (const [i, q] of d.cost) removeItem(r, 'inv', i, q);
        const pos = edgePos(k.tx, k.ty, k.side);
        const e: Entity = { id: uid(r, 'e'), kind: 'struct', type: it.struct, tx: k.tx, ty: k.ty, edge: k.side, x: pos.x, y: pos.y, hp: d.hp, maxHp: d.hp, born: now };
        if (d.edge === 'door' || d.edge === 'gate') e.open = false;
        const cl = claimAt(r, k.tx, k.ty); if (cl) e.claim = cl.id;
        if (r.veyraFloor) e.floor = r.veyraFloor;
        r.entities[e.id] = e; markDirty();
        if (homeComplete(r)) award(gs, 'first_home', now);
        return ok('build', `${it.struct}@${k.tx},${k.ty}${k.side}`);
      }
      // A door installed into an already-paid frame is an in-place geometry
      // conversion. It preserves the existing entity/HP lineage and spends
      // only the new door leaf materials, never a second frame.
      const frame=it.struct==='door_wood'
        ? entsAt(r,it.tx,it.ty).find(e=>e.kind==='struct' &&
            e.type==='wall_doorframe_wood'&&owned(e)) : undefined;
      if(frame) {
        if(!hasAll(r,'inv',d.cost))return fail('Missing door leaf materials.');
        for(const [k,q] of d.cost)removeItem(r,'inv',k,q);
        const frac=Math.max(0.01,Math.min(1,(frame.hp??0)/(frame.maxHp||1)));
        frame.type='door_wood';frame.maxHp=d.hp;frame.hp=Math.max(1,Math.floor(frac*d.hp));
        frame.open=false;frame.framePaid=true;
        markDirty();return ok('build.frame-door',frame.id, 'Door installed in the existing paid frame.');
      }
      if (it.struct === 'door_powered') {
        // The module is fitted into the existing door: same entity, same damage share, no second wall.
        const onEdge = it.side ? edgeAt(r, it.tx, it.ty, it.side) : undefined;
        const host = onEdge && POWERED_DOOR_HOSTS.includes(onEdge.type || '') ? onEdge : entsAt(r, it.tx, it.ty).find(o => o.kind === 'struct' && POWERED_DOOR_HOSTS.includes(o.type || ''))!;
        for (const [k, q] of d.cost) removeItem(r, 'inv', k, q);
        const frac = Math.max(0.01, Math.min(1, (host.hp ?? 0) / (host.maxHp || 1)));
        const dx = p.x - host.x, dy = p.y - host.y;
        // The side the fitter stands on is the outside. A thin door has one axis only: across its border.
        const outside: [number, number] = host.edge === 'w' ? [Math.sign(dx) || 1, 0] : host.edge === 'n' ? [0, Math.sign(dy) || 1] : Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
        host.poweredHost = host.type as string; host.type = 'door_powered'; host.maxHp = Math.max(d.hp, host.maxHp || 0); host.hp = Math.max(1, Math.floor(frac * host.maxHp));
        host.open = false; host.electricDoor = { version: 'wire-v1', interior: [outside[0] ? -outside[0] : 0, outside[1] ? -outside[1] : 0] };
        markDirty(); receipt(r, now, 'build.powered-door', host.id);
        return ok('build.powered-door', host.id, 'Lock module fitted. Wire the door to a generator; the inside keeps a hand release.');
      }
      let deployed: Stack|undefined;
      if (d.item) {
        const inv=C(r,'inv');
        let idx=-1;
        for(let i=inv.slots.length-1;i>=0;i--){
          const v=inv.slots[i];
          if(v?.key===d.item&&v.qty===1&&
            (!ITEMS[d.item!].dur||(Number.isFinite(v.dur)&&v.dur!>0&&v.dur!<=d.hp))){idx=i;break;}
        }
        if(idx<0)return fail('No valid packed device in inventory.');
        deployed=inv.slots[idx]!;
        inv.slots[idx]=null;
      } else for (const [k, q] of d.cost) removeItem(r, 'inv', k, q);
      const e: Entity = { id: uid(r, 'e'), kind: 'struct', type: it.struct, tx: it.tx, ty: it.ty, x: it.tx * TILE + 8, y: it.ty * TILE + 8, hp: deployed?.dur ?? d.hp, maxHp: d.hp, born: now, deployed };
      if (d.slots) e.c = mkContainer(r, 'chest', d.slots).id;
      if (d.station && d.station !== 'research') e.station = { queue: [], burn: 0, fuelC: mkContainer(r, 'fuel', 3).id, outC: mkContainer(r, 'out', 6).id };
      if (d.station === 'research') e.station = { queue: [], burn: 0, fuelC: mkContainer(r, 'fuel', 0).id, outC: mkContainer(r, 'out', 4).id };
      if (it.struct === 'refinery') e.identity = 'refinery-v1';
      if (it.struct === 'claim') e.cabinet = {credit:{},legacy:false};
      if (it.struct === 'base_generator') e.basePower = { enabled: false, energy: 0, network:'wire-v1' };
      if (it.struct === 'power_switch') e.wireSwitch={version:'wire-v1',on:false};
      if (it.struct === 'ir_sensor') e.irSensor={version:'ir-v1',enabled:false};
      if (LADDER_SPAN[it.struct]) { const plan = ladderPlan(r, it.struct, it.tx, it.ty); if (typeof plan !== 'string') e.ladder = plan; }
      if (it.struct === 'large_furnace' && e.station) { delete r.custody[e.station.outC]; e.station.outC = mkContainer(r, 'out', LARGE_FURNACE.outSlots).id; }
      if (it.struct === 'bear_trap') e.bearTrap={version:'trap-v1',state:'unarmed',uses:BAL.bearTrapV1.uses};
      if (it.struct === 'door_powered') {const dx=p.x-e.x,dy=p.y-e.y;const outside:[number,number]=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];e.electricDoor={version:'wire-v1',interior:[outside[0] ? -outside[0] : 0,outside[1] ? -outside[1] : 0]};}
      if (it.struct === 'arrow_turret') e.turret = { enabled: false, cooldown: 0, angle: 0 };
      if (it.struct === 'farm_controller') e.farm = { enabled:false, crop:'crop', energy:0 };
      if (it.struct === 'garden') e.garden = { crop: null, growth: 0, water: 0 };
      if (it.struct === 'barrel') e.water = 0;
      if (it.struct.startsWith('door')) e.open = false;
      const cl = claimAt(r, it.tx, it.ty); if (cl) e.claim = cl.id;
      if (r.veyraFloor) (e as any).floor = r.veyraFloor;
      r.entities[e.id] = e; markDirty(); if(it.struct==='claim')refreshTerritoryLinks(r);
      if ((it.struct === 'bed_straw' || it.struct.startsWith('roof')) && homeComplete(r)) award(gs, 'first_home', now);
      return ok('build', `${it.struct}@${it.tx},${it.ty}`);
    }
    case 'placeMotorbike': {
      const inv=C(r,'inv'), idx=inv.slots[p.active]?.key==='motorbike_kit'?p.active:inv.slots.findIndex(v=>v?.key==='motorbike_kit');
      if(idx<0 || p.vehicle || p.pulling) return fail('Need a packed motorbike and free hands.');
      if(!Number.isFinite(it.x)||!Number.isFinite(it.y)||dist(p.x,p.y,it.x,it.y)>3*TILE || !clearPhysicalLine(r,p,{x:it.x,y:it.y},true))return fail('Choose reachable open ground.');
      if(!getWorld(r.layoutId||'shipping').vehicleGeometry)return fail('This map has no eligible vehicle geometry.');
      if(!vehicleClear(r,it.x,it.y,undefined,'parking')||!vehicleExitPoint(r,it.x,it.y))return fail('Motorbike needs clear dry ground and a safe exit.');
      const deployed=inv.slots[idx]!;if(!Number.isFinite(deployed.dur)||deployed.dur!<=0||deployed.dur!>BAL.motorbike.maxHp)return fail('Packed motorbike condition is invalid or broken.');
      const c=mkContainer(r,'vehicle',BAL.motorbike.slots);inv.slots[idx]=null;
      const e:Entity={id:uid(r,'e'),kind:'vehicle',x:it.x,y:it.y,c:c.id,hp:deployed.dur,maxHp:BAL.motorbike.maxHp,deployed,vehicle:{fuel:0,angle:p.aim,odometer:0,geometry:'vehicle-geometry-v1'}};if(r.veyraFloor)(e as any).floor=r.veyraFloor;r.entities[e.id]=e;
      return ok('vehicle.deploy',`${deployed.uid}:${e.id}@${Math.round(e.x)},${Math.round(e.y)}`,'Motorbike deployed. Add fuel and drive.');
    }
    case 'vehicleMount': {
      const e=r.entities[it.eid];if(!e||e.kind!=='vehicle'||!e.vehicle||!owned(e)||!near(r,e,1.7)||!clearPhysicalLine(r,p,e,true))return fail('Motorbike out of reach.');
      if(p.vehicle||p.pulling||p.action||p.dead||r.spiritTransit)return fail('Finish your action and release the cart first.');
      if(!vehicleClear(r,e.x,e.y,e.id)||!vehicleExitPoint(r,e.x,e.y,e.id))return fail('Vehicle is obstructed or has no safe exit.');
      p.vehicle=e.id;p.x=e.x;p.y=e.y;p.vx=p.vy=0;delete r.traceWalk;return ok('vehicle.mount',e.deployed!.uid,'WASD to drive; F to exit.');
    }
    case 'vehicleExit': {
      const e=p.vehicle&&r.entities[p.vehicle];if(!e||e.kind!=='vehicle')return fail('Not driving.');
      const spot=vehicleExitPoint(r,e.x,e.y,e.id);
      if(!spot)return fail('No safe exit beside vehicle.');
      delete p.vehicle;p.x=spot.x;p.y=spot.y;p.vx=p.vy=0;delete r.traceWalk;return ok('vehicle.exit',`${e.deployed!.uid}@${Math.round(e.x)},${Math.round(e.y)}:distance=${e.vehicle!.odometer.toFixed(1)}:fuel=${e.vehicle!.fuel.toFixed(2)}:hp=${e.hp!.toFixed(2)}`);
    }
    case 'vehicleRefuel': {
      const e=r.entities[it.eid];if(!e||e.kind!=='vehicle'||!e.vehicle||!owned(e)||!near(r,e,2))return fail('Motorbike out of reach.');
      if(e.vehicle.fuel+BAL.motorbike.canFuel>BAL.motorbike.tank)return fail('Not enough tank space for a whole Fuel Canister.');
      if(countItem(r,'inv','fuel_can')<1)return fail('Need one physical Fuel Canister.');
      removeItem(r,'inv','fuel_can',1);e.vehicle.fuel+=BAL.motorbike.canFuel;return ok('vehicle.refuel',`${e.deployed!.uid}:fuel_canx1:+${BAL.motorbike.canFuel}`);
    }
    case 'vehicleRepair': {
      const e=r.entities[it.eid];if(!e||e.kind!=='vehicle'||!e.vehicle||!e.deployed||!owned(e)||!near(r,e,2)||p.vehicle)return fail('Dismount near your motorbike.');
      if((e.hp??0)>=BAL.motorbike.maxHp)return fail('Motorbike is already sound.');
      const cost:[string,number][]=[['spares',3]]; /* item set v3: was 1 Machine Part + 1 Fastener = 2 + 1 Parts at the retirement ratios */ if(!hasAll(r,'inv',cost))return fail('Repair needs 3 Parts.');
      for(const [key,qty] of cost)removeItem(r,'inv',key,qty);const before=e.hp||0;e.hp=Math.min(BAL.motorbike.maxHp,before+BAL.motorbike.repairHp);e.deployed.dur=e.hp;
      return ok('vehicle.repair',`${e.deployed.uid}:${before.toFixed(2)}->${e.hp.toFixed(2)}:sparesx3`);
    }
    case 'vehicleUnloadBag': {
      // B04: a broken or out-of-fuel motorbike keeps its UID and cargo; the player moves its real cargo stacks (same objects,
      // same UIDs, charges and durability) into ONE physical ground bag at the motorbike's tile. No copy, no reward, no remote access.
      const e=r.entities[it.eid];
      if(!e||e.kind!=='vehicle'||!e.vehicle||!e.deployed||!owned(e)) return fail('That motorbike is not yours.');
      if(p.vehicle===e.id) return fail('Dismount before unloading cargo.');
      if(!near(r,e,2)||!clearPhysicalLine(r,p,e,true)) return fail('Motorbike out of reach or no clear line to it.');
      const broken=(e.hp??0)<=0, dry=(e.vehicle.fuel??0)<=0;
      if(!broken&&!dry) return fail('The motorbike can still run. Unload only when it is broken or out of fuel.');
      const cargo=C(r,e.c!);
      const picks:number[]=[];
      if(Array.isArray(it.uids)&&it.uids.length){ for(const u of it.uids){ const i=cargo.slots.findIndex(sl=>sl?.uid===u); if(i<0) return fail('That cargo is not in this motorbike.'); if(!picks.includes(i)) picks.push(i); } }
      else cargo.slots.forEach((sl,i)=>{ if(sl) picks.push(i); });
      if(!picks.length) return fail('Nothing in the motorbike to unload.');
      // The bag sits on a clear cell beside the bike (never under it), so the player can stand next to the bag and E-open it.
      const spot=vehicleExitPoint(r,e.x,e.y,e.id);
      if(!spot) return fail('No clear ground beside the motorbike. Nothing was moved.');
      const tx=Math.floor(spot.x/TILE), ty=Math.floor(spot.y/TILE), gi=ty*WW+tx;
      if(blockGrid(r)[gi]!==0 || [T.DEEP,T.SHALLOW,T.RIVER].includes(effTile(r,tx,ty))) return fail('The ground beside the motorbike cannot hold a bag. Nothing was moved.');
      // Source provenance: only a bag created by THIS motorbike (same entity and UID) may take its cargo. Other bags are never mixed in.
      const src={vehicleId:e.id,vehicleUid:e.deployed.uid};
      const sameSrc=(b:Entity)=>b.vehicleSource?.vehicleId===src.vehicleId&&b.vehicleSource?.vehicleUid===src.vehicleUid;
      const onSpot=Object.values(r.entities).filter(x=>x.kind==='bag'&&x.c&&Math.floor(x.x/TILE)===tx&&Math.floor(x.y/TILE)===ty);
      if(onSpot.some(b=>!sameSrc(b))) return fail('Another bag is on the ground beside the motorbike. Nothing was moved.');
      const existing=onSpot.find(sameSrc);
      if(existing){ const free=C(r,existing.c!).slots.filter(sl=>!sl).length; if(free<picks.length) return fail('This motorbike bag is full. Take items out first; nothing was moved.'); }
      let bag:Entity;
      if(existing) bag=existing;
      else { const cont=mkContainer(r,'bag',Math.max(8,picks.length)); bag={id:uid(r,'b'),kind:'bag',x:spot.x,y:spot.y,c:cont.id,label:'Motorbike cargo',born:now,vehicleSource:src}; if(r.veyraFloor)(bag as any).floor=r.veyraFloor; r.entities[bag.id]=bag; }
      const bc=C(r,bag.c!); const moved:string[]=[];
      for(const i of picks){ const stack=cargo.slots[i]!; cargo.slots[i]=null; const slot=bc.slots.findIndex(sl=>!sl); bc.slots[slot]=stack; moved.push(stack.uid); }
      return ok('vehicle.unload',`${e.deployed.uid}:${bag.id}:${moved.join(',')}`,`Moved ${moved.length} stack${moved.length===1?'':'s'} from the motorbike into a ground bag beside it.`);
    }
    case 'vehicleLubricate': return fail('Machine Lubricant was retired. Keep the motorbike in repair at a Workbench instead.');
    case 'placeCart': {
      if(p.vehicle)return fail('Exit the vehicle first.');
      const slots = C(r, 'inv').slots; const idx = slots[p.active]?.key === 'cart_kit' ? p.active : slots.findIndex(s => s?.key === 'cart_kit'); if (idx < 0) return fail('No packed cart.');
      if (!Number.isFinite(it.x) || !Number.isFinite(it.y)) return fail('Invalid location.');
      const tx = Math.floor(it.x / TILE), ty = Math.floor(it.y / TILE); if (blockedAt(r, tx, ty) || [T.SHALLOW, T.RIVER].includes(effTile(r, tx, ty))) return fail('Cart needs open dry ground.');
      if (dist(p.x, p.y, it.x, it.y) > 3 * TILE) return fail('Too far.');
      if (!clearPhysicalLine(r, p, { x: it.x, y: it.y }, true)) return fail('Blocked by obstacle.');
      const deployed = C(r, 'inv').slots[idx]!; C(r, 'inv').slots[idx] = null; const c = mkContainer(r, 'cart', deployed.upgrade === 'freight' ? BAL.cart.freightSlots : BAL.cart.slots);
      const e: Entity = { id: uid(r, 'cart'), kind: 'cart', x: it.x, y: it.y, c: c.id, hp: 200, maxHp: 200, deployed }; if (r.veyraFloor) (e as any).floor = r.veyraFloor; r.entities[e.id] = e; award(gs, 'cart', now); return ok('cart.place', e.id);
    }
    case 'upgradeCart': {
      const e = r.entities[it.eid];
      if (!e || e.kind !== 'cart' || !owned(e) || !near(r, e, 3)) return fail('Use your cart within reach.');
      if (!e.deployed || e.deployed.key !== 'cart_kit') return fail('Pack and redeploy this legacy cart before upgrading.');
      if (it.uid !== e.deployed.uid) return fail('This cart has changed.');
      if (e.deployed.upgrade === 'freight') return fail('This cart is already reinforced.');
      const bench = r.entities[it.benchId];
      if (!bench || bench.kind !== 'struct' || bench.type !== 'workbench' || !bench.station || !owned(bench) || !near(r, bench, 3) || dist(bench.x, bench.y, e.x, e.y) > 3 * TILE || (bench.station.level ?? 1) < CART_FREIGHT_UPGRADE.benchLevel) return fail('Bring the cart to your level 2 workbench.');
      const cargo = e.c && C(r, e.c); if (!cargo || cargo.kind !== 'cart' || cargo.slots.length !== BAL.cart.slots) return fail('Invalid cart cargo.');
      if (!hasAll(r, 'inv', CART_FREIGHT_UPGRADE.cost)) return fail('Missing reinforcement materials.');
      for (const [key, qty] of CART_FREIGHT_UPGRADE.cost) removeItem(r, 'inv', key, qty);
      e.deployed.upgrade = 'freight';
      while (cargo.slots.length < BAL.cart.freightSlots) cargo.slots.push(null);
      return ok('cart.upgrade', `${e.deployed.uid}:freight`, 'Cart reinforced: 32 slots and a higher overload threshold.');
    }
    case 'cabinetRepair': {
      const c=r.entities[it.eid]; if(!c || !cabinetSupported(r,c) || !c.c || !near(r,c,2.2) || !clearInteraction(r,c))return fail('Use your supported cabinet within reach.');
      let repaired=0; for(const e of Object.values(r.entities).sort((a,b)=>a.id.localeCompare(b.id))) {
        if(e.kind!=='struct'||!owned(e)||!e.hp||!e.maxHp||e.hp>=e.maxHp||STRUCTS[e.type!]?.item||claimAt(r,e.tx!,e.ty!)?.id!==c.id)continue;
        const cost=structureRepairCost(e);if(!cost.length||!hasAll(r,c.c,cost))continue;
        for(const [k,q] of cost)removeItem(r,c.c,k,q);const before=e.hp;e.hp=Math.min(e.maxHp,e.hp+Math.ceil(e.maxHp/4));repaired++;receipt(r,now,'territory.repair',`${e.id}:${before}->${e.hp}:${cost.map(([k,q])=>`${k}x${q}`).join(',')}`);
      }
      if(!repaired)return fail('No eligible damaged structure with affordable cabinet materials.');
      return ok('territory.repair.batch',`${c.id}:${repaired}`,`Repaired ${repaired} structures using cabinet materials.`);
    }
    case 'reclaim': {
      const e = r.entities[it.eid]; if (!e || !owned(e) || !near(r, e, 3)) return fail('Out of reach or not owned.');
      if (e.kind === 'cart') { if (C(r, e.c!).slots.some(Boolean)) return fail('Unload the cart first.'); if (C(r, 'inv').slots.indexOf(null) < 0) return fail('Inventory full.'); if (p.pulling === e.id) p.pulling = null; removeEntity(r, e); if (e.deployed) returnReservations(r, [e.deployed], e.x, e.y, now); else addItem(r, 'inv', 'cart_kit', 1); return ok('cart.pack', e.id); }
      if (e.kind !== 'struct') return fail('Cannot reclaim that.');
      if (STRUCTS[e.type!].layer === 'floor' && entsAt(r,e.tx!,e.ty!).some(o=>o.type==='claim')) return fail('Remove the cabinet on this foundation first.');
      const d = STRUCTS[e.type!];
      if ((e.hp??0)<=0) return fail('Destroyed devices cannot be packed into pristine items.');
      if (e.ladder && ladderTiles(e).includes(Math.floor(p.y / TILE) * WW + Math.floor(p.x / TILE))) return fail('Climb off the ladder first.');
      if (entsAt(r, e.tx!, e.ty!).some(o => o.id !== e.id && STRUCTS[o.type!]?.layer === 'roof') && d.layer === 'floor') return fail('Remove the roof above first.');
      if (d.layer === 'floor' && edgesAround(r, e.tx!, e.ty!).some(piece => !edgeSupported(r, piece, e))) return fail('Remove the walls standing on this floor first.');
      if (e.station?.queue.some(j => j.reserved === undefined)) return fail('Legacy job has no recoverable input record; let it finish before reclaiming.');
      if (e.type === 'door_powered' && e.poweredHost && STRUCTS[e.poweredHost]) {
        // Taking the module out leaves the door it was fitted into, with the same share of damage.
        const hd = STRUCTS[e.poweredHost]; const frac = Math.max(0.01, Math.min(1, (e.hp ?? 0) / (e.maxHp || 1)));
        for (const [k, q] of d.cost) { const back = Math.floor(q * BAL.economy.reclaimRefund); if (back > 0) giveOrDrop(r, k, back, now); }
        e.type = e.poweredHost; delete e.poweredHost; delete e.electricDoor; e.maxHp = hd.hp; e.hp = Math.max(1, Math.floor(frac * hd.hp)); e.open = false;
        markDirty(); return ok('reclaim.powered-door', e.id, 'Lock module removed. The door stays.');
      }
      const bag = bagStation(r, e, now, 'Reclaimed contents');
      removeEntity(r, e);
      if (d.item) {
        if (e.deployed) {
          // One authentic UID survives inventory → placement → recovery. Damage
          // follows it; no reclaim/redeploy healing exploit.
          e.deployed.dur = e.hp;
          returnReservations(r, [e.deployed], e.x, e.y, now);
        } else {
          // Historical raw-paid saves have no deployed identity. Mint exactly
          // one explicit migration recovery item only when that entity is removed.
          giveOrDrop(r, d.item, 1, now, {dur:e.hp});
          receipt(r,now,'pa1.legacy.unpack',e.id+':'+e.type);
        }
      }
      else {
        for(const [k,q] of d.cost){const back=Math.floor(q*BAL.economy.reclaimRefund);if(back>0)giveOrDrop(r,k,back,now);}
        // Frame was paid independently before the door was installed; do not
        // erase that payment from reclaim conservation.
        if(e.framePaid)for(const [k,q] of STRUCTS.wall_doorframe_wood.cost){
          const back=Math.floor(q*BAL.economy.reclaimRefund);if(back>0)giveOrDrop(r,k,back,now);
        }
      }
      return ok('reclaim', `${e.type}${bag ? ' contents→' + bag.id : ''}`);
    }
    case 'wireSwitch': {
      const e=r.entities[it.eid];if(!e||e.type!=='power_switch'||!e.wireSwitch||!owned(e)||!near(r,e,2)||!clearInteraction(r,e))return fail('Switch out of reach.');
      e.wireSwitch.on=!e.wireSwitch.on;return ok('circuit.switch',`${e.id}:${e.wireSwitch.on?'on':'off'}`,`Switch ${e.wireSwitch.on?'on':'off'}.`);
    }
    case 'bearTrapSet': {
      const e=r.entities[it.eid];if(!e||e.type!=='bear_trap'||!e.bearTrap||!owned(e)||!near(r,e,2))return fail('Trap out of reach.');
      if((e.hp??0)<=0)return fail('This trap is destroyed.');
      const st=e.bearTrap.state;
      if(st==='armed')return fail('Trap is already armed.');
      if(st==='worn')return fail('Trap is worn out: reclaim it to recover what it still returns.');
      const cost=st==='unarmed'?BAL.bearTrapV1.armCost:BAL.bearTrapV1.rearmCost;
      if(!hasAll(r,'inv',cost as [string,number][]))return fail('Missing: '+(cost as [string,number][]).filter(([k,q])=>countItem(r,'inv',k)<q).map(([k,q])=>`${ITEMS[k].name} ${countItem(r,'inv',k)}/${q}`).join(', '));
      for(const [k,q] of cost as [string,number][])removeItem(r,'inv',k,q);
      e.bearTrap.state='armed';return ok(st==='unarmed'?'trap.arm':'trap.rearm',`${e.id}:${e.bearTrap.uses}`,`Bear trap armed (${e.bearTrap.uses} hits left).`);
    }
    case 'irSensorToggle': {
      const e=r.entities[it.eid];if(!e||e.type!=='ir_sensor'||!e.irSensor||!owned(e)||!near(r,e,2)||!clearInteraction(r,e))return fail('Sensor out of reach.');
      e.irSensor.enabled=!e.irSensor.enabled;return ok('circuit.irSensor',`${e.id}:${e.irSensor.enabled?'on':'off'}`,`Infrared sensor ${e.irSensor.enabled?'armed':'off'}: ${irSensorStatus(r,e)}.`);
    }
    case 'wireGenerator': {
      const e=r.entities[it.eid];if(!e?.basePower||e.type!=='base_generator'||!owned(e)||!near(r,e,2)||!clearInteraction(r,e))return fail('Generator out of reach.');
      if(e.basePower.network==='wire-v1')return fail('Generator already uses cables.');
      e.basePower.network='wire-v1';return ok('circuit.migrate',e.id,'Cable mode enabled; old direct links now need a physical wire route.');
    }
    case 'door': {
      const e = r.entities[it.eid]; if (!e || !near(r, e, 2) || !clearInteraction(r,e)) return fail('Door is out of reach or blocked.');
      if(e.kind!=='door' && (e.kind!=='struct'||!e.type?.startsWith('door')))return fail('Not a door.');
      if(e.open) {
        if(doorwayOccupied(r,e))return fail('Doorway occupied. Step clear before closing.');
        e.open=false;markDirty();return ok('door',`${e.id}:closed`);
      }
      const gate=e.kind==='door'?g1bGateOf(r,e):undefined;
      if(gate){
        // G1B card room / deep room: the interior handle always works, so a player can never be sealed in.
        const exit=interiorRelease(r,e,{interior:gate.interior} as any);
        let note='interior-release';
        if(!exit){
          if(gate.power && !g1bPowered(r,gate,now))return fail('Sealed: the door circuit is dead. Fuel the generator outside with 1 Fuel Canister.');
          if(gate.ppe && !ITEMS[C(r,'eq').slots[EQ_SLOTS.indexOf('head')]?.key||'']?.mask)return fail('Sealed: the interlock refuses unprotected entry. Wear a Filter Mask.');
          if(gate.card){
            const want=cardItemForClass(gate.card),inv=C(r,'inv'),i=inv.slots.findIndex(s=>s?.key===want && (s.charge===undefined||s.charge>0));
            if(i<0)return fail(inv.slots.some(s=>s&&isAccessCard(s.key))?`Sealed. This reader takes a ${ITEMS[want].name}; the card you carry is the wrong colour or exhausted.`:`Sealed. A ${ITEMS[want].name} is required.`);
            const card=inv.slots[i]!;let remaining=0;
            if(card.charge===undefined){card.qty--;if(!card.qty)inv.slots[i]=null;}
            else {card.charge--;remaining=card.charge;if(card.charge===0)inv.slots[i]=null;}
            note=`${card.uid}:remaining=${remaining}`;
          } else note='powered';
        }
        r.g1b!.doors[gate.id]={closeAt:now+BAL.poiAccess.doorOpenMs};
        e.open=true;markDirty();
        return ok(exit?'g1b.door.exit':'g1b.door.open',`${gate.id}:${note}`,exit?'Interior handle opened the door.':gate.card?`${ITEMS[cardItemForClass(gate.card)].name} accepted.`:'Powered door opened.');
      }
      if(e.electricDoor){
        const emergency=electricInterior(r,e);if(!emergency&&!electricDoorPowered(r,e))return fail('Powered door: no connected allocated power. Interior handle is on the other side.');
        e.electricDoor.releaseUntil=emergency?now+BAL.homeCircuit.emergencyReleaseMs:undefined;e.open=true;markDirty();return ok('circuit.door',`${e.id}:${emergency?'interior-release':'powered'}`,emergency?'Interior handle opened the door.':'Powered door opened.');
      }
      const d=e.kind==='door'?poiDoorContract(r,e):undefined;
      // A prior save whose authored lock was already removed keeps its prior access.
      // Locked imported gates require explicit spatial metadata, never POI-name inference.
      if(e.kind==='door' && e.locked) {
        if(!d||d.requirement!==e.locked)return fail('Access disabled: this gate lacks an authorized exit/circuit contract.');
        const exit=interiorRelease(r,e,d);
        if(!exit && d.requirement==='power') {
          if(!poiGenerator(r,d))return fail('Circuit has no authorized generator.');
          if(!poiPowered(r,d,now))return fail(poiPowerMissingReason(poiGenerator(r,d),now));
        }
        let cardUid:string|undefined, remaining=0;
        if(!exit && d.requirement==='keycard') {
          const want=cardItemForClass(d.cardClass),inv=C(r,'inv'),i=inv.slots.findIndex(s=>s?.key===want && (s.charge===undefined||s.charge>0));
          if(i<0)return fail(inv.slots.some(s=>s&&isAccessCard(s.key))?`Sealed. This reader takes a ${ITEMS[want].name}; the card you carry is the wrong colour or exhausted.`:`Sealed. A ${ITEMS[want].name} is required.`);
          const card=inv.slots[i]!;cardUid=card.uid;
          if(card.charge===undefined){card.qty--;if(!card.qty)inv.slots[i]=null;}
          else {card.charge--;remaining=card.charge;if(card.charge===0)inv.slots[i]=null;}
          award(gs,'vault',now);
        }
        r.poiAccessDigest=poiContractDigest(getWorld(r.layoutId||'shipping'));
        e.poiDoor={version:'poi-access-v1',closeAt:now+BAL.poiAccess.doorOpenMs,scans:(e.poiDoor?.scans||0)+(cardUid?1:0),...(cardUid?{lastCardUid:cardUid}:e.poiDoor?.lastCardUid?{lastCardUid:e.poiDoor.lastCardUid}:{})};
        e.open=true;markDirty();
        return ok(cardUid?'poi.card.scan':'poi.door.open',`${e.id}:${exit?'interior-release':cardUid?`${cardUid}:remaining=${remaining}`:'powered'}`,cardUid?`${ITEMS[cardItemForClass(d.cardClass)].name} scanned; ${remaining} uses remain.`:exit?'Interior release opened the door.':'Powered gate opened.');
      }
      e.open=true;markDirty();return ok('door',`${e.id}:open`);
    }
    case 'generator': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'gen' || !near(r, e, 2.2) || !clearInteraction(r,e)) return fail('Generator out of reach or blocked.');
      if(!poiGeneratorContract(r,e))return fail('No authorized local circuit for this generator.');
      if(e.power===1&&!e.poiPower&&getWorld(r.layoutId||'shipping').poiAccess?.doors.some(d=>d.generator?.tx===e.tx&&d.generator?.ty===e.ty&&Object.values(r.entities).some(o=>o.kind==='door'&&o.tx===d.tx&&o.ty===d.ty&&!o.locked)))return fail('Legacy circuit already unlocked; existing access is preserved.');
      if(e.poiPower && e.power===1 && e.poiPower.expiresAt>now){e.poiPower.pausedMs=e.poiPower.expiresAt-now;e.power=0;const change=advancePoiAccess(r,now);if(change.closed.length)markDirty();for(const id of change.closed)receipt(r,now,'poi.door.close',id);return ok('poi.power.pause',`${e.id}:remaining=${e.poiPower.pausedMs}`,`Generator off; ${Math.ceil(e.poiPower.pausedMs/1000)} seconds reserved.`);}
      if(e.poiPower?.pausedMs){e.poiPower.runAt=now;e.poiPower.runMs=e.poiPower.pausedMs;e.poiPower.expiresAt=now+e.poiPower.pausedMs;delete e.poiPower.pausedMs;e.power=1;return ok('poi.power.resume',`${e.id}:until=${e.poiPower.expiresAt}`,'Generator resumed without another canister.');}
      if (countItem(r, 'inv', 'fuel_can') < 1) return fail('Generator needs one physical Fuel Canister.');
      r.poiAccessDigest=poiContractDigest(getWorld(r.layoutId||'shipping'));
      const fuel=[...C(r,'inv').slots].reverse().find(s=>s?.key==='fuel_can')!; const fuelUid=fuel.uid;
      removeItem(r, 'inv', 'fuel_can', 1); e.power=1;e.poiPower={version:'poi-access-v1',fueledAt:now,expiresAt:now+BAL.poiAccess.fuelRuntimeMs,budgetMs:BAL.poiAccess.fuelRuntimeMs,runAt:now,runMs:BAL.poiAccess.fuelRuntimeMs};
      return ok('poi.power.fuel',`${e.id}:fuel_can:${fuelUid}:until=${e.poiPower.expiresAt}`,`Generator running for ${BAL.poiAccess.fuelRuntimeMs/1000} seconds.`);
    }
    case 'openAirdrop': { const e=r.entities[it.eid]; if(!e || e.kind!=='airdrop' || !e.airdrop) return fail('No airdrop here.'); const a=e.airdrop; if(a.phase==='signal'||a.phase==='descending') return fail('Airdrop is still in the air.'); if(a.phase==='locked') return fail(`Airdrop locked: opens to all in ${Math.max(0,Math.ceil((a.unlockAt-now)/1000))}s.`); if(!e.c || !canAccess(r,e.c)) return fail('Airdrop out of reach: walk up to it.'); return ok('airdrop.open',String(a.index)); }
    // Separate, committed observations. They never change the outcome of the gate, generator or container intent.
    case 'observeGate': {
      const e = r.entities[it.eid];
      const veyraGen = !!e && e.kind === 'loot' && e.g1b?.kind === 'gen';
      if (!e || (e.kind !== 'door' && e.kind !== 'gen' && !veyraGen)) return fail('Not a gate or generator.');
      if (!near(r, e, e.kind === 'door' ? 2 : veyraGen ? 2.8 : 2.2) || !clearInteraction(r, e)) return fail('Out of reach.');
      // Veyra: the sealed doors and their generators belong to the chest system, which names its own place. A sealed door
      // can ask for a card and for a live circuit at once, so it may leave two notes.
      const sealed = e.kind === 'door' ? g1bGateOf(r, e) : undefined;
      const keys: string[] = [];
      if (sealed) { if (sealed.card) keys.push(gateKey(sealed.site, 'keycard', sealed.card)); if (sealed.power) keys.push(gateKey(sealed.site, 'power')); }
      else if (veyraGen) { const site = G1B_FIXTURE_BY_ID[e.g1b!.sid]?.site; if (site) keys.push(`gen:${site}`); }
      else {
        const place = placeOfPoi(r, e.poi); if (!place) return { ok: true, receipt: 'intel.none' };
        if (e.kind === 'door') { const d = poiDoorContract(r, e); if (d && e.locked && d.requirement === e.locked) keys.push(gateKey(place, d.requirement, d.cardClass)); }
        else if (poiGeneratorContract(r, e)) keys.push(`gen:${place}`);
      }
      const fresh = keys.filter(k => !(r.intel ?? []).includes(k));
      if (!fresh.length || !recordIntel(r, fresh)) return { ok: true, receipt: 'intel.none' };
      markDirty();
      return ok('intel.gate', `${e.id}:${fresh.join(',')}`, 'Noted in Map · Intel.');
    }
    case 'observeLoot': { // Same reach rule as normal container interaction (near + clear line).
      const e = r.entities[it.eid]; if (!e || e.kind !== 'loot' || !e.c || !near(r, e, e.g1b ? 2.8 : 2.2) || !clearInteraction(r, e)) return fail('Container out of reach.');
      // Veyra: a chest of the chest system is read once it has been opened (a closed one has nothing rolled yet), under
      // the place its source belongs to; its reach is the reach of opening it.
      if (e.g1b && (e.g1b.kind === 'gen' || e.g1b.state === 'closed')) return { ok: true, receipt: 'intel.none' };
      const place = e.g1b ? (G1B_SITES[e.g1b.sid]?.site ?? G1B_FIXTURE_BY_ID[e.g1b.sid]?.site) : placeOfPoi(r, e.poi); if (!place) return { ok: true, receipt: 'intel.none' };
      const keys = [`opened:${place}`];
      for (const s of C(r, e.c)?.slots ?? []) if (s) keys.push(`loot:${place}:${s.key === 'blueprint' ? `bp_${s.meta}` : s.key}`);
      if (!recordIntel(r, keys)) return { ok: true, receipt: 'intel.none' };
      markDirty();
      return ok('intel.loot', `${e.id}:${place}`);
    }
    case 'openCash': { // C15: special finite POI chest mints physical cash ONCE, only during the final 72h
      const e = r.entities[it.eid]; if (!e || e.kind !== 'cash' || !near(r, e, 2.2) || !clearInteraction(r,e)) return fail('Out of reach.');
      if (!isRagnarok(r, now)) return fail('Sealed with a Ragnarok glyph. It will open only in the final 72 hours.');
      if (e.minted) return ok('cash.view', e.id);
      addItem(r, e.c!, 'rcash', e.stock!.cash); e.minted = true; e.stock!.cash = 0;
      return ok('cash.mint', `${e.id}:${countItem(r, e.c!, 'rcash')}`);
    }
    case 'deposit': { // C17 atomic debit physical → credit profile
      const e = r.entities[it.eid]; if (!e || e.type !== 'escrow' || !owned(e) || !near(r, e, 2.7)) return fail('Stand next to your Escrow Chest.');
      const claim = claimAt(r, e.tx!, e.ty!); if (!claim || !owned(claim)) return fail('Escrow chest is not on owned land.');
      const n = countItem(r, 'inv', 'rcash'); if (n <= 0) return fail('You carry no physical Ragnarok cash.');
      if (!Number.isSafeInteger(gs.profile.securedCash + n) || !Number.isSafeInteger(r.deposited + n)) return fail('Cash total exceeds the supported range.');
      removeItem(r, 'inv', 'rcash', n); gs.profile.securedCash += n; r.deposited += n;
      gs.profile.profileReceipts.push(`dep:${r.id}:${it.id}:${n}`);
      award(gs, 'first_deposit', now);
      return ok('escrow.deposit', `${n}`, `Secured ${n} cash to your profile.`);
    }
    case 'journeyReroll': {
      const date = typeof it.date === 'string' ? it.date : '';
      const from = typeof it.from === 'string' ? it.from : '';
      if (!isValidDateKey(date)) return fail('Invalid waypoint date.');
      if (!Number.isFinite(now) || now < r.startedAt || date !== dateKey(now)) return fail('Waypoints can only be swapped on the active UTC day.');
      if (r.dailyRerolls?.[date]) return fail('Already swapped a waypoint today.');
      const salt = dailySaltFor(r);
      const baseIds = generateDaily(date, salt, r);
      if (!from || !baseIds.includes(from)) return fail('Waypoint is not on today\'s slate.');
      if (measureDailyObjectiveProgress(r, date, from, 0) > 0) return fail('Cannot swap a waypoint with progress.');
      const next = resolveRerollReplacement(date, salt, baseIds, from, r);
      if (!next) return fail('No eligible replacement waypoint today.');
      const res = ok('journey.reroll', `${date}:${from}->${next.id}`, `Swapped waypoint to ${next.title}.`);
      const rec = { from, to: next.id, at: now, seq: r.seq, intentId: it.id };
      const rerolls = (r.dailyRerolls ??= {});
      rerolls[date] = rec;
      const rKeys = Object.keys(rerolls);
      if (rKeys.length > MAX_DAILY_LEDGER_DAYS) {
        rKeys.sort();
        while (rKeys.length > MAX_DAILY_LEDGER_DAYS) {
          const oldest = rKeys.shift()!;
          if (oldest !== date) delete rerolls[oldest];
        }
      }
      commitDailyLedgerReroll(r, date, rec);
      return res;
    }
    case 'journeyRequisition': {
      if (r.qaUsed) return fail('QA-modified runs cannot claim profile requisitions.');
      const date = typeof it.date === 'string' ? it.date : '';
      const milestone = typeof it.milestone === 'string' ? it.milestone : '';
      if (!isValidDateKey(date)) return fail('Invalid requisition date.');
      if (!Number.isFinite(now) || now < r.startedAt || date !== dateKey(now)) return fail('Requisitions must match the active UTC day.');
      const table = (BAL as any).journeyRequisitions as Record<string, { points: number; securedCash: number; items: [string, number][] }> | undefined;
      const spec = table && Object.prototype.hasOwnProperty.call(table, milestone) ? table[milestone] : null;
      if (!spec) return fail('Unknown daily milestone.');
      const prefix = `req:${date}:${milestone}:`;
      if (gs.profile.profileReceipts.some(x => x.startsWith(prefix))) return fail('Milestone supply requisition already claimed today.');
      const authPts = computeAuthoritativeDailyPoints(r, date);
      if (authPts < spec.points) return fail(`Needs ${spec.points} verified waypoint points today.`);
      // LOCKED_CANON D1: Journey requisitions must NEVER mint profile securedCash without physical Ragnarok Escrow provenance.
      // Existing legitimate securedCash balances and older req: receipts stay intact; run-local supplies remain physical.
      gs.profile.profileReceipts.push(`${prefix}0`);
      const granted: string[] = [];
      for (const [itemKey, qty] of spec.items) {
        if (ITEMS[itemKey] && qty > 0) {
          giveOrDrop(r, itemKey, qty, now);
          granted.push(`${qty}× ${ITEMS[itemKey].name}`);
        }
      }
      return ok('journey.requisition', `${date}:${milestone}:items`, granted.join(', ') || 'Supplies delivered');
    }
    case 'handbookClaim': {
      // Survivor Handbook: one physical supply bundle per chapter per run, verified against r.handbook.
      if (r.qaUsed) return fail('QA-modified runs cannot claim handbook supplies.');
      const chk = handbookClaimable(r, typeof it.chapter === 'string' ? it.chapter : '');
      if (!chk.ok) return fail(chk.reason);
      r.handbook!.claimed.push(chk.lesson.id);
      const granted: string[] = [];
      for (const [itemKey, qty] of chk.lesson.reward) {
        if (ITEMS[itemKey] && qty > 0) { giveOrDrop(r, itemKey, qty, now); granted.push(`${qty}× ${ITEMS[itemKey].name}`); }
      }
      return ok('journey.handbook', `${chk.lesson.id}:items`, granted.join(', ') || 'Supplies delivered');
    }
    case 'buySpares': {
      const e=r.entities[it.eid]; if(!e || e.kind!=='vendor' || !near(r,e,2.6) || !clearInteraction(r,e)) return fail('Walk up to the trader.');
      const item=it.item; if(typeof item!=='string' || !Object.prototype.hasOwnProperty.call(VENDOR_SPARES,item)) return fail('Not sold for Parts.');
      const offer=VENDOR_SPARES[item], stockKey=`spares:${item}`;
      if((r.vendorStock[stockKey]??0)<=0) return fail('Out of stock this run.');
      if(countItem(r,'inv','spares')<offer.price) return fail(`Needs ${offer.price} Parts.`);
      // Physical overflow is dropped at the trader, never deleted. No sell path.
      removeItem(r,'inv','spares',offer.price); r.vendorStock[stockKey]--; giveOrDrop(r,item,offer.qty,now);
      return ok('vendor.spares',`${item}x${offer.qty} -${offer.price} spares`, `Bought ${offer.qty} ${ITEMS[item].name} for ${offer.price} Parts.`);
    }
    case 'buy': { // physical vendor
      const e = r.entities[it.eid]; if (!e || e.kind !== 'vendor' || !near(r, e, 2.6) || !clearInteraction(r,e)) return fail('Walk up to the trader.');
      const item = it.item as string; if ((r.vendorStock[item] ?? 0) <= 0) return fail('Out of stock this run.');
      if (item === 'escrow_chest') {
        const price = BAL.economy.escrowChestPrice; if (countItem(r, 'inv', 'rcash') < price) return fail(`Needs ${price} physical Ragnarok cash.`);
        if (C(r, 'inv').slots.indexOf(null) < 0 && countItem(r, 'inv', 'rcash') !== price) return fail('Inventory full.');
        removeItem(r, 'inv', 'rcash', price); r.vendorStock[item]--; giveOrDrop(r, 'escrow_chest', 1, now); return ok('vendor.buy', `escrow_chest -${price} cash`);
      }
      const v = VENDOR_SECURED[item]; if (!v) return fail('Not sold here.');
      if (it.freight === true) {
        // B05-R freight: same price, stock and secured-cash debit as a pack purchase, but the good lands as a physical parcel at the trader.
        // It never needs pack room, so a full inventory cannot destroy or refuse a paid item.
        if (typeof it.id !== 'string' || !it.id) return fail('Purchase needs an id.');
        const receipt = `spend:${r.id}:${it.id}:${v.price}`;
        if (gs.profile.profileReceipts.includes(receipt) || Object.values(r.entities).some(x => x.parcel?.purchaseId === it.id)) return fail('This purchase was already paid.');
        if (gs.profile.securedCash < v.price) return fail(`Needs ${v.price} secured cash (you have ${gs.profile.securedCash}).`);
        gs.profile.securedCash -= v.price; r.vendorStock[item]--; gs.profile.profileReceipts.push(receipt);
        spawnParcel(r, e.x, e.y, now, item, it.id);
        return ok('vendor.parcel', `${item} -${v.price} secured`, `Paid ${v.price} secured cash. ${ITEMS[item].name} is waiting in a parcel at the trader: collect it, or load it into a cart in reach.`);
      }
      if (gs.profile.securedCash < v.price) return fail(`Needs ${v.price} secured cash (you have ${gs.profile.securedCash}).`);
      if (spaceFor(r, 'inv', item) < 1) return fail('Inventory full.');
      gs.profile.securedCash -= v.price; r.vendorStock[item]--; addItem(r, 'inv', item, 1); gs.profile.profileReceipts.push(`spend:${r.id}:${it.id}:${v.price}`);
      return ok('vendor.secured', `${item} -${v.price} secured`);
    }
    case 'research': return research(gs, r, it, now, ok);
    case 'unlockFamily': return unlockFamily(r, it, now, ok);
    case 'drink': {
      const tx = Math.floor(it.x / TILE), ty = Math.floor(it.y / TILE); if (dist(p.x, p.y, it.x, it.y) > 2 * TILE) return fail('Too far.');
      if (!getWorld().fresh[ty * WW + tx] || effTile(r, tx, ty) === T.ICE) return fail('Not fresh water (sea water would make you sick).');
      p.thirst = Math.min(100, p.thirst + 25);
      const fi = C(r, 'inv').slots.findIndex(s => s && ITEMS[s.key].waterContainer && (s.charge ?? 0) < ITEMS[s.key].charge!); if (fi >= 0) { const flask = C(r, 'inv').slots[fi]!; flask.charge = ITEMS[flask.key].charge!; }
      return ok('drink', `${tx},${ty}`, fi >= 0 ? 'You drink and refill your flask.' : 'You drink deeply.');
    }
    case 'farmConfigure': {
      const e=r.entities[it.eid], f=e?.farm;
      if(!e || e.kind!=='struct' || e.type!=='farm_controller' || !f || !owned(e) || !near(r,e,3) || !clearInteraction(r,e)) return fail('Use your Garden Tender within reach.');
      if(it.field==='enabled' && typeof it.value==='boolean') f.enabled=it.value;
      else if(it.field==='crop' && isGardenCrop(it.value)) f.crop=it.value;
      else if(['gardenId','barrelId','chestId'].includes(it.field)) {
        const field=it.field as 'gardenId'|'barrelId'|'chestId';
        if(it.value === '') delete f[field];
        else {const target=r.entities[it.value]; const typeOK=field==='gardenId'? target?.type==='garden' : field==='barrelId'? target?.type==='barrel' : ['chest_small','chest_large'].includes(target?.type || '');
          if(!target || target.kind!=='struct' || !owned(target) || !typeOK || dist(e.x,e.y,target.x,target.y)>BAL.garden.tenderLinkTiles*TILE || !clearSegment(r,e,target)) return fail('Choose an owned, unobstructed matching structure within three tiles.');
          if(Object.values(r.entities).some(other=>other.id!==e.id && other.farm?.[field]===target.id))return fail('That structure is already linked to another tender.');
          f[field]=target.id;
        }
      } else return fail('Invalid tender setting.');
      return ok('farm.configure',`${e.id}:${it.field}`);
    }
    case 'fillBarrel': {
      const e=r.entities[it.eid]; if(!e || e.kind!=='struct' || e.type!=='barrel' || !owned(e) || !near(r,e,2.2) || !clearInteraction(r,e))return fail('Stand near your barrel.');
      if((e.water||0)>11)return fail('Barrel has less than one unit of space.');
      const f=C(r,'inv').slots.find(s=>s && ITEMS[s.key].waterContainer && (s.charge||0)>0);if(!f)return fail('Carry a filled water flask or canteen.');
      f.charge!--;e.water=(e.water||0)+1;return ok('barrel.pour',e.id,'Poured one water charge into the barrel.');
    }
    case 'barrel': { const e = r.entities[it.eid]; if (!e || e.type !== 'barrel' || !near(r, e)) return fail('Out of reach.'); if ((e.water || 0) < 1) return fail('The barrel is dry. Wait for rain.');
      const fi = C(r, 'inv').slots.findIndex(s => s && ITEMS[s.key].waterContainer && (s.charge ?? 0) < ITEMS[s.key].charge!);
      if (fi >= 0) { const s = C(r, 'inv').slots[fi]!; const m = Math.min(ITEMS[s.key].charge! - (s.charge || 0), Math.floor(e.water!)); s.charge = (s.charge || 0) + m; e.water! -= m; return ok('barrel.fill', `${m}`); }
      p.thirst = Math.min(100, p.thirst + 25); e.water! -= 1; return ok('barrel.drink', '1'); }
    case 'douseTree': {
      const tx=it.tx,ty=it.ty;if(!Number.isInteger(tx)||!Number.isInteger(ty)||tx<0||ty<0||tx>=WW||ty>=WH)return fail('Invalid target.');
      const target={x:tx*TILE+8,y:ty*TILE+8},source=sourceAt(r,tx,ty),st=source?.st;
      if(!source||!st?.fire||st.fire<=r.clock.simMs||!near(r,target,2.2)||!clearInteraction(r,target))return fail('No reachable burning tree.');
      const flask=C(r,'inv').slots.find(s=>s&&ITEMS[s.key].waterContainer&&(s.charge??0)>0);if(!flask)return fail('Needs one flask charge of water.');
      flask.charge!--;st.fire=0;delete st.fireSpreadAt;delete st.fireDepth;return ok('fire.douse',`${tx},${ty}:${flask.uid}`,'Fire doused with one flask charge.');
    }
    case 'restoreGardenSoil': {
      const e=r.entities[it.eid];if(!e||e.kind!=='struct'||e.type!=='garden'||!e.garden||!owned(e)||!near(r,e,2.2)||!clearInteraction(r,e))return fail('Use your garden within reach.');
      const i=e.ty!*WW+e.tx!,ground=r.terrain[i];if(!ground||ground.t!==T.BURNT||ground.until)return fail('This soil is not scorched.');
      if(!hasAll(r,'inv',[['fiber',2],['herb',1]]))return fail('Needs 2 fiber and 1 Bitterleaf.');
      removeItem(r,'inv','fiber',2);removeItem(r,'inv','herb',1);settleRegrowthAt(r,e.tx!,e.ty!,now);delete r.terrain[i];markDirty();return ok('garden.restore',e.id,'Scorched soil restored with fiber and Bitterleaf.');
    }
    case 'gardenFrame': {
      const e=r.entities[it.eid];if(!e || e.kind!=='struct' || e.type!=='garden' || !e.garden || !owned(e) || !near(r,e,2.2) || !clearInteraction(r,e)) return fail('Use your garden within reach.');
      if(it.remove===true){if(!e.garden.coldFrame)return fail('No frame installed.');delete e.garden.coldFrame;giveOrDrop(r,'wood',2,now);giveOrDrop(r,'fiber',2,now);return ok('garden.frame.remove',e.id,'Frame dismantled; some wood and fiber recovered.');}
      if(e.garden.coldFrame)return fail('Frame already installed.');if(!hasAll(r,'inv',GARDEN_FRAME_COST))return fail('Needs wood, fiber, glass and Bitterleaf.');
      for(const [k,q] of GARDEN_FRAME_COST)removeItem(r,'inv',k,q);e.garden.coldFrame=true;return ok('garden.frame.install',e.id,'Cold frame and raised soil installed; rain will no longer water this plot.');
    }
    case 'garden': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'struct' || e.type !== 'garden' || !e.garden || !owned(e) || !near(r, e)) return fail('Use your garden within reach.'); const g = e.garden;
      if (!g.crop) {
        const crop: unknown = it.crop ?? 'crop'; // Old commands still plant Sunroot.
        if (!isGardenCrop(crop)) return fail('Unknown planting choice.');
        const rule = GARDEN_CROPS[crop];
        if (!hasAll(r, 'inv', rule.inputs)) return fail('Missing planting materials.');
        for (const [key, qty] of rule.inputs) removeItem(r, 'inv', key, qty);
        g.crop = crop; g.growth = 0; return ok('garden.plant', `${e.id}:${crop}`, `${rule.name} planted. Water keeps it growing.`);
      }
      if (g.growth >= 1) {
        if (!isGardenCrop(g.crop)) return fail('Unknown crop.');
        const crop = g.crop, rule = GARDEN_CROPS[crop]; g.crop = null; g.growth = 0;
        for (const [key, qty] of rule.output) giveOrDrop(r, key, qty, now);
        return ok('garden.harvest', `${e.id}:${crop}`, `${rule.name} harvested into your pack or on the ground.`);
      }
      if (g.water >= 3) return fail('The plot is already fully watered.');
      const fi = C(r, 'inv').slots.findIndex(s => s && ITEMS[s.key].waterContainer && (s.charge ?? 0) > 0); if (fi < 0) return fail('Needs water (flask) — or wait for rain.');
      C(r, 'inv').slots[fi]!.charge! -= 1; g.water = Math.min(3, g.water + 1); return ok('garden.water', e.id);
    }
    case 'grabCart': { if(p.vehicle)return fail('Exit the vehicle first.'); const e = r.entities[it.eid]; if (!e || e.kind !== 'cart' || !owned(e) || !near(r, e, 2)) return fail('Out of reach.'); p.pulling = p.pulling === e.id ? null : e.id; return ok('cart.grab', `${e.id}:${!!p.pulling}`); }
    case 'supplyEvac': {
      const e=r.entities[it.eid],trip=serviceAtBeacon(r,e);
      if(!e || !trip?.vessel || playerAtSea(r) || trip.phase!=='BOARDING' || !near(r,e,2.5) || !clearInteraction(r,e) || p.vehicle || r.spiritTransit)return fail('Reach the operating berth on foot before cast-off.');
      const inv=C(r,'inv'),hold=C(r,trip.vessel.holdId),slot=inv.slots.findIndex(s=>s?.uid===it.stackUid),s=inv.slots[slot];
      if(!hold || !s || s.production || !(s.key==='berries'||s.key==='spares'||s.key==='water_flask'&&(s.charge??0)>0))return fail('Select loose rations, a filled flask, or repair parts from your pack.');
      const draft={...r},unit=s.qty===1?s:portion(draft,s,1);
      if(!addStack(draft,hold.id,unit))return fail('No room in the hold.');
      if(s.qty===1)inv.slots[slot]=null;else s.qty--;r.nextId=draft.nextId;
      return ok('evac.load',JSON.stringify({trip:trip.tripId,from:inv.id,to:hold.id,parent:s.uid,portion:unit.uid,key:s.key,qty:1}),`Loaded one ${ITEMS[s.key].name}.`);
    }
    case 'evacuate': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'evac' || !near(r, e, 2.5)) return fail('You must be at the evacuation beacon.');
      // Real transport: the player takes a physical seat at the authored berth. Boarding does NOT
      // end the run — the vessel must cast off and actually arrive (see advanceEvacuation), so an
      // early death at sea or a failed voyage cannot be certified as EVACUATED.
      if (r.humanWorld) {
        const tripId=serviceAtBeacon(r,e)?.tripId;
        if (!tripId) return fail('No evacuation service is registered at this berth.');
        const res = playerBoardEvac(r, r.humanWorld, tripId, now);
        if (!res.ok) return fail(res.reason ?? 'cannot evacuate');
        return ok('evac.board', `${tripId}:${r.player.hp}`, res.msg ?? 'You are aboard the evacuation vessel.');
      }
      return endRun(gs, 'evacuated', now);
    }
    case 'leaveEvac': {
      const e = r.entities[it.eid]; if (!e || e.kind !== 'evac' || !near(r, e, 2.5)) return fail('You must be at the evacuation berth.');
      if (!r.humanWorld) return fail('No evacuation service exists in this run.');
      const trip=serviceAtBeacon(r,e);
      if (!trip) return fail('No evacuation service is registered here.');
      const res = leaveEvacBerth(r, r.humanWorld, trip.tripId, now);
      if (!res.ok) return fail(res.reason ?? 'cannot disembark');
      return ok('evac.leave', trip.tripId, 'You step back onto the quay. The vessel is still here.');
    }
    case 'abandon': return endRun(gs, 'abandoned', now);
    case 'qaAdvance': { if (!Number.isFinite(it.hours) || it.hours < 0 || !Number.isFinite(r.qaOffset + it.hours * HOUR)) return fail('Invalid time advance.'); r.qaOffset += it.hours * HOUR; r.qaUsed = true; return ok('qa.advance', `+${it.hours}h (LOCAL/UNVERIFIED)`); }
    case 'castCancel': return ok('cast.cancel', 'no charge used');
  }
  return fail('Unknown action.');
}

export function owned(e: Entity) { return e.owner === undefined || e.owner === 'player'; }
function validSlot(c: Container, slot: unknown): slot is number { return Number.isInteger(slot) && (slot as number) >= 0 && (slot as number) < c.slots.length; }
/** True when a container is some station's fuel input (not a generator's). Stations and generators share the 'fuel' kind. */
export function isStationFuel(r: RunState, cid: string): boolean {
  return Object.values(r.entities).some(e => e.station?.fuelC === cid && !e.basePower);
}
function accepts(c: Container, slot: number, s: Stack) {
  if (['loot', 'cash', 'out'].includes(c.kind)) return false;
  if (c.kind === 'fuel') return !!ITEMS[s.key]?.fuel;
  if (c.kind === 'eq') return ITEMS[s.key]?.slot === EQ_SLOTS[slot];
  return true;
}
/** B04: a bag emptied by a legal physical withdrawal disappears (no ghost). A bag with pending legacy recovery jobs is kept. */
/** B05-R freight: one paid parcel = a ground bag holding exactly one real stack (UID) of the purchased good, placed beside the trader. */
function spawnParcel(r: RunState, x: number, y: number, now: number, item: string, purchaseId: string): Entity {
  const bag = mkContainer(r, 'bag', 1); bag.slots[0] = mkStack(r, item, 1);
  const e: Entity = { id: uid(r, 'b'), kind: 'bag', x: x + 14, y: y + 14, c: bag.id, label: `Parcel · ${ITEMS[item].name}`, born: now, parcel: { purchaseId, item } };
  if (r.veyraFloor) (e as any).floor = r.veyraFloor;
  r.entities[e.id] = e; return e;
}
function pruneEmptyBag(r: RunState, cid: string) {
  const bag = Object.values(r.entities).find(e => e.kind === 'bag' && e.c === cid);
  if (!bag || bag.legacyJobs?.queue.length || C(r, cid).slots.some(Boolean)) return;
  delete r.entities[bag.id]; delete r.custody[cid]; markDirty();
}
function canAccess(r: RunState, cid: string) {
  if (cid === 'inv' || cid === 'eq') return true;
  for (const e of Object.values(r.entities)) if (onActiveFloor(r, e) && (e.kind!=='airdrop'||e.airdrop?.phase==='open'||e.airdrop?.phase==='partial') && (e.c === cid || e.station?.fuelC === cid || e.station?.outC === cid) && (owned(e) || e.kind==='recycler')) return dist(r.player.x, r.player.y, e.x, e.y) <= 2.8 * TILE && (e.kind==='recycler'||e.kind==='airdrop'?clearInteraction(r,e):clearWallLine(r,r.player,e));
  return false;
}
export function homeComplete(r: RunState) {
  return Object.values(r.entities).some(e => e.kind === 'struct' && e.type === 'bed_straw' && isSheltered(r, e.x, e.y));
}

function useItem(gs: GameState, r: RunState, it: Intent, now: number, ok: (k: string, d: string, m?: string) => Result): Result {
  const cid = it.c ?? 'inv'; const c = C(r, cid); if (!c || !canAccess(r, cid) || !validSlot(c, it.slot)) return fail('Invalid or out of reach container.');
  const s = c.slots[it.slot]; if (!s) return fail('Empty.');
  if (s.production) return fail('Reserved output belongs to its worker.');
  const d = ITEMS[s.key]; const p = r.player;
  if (d.cat === 'bp') {
    const rec = s.meta!;
    const rc = RECIPES[rec];
    if (!rc) {
      // PA1 R1: the paper survives as a physical item; only the formula is retired.
      // Reading it must not teach an unknown recipe and must not silently delete the sheet.
      const legacy = recipeForJob(rec, undefined);
      return fail(legacy ? (rec === 'fuel_can' ? 'That formula was retired by the Fuel Canister correction — canisters come from refining real oil.' : 'That formula was retired with the final item set; the paper no longer teaches anything.') : 'Invalid blueprint.');
    }
    if (isRecipeKnown(r.knowledge.recipes, rec)) return fail('You already know this recipe.');
    const gate = familyOfRecipe(rec);
    if (gate && RESEARCH_FAMILIES[gate]?.enforce && !researchFamilyUnlocked(r, gate)) return fail(`Requires the ${gate} study.`);
    r.knowledge.recipes.push(rec); c.slots[it.slot] = null; return ok('learn.blueprint', rec, `Learned: ${ITEMS[rc.out].name}`);
  }
  if (d.slot) { const idx = EQ_SLOTS.indexOf(d.slot); const eq = C(r, 'eq'); if (c === eq) return fail('Already equipped.'); const prev = eq.slots[idx]; if (prev && !accepts(c, it.slot, prev)) return fail('Move the old equipment to inventory first.'); eq.slots[idx] = s; c.slots[it.slot] = prev; return ok('equip', s.key); }
  if (d.food) {
    if (d.waterContainer) { if ((s.charge ?? 0) <= 0) return fail('Flask is empty.'); s.charge!--; p.thirst = Math.min(100, p.thirst + (d.food.thirst ?? 0)); return ok('drink.flask', `${s.uid}:${s.charge}`); }
    const f = d.food; p.hunger = clamp(p.hunger + (f.hunger || 0), 0, 100); p.thirst = clamp(p.thirst + (f.thirst || 0), 0, 100); p.hp = clamp(p.hp + (f.hp || 0), 1, BAL.player.maxHp); p.warmth = clamp(p.warmth + (f.warmth || 0), 0, 100); p.rad = clamp(p.rad + (f.rad || 0), 0, 100);
    s.qty--; if (s.qty <= 0) c.slots[it.slot] = null; return ok('consume', s.key);
  }
  if (d.place === 'cart') return fail('Use build mode or click the ground to place the cart.');
  return fail('Select it on the quickbar to use.');
}

function stationNear(r: RunState, kind: string, eid?: string) {
  if (eid) { const e = r.entities[eid]; if (e?.kind === 'struct' && e.station && owned(e) && STRUCTS[e.type!]?.station === kind && near(r, e, 3)) return e; return null; }
  return Object.values(r.entities).find(e => e.kind === 'struct' && owned(e) && STRUCTS[e.type!].station === kind && near(r, e, 3)) || null;
}
/**
 * PA1 R1: a retired formula is NOT an unknown one. An old save legitimately learned it, so new work
 * must be refused by name with what still applies — never "Unknown recipe", never "Missing materials".
 */
export function retiredRecipeReason(id: unknown): string | null {
  if (typeof id !== 'string' || !RETIRED_RECIPES.includes(id)) return null;
  if (Object.prototype.hasOwnProperty.call(RECIPES, id)) return null;   // re-approved: not retired anymore
  const legacy = latestLegacyDefinition(id);
  const name = legacy ? ITEMS[legacy.out]?.name ?? legacy.out : id;
  return `Retired by the Approved Ledger (rev ${RECIPE_REVISION}): no new ${name} work can start — ${id} was withdrawn by the recovered paper · work already paid for under the old rule still finishes`;
}

function craft(gs: GameState, r: RunState, it: Intent, now: number, ok: (k: string, d: string, m?: string) => Result): Result {
  if (typeof it.recipe !== 'string') return fail('Unknown recipe.');
  if (!Object.prototype.hasOwnProperty.call(RECIPES, it.recipe)) return fail(retiredRecipeReason(it.recipe) ?? 'Unknown recipe.');
  const rc = RECIPES[it.recipe];
  if (!isRecipeKnown(r.knowledge.recipes, it.recipe)) return fail('You have not learned this recipe.');
  const ins = rc.ins.filter(([, q]) => q > 0);
  const activeAction = r.player.action; const activeInput = activeAction?.slot !== undefined && activeAction.slot >= 0 ? C(r, 'inv').slots[activeAction.slot] : null;
  if (activeInput && ins.some(([key]) => key === activeInput.key)) return fail('Finish using that item before crafting.');
  if (!hasAll(r, 'inv', ins)) return fail('Missing: ' + ins.filter(([k, q]) => countItem(r, 'inv', k) < q).map(([k, q]) => `${ITEMS[k].name} ${countItem(r, 'inv', k)}/${q}`).join(', '));
  if (!rc.station) {
    if (spaceFor(r, 'inv', rc.out) < rc.qty && !ins.some(([k, q]) => countItem(r, 'inv', k) === q)) return fail('Inventory full.');
    for (const [k, q] of ins) removeItem(r, 'inv', k, q);
    giveOrDrop(r, rc.out, rc.qty, now); r.player.skills.craft += 1;
    return ok('craft.hand', it.recipe, `Crafted ${ITEMS[rc.out].name}`);
  }
  const st = stationNear(r, rc.station, it.eid); if (!st) return fail(`Requires a ${STRUCTS[rc.station].name} within reach.`);
  if (it.recipe === 'recover_drive' && !clearInteraction(r, st)) return fail('A wall blocks access to the workbench.');
  if ((st.station!.level ?? 1) < requiredStationLevel(rc)) return fail(`Requires workbench level ${rc.stationLevel}.`);
  if (rc.station === 'oil_pump' && !authorizedOilSource(r, st.tx!, st.ty!)) { const a = oilAvailability(r, st.tx!, st.ty!); return fail(a === 'NO_SITE_IN_WORLD' ? OIL_TEXT.noSiteWorld : a === 'SITE_DRY' ? OIL_TEXT.dry : OIL_TEXT.notOnSite); }
  if (st.station!.queue.length >= 6) return fail('Station queue is full.');
  // Multi-output bundles are preflighted at queue time too, so no paid inputs are reserved for a batch that cannot land.
  if (rc.outs && !recoveryFits(C(r, st.station!.outC), rc.outs)) return fail('Refinery output cannot hold the whole batch; collect items first.');
  const queued = queuePaidRecipe(r, st, 'inv', it.recipe);
  if (!queued.ok) return fail(queued.reason!);
  return ok('job.queue', `${it.recipe}@${st.id}`, `${recipeOutputs(rc).map(([k, q]) => `${q} ${ITEMS[k].name}`).join(' + ')} queued at ${STRUCTS[st.type!].name}.`);
}

/** Shared paid station admission. Caller supplies knowledge, permission and physical actor
 * access; this authority owns recipe revision, input custody, level/queue/output constraints. */
export function productionFits(r: RunState, cid: string, outputs: [string,number][]): boolean {
  return outputs.reduce((n,[key,qty])=>n+Math.ceil(Math.ceil(qty*liveItemPer(key))/ITEMS[liveItemId(key)].max),0)<=C(r,cid).slots.filter(s=>!s).length;
}
export function queuePaidRecipe(r: RunState, e: Entity, cid: string, recipe: string, workerId?: string, now=r.clock.lastSimAt): { ok: boolean; reason?: string; jobId?: string } {
  const rc = RECIPES[recipe], st = e.station;
  if (!rc?.station || !st || STRUCTS[e.type!]?.station !== rc.station) return { ok: false, reason: 'wrong physical station' };
  if ((st.level ?? 1) < requiredStationLevel(rc) || st.queue.length >= 6) return { ok: false, reason: 'station level or queue blocked' };
  const ins = rc.ins.filter(([,q]) => q > 0);
  if (!hasAll(r, cid, ins)) return { ok: false, reason: 'missing recipe inputs' };
  if (workerId ? !productionFits(r,st.outC,recipeOutputs(rc)) : rc.outs && !recoveryFits(C(r, st.outC), rc.outs)) return { ok: false, reason: 'output full' };
  if(ins.some(([key,q])=>C(r,cid).slots.reduce((n,s)=>n+(s?.key===key&&!s.production?s.qty:0),0)<q))return {ok:false,reason:'inputs owned by another production order'};
  const before=C(r,cid).slots.filter((s):s is Stack=>!!s).map(s=>({uid:s.uid,key:s.key,qty:s.qty,containerId:cid}));
  const reserved = reserveInputs(r, ins, cid,true), jobId = uid(r, 'j');
  const inputs=before.flatMap(s=>{const qty=s.qty-(C(r,cid).slots.find(v=>v?.uid===s.uid)?.qty??0);return qty>0?[{...s,qty}]:[];});
  if(workerId)receipt(r,now,'human.production.pay',JSON.stringify({workerId,jobId,recipe,stationId:e.id,inputs,totalMs:rc.secs*1000}));
  st.queue.push({ id: jobId, recipe, left: rc.secs * 1000, total: rc.secs * 1000, reserved, rv: RECIPE_REVISION, ...(workerId ? { workerId, inputProvenance:inputs } : {}) });
  return { ok: true, jobId };
}

function research(gs: GameState, r: RunState, it: Intent, now: number, ok: (k: string, d: string, m?: string) => Result): Result {
  const st = stationNear(r, 'research', it.eid); if (!st) return fail('Requires a Research Table within reach.');
  if (st.station!.queue.length >= 3) return fail('Research queue is full.');
  const known = new Set(r.knowledge.recipes); const pending = new Set(st.station!.queue.map(j => j.recipe.split(':')[1]));
  // PA1 WP3: a family-gated formula is not discoverable by tinkering. The paid family study is
  // its only authority, so random/directed research cannot hand it out and make the price a lie.
  // A family gate that is not enforced must not hide anything from the tinker pool.
  const gated = (k: string) => { const f = familyOfRecipe(k); return !!f && RESEARCH_FAMILIES[f]?.enforce === true && !researchFamilyUnlocked(r, f); };
  const unknown = Object.keys(RECIPES).filter(k => !known.has(k) && !pending.has(k) && !gated(k));
  const B = BAL.research;
  if (it.mode === 'random') {
    if (!unknown.length) return fail('Nothing left to discover.');
    if (countItem(r, 'inv', 'spares') < B.randomSparesCost) return fail(`Needs ${B.randomSparesCost} Parts.`);
    const pool = unknown.filter(k => !k.startsWith('core_')); const pick = (pool.length ? pool : unknown)[Math.floor(rngNext(r) * (pool.length || unknown.length))];
    const reserved = reserveInputs(r, [['spares', B.randomSparesCost]]); st.station!.queue.push({ id: uid(r, 'j'), recipe: 'R:' + pick, left: B.randomSeconds * 1000, total: B.randomSeconds * 1000, reserved, rv: RECIPE_REVISION });
    return ok('research.random', pick, 'Tinkering with Parts… a blueprint will appear in the table output.');
  }
  if (it.mode === 'directed') {
    const k = it.recipe;
    const gate = familyOfRecipe(k);
    if (gate && RESEARCH_FAMILIES[gate]?.enforce && !researchFamilyUnlocked(r, gate)) return fail(`${ITEMS[RECIPES[k]?.out]?.name ?? k} is a ${gate} study — buy the family unlock first.`);
    const retiredReason = retiredRecipeReason(k);
    if (retiredReason) return fail(retiredReason);
    if (!unknown.includes(k)) return fail('Already known or in progress.');
    if (!permitsDirectedResearch(RECIPES[k])) return fail('Too advanced to reverse-engineer from Parts — study a Core or find a blueprint.');
    if (countItem(r, 'inv', 'spares') < B.directedSparesCost) return fail(`Needs ${B.directedSparesCost} Parts.`);
    const reserved = reserveInputs(r, [['spares', B.directedSparesCost]]); st.station!.queue.push({ id: uid(r, 'j'), recipe: 'R:' + k, left: B.directedSeconds * 1000, total: B.directedSeconds * 1000, reserved, rv: RECIPE_REVISION });
    return ok('research.directed', k);
  }
  if (it.mode === 'specimen') {
    const inv = C(r, 'inv'); if (!validSlot(inv, it.slot)) return fail('Pick a specimen.'); const s = inv.slots[it.slot]; if (!s) return fail('Pick a specimen.');
    if ((ITEMS[s.key].studyRecipe && it.uid !== s.uid) || (it.uid !== undefined && it.uid !== s.uid)) return fail('That item is no longer in this slot.');
    if (r.player.action && r.player.action.slot === it.slot) return fail('Finish your current action first.');
    const target = ITEMS[s.key].specimen || CORE_STUDY[s.key] || ITEMS[s.key].studyRecipe; if (!target) return fail('Nothing to learn from that.');
    if (known.has(target) || pending.has(target)) return fail('You already know what it can teach.');
    const reserved = s.qty > 1 ? [portion(r, s, 1)] : [s];
    if (s.qty > 1) s.qty--; else inv.slots[it.slot] = null;
    st.station!.queue.push({ id: uid(r, 'j'), recipe: 'R:' + target, left: B.specimenSeconds * 1000, total: B.specimenSeconds * 1000, reserved, rv: RECIPE_REVISION });
    return ok('research.specimen', `${s.key}->${target}`, 'Specimen dissected. Notes forming…');
  }
  return fail('Unknown research mode.');
}

// ---------------- station work (C06) — shared by online tick and offline settle ----------------
/** Workshop state transitions (B03-B): one receipt per real change; first observation is silent. */
function stationState(r: RunState, e: Entity, code: string, at: number) {
  const st = e.station!; if (st.stateCode === code) return;
  const prev = st.stateCode; st.stateCode = code;
  if (prev !== undefined) receipt(r, at, 'station.state', `${e.id}:${prev}>${code}`);
}
export function stepStations(gs: GameState, dtMs: number, now: number, report?: string[], powered:ReadonlySet<string>=new Set()) {return timedWorldWork('stepStations',()=>{
  const r = gs.run!;
  const note = (message: string) => { if (report && !report.includes(message)) report.push(message); };
  for (const e of [...Object.values(r.entities), ...Object.values(r.veyraOffscreenEntities || {})]) {
    if (!r.entities[e.id] && e.type === 'oil_pump') continue;
    const st = e.station; if (!st) continue; const kind = e.kind==='recycler'?'recycler':STRUCTS[e.type!].station!;
    const needsFuel = kind === 'campfire' || kind === 'furnace' || kind === 'refinery' || kind === 'oil_pump';
    let t = dtMs, blocked = false;
    while (t > 0 || (!blocked && !!st.queue[0] && st.queue[0].left <= 0)) {
      const job = blocked ? undefined : st.queue[0];
      // A finished job is committed at its event time without requiring extra work or fuel.
      if (job && job.left <= 0) {
        const at = now - t;
        if (job.recipe==='X:drive'||job.recipe==='X:recover-v1'||job.recipe==='X:recover-v2'||job.recipe==='X:recover-v3'||job.recipe==='X:recover-v4'||COMPONENT_RECIPES.includes(job.recipe)) {
          // Outputs are fixed by the job's stored recipe version (v1 jobs never change when v2 is added).
          const plan=job.reserved?.length===1?recoveryPlanFor(job.reserved[0],job.recipe):null;
          if(e.kind!=='recycler'||!plan||plan.recipe!==job.recipe||!(job.workerId ? productionFits(r,st.outC,plan.outputs) : recoveryFits(C(r,st.outC),plan.outputs))){blocked=true;note('Recycler: output full or invalid reservation.');stationState(r,e,'output_full',at);continue;}
          // Capacity was checked for the whole set before any output is committed.
          for(const [key,qty] of plan.outputs)addItem(r,st.outC,key,qty,job.workerId?{production:{jobId:job.id,workerId:job.workerId,recipe:job.recipe,stationId:e.id,inputs:job.inputProvenance}}:undefined);
          if(job.recipe!=='X:drive')receipt(r,at,'recycle.finish',`${job.reserved![0].uid}:${job.reserved![0].key}:${plan.outputs.map(([key,qty])=>`${key}x${qty}`).join(',')}`);
          note(`Recycler finished: ${plan.outputs.map(([key,qty])=>`${qty} ${ITEMS[key].name}`).join(', ')} in output.`);
        } else if (job.recipe === 'pump_crude') {
          // B05-R: a pump cycle is committed only if its own source still has stock and the output has room. Stock and output change together.
          const src = e.kind==='struct' && e.type==='oil_pump' && e.tx!==undefined && e.ty!==undefined ? authorizedOilSource(r, e.tx, e.ty) : null;
          if (!src) { blocked = true; note('Oil pump: the source is empty or not authorized.'); stationState(r,e,'source_empty',at); continue; }
          if (spaceFor(r, st.outC, 'crude_petroleum') < 1) { blocked = true; note('Oil pump: output full.'); stationState(r,e,'output_full',at); continue; }
          src.stock -= 1; addItem(r, st.outC, 'crude_petroleum', 1);
          receipt(r, at, 'pump.extract', `${oilSourceKey(src.tx, src.ty)}:crude_petroleum x1 stock=${src.stock}`);
          note('Oil pump: 1 Crude Petroleum in output.');
        } else if (job.recipe.startsWith('F:')) {
          // PA1 WP3: a family study pays once and grants the family's recipes in the same commit.
          const fam = job.recipe.slice(2);
          if (!RESEARCH_FAMILIES[fam]) { blocked = true; note('Research table: this study is no longer defined.'); stationState(r,e,'blocked',at); continue; }
          if (researchFamilyUnlocked(r, fam)) {
            // Already bought (e.g. two studies queued, or a save crossed a migration): return the paid materials, never re-sell them.
            if (job.reserved) returnReservations(r, job.reserved, e.x, e.y, at);
            receipt(r, at, 'research.family.duplicate', fam);
            note('Research table: that study was already complete — materials returned.');
            const worker = job.workerId ? r.humanWorld?.people[job.workerId] : undefined;
        if (worker?.intent?.work?.machineJobId === job.id) worker.intent.work.readyAt = at;
        if(job.workerId)receipt(r,at,'human.production.finish',JSON.stringify({workerId:job.workerId,jobId:job.id,recipe:job.recipe,stationId:e.id,totalMs:job.total,outputs:C(r,st.outC).slots.filter(s=>s?.production?.jobId===job.id).map(s=>({uid:s!.uid,key:s!.key,qty:s!.qty}))}));
        receipt(r, at, 'job.done', `${e.id}:${job.recipe}`); st.queue.shift(); continue;
          }
          completeFamilyStudy(r, fam, at, e.id);
          note(`Research table: ${fam} study complete. ${recipesOfFamily(fam).length} formula${recipesOfFamily(fam).length === 1 ? '' : 's'} available to craft.`);
          const worker = job.workerId ? r.humanWorld?.people[job.workerId] : undefined;
        if (worker?.intent?.work?.machineJobId === job.id) worker.intent.work.readyAt = at;
        if(job.workerId)receipt(r,at,'human.production.finish',JSON.stringify({workerId:job.workerId,jobId:job.id,recipe:job.recipe,stationId:e.id,totalMs:job.total,outputs:C(r,st.outC).slots.filter(s=>s?.production?.jobId===job.id).map(s=>({uid:s!.uid,key:s!.key,qty:s!.qty}))}));
        receipt(r, at, 'job.done', `${e.id}:${job.recipe}`); st.queue.shift(); continue;
        } else if (job.recipe.startsWith('R:')) {
          const k = job.recipe.slice(2);
          // PA1 R1: a retired formula still resolves through the migration ledger, so an
          // old research queue completes and pays out its blueprint instead of bricking the save.
          const legacy = recipeForJob(k, job.rv);
          if (!legacy) { blocked = true; note('Research table: this formula is no longer in the catalog.'); stationState(r,e,'blocked',at); continue; }
          if (addItem(r, st.outC, 'blueprint', 1, { meta: k }) > 0) { blocked = true; note('Research table: output slots full.'); stationState(r,e,'output_full',at); continue; }
          note(`Research table: blueprint for ${ITEMS[legacy.out].name} is ready.`); award(gs, 'first_research', at);
        } else {
          const rc = recipeForJob(job.recipe, job.rv);
          if (!rc) { blocked = true; note(`${STRUCTS[e.type!].name}: this job's formula is no longer in the catalog.`); stationState(r,e,'blocked',at); continue; }
          const outs = recipeOutputs(rc);
          // Single-output recipes keep their original capacity rule. Multi-output bundles are
          // preflighted as a whole: either every co-product is committed or none is.
          if (job.workerId ? !productionFits(r,st.outC,outs) : rc.outs ? !recoveryFits(C(r, st.outC), outs) : spaceFor(r, st.outC, rc.out) < rc.qty) { blocked = true; note(`${STRUCTS[e.type!].name}: output slots full.`); stationState(r,e,'output_full',at); continue; }
          for (const [key, qty] of outs) addItem(r, st.outC, key, qty,job.workerId?{production:{jobId:job.id,workerId:job.workerId,recipe:job.recipe,stationId:e.id,inputs:job.inputProvenance}}:ITEMS[key]?.creatorCore?{made:true}:undefined);
          if (outs.some(([key]) => key === 'iron_ingot')) award(gs, 'first_ingot', at);
          note(`${STRUCTS[e.type!].name} finished ${outs.map(([key, qty]) => `${qty} ${ITEMS[key].name}`).join(', ')}.`);
        }
        const worker = job.workerId ? r.humanWorld?.people[job.workerId] : undefined;
        if (worker?.intent?.work?.machineJobId === job.id) worker.intent.work.readyAt = at;
        if(job.workerId)receipt(r,at,'human.production.finish',JSON.stringify({workerId:job.workerId,jobId:job.id,recipe:job.recipe,stationId:e.id,totalMs:job.total,outputs:C(r,st.outC).slots.filter(s=>s?.production?.jobId===job.id).map(s=>({uid:s!.uid,key:s!.key,qty:s!.qty}))}));
        receipt(r, at, 'job.done', `${e.id}:${job.recipe}`); st.queue.shift(); continue;
      }
      if (blocked && kind !== 'campfire') break;
      if (!job && kind !== 'campfire') stationState(r,e,'idle',now-t);
      if (needsFuel) {
        const burning = kind === 'campfire' || !!job;
        if (!burning) break;
        if (st.burn <= 0) {
          // B05-R free-energy guard (policy: stationBurnable): a station never burns Fuel Canisters. Canisters are the refinery/furnace product, worth 60 s of
          // burn per 12–26 s cycle; burning them lets a station pay for its own output (a self-feeding loop). Generators and motorbikes still use them.
          const fc = C(r, st.fuelC); const fi = fc.slots.findIndex(s => s && stationBurnable(s.key));
          if (fi < 0) { if (job) { const key = job.recipe.startsWith('R:') ? job.recipe.slice(2) : job.recipe; const paused = recipeForJob(key, job.rv); note(`${STRUCTS[e.type!].name}: fuel ran out — ${paused ? ITEMS[paused.out].name : 'the queued job'} paused.`); stationState(r,e,'fuel_out',now-t); } break; }
          const s = fc.slots[fi]!; if(job?.workerId)receipt(r,now-t,'human.production.fuel',JSON.stringify({workerId:job.workerId,jobId:job.id,stationId:e.id,containerId:fc.id,uid:s.uid,key:s.key,qty:1,burnMs:ITEMS[s.key].fuel!*1000})); st.burn += ITEMS[s.key].fuel! * 1000; s.qty--; if (s.qty <= 0) fc.slots[fi] = null;
        }
      }
      if (job && kind !== 'campfire') stationState(r,e,'running',now-t);
      const fuelRate = kind === 'furnace' && st.upgrade === 'kiln_lining' ? BAL.fuel.linedFurnaceFuelMultiplier : 1;
      const speed=kind==='workbench' && powered.has(e.id) ? BAL.industrialPower.workSpeedMultiplier : e.type==='large_furnace' ? LARGE_FURNACE.speed : 1;
      let step = needsFuel ? Math.min(t, st.burn / fuelRate) : t; if (job) step = Math.min(step, job.left / speed);
      if (needsFuel) st.burn = Math.max(0, st.burn - step * fuelRate);
      t -= step;
      if (job) job.left = Math.max(0, job.left - step * speed);
    }
  }
});}
function entityIdSortKey(id: string): number {
  const m = /^[a-z]+([0-9a-z]+)$/i.exec(id);
  const n = m ? Number.parseInt(m[1], 36) : NaN;
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}

/** Deterministic deduplicated view across onscreen `r.entities` and Veyra `r.veyraOffscreenEntities`
 *  so straddled or offscreen structures execute in the exact same order without duplicate processing. */
/** Explicit synchronous READ phase. The caller must end this scope before an
 * entity/identity/archive mutation. Ordinary queries retain conservative direct-
 * mutation detection; no global markDirty convention is assumed. */
const scopedEntityViews=new WeakMap<RunState,Entity[]>();
export function withRunEntityRead<T>(r:RunState,read:()=>T):T {
  if(scopedEntityViews.has(r))return read();
  scopedEntityViews.set(r,allRunEntities(r));
  try{return read();}finally{scopedEntityViews.delete(r);protectedReadAnchors.delete(r);}
}
const entityViews = new WeakMap<RunState,{live:Entity[];off:Entity[];ids:string[];sorted:Entity[]}>();
export function allRunEntities(r: RunState): Entity[] {
  const scoped=scopedEntityViews.get(r);if(scoped)return scoped.slice();
  countWorldWork('entityScans');
  const live=Object.values(r.entities),off=Object.values(r.veyraOffscreenEntities??{});
  if(!off.length)return live;
  const previous=entityViews.get(r);
  // Verify membership, object identity AND ID on every query. No markDirty convention is
  // needed: direct fixture/world/archive edits invalidate this derived sort immediately.
  if(previous&&live.length===previous.live.length&&off.length===previous.off.length&&
    live.every((e,i)=>e===previous.live[i]&&e.id===previous.ids[i])&&
    off.every((e,i)=>e===previous.off[i]&&e.id===previous.ids[live.length+i]))return previous.sorted.slice();
  const seen = new Set<string>(),out:Entity[]=[];
  for(const e of [...live,...off])if(e&&!seen.has(e.id)){seen.add(e.id);out.push(e);}
  const keys = new Map(out.map(e => [e.id, entityIdSortKey(e.id)]));
  out.sort((a, b) => keys.get(a.id)! - keys.get(b.id)! || a.id.localeCompare(b.id));
  entityViews.set(r,{live,off,ids:[...live,...off].map(e=>e.id),sorted:out});
  return out.slice();
}

export function findRunEntity(r: RunState, id: string | undefined): Entity | undefined {
  if (!id) return undefined;
  return r.entities[id] ?? r.veyraOffscreenEntities?.[id];
}

function entityGlobalCoords(r: RunState, e: Entity): { gx: number; gy: number; gtx: number; gty: number; floor: number; onscreen: boolean } {
  const floor = (e as any).floor ?? 0;
  const onscreen = r.entities[e.id] === e;
  if (!r.layoutId || !isVeyra05Layout(r.layoutId)) {
    const gtx = e.tx ?? Math.floor(e.x / TILE), gty = e.ty ?? Math.floor(e.y / TILE);
    return { gx: e.x, gy: e.y, gtx, gty, floor, onscreen: true };
  }
  if (onscreen) {
    const [ox, oy] = windowOrigin(r);
    const ltx = e.tx ?? Math.floor(e.x / TILE), lty = e.ty ?? Math.floor(e.y / TILE);
    return { gx: ox * TILE + e.x, gy: oy * TILE + e.y, gtx: ox + ltx, gty: oy + lty, floor, onscreen: true };
  }
  const gtx = e.tx ?? Math.floor(e.x / TILE), gty = e.ty ?? Math.floor(e.y / TILE);
  return { gx: e.x, gy: e.y, gtx, gty, floor, onscreen: false };
}

function isEntityRoofed(r: RunState, e: Entity, entities?: Entity[]): boolean {
  if (!r.layoutId || !isVeyra05Layout(r.layoutId)) return isRoofed(r, e);
  const off = r.veyraOffscreenEntities;
  if ((!off || !Object.keys(off).length) && r.entities[e.id] === e && ((e as any).floor ?? 0) === activeFloor(r)) {
    return isRoofed(r, e);
  }
  const p = entityGlobalCoords(r, e);
  const list = entities ?? allRunEntities(r);
  for (const o of list) {
    if (o.kind !== 'struct' || !STRUCTS[o.type!]?.shelter) continue;
    const op = entityGlobalCoords(r, o);
    if (op.floor === p.floor && op.gtx === p.gtx && op.gty === p.gty) return true;
  }
  return false;
}

function resolveGardenMapCell(r: RunState, e: Entity): {
  cacheKey: string;
  biome: string;
  mapTemperature: number;
  mapMoisture: number;
  slope: number;
  baseTile: number;
  effTileVal: number;
} {
  const fl = (e as any).floor ?? 0;
  const onscreen = r.entities[e.id] === e;
  if (!r.layoutId || !isVeyra05Layout(r.layoutId)) {
    const w = getWorld(), m = w.economyMap;
    const x = clamp(e.tx ?? Math.floor(e.x / TILE), 0, WW - 1), y = clamp(e.ty ?? Math.floor(e.y / TILE), 0, WH - 1), i = y * WW + x;
    return {
      cacheKey: `${m.id}#${m.revision}|${i}`,
      biome: m.biome[i],
      mapTemperature: m.temperature[i],
      mapMoisture: m.moisture[i],
      slope: m.slope[i],
      baseTile: w.tiles[i],
      effTileVal: effTile(r, x, y),
    };
  }
  const [ox, oy] = windowOrigin(r);
  const gtx = onscreen ? ox + (e.tx ?? Math.floor(e.x / TILE)) : (e.tx ?? Math.floor(e.x / TILE));
  const gty = onscreen ? oy + (e.ty ?? Math.floor(e.y / TILE)) : (e.ty ?? Math.floor(e.y / TILE));
  const lx = gtx - ox, ly = gty - oy;
  if (lx >= 0 && lx < WW && ly >= 0 && ly < WH && fl === activeFloor(r)) {
    if (r.layoutId === getActiveLayout()) {
      const w = getWorld(), m = w.economyMap, i = ly * WW + lx;
      return {
        cacheKey: `veyra-g|${gty * FRAME_W + gtx}`,
        biome: m.biome[i],
        mapTemperature: m.temperature[i],
        mapMoisture: m.moisture[i],
        slope: m.slope[i],
        baseTile: w.tiles[i],
        effTileVal: effTile(r, lx, ly),
      };
    }
    const ww = getWindowWorld(r.layoutId);
    const m = ww.world.economyMap, i = ly * WW + lx;
    const layer = fl === 0 ? ww.floors.ground : (ww.floors.layers.get(fl as -1 | 0 | 1 | 2) ?? ww.floors.ground);
    const baseTile = layer.tiles[i];
    const tm = r.terrain[i];
    const effTileVal = tm && (!tm.until || tm.until > r.clock.simMs) ? tm.t : baseTile;
    return {
      cacheKey: `veyra-g|${gty * FRAME_W + gtx}`,
      biome: m.biome[i],
      mapTemperature: m.temperature[i],
      mapMoisture: m.moisture[i],
      slope: m.slope[i],
      baseTile,
      effTileVal,
    };
  }
  const rules=sourceRulesOf(r.sourceMap);
  // Exact same canonical climate/floor arrays as the onscreen compiler. Never
  // churn the 16-view render cache once per archived farm per movement slice.
  const c=globalBaseGeometry(gtx,gty,fl,rules)??globalBaseGeometry(gtx,gty,0,rules);
  if(!c)throw new Error('No walkable terrain for archived garden');
  const gi=globalIndex(gtx,gty),tm=fl===0?r.veyraGlobalTerrain?.[gi]:undefined;
  return {cacheKey:`veyra-g|${gi}`,biome:c.biome,mapTemperature:c.temperature,mapMoisture:c.moisture,slope:c.slope,baseTile:c.tile,
    effTileVal:tm&&(!tm.until||tm.until>r.clock.simMs)?tm.t:c.tile};
}

export function buildEntityBlockMap(r: RunState, entities: Entity[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const o of entities) {
    let c = 0;
    if (o.kind === 'struct') {
      const sd = STRUCTS[o.type!];
      if (sd?.block && !(o.type!.startsWith('door') && o.open)) c = 3;
    } else if (o.kind === 'door') {
      c = o.open ? -1 : 3;
    } else if (o.kind === 'airdrop' && (o.airdrop?.phase === 'locked' || o.airdrop?.phase === 'open' || o.airdrop?.phase === 'partial')) {
      c = 3;
    } else if (o.kind === 'loot' || o.kind === 'cash' || o.kind === 'vendor' || o.kind === 'gen' || o.kind === 'evac' || o.kind === 'recycler') {
      c = 3;
    }
    if (c !== 0) {
      const op = entityGlobalCoords(r, o);
      const key = `${op.floor}:${op.gtx},${op.gty}`;
      const prev = map.get(key) ?? 0;
      if (c === 3 || prev === 0) map.set(key, c);
    }
  }
  return map;
}

/** Same potable map mask as the ordinary player drink action, with physical ice veto. */
export function globalFreshWater(r:RunState,gx:number,gy:number,floor:number):boolean {
  if(floor!==0)return false;
  const [ox,oy]=windowOrigin(r),lx=gx-ox,ly=gy-oy;
  if(lx>=0&&ly>=0&&lx<WW&&ly<WH && activeFloor(r)===0 && r.layoutId===getActiveLayout())return !!getWorld().fresh[ly*WW+lx]&&effTile(r,lx,ly)!==T.ICE;
  if(gx<0||gy<0||gx>=FRAME_W||gy>=FRAME_H)return false;
  const delta=r.veyraGlobalTerrain?.[globalIndex(gx,gy)];
  return globalBaseFreshMask(gx,gy)&&!(delta&&(!delta.until||delta.until>r.clock.simMs)&&delta.t===T.ICE);
}

export function globalCellTileAndClass(
  r: RunState,
  gtx: number,
  gty: number,
  fl: number,
  entities?: Entity[],
  entityBlockMap?: Map<string, number>,
): { tile: number; cls: number } {
  if (!r.layoutId || !isVeyra05Layout(r.layoutId)) {
    if (gtx < 0 || gty < 0 || gtx >= WW || gty >= WH) return { tile: T.CLIFF, cls: 1 };
    return { tile: effTile(r, gtx, gty), cls: blockGrid(r)[gty * WW + gtx] };
  }
  if (gtx < 0 || gty < 0 || gtx >= FRAME_W || gty >= FRAME_H) return { tile: T.CLIFF, cls: 1 };
  const [ox, oy] = windowOrigin(r);
  const lx = gtx - ox, ly = gty - oy;
  const inCurrentWindow = lx >= 0 && lx < WW && ly >= 0 && ly < WH;
  if (inCurrentWindow && fl === activeFloor(r) && r.layoutId === getActiveLayout()) {
    let cls = blockGrid(r)[ly * WW + lx];
    if (cls !== 3 && (lx === 0 || lx === WW - 1 || ly === 0 || ly === WH - 1) && r.veyraOffscreenEntities) {
      const entCls = entityBlockMap
        ? (entityBlockMap.get(`${fl}:${gtx},${gty}`) ?? 0)
        : (() => {
            for (const o of entities ?? allRunEntities(r)) {
              const op = entityGlobalCoords(r, o);
              if (op.floor !== fl || op.gtx !== gtx || op.gty !== gty) continue;
              if (o.kind === 'struct') { const sd = STRUCTS[o.type!]; if (sd?.block && !(o.type!.startsWith('door') && o.open)) return 3; }
              else if (o.kind === 'door' && !o.open) return 3;
              else if (o.kind === 'airdrop' && (o.airdrop?.phase === 'locked' || o.airdrop?.phase === 'open' || o.airdrop?.phase === 'partial')) return 3;
              else if (o.kind === 'loot' || o.kind === 'cash' || o.kind === 'vendor' || o.kind === 'gen' || o.kind === 'evac' || o.kind === 'recycler') return 3;
            }
            return 0;
          })();
      if (entCls === 3) cls = 3;
    }
    return { tile: effTile(r, lx, ly), cls };
  }
  const rules=sourceRulesOf(r.sourceMap);
  const base=globalBaseGeometry(gtx,gty,fl,rules,inCurrentWindow?r.layoutId:undefined);
  if(!base)return {tile:T.CLIFF,cls:1};
  const cx=gtx-base.originTx,cy=gty-base.originTy,ci=cy*WW+cx;
  const gi = globalIndex(gtx, gty);
  const localFs = inCurrentWindow && fl !== activeFloor(r) ? r.veyraFloorState?.[fl] : undefined;
  const activeRunDirect = inCurrentWindow && fl === activeFloor(r);
  const tm = activeRunDirect
    ? r.terrain[ci]
    : (fl === 0 ? r.veyraGlobalTerrain?.[gi] : undefined);
  const baseTile = base.tile;
  const tile = tm && (!tm.until || tm.until > r.clock.simMs) ? tm.t : baseTile;
  let cls = tileClass(tile);
  const isAuthoredDoor = base.statics.some(s => s.kind === 'door');
  // Same two rules as cellClass, for cells outside the loaded window: on the ground the tile decides, not the mask
  // (see veyraOpenGround), and off the floor of another storey the water below is no way out. A resident who walked
  // into a former kit box while it was on screen must still find the way out once the window has moved on.
  if (cls === 0 && !(tile === T.ICE && [T.DEEP, T.SHALLOW, T.RIVER].includes(baseTile)) && !base.walkable && !globalOpenGround(base, fl) && !isAuthoredDoor) cls = 1;
  if (cls === 4 && fl !== 0 && !base.walkable) cls = 1;
  if (cls === 0) {
    let srcKey = base.source;
    const sst = activeRunDirect
      ? r.sources[ci]
      : (localFs?.sources?.[ci] ?? (fl === 0 ? r.veyraGlobalSources?.[gi] : r.veyraGlobalFloorState?.[fl]?.sources?.[gi]));
    if (srcKey && sst?.burnt) srcKey = 'deadtree';
    if (srcKey) {
      const def = SOURCES[srcKey];
      const stock = sst ? (sst.stock > 0 ? sst.stock : (def.regrow && sst.regrowDoneAt !== undefined && r.clock.lastSimAt >= sst.regrowDoneAt ? def.stock : 0)) : def.stock;
      if (def?.block && (stock > 0 || srcKey === 'wreck')) cls = 2;
    }
  }
  if ((cls === 0 || cls === 4) && base.solidProp) cls = 2;
  if (fl === 0 && activeRunDirect && (r.natureTrees || []).some(t => t.tx === cx && t.ty === cy)) cls = 2;
  for (const st of base.statics) {
    if (st.tx !== cx || st.ty !== cy) continue;
    if (st.kind === 'door') {
      const open = localFs?.doors && `${cx},${cy}` in localFs.doors
        ? localFs.doors[`${cx},${cy}`]
        : (fl === 0 ? r.veyraGlobalDoors?.[gi] : r.veyraGlobalFloorState?.[fl]?.doors?.[gi]);
      if (!open) cls = 3;
      else if (!tm && baseTile === T.PWALL) cls = 0;
    } else if (st.kind === 'loot') {
      if (!r.veyraGlobalDepletedLoot?.[`${fl}:${gi}`]) cls = 3;
    } else if (st.kind === 'cash' || st.kind === 'gen' || st.kind === 'vendor' || st.kind === 'evac') {
      cls = 3;
    }
  }
  const entCls = entityBlockMap
    ? (entityBlockMap.get(`${fl}:${gtx},${gty}`) ?? 0)
    : (() => {
        let best = 0;
        for (const o of entities ?? []) {
          const op = entityGlobalCoords(r, o);
          if (op.floor !== fl || op.gtx !== gtx || op.gty !== gty) continue;
          if (o.kind === 'struct') { const sd = STRUCTS[o.type!]; if (sd?.block && !(o.type!.startsWith('door') && o.open)) return 3; }
          else if (o.kind === 'door') { if (!o.open) return 3; if (best === 0) best = -1; }
          else if (o.kind === 'airdrop' && (o.airdrop?.phase === 'locked' || o.airdrop?.phase === 'open' || o.airdrop?.phase === 'partial')) return 3;
          else if (o.kind === 'loot' || o.kind === 'cash' || o.kind === 'vendor' || o.kind === 'gen' || o.kind === 'evac' || o.kind === 'recycler') return 3;
        }
        return best;
      })();
  if (entCls === 3) cls = 3;
  else if (entCls === -1 && !tm && baseTile === T.PWALL && isAuthoredDoor && cls === 1) cls = 0;
  return { tile, cls };
}

function globalCellBlockClass(r: RunState, gtx: number, gty: number, fl: number, entities: Entity[], entityBlockMap?: Map<string, number>): number {
  return globalCellTileAndClass(r, gtx, gty, fl, entities, entityBlockMap).cls;
}

function clearGlobalPhysicalLine(
  r: RunState,
  a: Entity,
  b: Entity,
  entities?: Entity[],
  entityBlockMap?: Map<string, number>,
): boolean {
  const pa = entityGlobalCoords(r, a), pb = entityGlobalCoords(r, b);
  if (pa.floor !== pb.floor) return false;
  if (!r.layoutId || !isVeyra05Layout(r.layoutId)) return clearSegment(r, a, b);
  if (pa.onscreen && pb.onscreen && pa.floor === activeFloor(r) && r.layoutId === getActiveLayout()) {
    return clearSegment(r, a, b);
  }
  const all = entities ?? allRunEntities(r);
  const blockMap = entityBlockMap ?? buildEntityBlockMap(r, all);
  const sx = Math.floor(pa.gx / TILE), sy = Math.floor(pa.gy / TILE);
  const ex = Math.floor(pb.gx / TILE), ey = Math.floor(pb.gy / TILE);
  let x = sx, y = sy;
  const dx = pb.gx - pa.gx, dy = pb.gy - pa.gy, stepx = Math.sign(dx), stepy = Math.sign(dy);
  const txStep = dx ? TILE / Math.abs(dx) : Infinity, tyStep = dy ? TILE / Math.abs(dy) : Infinity;
  let tx = dx ? ((stepx > 0 ? (x + 1) * TILE : x * TILE) - pa.gx) / dx : Infinity;
  let ty = dy ? ((stepy > 0 ? (y + 1) * TILE : y * TILE) - pa.gy) / dy : Infinity;
  const clear = (cx: number, cy: number) => {
    if ((cx === sx && cy === sy) || (cx === ex && cy === ey)) return true;
    const cls = globalCellBlockClass(r, cx, cy, pa.floor, all, blockMap);
    return cls !== 1 && cls !== 2 && cls !== 3 && cls !== 5;
  };
  while (x !== ex || y !== ey) {
    if (Math.abs(tx - ty) < 1e-10) {
      if (!clear(x + stepx, y) || !clear(x, y + stepy)) return false;
      x += stepx; y += stepy; tx += txStep; ty += tyStep;
    } else if (tx < ty) { x += stepx; tx += txStep; }
    else { y += stepy; ty += tyStep; }
    if (!clear(x, y)) return false;
  }
  return true;
}

function clearTenderSegment(r: RunState, a: Entity, b: Entity, entities: Entity[], entityBlockMap?: Map<string, number>): boolean {
  return clearGlobalPhysicalLine(r, a, b, entities, entityBlockMap);
}

export function stepGardensBarrels(gs: GameState, dtMs: number, wet: boolean, at: number = gs.run!.clock.lastSimAt) {return timedWorldWork('stepGardensBarrels',()=>{
  const r = gs.run!; const G = BAL.garden;
  const entities = allRunEntities(r);
  for (const e of entities) {
    if (!e.garden && e.type !== 'barrel') continue;
    const env = gardenEnvironment(r, e, wet, e.garden?.crop === 'herb' ? 'herb' : 'crop', at);
    // CAL-01: only LIQUID precipitation is caught; snow lands on top of the plot and
    // does not water it. A cold frame (or a roof) keeps its cover either way.
    const rain = wet && !isEntityRoofed(r, e, entities) && !e.garden?.coldFrame && env.catch > 0;
    if (e.garden) {
      const g = e.garden; const growSeconds = isGardenCrop(g.crop) ? GARDEN_CROPS[g.crop].seconds : GARDEN_CROPS.crop.seconds; const rate = isGardenCrop(g.crop) ? env.rate : 1;
      const incoming = rain ? env.catch / 60000 : 0; const use = env.evaporation / (G.waterSecondsPerUnit * 1000);
      let growing = g.crop && g.growth < 1 && rate>0 ? Math.min(dtMs, (1 - g.growth) * growSeconds * 1000 / rate) : 0;
      if (use > incoming) growing = Math.min(growing, g.water / (use - incoming));
      if (growing > 0) { g.growth = Math.min(1, g.growth + growing * rate / (growSeconds * 1000)); if (g.growth >= 1 - 1e-12) g.growth = 1; g.water = Math.min(3, Math.max(0, g.water + (incoming - use) * growing)); }
      g.water = Math.min(3, g.water + incoming * (dtMs - growing));
    }
    if (e.type === 'barrel' && rain) e.water = Math.min(12, (e.water || 0) + dtMs / 20000);
  }
});}
/** Local normalized climate/soil inputs are Map-owned. CAL-01 adds the seasonal
 * DEVIATION to the Map's own temperature/moisture (`climateAt` / `climateFromCell`), never new terrain:
 * a cold frame stays a real paid structure that protects against the seasonal cold
 * and against rain/snow water, and an exposed plot in a cold/dry season really
 * grows slower. Wet weather still cools uncovered plots at slot boundaries. */
export function gardenEnvironment(r:RunState,e:Entity,wet:boolean,crop:'crop'|'herb' = e.garden?.crop==='herb'?'herb':'crop', at:number = r.clock.lastSimAt) {
  const cell = resolveGardenMapCell(r, e);
  const biome = cell.biome, mapMoisture = cell.mapMoisture, slope = cell.slope, frame = !!e.garden?.coldFrame;
  const roofed = isEntityRoofed(r, e);
  const local = climateFromCell(
    r,
    { cacheKey: cell.cacheKey, biome, mapTemperature: cell.mapTemperature, mapMoisture, tile: cell.baseTile },
    at,
    wet ? 'rain' : 'clear',
  );
  // The cold frame warms a plot whose local (Map + season) temperature is cold.
  const seasonTemperature=local.temperature;
  const temperature=Math.min(1,Math.max(0,seasonTemperature+(frame&&seasonTemperature<0.4?BAL.garden.coldFrameWarming:0)-(wet&&!frame&&!roofed?BAL.garden.wetCooling:0)));
  const low=crop==='herb'?0.34:0.22,high=crop==='herb'?0.78:0.82;
  const climate=Math.max(0.15,Math.min(1,temperature<low?1-(low-temperature)*4:temperature>high?1-(temperature-high)*3:1));
  const fertility=soilFertility(biome,mapMoisture,slope,frame?BAL.garden.coldFrameSoilBonus:0);
  const scorched=cell.effTileVal===T.BURNT;
  // Per-crop seasonal suitability: the same plot is a better Sunroot or Bitterleaf
  // investment depending on the season (competing outputs, SYS15-C10).
  const seasonal=cropSeasonFactor(local.season,crop);
  return {rate:climate*fertility*seasonal*(scorched?BAL.garden.scorchedSoilMultiplier:1),temperature,moisture:mapMoisture,biome,frame,scorched,covered:frame||roofed,climate:temperature<low?'cold':temperature>high?'hot':'suitable',season:local.season,seasonal,evaporation:local.evaporationMultiplier,catch:local.catchMultiplier,snowing:local.snowing};
}
function isRoofed(r: RunState, e: Entity) { return entsAt(r, e.tx!, e.ty!).some(o => o.kind === 'struct' && STRUCTS[o.type!].shelter); }

// Optional, explicit one-plot production network. All resources remain in
// physical linked structures; no global chest search or login-time grants.
function tenderLinks(r:RunState,e:Entity, entities?: Entity[]) {
  const f=e.farm; if(!f || !owned(e) || (e.hp??0)<=0 || !e.c) return null;
  const off = r.veyraOffscreenEntities;
  const hasOff = !!off && Object.keys(off).length > 0;
  if (!hasOff) {
    const garden=f.gardenId && r.entities[f.gardenId], barrel=f.barrelId && r.entities[f.barrelId], chest=f.chestId && r.entities[f.chestId];
    if(!garden || garden.type!=='garden' || !garden.garden || !barrel || barrel.type!=='barrel' || !chest || !['chest_small','chest_large'].includes(chest.type||'') || !chest.c) return null;
    const all = entities ?? Object.values(r.entities);
    if(all.some(o=>o.id!==e.id && o.farm && (o.farm.gardenId===garden.id || o.farm.barrelId===barrel.id || o.farm.chestId===chest.id)))return null;
    if([garden,barrel,chest].some(o=>o.kind!=='struct'||!owned(o)||(o.hp??0)<=0||((o as any).floor??0)!==((e as any).floor??0)||dist(e.x,e.y,o.x,o.y)>BAL.garden.tenderLinkTiles*TILE||!clearSegment(r,e,o)))return null;
    return {garden,barrel,chest};
  }
  const garden=findRunEntity(r, f.gardenId), barrel=findRunEntity(r, f.barrelId), chest=findRunEntity(r, f.chestId);
  if(!garden || garden.type!=='garden' || !garden.garden || !barrel || barrel.type!=='barrel' || !chest || !['chest_small','chest_large'].includes(chest.type||'') || !chest.c) return null;
  const all = entities ?? allRunEntities(r);
  if(all.some(o=>o.id!==e.id && o.farm && (o.farm.gardenId===garden.id || o.farm.barrelId===barrel.id || o.farm.chestId===chest.id)))return null;
  const pe = entityGlobalCoords(r, e);
  if([garden,barrel,chest].some(o=>{
    if(o.kind!=='struct'||!owned(o)||(o.hp??0)<=0) return true;
    const po = entityGlobalCoords(r, o);
    if(po.floor !== pe.floor) return true;
    if(dist(pe.gx,pe.gy,po.gx,po.gy)>BAL.garden.tenderLinkTiles*TILE) return true;
    if(!clearTenderSegment(r, e, o, all)) return true;
    return false;
  }))return null;
  return {garden,barrel,chest};
}
function tenderEnergyAvailable(r:RunState,e:Entity) { return e.farm!.energy + C(r,e.c!).slots.reduce((v,s)=>v+(s ? (ITEMS[s.key].fuel||0)*1000*s.qty:0),0); }
function tenderSpend(r:RunState,e:Entity,cost:number) {
  const f=e.farm!,c=C(r,e.c!); if(tenderEnergyAvailable(r,e)<cost)return false;
  while(f.energy<cost){const i=c.slots.findIndex(s=>s && ITEMS[s.key].fuel);const s=c.slots[i]!;f.energy+=ITEMS[s.key].fuel!*1000;if(--s.qty===0)c.slots[i]=null;}
  f.energy-=cost;return true;
}
function tenderFits(r:RunState,cid:string,output:[string,number][]) {
  const slots=C(r,cid).slots.map(s=>s?{...s}:null);
  for(const [key,amount] of output){let n=amount;const d=ITEMS[key];for(const s of slots)if(s&&s.key===key&&s.meta===undefined&&s.dur===undefined&&s.charge===undefined){const take=Math.min(n,d.max-s.qty);s.qty+=take;n-=take;}for(let i=0;i<slots.length&&n>0;i++)if(!slots[i]){const take=Math.min(n,d.max);slots[i]={uid:'preview',key,qty:take};n-=take;}if(n>0)return false;}
  return true;
}
/** Coded tender state (B03-B). `paused` = a real condition blocks the next operation. */
export type TenderCode = 'stopped' | 'unlinked' | 'unsupported' | 'structure_decayed' | 'storage_full' | 'fuel_harvest' | 'ready_harvest' | 'seed_missing' | 'barrel_dry' | 'fuel_plant' | 'ready_plant' | 'dry' | 'fuel_pump' | 'growing' | 'slow';
export interface TenderState { code: TenderCode; label: string; paused: boolean }
const TENDER_LABEL: Record<TenderCode, string> = {
  stopped: 'Stopped', unlinked: 'Missing, blocked or out-of-range link', unsupported: 'Unsupported crop', structure_decayed: 'Linked structure decayed or unfunded',
  storage_full: 'Storage full — ripe crop waiting', fuel_harvest: 'Fuel needed to harvest', ready_harvest: 'Ready to harvest',
  seed_missing: 'Planting material needed in linked chest', barrel_dry: 'Barrel needs water', fuel_plant: 'Fuel needed to plant', ready_plant: 'Ready to plant',
  dry: 'Waiting for water (rain may grow crop)', fuel_pump: 'Fuel needed to pump (rain may grow crop)', growing: 'Growing', slow: 'Slow growth — inspect climate and soil',
};
const TENDER_PAUSED = new Set<TenderCode>(['stopped', 'unlinked', 'unsupported', 'structure_decayed', 'storage_full', 'fuel_harvest', 'seed_missing', 'barrel_dry', 'fuel_plant', 'dry', 'fuel_pump']);
export function tenderState(r:RunState,e:Entity):TenderState {
  const code = tenderCode(r, e); return { code, label: TENDER_LABEL[code], paused: TENDER_PAUSED.has(code) };
}
export function tenderStatus(r:RunState,e:Entity):string { return tenderState(r,e).label; }
function tenderCode(r:RunState,e:Entity, entities?: Entity[]):TenderCode {
  const f=e.farm;if(!f)return 'stopped';if(!f.enabled)return 'stopped';const links=tenderLinks(r,e,entities);if(!links)return 'unlinked';
  const {garden,barrel,chest}=links, g=garden.garden!;
  if(g.crop && !GARDEN_CROPS[g.crop as GardenCrop])return 'unsupported';
  // Upkeep-decayed structure: an unfunded linked structure that has already lost HP.
  const plan=planTerritory(r);
  const decayed=[garden,barrel,chest,e].some(o=>o.hp!==undefined&&o.maxHp!==undefined&&o.hp<o.maxHp&&!(plan.assigned.get(o.id)&&plan.forecast.get(plan.assigned.get(o.id)!.id)?.funded));
  if(decayed)return 'structure_decayed';
  if(g.crop&&g.growth>=1){if(!tenderFits(r,chest.c!,GARDEN_CROPS[g.crop as GardenCrop].output))return 'storage_full';if(tenderEnergyAvailable(r,e)<BAL.garden.tenderHarvestEnergySeconds*1000)return 'fuel_harvest';return 'ready_harvest';}
  if(!g.crop){if(!hasAll(r,chest.c!,GARDEN_CROPS[f.crop].inputs))return 'seed_missing';if(g.water<1 && (barrel.water||0)<1)return 'barrel_dry';if(tenderEnergyAvailable(r,e)<BAL.garden.tenderPlantEnergySeconds*1000)return 'fuel_plant';return 'ready_plant';}
  if(g.water<=1e-10 && (barrel.water||0)<1)return 'dry';
  if(g.water<=1e-10 && tenderEnergyAvailable(r,e)<BAL.garden.tenderPumpEnergySeconds*1000)return 'fuel_pump';
  if(g.crop&&gardenEnvironment(r,garden,isWet(weatherAt(r,r.clock.lastSimAt)),gardenClimateClass(g.crop as GardenCrop)).rate<0.7)return 'slow';
  return 'growing';
}
/** Transition receipts only on a real state change (never per tick). The last coded state is persisted on the
 * tender, so a reload or a repeated Continue cannot repeat it. The first observation of a tender is silent. */
export function stepTenderStates(r:RunState,now:number) {return timedWorldWork('stepTenderStates',()=>{
  const entities = allRunEntities(r);
  for(const e of entities){ if(!e.farm) continue;
    const code = tenderCode(r, e, entities), paused = TENDER_PAUSED.has(code), prev = e.farm.lastCode;
    if(prev===undefined){ e.farm.lastCode=code; continue; }
    if(prev!==code){ e.farm.lastCode=code; receipt(r,now,'tender.state',`${e.id}:${prev}>${code}:${paused?'paused':'running'}`); }
  }
});}
/** Instantaneous events at the current world timestamp; order is harvest,
 * planting, then irrigation. Fuel is only consumed on an actual operation. */
export function stepTenders(gs:GameState,now:number) {return timedWorldWork('stepTenders',()=>{
  const r=gs.run!;
  const entities = allRunEntities(r);
  for(const e of entities) {const f=e.farm;if(!f?.enabled)continue;const links=tenderLinks(r,e,entities);if(!links)continue;const {garden,barrel,chest}=links,g=garden.garden!,cid=chest.c!;
    if(g.crop && !GARDEN_CROPS[g.crop as GardenCrop])continue;
    if(g.crop&&g.growth>=1){const rule=GARDEN_CROPS[g.crop as GardenCrop];if(!rule||!tenderFits(r,cid,rule.output)||!tenderSpend(r,e,BAL.garden.tenderHarvestEnergySeconds*1000))continue;const crop=g.crop;for(const [key,qty] of rule.output)addItem(r,cid,key,qty);g.crop=null;g.growth=0;receipt(r,now,'tender.harvest',`${e.id}:${crop}`);}
    if(!g.crop){const rule=GARDEN_CROPS[f.crop];if(!hasAll(r,cid,rule.inputs)||(g.water<1&&(barrel.water||0)<1)||!tenderSpend(r,e,BAL.garden.tenderPlantEnergySeconds*1000))continue;for(const [key,qty] of rule.inputs)removeItem(r,cid,key,qty);if(g.water<1){barrel.water!-=1;g.water=Math.min(3,g.water+1);}g.crop=f.crop;g.growth=0;receipt(r,now,'tender.plant',`${e.id}:${f.crop}`);}
    if(g.crop&&g.growth<1&&g.water<=1e-10&&(barrel.water||0)>=1&&tenderSpend(r,e,BAL.garden.tenderPumpEnergySeconds*1000)){barrel.water!-=1;g.water+=1;receipt(r,now,'tender.water',e.id);}
  }
});}
/** Earliest maturity, dry-out or rain-fed barrel refill for a linked plot.
 * CAL-01: the slice limits use the SAME seasonal evaporation and liquid-precipitation
 * catch as stepGardensBarrels/gardenEnvironment, so a seasonal boundary can never
 * make an offline slice overshoot maturity or under-count water loss. */
export function tenderBoundary(r:RunState,wet:boolean,limit:number,at:number = r.clock.lastSimAt):number {return timedWorldWork('tenderBoundary',()=>{
  const entities = allRunEntities(r);
  let dt=limit;for(const e of entities){if(!e.farm?.enabled)continue;const l=tenderLinks(r,e,entities);if(!l)continue;
    const g=l.garden.garden!;
    const env=gardenEnvironment(r,l.garden,wet,g.crop==='herb'?'herb':'crop',at);
    const incoming=wet&&!isEntityRoofed(r,l.garden,entities)&&!g.coldFrame?env.catch/60000:0, use=env.evaporation/(BAL.garden.waterSecondsPerUnit*1000);
    if(g.crop && !GARDEN_CROPS[g.crop as GardenCrop])continue;
    if(g.crop&&g.growth<1&&(g.water>1e-10||incoming>=use)){dt=Math.min(dt,(1-g.growth)*GARDEN_CROPS[g.crop as GardenCrop].seconds*1000/env.rate);if(use>incoming&&g.water>1e-10)dt=Math.min(dt,g.water/(use-incoming));}
    if(wet&&!isEntityRoofed(r,l.barrel,entities)&&(l.barrel.water||0)<1&&env.catch>0)dt=Math.min(dt,(1-(l.barrel.water||0))*20000);
  }return dt;
});}
