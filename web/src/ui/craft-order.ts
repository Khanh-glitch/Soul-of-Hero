// ============================================================================
// craft-order: the order of the recipe tiles on the Survivor screen.
//
// Rule (play test, 01/12/2026): what the character has not unlocked yet stands
// LAST, and each part is ordered by tier, lowest first.
//
// "Unlocked" is about the character's equipment, not about where she stands or
// what is in the pack: a recipe is unlocked when it is made by hand, or when
// the run holds a standing workstation of the right kind and level (anywhere).
// It is locked when that station was never built, its level is too low, the
// world has no oil site for an oil recipe, or an ingredient she lacks has no
// source on this island. Missing materials do NOT lock a recipe: they keep its
// place and show the red mark, so a tile does not jump about as the pack fills
// and empties.
//
// Inside a tier the order is: by hand, campfire, workbench, furnace, refinery,
// oil pump; then the station level; then the order of the catalog.
// Undiscovered recipes are not listed at all (unchanged).
// ============================================================================
import { RECIPES, STRUCTS, requiredStationLevel, type RecipeDef } from '../game/catalog';
import type { CraftLock } from '../game/action-readiness';

const STATIONS: (RecipeDef['station'])[] = [null, 'campfire', 'workbench', 'furnace', 'refinery', 'oil_pump'];
const CATALOG_INDEX: Record<string, number> = Object.fromEntries(Object.keys(RECIPES).map((k, i) => [k, i]));

/** The tier as the player reads it: 1 is the first tier (the catalog counts from 0). */
export const shownTier = (rc: RecipeDef) => rc.tier + 1;

/** Why a locked recipe is locked, as a short line for the tile and the detail panel. */
export function lockLine(lock: CraftLock, rc: RecipeDef): string {
  const station = rc.station ? STRUCTS[rc.station]?.name ?? rc.station : '';
  const a = /^[AEIOU]/.test(station) ? 'an' : 'a';
  return lock === 'station' ? `Build ${a} ${station} first`
    : lock === 'level' ? `Upgrade ${a} ${station} to level ${requiredStationLevel(rc)} first`
    : lock === 'oil' ? 'No oil site in this world'
    : 'An ingredient has no source on this island';
}

export interface CraftEntryOrder { id: string; lock: CraftLock | null }

function compare(a: CraftEntryOrder, b: CraftEntryOrder): number {
  const ra = RECIPES[a.id], rb = RECIPES[b.id];
  return Number(!!a.lock) - Number(!!b.lock)
    || ra.tier - rb.tier
    || STATIONS.indexOf(ra.station) - STATIONS.indexOf(rb.station)
    || requiredStationLevel(ra) - requiredStationLevel(rb)
    || CATALOG_INDEX[a.id] - CATALOG_INDEX[b.id];
}

/** Recipe entries in display order: unlocked before locked, each by tier. Returns a new array. */
export const orderCraft = <T extends CraftEntryOrder>(entries: readonly T[]): T[] => [...entries].sort(compare);

export interface CraftSection<T> { key: string; locked: boolean; tier: number; items: T[] }

/** The ordered entries cut into runs of one tier, unlocked runs first; the screen draws a small heading before each. */
export function craftSections<T extends CraftEntryOrder>(entries: readonly T[]): CraftSection<T>[] {
  const out: CraftSection<T>[] = [];
  for (const e of orderCraft(entries)) {
    const locked = !!e.lock, tier = shownTier(RECIPES[e.id]);
    const last = out[out.length - 1];
    if (last && last.locked === locked && last.tier === tier) last.items.push(e);
    else out.push({ key: `${locked ? 'locked' : 'open'}-${tier}`, locked, tier, items: [e] });
  }
  return out;
}
