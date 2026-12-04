import { BAL } from './core';
import { ITEM_RETIREMENT } from './final-item-set';
import { RECIPE_FAMILY, RESEARCH_FAMILIES, RECIPE_REVISION, RETIRED_RECIPES, familyOfRecipe, familyMembers, recipeAtRevision, purchasableFamilies, isFamilyGated } from './recipe-migration';
export { RECIPE_REVISION, RETIRED_RECIPES, familyOfRecipe, familyMembers, RESEARCH_FAMILIES, RECIPE_FAMILY, purchasableFamilies, isFamilyGated };
export const recipeForJob = (id: string, rev: number | undefined): Recipe | null => recipeAtRevision(id, rev, RECIPES as Record<string, Recipe>);
// Runtime catalogs. Numbers = TUNABLE_BALANCE; mechanisms flagged where PROPOSED_MECHANISM.
export type Mat = 'wood' | 'stone' | 'ore' | 'plant' | 'scrap';
export interface SourcePlacementRule { terrain: 'sand' | 'marsh' | 'ash' | 'snow' | 'hill'; chance: number }
/** `tier` governs discovery; `stationLevel` alone specifies physical workbench capability.
 *  `rev` is the catalog revision this definition is live in (PA1 R1 migration ledger);
 *  a saved job resolves the revision it was queued under, never the newest one. */
export interface RecipeDef { out: string; qty: number; /** Optional co-products committed atomically with the job (industrial batches). Absent = single output `out`×`qty`. */ outs?: [string, number][]; ins: [string, number][]; station: null | 'campfire' | 'furnace' | 'workbench' | 'refinery' | 'oil_pump'; secs: number; base?: boolean; tier: number; stationLevel?: 1 | 2 | 3; /** B01: distinct display name for an alternate recipe whose output item is shared with another recipe. */ alias?: string; rev?: number }

// TUNABLE: a capability upgrade, not a learned recipe. The cart itself remains physical.
export const INDUSTRIAL_MODULE: { cost: [string, number][]; benchLevel: number } = { cost: [['mechanical_gear', 2], ['spares', 6], ['iron_ingot', 3]], benchLevel: 2 }; // SOH_NEW_TUNED provisional; no equivalent LI numerical table established
export const FURNACE_LINING: { cost: [string, number][]; benchLevel: number } = { cost: [['stone', 6], ['iron_plate', 1]], benchLevel: 2 };
export const GENERATOR_CAPACITY_UPGRADE: { cost: [string, number][]; benchLevel: number } = { cost: [['electronic_parts', 2], ['mechanical_gear', 1], ['iron_ingot', 3], ['spares', 4]], benchLevel: 2 }; // SOH_NEW_TUNED v1
export const CART_FREIGHT_UPGRADE: { cost: [string, number][]; benchLevel: number } = { cost: [['iron_plate', 2], ['iron_ingot', 3], ['spares', 3]], benchLevel: 2 };
// Seed and plant input are consumed; produce remains physical in the inventory or a drop.
export const GARDEN_FRAME_COST: [string,number][] = [['wood',4], ['fiber',4], ['glass',1], ['herb',1]];
// Item set v2 (Bible §0.2a C): three named cultivars replace the generic Wild Seeds. A harvest hands
// back exactly the ONE seed that was planted — replanting never multiplies seed stock (roster rule 3);
// more plots need more seed from a physical wild source or loot. `berry` grows on the Sunroot climate table.
export type GardenCrop = 'crop' | 'herb' | 'berry';
export const GARDEN_CROP_KINDS: readonly GardenCrop[] = ['crop', 'herb', 'berry'];
export const isGardenCrop = (k: unknown): k is GardenCrop => k === 'crop' || k === 'herb' || k === 'berry';
/** Seasonal growth table a cultivar reads (`calendar.cropSeasonFactor`). */
export const gardenClimateClass = (k: GardenCrop): 'crop' | 'herb' => k === 'herb' ? 'herb' : 'crop';
export const GARDEN_CROPS: Record<GardenCrop, { name: string; inputs: [string, number][]; output: [string, number][]; seconds: number }> = {
  crop: { name: 'Sunroot', inputs: [['seed_sunroot', 1]], output: [['crop', 3], ['seed_sunroot', 1]], seconds: BAL.garden.growSeconds },
  herb: { name: 'Bitterleaf', inputs: [['seed_bitterleaf', 1]], output: [['herb', 3], ['seed_bitterleaf', 1]], seconds: BAL.garden.herbGrowSeconds },
  berry: { name: 'Wild Berry', inputs: [['seed_wildberry', 1]], output: [['berries', 4], ['seed_wildberry', 1]], seconds: BAL.garden.growSeconds },
};

export interface ItemDef {
  name: string; cat: string; icon: string; c1: string; c2: string; w: number; max: number; desc: string;
  /** Item Ontology V2 (P1/P7): settled Vietnamese name kept as localization/alias DATA. `name` is the
   *  English display string; the id never changes. Shown as a subtitle in the tooltip and searchable. */
  vi?: string;
  power?: Partial<Record<Mat, number>>; dmg?: number; reach?: number; arc?: number; swing?: number; dur?: number;
  food?: { hunger?: number; thirst?: number; hp?: number; warmth?: number; rad?: number; stamina?: number };
  slot?: 'head' | 'body' | 'back' | 'legs' | 'feet'; armor?: number; /** legs: share of knock-back and hurt-stagger ignored. */ steady?: number; /** feet: share of GROUND damage (fire, lava, pools) ignored; applied after, and outside, the armour cap. */ ground?: number; cold?: number; mask?: boolean; fuel?: number; charge?: number; initialCharge?: number; waterContainer?: boolean; carryBonus?: number;
  core?: string; creatorCore?: 'blast' | 'meteor' | 'dragon' | 'elsa' | 'earthmother' | 'mjolnir' | 'demon'; essence?: 'fire' | 'nature' | 'water' | 'spirit'; specimen?: string; studyRecipe?: string;
  /** `maintainItem` matches this against the STRUCTURE TYPE of the station in reach, so any station
   * kind may serve; widening it past 'workbench' is what lets a packed Workbench re-forge at a Furnace. */
  /** `hand`: the survivor can also do this repair with no station, straight from the pack (play test 2026-11-29: the two
   *  starter tools must never strand a survivor who has no Workbench yet). */
  repair?: { station: StationKind; cost: [string, number][]; hand?: boolean }; salvage?: { station: StationKind; yields: [string, number][] }; place?: string; light?: number; ranged?: string;
}
export type StationKind = 'workbench' | 'furnace' | 'campfire' | 'refinery' | 'oil_pump' | 'research';
const I = (d: ItemDef) => d;
export const ITEMS: Record<string, ItemDef> = {
  // SOH_NEW_TUNED v1: shared physical Core ammunition, not legacy Core charge.
  energy_basic: I({ name:'Basic Energy', cat:'res', icon:'crystal', c1:'#5d9fc3', c2:'#e9faff', w:0.04, max:100, desc:'A Creator Core spends one from your pack for each primary attack (LMB).' }),
  energy_refined: I({ name:'Refined Energy', cat:'res', icon:'crystal', c1:'#727be4', c2:'#f3eaff', w:0.06, max:100, desc:'A Creator Core spends one per Q technique, or one plus a matching Essence per E signature.' }),
  essence_fire: I({ name:'Fire Essence', cat:'res', icon:'crystal', c1:'#c94a28', c2:'#ffd16c', w:0.1, max:30, desc:'Loads the Signature strike (E) of a Fire Core: one essence and one Refined Energy for each charge, up to 4.' }),
  essence_nature: I({ name:'Nature Essence', cat:'res', icon:'crystal', c1:'#43813e', c2:'#c6ee80', w:0.1, max:30, desc:'Loads the Signature strike (E) of a Nature Core: one essence and one Refined Energy for each charge, up to 4.' }),
  essence_water: I({ name:'Water Essence', cat:'res', icon:'crystal', c1:'#468da5', c2:'#b9f5ff', w:0.1, max:30, desc:'Loads the Signature strike (E) of a Water Core: one essence and one Refined Energy for each charge, up to 4.' }),
  essence_spirit: I({ name:'Spirit Essence', cat:'res', icon:'crystal', c1:'#8954ac', c2:'#efd8ff', w:0.1, max:30, desc:'Loads the Signature strike (E) of a Spirit Core: one essence and one Refined Energy for each charge, up to 4.' }),
  core_blast: I({ name:"Big Bang", vi:'Vụ nổ lớn', cat:'core', icon:'core', c1:'#b63c21', c2:'#ffcb6a', w:0.3, max:1, desc:'Common Fire Core: fire bolt, blast and big bang. Each cast spends Energy from the pack.', creatorCore:'blast', essence:'fire' }),
  core_meteor: I({ name:"Meteor", vi:'Thiên thạch', cat:'core', icon:'core', c1:'#b64b30', c2:'#ffe695', w:0.3, max:1, desc:'Rare Fire Core. A fireball, targeted meteor and ten-meteor storm.', creatorCore:'meteor', essence:'fire' }),
  core_dragon: I({ name:"Dragon's Breath", vi:'Hơi thở của rồng', cat:'core', icon:'core', c1:'#96332b', c2:'#ffda79', w:0.3, max:1, desc:'Top-tier Fire Core: flamethrower, fire tornado and dragon dive.', creatorCore:'dragon', essence:'fire' }),
  core_elsa: I({ name:"Elsa's Sword", vi:'Gươm Elsa', cat:'core', icon:'core', c1:'#5c9fc5', c2:'#d9ffff', w:0.3, max:1, desc:'Rare Water Core: ice projectile, one-second self-freeze and viewport freeze.', creatorCore:'elsa', essence:'water' }),
  core_earthmother: I({ name:"Earth Mother's Breath", vi:'Hơi thở đất mẹ', cat:'core', icon:'core', c1:'#436f37', c2:'#cbe998', w:0.3, max:1, desc:'Common Nature Core: rock, grove and binding roots.', creatorCore:'earthmother', essence:'nature' }),
  core_mjolnir: I({ name:'Mjolnir', cat:'core', icon:'core', c1:'#6689ad', c2:'#eefbff', w:0.3, max:1, desc:'Rare Nature Core: thunder punch, five lightning strikes and electrical attraction.', creatorCore:'mjolnir', essence:'nature' }),
  core_demon: I({ name:"Demon Core", vi:'Lõi quỷ', cat:'core', icon:'core', c1:'#593777', c2:'#ebc5ff', w:0.3, max:1, desc:'Rare Spirit Core: directed rays, a stationary beam and a map-selected teleport.', creatorCore:'demon', essence:'spirit' }),
  // All lifecycle and upgrade costs are provisional TUNABLE values.
  // B05-R (provisional): crude petroleum is a DIFFERENT material from Salvaged Oil. It comes only from an authorized oil pump; it is never created from wrecks.
  crude_petroleum: I({ name:'Crude Petroleum', cat:'res', icon:'drum', c1:'#1e1a16', c2:'#5a4a3a', w:0.8, max:30, desc:'Raw petroleum. Pumped from an oil seep with an Oil Pump; an Oil Refinery turns it into Fuel Canisters.' }),
  // SOH_NEW_TUNED v1: physical salvage, not an oil well or approved Map resource.
  salvaged_oil: I({ name:'Salvaged Oil', cat:'res', icon:'can', c1:'#3d3025', c2:'#9c8050', w:0.7, max:30, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  // SOH_PROVISIONAL v1: Oil Refinery output; motorbike wear mitigator, not a LI-verified lubricant grade.
  lubricant: I({ name:'Machine Lubricant', cat:'res', icon:'jug', c1:'#2b4a3a', c2:'#8fd19b', w:0.6, max:20, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  damaged_drive: I({ name: 'Damaged Drive', cat: 'res', icon: 'parts', c1: '#4b6570', c2: '#f0bd56', w: 3, max: 1, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  mechanical_parts: I({ name: 'Machine Parts', vi: 'Bộ phận máy', cat: 'res', icon: 'parts', c1: '#707984', c2: '#c9d2d8', w: 0.5, max: 30, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  fasteners: I({ name: 'Forged Fasteners', cat: 'res', icon: 'fasteners', c1: '#85939b', c2: '#e4cd88', w: 0.2, max: 30, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  treated_canvas: I({ name: 'Treated Canvas', cat: 'res', icon: 'canvas', c1: '#71896b', c2: '#c4c6a1', w: 0.3, max: 30, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  field_repair_kit: I({ name: 'Field Repair Kit', cat: 'kit', icon: 'repairkit', c1: '#9a7745', c2: '#d7d7be', w: 0.5, max: 10, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  // Provisional, run-local cross-system materials and equipment.
  trail_pack: I({ name: 'Trail Pack', cat: 'armor', icon: 'pack', c1: '#7c7352', c2: '#c8bd87', w: 2, max: 1, desc: 'Increases walking carry threshold by 20 kg. Occupies the back slot instead of a warm cloak.', slot: 'back', carryBonus: 20 }),
  trail_canteen: I({ name: 'Trail Canteen', cat: 'food', icon: 'canteen', c1: '#617e72', c2: '#b4d6c5', w: 1.1, max: 1, desc: 'Holds 8 drinks or garden water. Crafted empty; refill at fresh water or a rain barrel.', food: { thirst: 30 }, charge: 8, initialCharge: 0, waterContainer: true }),
  fuel_briquette: I({ name: 'Packed Fuel Briquette', cat: 'res', icon: 'briquette', c1: '#363038', c2: '#a18f72', w: 0.35, max: 30, desc: 'Compact portable fuel: 90 seconds of burn. Packing sacrifices some charcoal energy.', fuel: 90 }),
  // resources
  wood: I({ name: 'Wood', cat: 'res', icon: 'log', c1: '#8a5a32', c2: '#c9935a', w: 1, max: 60, desc: 'Split timber. Fuel, tools, walls.', fuel: 20 }),
  // SOH_PROVISIONAL (K4 gỗ→ván): no Last Island plank figure exists in Atlas v1–v11; 2 wood -> 1 plank at a workbench.
  // Its one consumer, the Plank Wall, was removed on 2026-11-23 (see RETIRED_STRUCTURES), which left nothing that spent a Plank.
  // Creator delegation on build 98ee24ac: a Plank is now fuel. It burns for exactly as long as the 2 Wood it is sawn from
  // (2 x 20 s) at half their weight, so sawing packs fuel for hauling and a dropped or stored Plank is never dead weight.
  // The Creator approved the 40 s on 2026-11-24.
  plank: I({ name: 'Plank', cat: 'res', icon: 'plank', c1: '#b98a52', c2: '#e0b878', w: 1, max: 60, desc: 'Sawn board. Burns as long as the 2 Wood it was sawn from, at half the weight.', fuel: 40 }),
  stone: I({ name: 'Stone', cat: 'res', icon: 'stone', c1: '#7d8088', c2: '#b9bcc4', w: 1.2, max: 60, desc: 'Rough stone. Foundations, furnaces, tools.' }),
  fiber: I({ name: 'Plant Fiber', cat: 'res', icon: 'fiber', c1: '#5d8a3a', c2: '#a5d65e', w: 0.2, max: 80, desc: 'Grass and reed fiber. Rope, thatch, bandages.', fuel: 4 }),
  iron_ore: I({ name: 'Iron Ore', cat: 'res', icon: 'ore', c1: '#6b5a52', c2: '#d08a5a', w: 2, max: 40, desc: 'Smelt in a fueled furnace.' }),
  // SOH_PROVISIONAL (R8C): high-grade ore from an iron vein, only with an iron-class axe (the picks were folded into the axes). Smelts to two refined ingots with one coal.
  rich_iron_ore: I({ name: 'Rich Iron Ore', cat: 'res', icon: 'rich_ore', c1: '#4f4560', c2: '#f0c040', w: 2, max: 40, desc: 'High-grade ore from an iron vein. One of these with two charcoal makes two refined ingots.' }),
  coal: I({ name: 'Coal', cat: 'res', icon: 'ore', c1: '#25252c', c2: '#55556a', w: 1, max: 40, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  charcoal: I({ name: 'Charcoal', cat: 'res', icon: 'ore', c1: '#2b2420', c2: '#6e5a4c', w: 0.5, max: 60, desc: 'Fuel made from burnt wood.', fuel: 55 }),
  crystal: I({ name: 'Frost Crystal', cat: 'res', icon: 'gem', c1: '#4fa6d8', c2: '#c8f0ff', w: 0.5, max: 30, desc: 'Cold-grown crystal from the north. Core synthesis.' }),
  raw_salt: I({ name: 'Raw Salt', cat: 'res', icon: 'gem', c1: '#9bb8b2', c2: '#f2fff0', w: 0.25, max: 40, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  root_broth: I({ name: 'Root Broth', cat: 'food', icon: 'bowl', c1: '#594e30', c2: '#b7d476', w: 0.5, max: 10, desc: 'Warm broth simmered with Bitterleaf from garden Sunroot or from Grouse Eggs: restorative food with moisture.', food: { hunger: 32, thirst: 16, hp: 12, warmth: 10 } }),
  herb_roast: I({ name: 'Herb Roast', cat: 'food', icon: 'meat', c1: '#8b6e37', c2: '#d8c080', w: 0.4, max: 20, desc: 'A restorative cooked meal; Bitterleaf could instead become medicine.', food: { hunger: 30, hp: 15, warmth: 8 } }),
  salted_meat: I({ name: 'Salted Roast', cat: 'food', icon: 'meat', c1: '#9a5638', c2: '#f0bb76', w: 0.45, max: 20, desc: 'Roast meat seasoned with gathered salt; a hearty field meal.', food: { hunger: 42, hp: 8, warmth: 8 } }),
  sulfur: I({ name: 'Sulfur', cat: 'res', icon: 'ore', c1: '#b59a1e', c2: '#f2e05a', w: 0.5, max: 40, desc: 'Volcanic sulfur. Volatile.' }),
  scrap: I({ name: 'Scrap Metal', cat: 'res', icon: 'scrap', c1: '#6f7378', c2: '#c0a07a', w: 1, max: 60, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  spares: I({ name: 'Parts', vi: 'Linh kiện', cat: 'res', icon: 'gear', c1: '#8a8f96', c2: '#e2c25a', w: 0.3, max: 60, desc: 'Progression resource. Cannot be crafted: found in loot and wrecks or recovered at the Recycler. Pays for research and trader barter and goes into Cores and powered machines. Run-local.' }),
  iron_ingot: I({ name: 'Iron Ingot', cat: 'res', icon: 'ingot', c1: '#7a8696', c2: '#dfe6ee', w: 1, max: 40, desc: 'Smelted iron.' }),
  rope: I({ name: 'Rope', cat: 'res', icon: 'rope', c1: '#9a7a44', c2: '#d8bb78', w: 0.3, max: 30, desc: 'Twisted fiber.' }),
  hide: I({ name: 'Raw Hide', cat: 'res', icon: 'hide', c1: '#7a4e34', c2: '#b88a62', w: 0.8, max: 30, desc: 'Cure at a workbench into leather.' }),
  leather: I({ name: 'Leather', cat: 'res', icon: 'hide', c1: '#5a3a22', c2: '#9c6a3e', w: 0.6, max: 30, desc: 'Cured leather.' }),
  fur: I({ name: 'Fur', cat: 'res', icon: 'hide', c1: '#8e95a0', c2: '#e1e6ee', w: 0.6, max: 30, desc: 'Warm pelt from a fox or hare, wild or penned. Sewn into a Fur Cloak.' }),
  chitin: I({ name: 'Ash Chitin', cat: 'res', icon: 'shell', c1: '#3a2a2a', c2: '#c0503a', w: 0.8, max: 30, desc: 'Heat-hardened shell plate.' }),
  shell: I({ name: 'Crab Shell', cat: 'res', icon: 'shell', c1: '#b4502e', c2: '#f0a070', w: 0.5, max: 30, desc: 'Shore crab shell. Furnace flux for glass; competes with other uses of fuel and stone.' }),
  gland: I({ name: 'Mire Gland', cat: 'res', icon: 'berry', c1: '#5a7a2a', c2: '#c8e070', w: 0.2, max: 20, desc: 'Toad gland. Purges toxins.' }),
  brick: I({ name: 'Brick', cat: 'res', icon: 'ingot', c1: '#8e4a36', c2: '#d48466', w: 1, max: 40, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  cloth: I({ name: 'Cloth', cat: 'res', icon: 'cloth', c1: '#7a6e9a', c2: '#c8c0e0', w: 0.3, max: 30, desc: 'Woven fiber cloth.' }),
  glass: I({ name: 'Glass', cat: 'res', icon: 'gem', c1: '#6fb0a8', c2: '#e0fff8', w: 0.4, max: 30, desc: 'Fused glass: furnace crystal, or stone with shell flux.' }),
  seed: I({ name: 'Wild Seeds', cat: 'res', icon: 'seed', c1: '#7a6a3a', c2: '#d8c070', w: 0.05, max: 40, desc: 'Plant in a garden plot.' }),
  // ===== ARENA 1 — FINAL ITEM SET v2 (Bible §0.2a). Group A imports from Last Island + three SOH cultivars. =====
  // No Last Island stat table is in the evidence set (only names, recipes and partial loot), so every NUMBER
  // below (weight, stack, damage, food value, armour) is an SOH trial value, recorded as such in
  // `LI_RECIPE_LEDGER` / ITEM_VISUAL_HANDOFF.json. Icons reuse an existing key: TEMP_FALLBACK until Arena 2.
  seed_sunroot: I({ name: 'Sunroot Seed', vi: 'Hạt Sunroot', cat: 'res', icon: 'seed', c1: '#8a5a22', c2: '#f0b050', w: 0.05, max: 40, desc: 'Plant in a garden plot for Sunroot. Wants the warm season. A harvest returns the one seed you planted, never more.' }),
  seed_bitterleaf: I({ name: 'Bitterleaf Seed', vi: 'Hạt Bitterleaf', cat: 'res', icon: 'seed', c1: '#2e6a3a', c2: '#9ad88a', w: 0.05, max: 40, desc: 'Plant in a garden plot for Bitterleaf. Tolerates cold better than Sunroot. A harvest returns the one seed you planted.' }),
  seed_wildberry: I({ name: 'Wild Berry Seed', vi: 'Hạt dâu dại', cat: 'res', icon: 'seed', c1: '#7a1e3a', c2: '#e88aa0', w: 0.05, max: 40, desc: 'Plant in a garden plot for berries, or mix into fodder. A harvest returns the one seed you planted.' }),
  animal_fat: I({ name: 'Animal Fat', vi: 'Mỡ động vật', cat: 'res', icon: 'hide', c1: '#d8c890', c2: '#fff4c8', w: 0.3, max: 40, desc: 'Rendered from large game. Furnace-render it with cloth into a Fuel Canister, or use it in a Syringe.' }),
  tin_can: I({ name: 'Tin Can', vi: 'Hộp thiếc', cat: 'res', icon: 'can', c1: '#8e969c', c2: '#e6ecf0', w: 0.15, max: 30, desc: 'Empty food tin pulled from wrecks and roadside scrap. Cannot be crafted. Needed for canned meat, soup, jam and wine.' }),
  electronic_parts: I({ name: 'Electronic Parts', vi: 'Linh kiện điện tử', cat: 'res', icon: 'gear', c1: '#2f6a5a', c2: '#9af0c8', w: 0.2, max: 40, desc: 'Salvaged boards and relays. Cannot be crafted: taken from Scrap Crawlers and car wrecks. Goes into switches, pressure plates and infrared sensors.' }),
  electric_resistor: I({ name: 'Resistor Wire', vi: 'Dây điện trở', cat: 'res', icon: 'rope', c1: '#8a5a3a', c2: '#f0a060', w: 0.1, max: 30, desc: 'Resistance wire for the lock coil of a Powered Door. Stripped from Car Wrecks.' }),
  needle_tube: I({ name: 'Needle Tube', vi: 'Ống kim', cat: 'res', icon: 'arrow', c1: '#9aa4b0', c2: '#e8f4ff', w: 0.05, max: 30, desc: 'Empty injector body from roadside scrap or a Blood Archivist. Cannot be crafted. Fill at a workbench to make a Syringe.' }),
  needle_thread: I({ name: 'Needle and Thread', vi: 'Kim chỉ', cat: 'res', icon: 'fiber', c1: '#c8c0e0', c2: '#f4f0ff', w: 0.05, max: 40, desc: 'Sewing kit made from cloth and iron. Stitches hide onto plate for iron and refined-iron armour.' }),
  syringe: I({ name: 'Syringe', vi: 'Ống tiêm', cat: 'food', icon: 'flask', c1: '#b03838', c2: '#f4e4e4', w: 0.15, max: 10, desc: 'Fast field injection: restores health and stamina at once.', food: { hp: 35, stamina: 20 } }),
  dried_meat: I({ name: 'Dried Meat', vi: 'Thịt khô', cat: 'food', icon: 'meat', c1: '#5a2e1e', c2: '#a8683a', w: 0.2, max: 40, desc: 'Slow-dried at a campfire. Half the weight of a roast: trail food, less filling.', food: { hunger: 26, hp: 2 } }),
  canned_meat: I({ name: 'Canned Meat', vi: 'Thịt hộp', cat: 'food', icon: 'can', c1: '#8a3a2a', c2: '#e8d0a0', w: 0.6, max: 10, desc: 'Three cuts sealed in one tin. A whole meal in a single slot.', food: { hunger: 70, hp: 8 } }),
  grilled_mushroom: I({ name: 'Grilled Mushroom', vi: 'Nấm nướng', cat: 'food', icon: 'mush', c1: '#7a5a3a', c2: '#e0c090', w: 0.1, max: 20, desc: 'Marsh Cap cooked through: the toxin is gone.', food: { hunger: 12 } }),
  mushroom_soup: I({ name: 'Mushroom Soup', vi: 'Súp nấm', cat: 'food', icon: 'bowl', c1: '#594e30', c2: '#d8c8a0', w: 0.5, max: 10, desc: 'Warm tinned soup. Feeds, hydrates and warms.', food: { hunger: 36, thirst: 22, hp: 6, warmth: 12 } }),
  fruit_juice: I({ name: 'Fruit Juice', vi: 'Nước ép quả', cat: 'food', icon: 'flask', c1: '#a02a4a', c2: '#ff9ab0', w: 0.3, max: 10, desc: 'Pressed berries. Mostly a drink.', food: { thirst: 26, hunger: 6 } }),
  fruit_wine: I({ name: 'Fruit Wine', vi: 'Rượu quả', cat: 'food', icon: 'flask', c1: '#5a1e4a', c2: '#d88ac8', w: 0.4, max: 10, desc: 'Fermented in a tin by the fire. Warms you through; quenches little.', food: { thirst: 12, warmth: 24, hp: 4 } }),
  jam: I({ name: 'Jam', vi: 'Mứt', cat: 'food', icon: 'can', c1: '#7a1e3a', c2: '#ff7a9a', w: 0.4, max: 10, desc: 'Berries boiled down and sealed under cloth. Dense energy for a long haul.', food: { hunger: 40, stamina: 30 } }),
  wood_club: I({ name: 'Wood Club', vi: 'Gậy gỗ', cat: 'weapon', icon: 'log', c1: '#7a5a32', c2: '#c9a064', w: 1.2, max: 1, desc: 'A heavy branch. A weapon first; it also breaks open roadside salvage. Trees, rock and ore need an axe.', repair: { station: 'workbench', cost: [['wood', 3]] }, power: { plant: 1, scrap: 2 }, dmg: 12, reach: 22, arc: 1.4, swing: 420, dur: 120 }),
  cleaver: I({ name: 'Cleaver', vi: 'Dao phay', cat: 'weapon', icon: 'knife', c1: '#c8d0dc', c2: '#5a3a22', w: 0.9, max: 1, desc: 'Short heavy blade. Quick chops at close reach; clears brush.', repair: { station: 'workbench', cost: [['iron_ingot', 1]] }, power: { plant: 3 }, dmg: 17, reach: 20, arc: 1.3, swing: 330, dur: 260 }),
  machete: I({ name: 'Machete', vi: 'Rựa', cat: 'weapon', icon: 'sword', c1: '#dfe6ee', c2: '#7a4a2a', w: 1.4, max: 1, desc: 'Fast, wide cuts. The iron long blade.', studyRecipe: 'machete', repair: { station: 'workbench', cost: [['iron_ingot', 1], ['metal_blade', 1]] }, salvage: { station: 'workbench', yields: [['iron_ingot', 1]] }, power: { plant: 3 }, dmg: 24, reach: 26, arc: 1.7, swing: 330, dur: 350 }),
  iron_plate_helmet: I({ name: 'Iron Plate Helmet', vi: 'Mũ tấm sắt', cat: 'armor', icon: 'helm', c1: '#4f5a63', c2: '#c9d1d8', w: 1.8, max: 1, desc: 'Head armour of hammered iron plate. Every hit hurts 14% less.', slot: 'head', armor: 0.14 }),
  iron_plate_chest: I({ name: 'Iron Plate Chest', vi: 'Giáp ngực tấm sắt', cat: 'armor', icon: 'armor', c1: '#4f5a63', c2: '#c9d1d8', w: 5.5, max: 1, desc: 'Body armour of iron plate. Every hit hurts 28% less. Heavy: it takes 5.5 kg of what you can carry.', slot: 'body', armor: 0.28 }),
  iron_plate_pants: I({ name: 'Iron Plate Pants', vi: 'Quần tấm sắt', cat: 'armor', icon: 'armor', c1: '#4f5a63', c2: '#a8b0b8', w: 3.5, max: 1, desc: 'Leg armour. -8% damage; a blow knocks you back and staggers you 30% less.', slot: 'legs', armor: 0.08, steady: 0.3 }),
  iron_plate_boots: I({ name: 'Iron Plate Boots', vi: 'Giày tấm sắt', cat: 'armor', icon: 'armor', c1: '#4f5a63', c2: '#8a9298', w: 2, max: 1, desc: 'Foot armour. -4% damage; fire, lava and pools underfoot hurt 35% less.', slot: 'feet', armor: 0.04, ground: 0.35 }),
  refined_iron_helmet: I({ name: 'Refined Iron Helmet', vi: 'Mũ sắt tinh luyện', cat: 'armor', icon: 'helm', c1: '#71c3c6', c2: '#e4f4f4', w: 2.2, max: 1, desc: 'Head armour of refined iron. Every hit hurts 20% less.', slot: 'head', armor: 0.2 }),
  refined_iron_chest: I({ name: 'Refined Iron Chest', vi: 'Giáp ngực sắt tinh luyện', cat: 'armor', icon: 'armor', c1: '#71c3c6', c2: '#e4f4f4', w: 6.5, max: 1, desc: 'Body armour of refined iron. Every hit hurts 36% less. The heaviest body armour you can craft: 6.5 kg.', slot: 'body', armor: 0.36 }),
  refined_iron_legs: I({ name: 'Refined Iron Legs', vi: 'Giáp chân sắt tinh luyện', cat: 'armor', icon: 'armor', c1: '#71c3c6', c2: '#b8d8d8', w: 4, max: 1, desc: 'Leg armour. -10% damage; a blow knocks you back and staggers you 45% less.', slot: 'legs', armor: 0.1, steady: 0.45 }),
  refined_iron_boots: I({ name: 'Refined Iron Boots', vi: 'Giày sắt tinh luyện', cat: 'armor', icon: 'armor', c1: '#71c3c6', c2: '#98b8b8', w: 2.4, max: 1, desc: 'Foot armour. -6% damage; fire, lava and pools underfoot hurt 50% less.', slot: 'feet', armor: 0.06, ground: 0.5 }),
  green_card: I({ name: 'Green Card', vi: 'Thẻ xanh lá', cat: 'misc', icon: 'card', c1: '#2a7a3a', c2: '#a0f0b0', w: 0.05, max: 5, desc: 'Access card with a fixed number of scans. One is kept in a card case at Kestrel; it opens the Academy records room on Veyra.' }),
  blue_card: I({ name: 'Blue Card', vi: 'Thẻ xanh dương', cat: 'misc', icon: 'card', c1: '#2a4a8a', c2: '#a0c8f0', w: 0.05, max: 5, desc: 'Access card with a fixed number of scans. One is kept in a card case at the Freightyard; it opens the Meridian dispensary on Veyra.' }),
  purple_card: I({ name: 'Purple Card', vi: 'Thẻ tím', cat: 'misc', icon: 'card', c1: '#5a2a8a', c2: '#d0a0f0', w: 0.05, max: 5, desc: 'Access card with a fixed number of scans. One is kept in a card case at the Slag works; it opens the Archive annex and reading court on Veyra.' }),
  wooden_ladder: I({ name: 'Wooden Ladder', vi: 'Thang gỗ', cat: 'kit', icon: 'plank', c1: '#7a5a32', c2: '#c9a064', w: 4, max: 1, dur: 60, desc: 'Lean it on a cliff face one tile thick to climb across on foot. Carts, bikes and creatures cannot follow. Pick it up again to reuse it.', place: 'ladder_wood' }),
  steel_folding_ladder: I({ name: 'Steel Folding Ladder', vi: 'Thang gấp thép', cat: 'kit', icon: 'plank', c1: '#71c3c6', c2: '#e4f4f4', w: 6, max: 1, dur: 240, desc: 'Unfolds across a cliff up to three tiles thick. On foot only. Folds back into your pack.', place: 'ladder_steel' }),
  large_furnace: I({ name: 'Large Furnace', vi: 'Lò lớn', cat: 'kit', icon: 'parts', c1: '#6a4a3a', c2: '#f0a050', w: 30, max: 1, dur: 520, desc: 'Packed Large Furnace. Runs every Furnace formula twice as fast on the same fire, so each load costs half the fuel. Holds 12 output stacks.', place: 'large_furnace' }),
  // food
  berries: I({ name: 'Berries', cat: 'food', icon: 'berry', c1: '#7a1e3a', c2: '#e05a7a', w: 0.1, max: 30, desc: 'Sweet and watery.', food: { hunger: 8, thirst: 4 } }),
  meat: I({ name: 'Raw Meat', cat: 'food', icon: 'meat', c1: '#8e2a2a', c2: '#e07a7a', w: 0.5, max: 20, desc: 'Risky raw. Cook at a campfire.', food: { hunger: 12, hp: -6 } }),
  cooked_meat: I({ name: 'Roast Meat', cat: 'food', icon: 'meat', c1: '#6a3a1e', c2: '#d0904a', w: 0.4, max: 20, desc: 'Hearty and warm.', food: { hunger: 34, hp: 6, warmth: 8 } }),
  mushroom: I({ name: 'Marsh Cap', cat: 'food', icon: 'mush', c1: '#6a4a8a', c2: '#d0a0f0', w: 0.1, max: 20, desc: 'Edible. Slightly toxic raw.', food: { hunger: 6, rad: 4 } }),
  herb: I({ name: 'Bitterleaf', cat: 'food', icon: 'herb', c1: '#2e6a3a', c2: '#7ad08a', w: 0.1, max: 30, desc: 'Medicinal herb.', food: { hp: 6, rad: -6 } }),
  crop: I({ name: 'Sunroot', cat: 'food', icon: 'crop', c1: '#b0601e', c2: '#f0b050', w: 0.3, max: 30, desc: 'Garden-grown tuber.', food: { hunger: 22, thirst: 6 } }),
  stew: I({ name: 'Root Stew', cat: 'food', icon: 'bowl', c1: '#6a3a1e', c2: '#e0a050', w: 0.5, max: 10, desc: 'Hot stew. Warms and feeds.', food: { hunger: 45, thirst: 20, hp: 10, warmth: 25 } }),
  water_flask: I({ name: 'Water Flask', cat: 'food', icon: 'flask', c1: '#3a6aa0', c2: '#9ad0ff', w: 0.6, max: 1, desc: 'Holds 4 drinks. Refill at fresh water or a rain barrel.', food: { thirst: 30 }, charge: 4, waterContainer: true }),
  bandage: I({ name: 'Bandage', cat: 'food', icon: 'cloth', c1: '#c0b8a8', c2: '#fff8e8', w: 0.1, max: 20, desc: 'Stops bleeding.', food: { hp: 18 } }),
  medkit: I({ name: 'Field Medkit', cat: 'food', icon: 'kit', c1: '#a03030', c2: '#f0e0e0', w: 0.4, max: 10, desc: 'Herbal dressing.', food: { hp: 45 } }),
  antirad: I({ name: 'Purge Tonic', cat: 'food', icon: 'flask', c1: '#4a7a1e', c2: '#c8f070', w: 0.3, max: 10, desc: 'Flushes radiation.', food: { rad: -45, thirst: 5 } }),
  // tools & weapons
  knife: I({ name: 'Survival Knife', cat: 'tool', icon: 'knife', c1: '#9aa4b0', c2: '#5a3a22', w: 0.5, max: 1, desc: 'Humble but honest. Cuts fiber and flesh; very slow on wood and stone. Mend it by hand from the pack: 1 Stone + 1 Plant Fiber.', repair: { station: 'workbench', hand: true, cost: [['stone', 1], ['fiber', 1]] }, power: { wood: 1, stone: 1, plant: 3, scrap: 1 }, dmg: 9, reach: 20, arc: 1.3, swing: 300, dur: 300 }),
  stone_axe: I({ name: 'Stone Axe', cat: 'tool', icon: 'axe', c1: '#8a8a90', c2: '#7a5a32', w: 1.4, max: 1, desc: 'The tool every survivor wakes with. Fells trees, breaks stone and ore, pries scrap. Clumsy weapon. Mend it by hand from the pack: 1 Stone + 1 Wood.', repair: { station: 'workbench', hand: true, cost: [['stone', 1], ['wood', 1]] }, power: { wood: 3, stone: 3, ore: 2, plant: 1, scrap: 2 }, dmg: 11, reach: 22, arc: 1.5, swing: 420, dur: 240 }),
  stone_pick: I({ name: 'Stone Pickaxe', cat: 'tool', icon: 'pick', c1: '#8a8a90', c2: '#7a5a32', w: 1.5, max: 1, desc: 'Retired by Creator ruling (the axe took over the pickaxe\'s work): every Stone Pickaxe is now a Stone Axe. Row kept only so old saves and frozen recipes still parse.', repair: { station: 'workbench', cost: [['stone', 1], ['wood', 1]] }, power: { stone: 3, ore: 2, scrap: 2 }, dmg: 10, reach: 22, arc: 1.2, swing: 450, dur: 180 }),
  iron_axe: I({ name: 'Iron Axe', cat: 'tool', icon: 'axe', c1: '#c8d0dc', c2: '#5a3a22', w: 1.6, max: 1, desc: 'Bites deep into timber; shatters rock and veins.', repair: { station: 'workbench', cost: [['iron_ingot', 1], ['wood', 1]] }, power: { wood: 6, stone: 6, ore: 5, plant: 2, scrap: 4 }, dmg: 17, reach: 23, arc: 1.5, swing: 400, dur: 400 }),
  iron_pick: I({ name: 'Iron Pickaxe', cat: 'tool', icon: 'pick', c1: '#c8d0dc', c2: '#5a3a22', w: 1.7, max: 1, desc: 'Retired by Creator ruling (the axe took over the pickaxe\'s work): every Iron Pickaxe is now an Iron Axe. Row kept only so old saves and frozen recipes still parse.', repair: { station: 'workbench', cost: [['iron_ingot', 1], ['wood', 1]] }, power: { stone: 6, ore: 5, scrap: 4 }, dmg: 15, reach: 23, arc: 1.2, swing: 430, dur: 400 }),
  industrial_pick: I({ name: 'Salvager Pick', cat: 'tool', icon: 'salvage_pick', c1: '#71c3c6', c2: '#a37945', w: 1.9, max: 1, desc: 'Retired by Creator ruling (the axe took over the pickaxe\'s work): every Salvager Pick is now a Salvager Axe. Row kept only so old saves and frozen recipes still parse.', power: { stone: 9, ore: 8, scrap: 7 }, dmg: 17, reach: 23, arc: 1.2, swing: 410, dur: 500, repair: { station: 'workbench', cost: [['refined_iron_ingot', 1], ['spares', 1]] } }),
  industrial_axe: I({ name: 'Salvager Axe', cat: 'tool', icon: 'salvage_axe', c1: '#71c3c6', c2: '#a37945', w: 1.8, max: 1, desc: 'An improved axe: faster work on timber, rock, ore and wrecks. Requires an improved bench.', power: { wood: 9, stone: 9, ore: 8, plant: 3, scrap: 7 }, dmg: 19, reach: 23, arc: 1.5, swing: 390, dur: 500, repair: { station: 'workbench', cost: [['refined_iron_ingot', 1], ['spares', 1]] } }),
  wood_spear: I({ name: 'Fire-hardened Spear', cat: 'weapon', icon: 'spear', c1: '#c9935a', c2: '#e0e0e0', w: 1, max: 1, desc: 'Long reach, narrow thrust.', power: { plant: 1 }, dmg: 15, reach: 34, arc: 0.45, swing: 380, dur: 150 }),
  iron_sword: I({ name: 'Iron Sword', cat: 'weapon', icon: 'sword', c1: '#dfe6ee', c2: '#7a4a2a', w: 1.4, max: 1, desc: 'Retired with the final item set: every Iron Sword is now a Machete. Row kept only so old saves and frozen recipes still parse.', repair: { station: 'workbench', cost: [['iron_ingot', 1], ['wood', 1]] }, salvage: { station: 'workbench', yields: [['iron_ingot', 1]] }, power: { plant: 2 }, dmg: 24, reach: 26, arc: 1.7, swing: 330, dur: 350 }),
  bow: I({ name: 'Hunting Bow', cat: 'weapon', icon: 'bow', c1: '#8a5a32', c2: '#e0d8c0', w: 0.8, max: 1, desc: 'Fires arrows toward the cursor.', studyRecipe: 'bow', repair: { station: 'workbench', cost: [['wood', 1], ['fiber', 2]] }, dmg: 16, reach: 220, swing: 520, dur: 200, ranged: 'arrow' }),
  reinforced_spear: I({ name: 'Reinforced Spear', cat: 'weapon', icon: 'spear', c1: '#bbc8d0', c2: '#a77745', w: 1.8, max: 1, desc: 'A durable long-reach spear made at an improved workbench.', power: { plant: 2 }, dmg: 23, reach: 36, arc: 0.5, swing: 390, dur: 320, repair: { station: 'workbench', cost: [['iron_ingot', 1], ['wood', 1]] } }),
  arrow: I({ name: 'Arrow', cat: 'res', icon: 'arrow', c1: '#8a5a32', c2: '#c0c0c8', w: 0.05, max: 60, desc: 'Ammunition for bows.' }),
  torch: I({ name: 'Torch', cat: 'tool', icon: 'torch', c1: '#7a5a32', c2: '#ffb040', w: 0.4, max: 10, desc: 'Light in the dark. Weak weapon; can ignite.', dmg: 6, reach: 18, arc: 1.2, swing: 320, dur: 120, light: 72 }),
  // armor
  leather_armor: I({ name: 'Leather Jerkin', cat: 'armor', icon: 'armor', c1: '#6a4226', c2: '#a8764a', w: 2, max: 1, desc: 'Body armour of cured hide. Every hit hurts 20% less, and it keeps out some of the cold.', slot: 'body', armor: 0.2, cold: 4 }),
  chitin_armor: I({ name: 'Chitin Plate', cat: 'armor', icon: 'armor', c1: '#3a2a2a', c2: '#c0503a', w: 3, max: 1, desc: '-35% damage. Resists heat.', slot: 'body', armor: 0.35 }),
  fur_cloak: I({ name: 'Fur Cloak', cat: 'armor', icon: 'cloak', c1: '#8e95a0', c2: '#e1e6ee', w: 1.2, max: 1, desc: 'Keeps the cold out.', slot: 'back', cold: 18 }),
  gas_mask: I({ name: 'Filter Mask', cat: 'armor', icon: 'mask', c1: '#4a5a4a', c2: '#a0b0a0', w: 0.8, max: 1, desc: 'Blocks most radiation and toxic gas.', slot: 'head', mask: true }),
  scrap_helm: I({ name: 'Scrap Helm', cat: 'armor', icon: 'helm', c1: '#6f7378', c2: '#c0a07a', w: 1, max: 1, desc: 'Head armour beaten out of scrap. Every hit hurts 10% less.', slot: 'head', armor: 0.1 }),
  // cores (charged; usable immediately without recipe — LOCKED_CANON)
  core_fire: I({ name: 'Ember Core', cat: 'core', icon: 'core', c1: '#c0381e', c2: '#ffd070', w: 0.3, max: 1, desc: 'Hurls a fireball that ignites trees and grass. Charge spent on release.', core: 'fire', charge: 3 }),
  core_earth: I({ name: 'Quake Core', cat: 'core', icon: 'core', c1: '#7a5a32', c2: '#e0c080', w: 0.3, max: 1, desc: 'Raises a spike line that shatters rocks into yield.', core: 'earth', charge: 3 }),
  core_storm: I({ name: 'Storm Core', cat: 'core', icon: 'core', c1: '#3a4ac0', c2: '#c0e0ff', w: 0.3, max: 1, desc: 'Chain lightning. Stronger in rain.', core: 'storm', charge: 4 }),
  core_frost: I({ name: 'Rime Core', cat: 'core', icon: 'core', c1: '#2a8ab0', c2: '#e0ffff', w: 0.3, max: 1, desc: 'Frost nova; freezes shallow water into walkable ice for a while.', core: 'frost', charge: 3 }),
  // knowledge
  blueprint: I({ name: 'Blueprint', cat: 'bp', icon: 'scroll', c1: '#3a5a8a', c2: '#e0e8f0', w: 0.05, max: 1, desc: 'Use to learn the recipe it describes. Consumed once.' }),
  wolf_fang: I({ name: 'Wolf Fang (specimen)', cat: 'res', icon: 'fang', c1: '#d0c8b0', c2: '#fff', w: 0.1, max: 10, desc: 'Dropped now and then by a Greyfang Wolf. Study one at a Research Table to learn the Fur Cloak recipe; the specimen is used up.', specimen: 'fur_cloak' }),
  crawler_optic: I({ name: 'Crawler Optic (specimen)', cat: 'res', icon: 'gem', c1: '#a01e1e', c2: '#ff8a6a', w: 0.1, max: 10, desc: 'Dropped now and then by a Scrap Crawler. Study one at a Research Table to learn the Filter Mask recipe; the specimen is used up. Also an ingredient of Spirit Essence.', specimen: 'gas_mask' }),
  boar_tusk: I({ name: 'Boar Tusk (specimen)', cat: 'res', icon: 'fang', c1: '#c0a070', c2: '#fff0d0', w: 0.1, max: 10, desc: 'Dropped now and then by a Bristleback Boar. Study one at a Research Table to learn the Machete recipe; the specimen is used up.', specimen: 'machete' }),
  beetle_horn: I({ name: 'Beetle Horn (specimen)', cat: 'res', icon: 'fang', c1: '#5a2a1e', c2: '#e06a3a', w: 0.1, max: 10, desc: 'Dropped now and then by a Cinder Beetle. Study one at a Research Table to learn the Chitin Plate recipe; the specimen is used up.', specimen: 'chitin_armor' }),
  keycard: I({ name: 'Vault Keycard', cat: 'misc', icon: 'card', c1: '#2a6a5a', c2: '#a0f0d0', w: 0.05, max: 5, desc:'Retired with the final item set (round 2). Row kept only so old saves and frozen recipes still parse; nothing issues or consumes it.' }),
  // PA1 R1: only the RECIPE is retired. The item keeps `fuel: 60` — a canister is still what a
  // furnace, generator and motorbike burn, and `stationBurnable` / `isStationFuel` read this field.
  fuel_can: I({ name: 'Fuel Canister', cat: 'misc', icon: 'can', c1: '#a03a1e', c2: '#f0c060', w: 1.5, max: 5, desc: 'Fuels generators and motorbikes. Refined from Crude Petroleum at an Oil Refinery. NOT station kindling — a campfire, furnace, refinery or research table burns solid fuel, never a canister. A packed motorbike ships dry: its first canister is made separately.', fuel: 60 }),
  // Ragnarok & profile
  rcash: I({ name: 'Ragnarok Cash', cat: 'cash', icon: 'coin', c1: '#b07a1e', c2: '#ffe27a', w: 0.01, max: 999, desc: 'Physical, unsecured. Can be lost. Deposit in an owned Escrow Chest.' }),
  escrow_chest: I({ name: 'Escrow Chest', vi: 'Rương ký gửi', cat: 'kit', icon: 'chest', c1: '#5a3a7a', c2: '#ffd040', w: 4, max: 1, desc: 'Escrow chest. Place on owned land, then deposit physical Ragnarok cash into your profile.', place: 'escrow' }),
  vehicle_frame: I({ name:'Utility Frame', cat:'res', icon:'scrap', c1:'#706c5f', c2:'#c6bca0', w:4, max:5, desc:'Welded frame for the motorbike.' }),
  vehicle_drive: I({ name:'Motor Drive', cat:'res', icon:'gear', c1:'#625e58', c2:'#c8bca1', w:3, max:5, desc:'Gear and plate drive assembly for the utility motorbike.' }),
  // B01 industrial intermediates (SOH_PROVISIONAL; historical v5 ratios are documented in B01 ledger, not copied).
  refined_iron_ingot: I({ name:'Refined Iron Ingot', cat:'res', icon:'rfingot', c1:'#8f9fb3', c2:'#f2f8ff', w:1, max:40, desc:'Furnace-refined iron. Needed for pipe and plate.' }),
  metal_pipe: I({ name:'Metal Pipe', cat:'res', icon:'pipe', c1:'#5f6a74', c2:'#b8c4cc', w:1.2, max:20, desc:'Pipe section: the tubing of every Utility Frame. One paid bench cycle makes TWO sections. Recyclable at the Foundry Recycler: one section back into 1 Refined Iron Ingot, and the Machine Part spent to make it is NOT returned — so pipe never loops.' }),
  metal_blade: I({ name:'Metal Blade', cat:'res', icon:'blade', c1:'#7d8a96', c2:'#eef4f8', w:0.8, max:20, desc:'Cut blade stock: the edge of the Salvager Axe, and an optional refit for the Iron Sword and Reinforced Spear.' }),
  mechanical_gear: I({ name:'Mechanical Gear', cat:'res', icon:'mgear', c1:'#6b6f76', c2:'#d6c27a', w:0.8, max:20, desc:'Precision gear for motor drives and powered mechanisms.' }),
  iron_plate: I({ name:'Iron Plate', cat:'res', icon:'plate', c1:'#4f5a63', c2:'#c9d1d8', w:1.5, max:20, desc:'Plate patch for a damaged wall or door (Shift+click when repairing): restores up to 25% of its max HP per plate. Not a permanent reinforcement.' }),
  motorbike_kit: I({ name:'Utility Motorbike (packed)', cat:'kit', icon:'cart', c1:'#4d7180', c2:'#e4c475', w:12, max:1, dur:200, desc:'Packed dry: frame, two gears, three iron plates and refined-iron stock. No fuel is packaged — place it, then refuel with a real Fuel Canister.', place:'motorbike' }),
  cart_kit: I({ name: 'Hand Cart (packed)', cat: 'kit', icon: 'cart', c1: '#7a5a32', c2: '#c0c8d0', w: 6, max: 1, desc: 'Place to unpack a cargo cart.', place: 'cart' }),
  // elder stones (unique per run)
  stone_frost: I({ name: 'Stone of Rime', cat: 'stone', icon: 'relic', c1: '#3a8ad0', c2: '#e0ffff', w: 1, max: 1, desc: 'Taken from the Glacier Matron.' }),
  stone_magma: I({ name: 'Stone of Cinder', cat: 'stone', icon: 'relic', c1: '#c03a1e', c2: '#ffd070', w: 1, max: 1, desc: 'Taken from the Caldera Titan.' }),
  stone_bog: I({ name: 'Stone of Mire', cat: 'stone', icon: 'relic', c1: '#4a7a2a', c2: '#d0f080', w: 1, max: 1, desc: 'Taken from the Mire Mother.' }),
  stone_grove: I({ name: 'Stone of Roots', cat: 'stone', icon: 'relic', c1: '#2a6a2a', c2: '#a0e070', w: 1, max: 1, desc: 'Taken from the Elder Treant.' }),
  stone_tide: I({ name: 'Stone of Tides', cat: 'stone', icon: 'relic', c1: '#1e5a9a', c2: '#80e0ff', w: 1, max: 1, desc: 'Taken from the Tide Serpent.' }),
  stone_rust: I({ name: 'Stone of Rust', cat: 'stone', icon: 'relic', c1: '#8a4a1e', c2: '#f0a050', w: 1, max: 1, desc: 'Taken from the Rust Colossus.' }),
  // Six Primordial Elder stones (Veyra elderSchemaVersion=2; unique per run, canonical 6-domain bijection)
  stone_surtur: I({ name: 'Stone of Surtur', cat: 'stone', icon: 'relic', c1: '#d8421e', c2: '#ffd470', w: 1, max: 1, desc: 'Primordial cinder-heart claimed from Surtur in the Volcanic Core.' }),
  stone_typhon: I({ name: 'Stone of Typhon', cat: 'stone', icon: 'relic', c1: '#6a48b8', c2: '#d6b8ff', w: 1, max: 1, desc: 'Primordial storm-eye claimed from Typhon at the Tempest Lair.' }),
  stone_aion: I({ name: 'Stone of Aion', cat: 'stone', icon: 'relic', c1: '#c89a38', c2: '#fff2b2', w: 1, max: 1, desc: 'Primordial hourglass-seed claimed from Aion in the Elderwood.' }),
  stone_atlas: I({ name: 'Stone of Atlas', cat: 'stone', icon: 'relic', c1: '#5a7690', c2: '#d8ecff', w: 1, max: 1, desc: 'Primordial keystone claimed from Atlas at the Gate of Pillars.' }),
  stone_argus: I({ name: 'Stone of Argus', cat: 'stone', icon: 'relic', c1: '#2e9ab8', c2: '#c8ffff', w: 1, max: 1, desc: 'Primordial panopticon lens claimed from Argus in the Hall of Eyes.' }),
  stone_anubis: I({ name: 'Stone of Anubis', cat: 'stone', icon: 'relic', c1: '#8e6a24', c2: '#ffe49a', w: 1, max: 1, desc: 'Primordial scale-seal claimed from Anubis in the Necropolis.' }),
  // SOH_PROVISIONAL: Wildlife & Husbandry items (strictly run-local)
  lead_rope: I({ name: 'Taming Lead', cat: 'tool', icon: 'rope', c1: '#b89456', c2: '#f0dcb0', w: 0.35, max: 5, desc: 'Calm and lead a tamable wild animal (Boar, Deer, Hare, or Black Grouse) into an enclosed pen.' }),
  animal_feed: I({ name: 'Fodder Bundle', cat: 'res', icon: 'fiber', c1: '#8e8a3a', c2: '#e2d878', w: 0.25, max: 40, desc: 'Bundled fiber and seeds for penned livestock in a Feed & Water Trough.' }),
  feather: I({ name: 'Grouse Feather', cat: 'res', icon: 'fiber', c1: '#3a3848', c2: '#c8c4d8', w: 0.03, max: 60, desc: 'Flight feather shed by Black Grouse; improves arrow fletching.' }),
  grouse_egg: I({ name: 'Grouse Egg', cat: 'food', icon: 'berry', c1: '#b8a888', c2: '#f4efe2', w: 0.12, max: 20, desc: 'Nutritious speckled egg laid by fed penned Black Grouse.', food: { hunger: 16, thirst: 4, hp: 4 } }),
  // SOH_PROVISIONAL: Unique run-local optional Side Boss rewards (max 1 per run per boss; zero Ragnarok cash)
  relic_shaleheart: I({ name: 'Shaleheart Coreplate', cat: 'armor', icon: 'armor', c1: '#5a5248', c2: '#7ef2ff', w: 3.2, max: 1, slot: 'body', armor: 0.38, cold: 6, desc: 'Run-local crystal-veined quarry carapace taken from Greyback Shaleheart (-38% damage).' }),
  ronin_nodachi: I({ name: 'Oathless Nodachi', cat: 'weapon', icon: 'sword', c1: '#dfe6f2', c2: '#b0326a', w: 1.8, max: 1, dmg: 31, reach: 34, arc: 1.85, swing: 340, dur: 420, power: { plant: 2 }, repair: { station: 'workbench', cost: [['refined_iron_ingot', 1], ['leather', 1]] }, desc: 'Run-local long-bladed nodachi claimed from the Oathless Ronin.' }),
  tidemarshal_trident: I({ name: 'Saltwick Trident', cat: 'weapon', icon: 'spear', c1: '#4aa8d8', c2: '#d8f8ff', w: 1.9, max: 1, dmg: 28, reach: 38, arc: 0.78, swing: 360, dur: 400, power: { plant: 2 }, repair: { station: 'workbench', cost: [['iron_ingot', 2], ['shell', 2]] }, desc: 'Run-local brine-tempered polearm of the Saltwick Tidemarshal.' }),
  custodian_lantern: I({ name: 'Archive Lantern', cat: 'tool', icon: 'torch', c1: '#8e96d8', c2: '#eef2ff', w: 0.6, max: 1, dmg: 12, reach: 20, arc: 1.3, swing: 320, dur: 480, light: 125, repair: { station: 'workbench', cost: [['glass', 1], ['spares', 1]] }, desc: 'Run-local silver-violet ward lantern of the Pale Custodian. Steady wide light.' }),
};

// ---------- Sources (K3) ----------
/** R8D: a source's typed extraction-quality contract. Only a capability the caller names may use it; the caller never supplies rates. */
export type ExtractionCapability = 'playerTool' | 'environment';
export interface QualityBonus { capability: 'playerTool'; power: Mat; tiers: { minPower: number; item: string; chance: number }[] }
/** R9: renewable wild plants only. `regrowClass` picks the seasonal growth table (crop or herb). */
export type RegrowClass = 'crop' | 'herb';
export interface SourceDef { name: string; mat: Mat; hp: number; stock: number; yields: [string, number][]; bonus?: [string, number][]; qualityBonus?: QualityBonus; block: boolean; regrow?: number; regrowClass?: RegrowClass; art: string; tall?: boolean; placement?: SourcePlacementRule[];
  /** G1A: target-specific harvest damage per tool id. When present it REPLACES `power[mat]` for this source only, so global tool power and combat damage stay untouched. Unlisted tools fall back to min(1, power[mat]); bare hands do nothing. */
  harvestBy?: Record<string, number> }
/** G1A: harvest damage against the three industrial salvage sources only (SOH_PROVISIONAL test tuning). */
/* Creator ruling 2026-11-23 (follow Last Island): natural nodes belong to the axe line; the melee line (Wood Club, Cleaver, Machete) is what works the roadside.
 * The pickaxes were later retired into the axes (Creator ruling on build 98ee24ac); an unlisted axe falls back to 1 like every unlisted tool. */
export const G1A_HARVEST: Record<string, number> = { stone_axe: 1, knife: 2, wood_club: 2, cleaver: 3, machete: 4 };
export const INDUSTRIAL_SALVAGE = ['road_salvage_bale', 'road_relay_wreck', 'road_fuel_rack'] as const;
export const isIndustrialSalvage = (k: string | null | undefined): boolean => !!k && (INDUSTRIAL_SALVAGE as readonly string[]).includes(k);
/** Any HP salvage source, legacy or G1A — for spawn/diagnostic "is there salvage nearby" checks. */
export const isSalvageSource = (k: string | null | undefined): boolean => k === 'scrap' || k === 'wreck' || isIndustrialSalvage(k);

export const SOURCES: Record<string, SourceDef> = {
  oak: { name: 'Oak', mat: 'wood', hp: 18, stock: 6, yields: [['wood', 1]], block: true, art: 'oak', tall: true },
  pine: { name: 'Pine', mat: 'wood', hp: 16, stock: 5, yields: [['wood', 1]], block: true, art: 'pine', tall: true },
  snowpine: { name: 'Snow Pine', mat: 'wood', hp: 16, stock: 5, yields: [['wood', 1]], block: true, art: 'snowpine', tall: true },
  palm: { name: 'Palm', mat: 'wood', hp: 12, stock: 4, yields: [['wood', 1]], bonus: [['fiber', 0.5]], block: true, art: 'palm', tall: true },
  willow: { name: 'Mire Willow', mat: 'wood', hp: 14, stock: 4, yields: [['wood', 1]], bonus: [['fiber', 0.4]], block: true, art: 'willow', tall: true },
  deadtree: { name: 'Charred Tree', mat: 'wood', hp: 8, stock: 3, yields: [['charcoal', 1]], block: true, art: 'dead', tall: true },
  rock: { name: 'Boulder', mat: 'stone', hp: 18, stock: 6, yields: [['stone', 1]], block: true, art: 'rock' },
  // R8D: per stock unit taken by a player swing. Iron Axe (ore power 5) 8%; Salvager Axe (ore 8) 12%; Stone Axe (2) none. (The axes took these numbers over from the pickaxes.)
  iron: { name: 'Iron Vein', mat: 'ore', hp: 24, stock: 5, yields: [['iron_ore', 1]], bonus: [['stone', 0.5]], qualityBonus: { capability: 'playerTool', power: 'ore', tiers: [{ minPower: 5, item: 'rich_iron_ore', chance: 0.08 }, { minPower: 8, item: 'rich_iron_ore', chance: 0.12 }] }, block: true, art: 'iron' },
  /* Item set v2 r2: the map kind `coalv` (placed, digest-pinned) is no longer a coal seam. It is a dark pyrite seam: iron ore with sulfur. */ coalv: { name: 'Pyrite Seam', mat: 'ore', hp: 20, stock: 5, yields: [['iron_ore', 1]], bonus: [['sulfur', 0.5]], block: true, art: 'coal' },
  crystal: { name: 'Frost Crystal', mat: 'ore', hp: 20, stock: 3, yields: [['crystal', 1]], block: true, art: 'crystal' },
  /* Item set v2 r2: no salt chain. The coastal shale is plain rock with fossil shell. */ salt_shale: { name: 'Shell Shale', mat: 'ore', hp: 12, stock: 4, yields: [['stone', 1]], bonus: [['shell', 0.25]], block: true, art: 'crystal', placement: [{ terrain: 'sand', chance: 0.24 }] },
  sulfur: { name: 'Sulfur Vent', mat: 'ore', hp: 14, stock: 3, yields: [['sulfur', 1]], block: true, art: 'sulfur' },
  bush: { name: 'Berry Bush', mat: 'plant', hp: 6, stock: 3, yields: [['berries', 1]], bonus: [['seed_wildberry', 0.3]], block: false, regrow: 420, regrowClass: 'crop', art: 'bush' },
  grass: { name: 'Tall Grass', mat: 'plant', hp: 3, stock: 2, yields: [['fiber', 1]], bonus: [['seed_sunroot', 0.08]], block: false, regrow: 300, regrowClass: 'crop', art: 'grass' },
  reed: { name: 'Reeds', mat: 'plant', hp: 4, stock: 3, yields: [['fiber', 1]], block: false, regrow: 360, regrowClass: 'crop', art: 'reed' },
  herb: { name: 'Bitterleaf', mat: 'plant', hp: 3, stock: 2, yields: [['herb', 1]], bonus: [['seed_bitterleaf', 0.3]], block: false, regrow: 600, regrowClass: 'herb', art: 'herb' },
  mushroom: { name: 'Marsh Caps', mat: 'plant', hp: 3, stock: 2, yields: [['mushroom', 1]], block: false, regrow: 600, regrowClass: 'herb', art: 'mush' },
  scrap: { name: 'Roadside Scrap', mat: 'scrap', hp: 8, stock: 4, yields: [['spares', 1]], bonus: [['tin_can', 0.35], ['needle_tube', 0.1]], block: false, art: 'scrap' },
  wreck: { name: 'Car Wreck', mat: 'scrap', hp: 30, stock: 8, yields: [['spares', 1]], bonus: [['spares', 0.3], ['mechanical_gear', 0.08], ['fuel_can', 0.06], ['metal_pipe', 0.08], ['iron_plate', 0.06], ['tin_can', 0.2], ['electronic_parts', 0.15], ['electric_resistor', 0.12]], block: true, art: 'wreck' },
  // G1A (SOH_PROVISIONAL, in-house tuning — not Last Island figures): the three industrial salvage archetypes that replace
  // `scrap`/`wreck` in NEW Veyra placement (sourceMap.rules 4). Legacy rows above stay for old saves and non-Veyra layouts.
  // Bale pipe/plate rolls: KEPT by Control Tower decision (G1A-R1). Deliberate source-route preservation: the legacy Car Wreck was
  // the only world node for Metal Pipe / Iron Plate on Veyra, both are existing master items with policy BOTH (also made at a
  // level-2 bench), and pressed industrial scrap is a plausible origin. Whole-map expectation vs legacy: pipe -18%, plate -12%.
  // G1A-R1 (measured, evidence/g1a/economy.json + play-compare.json):
  //   * Bale / Relay Wreck give 2 Parts per stock unit (was 1). At 1 the whole-map Parts expectation fell by more than half and
  //     the same scavenging bot needed twice the nodes; at 2 (with the rack below) it is about -15% on paper and equal-or-better in play to 60 Parts.
  //   * Relay Wreck: Electronic Parts 25% / Resistor 20% / Gear 14% per unit (were 15 / 12 / 6). The trio has fewer nodes and
  //     fewer units than Scrap + Wreck, and only a quarter of them are Relay Wrecks, so the old rates left the map with about
  //     half its found components; these bring the whole-map expectation back to within a few percent of legacy, not above.
  //   * Fuel Rack: 1 Part per unit for certain (was a 40% roll) and Fuel Canister 20% per unit (was 6%). A rack with no fuel is
  //     still worth the swings (2 tins + 2 Parts); 36% of racks hold at least one can (was 12%). The map total of found fuel
  //     stays BELOW the legacy wrecks, so it never outgrows the Oil Pump -> Refinery route. No crude, no new item.
  road_salvage_bale: { name: 'Salvage Bale', mat: 'scrap', hp: 9, stock: 3, yields: [['spares', 2]], bonus: [['tin_can', 0.25], ['needle_tube', 0.07], ['metal_pipe', 0.05], ['iron_plate', 0.04]], block: true, art: 'salvage_bale', harvestBy: G1A_HARVEST },
  road_relay_wreck: { name: 'Relay Wreck', mat: 'scrap', hp: 12, stock: 3, yields: [['spares', 2]], bonus: [['electronic_parts', 0.25], ['electric_resistor', 0.2], ['mechanical_gear', 0.14]], block: true, art: 'relay_wreck', harvestBy: G1A_HARVEST },
  road_fuel_rack: { name: 'Fuel Rack', mat: 'scrap', hp: 12, stock: 2, yields: [['tin_can', 1], ['spares', 1]], bonus: [['fuel_can', 0.2]], block: true, art: 'fuel_rack', harvestBy: G1A_HARVEST },
};

// ---------- Creatures (K5) ----------
export interface CreatureDef { name: string; hp: number; dmg: number; speed: number; r: number; sight: number; drops: [string, number, number][]; biome: string; style: string; tell: number; aggro: boolean; night?: boolean; leashTiles?: number; uniqueDrop?: string; tamable?: boolean }
const animals = new Set(['boar','wolf','toad','beetle','crab','deer','hare','grouse','fox']);
export const isAnimal = (type:string) => animals.has(type);
export const passiveWildlife = (type:string) => type==='deer' || type==='hare' || type==='grouse';
export const CREATURES: Record<string, CreatureDef> = {
  boar: { name: 'Bristleback Boar', hp: 40, dmg: 13, speed: 46, r: 6, sight: 90, drops: [['meat', 2, 1], ['hide', 1, 1], ['animal_fat', 1, 0.8], ['boar_tusk', 1, 0.3]], biome: 'meadow', style: 'charge', tell: 650, aggro: false, tamable: true },
  wolf: { name: 'Greyfang Wolf', hp: 30, dmg: 9, speed: 74, r: 6, sight: 120, drops: [['meat', 1, 1], ['fur', 2, 1], ['wolf_fang', 1, 0.4]], biome: 'forest', style: 'lunge', tell: 380, aggro: true },
  toad: { name: 'Mire Toad', hp: 30, dmg: 10, speed: 30, r: 6, sight: 90, drops: [['gland', 1, 1], ['meat', 1, 0.6]], biome: 'marsh', style: 'tongue', tell: 700, aggro: true },
  crawler: { name: 'Scrap Crawler', hp: 44, dmg: 8, speed: 40, r: 6, sight: 130, drops: [['spares', 3, 1], ['electronic_parts', 1, 0.5], ['crawler_optic', 1, 0.35]], biome: 'toxic', style: 'shoot', tell: 600, aggro: true },
  beetle: { name: 'Cinder Beetle', hp: 52, dmg: 15, speed: 36, r: 7, sight: 100, drops: [['chitin', 2, 1], ['sulfur', 1, 0.6], ['beetle_horn', 1, 0.3]], biome: 'ash', style: 'burrow', tell: 900, aggro: true },
  crab: { name: 'Shore Crab', hp: 24, dmg: 7, speed: 42, r: 5, sight: 70, drops: [['shell', 1, 1], ['meat', 1, 0.8]], biome: 'sand', style: 'pinch', tell: 420, aggro: false },

  // SOH_PROVISIONAL: 9 Veyra Ordinary Creatures (verified recovery sprites; knife-defensible telegraphs; zero rcash)
  vampire_1: { name: 'Dusk Stray', hp: 38, dmg: 11, speed: 60, r: 6, sight: 115, drops: [['cloth', 1, 0.85], ['herb', 1, 0.65], ['hide', 1, 0.5]], biome: 'forest', style: 'lunge', tell: 440, aggro: true, night: true, leashTiles: 24 },
  vampire_2: { name: 'Blood Archivist', hp: 52, dmg: 14, speed: 56, r: 6, sight: 125, drops: [['cloth', 2, 0.9], ['herb', 2, 0.7], ['crystal', 1, 0.45], ['needle_tube', 1, 0.4]], biome: 'ruin', style: 'slash_step', tell: 480, aggro: true, night: true, leashTiles: 26 },
  vampire_3: { name: 'Crimson Warden', hp: 74, dmg: 18, speed: 52, r: 7, sight: 135, drops: [['crystal', 1, 0.85], ['cloth', 2, 0.8], ['iron_ingot', 1, 0.45], ['essence_spirit', 1, 0.35]], biome: 'crypt', style: 'cleave', tell: 560, aggro: true, night: true, leashTiles: 28 },
  orc_1: { name: 'Scrap Gnawer', hp: 42, dmg: 12, speed: 54, r: 6, sight: 105, drops: [['spares', 1, 0.9], ['fiber', 2, 0.7], ['meat', 1, 0.5], ['electronic_parts', 1, 0.3]], biome: 'scrap', style: 'lunge', tell: 440, aggro: true, leashTiles: 22 },
  orc_2: { name: 'Bridge Raider', hp: 58, dmg: 15, speed: 56, r: 7, sight: 120, drops: [['spares', 1, 0.9], ['plank', 1, 0.6], ['hide', 1, 0.65], ['iron_ore', 1, 0.45]], biome: 'road', style: 'charge', tell: 500, aggro: true, leashTiles: 26 },
  orc_3: { name: 'Ironvein Marauder', hp: 82, dmg: 19, speed: 48, r: 8, sight: 120, drops: [['iron_ore', 2, 0.9], ['charcoal', 1, 0.7], ['spares', 1, 0.75], ['iron_ingot', 1, 0.4]], biome: 'quarry', style: 'slam', tell: 600, aggro: true, leashTiles: 26 },
  slime_1: { name: 'Lake Droplet', hp: 28, dmg: 8, speed: 44, r: 6, sight: 76, drops: [['herb', 1, 0.8], ['berries', 2, 0.6]], biome: 'lake', style: 'spit_hop', tell: 460, aggro: true, leashTiles: 18 },
  slime_2: { name: 'Reagent Ooze', hp: 46, dmg: 12, speed: 46, r: 7, sight: 96, drops: [['gland', 1, 0.85], ['sulfur', 1, 0.65], ['herb', 1, 0.6]], biome: 'marsh', style: 'acid_pool', tell: 500, aggro: true, leashTiles: 20 },
  slime_3: { name: 'Cinder Core', hp: 64, dmg: 16, speed: 44, r: 7, sight: 106, drops: [['sulfur', 2, 0.9], ['charcoal', 2, 0.8], ['essence_fire', 1, 0.35]], biome: 'ash', style: 'ember_burst', tell: 580, aggro: true, leashTiles: 22 },

  // SOH_PROVISIONAL: 5 Veyra Living Wildlife Species (boar above + deer, hare, grouse, fox)
  deer: { name: 'Meadow Deer', hp: 32, dmg: 6, speed: 68, r: 6, sight: 110, drops: [['meat', 2, 1], ['hide', 2, 1], ['animal_fat', 1, 0.6]], biome: 'meadow', style: 'graze_flee', tell: 500, aggro: false, tamable: true },
  hare: { name: 'Brush Hare', hp: 14, dmg: 3, speed: 76, r: 4, sight: 95, drops: [['meat', 1, 1], ['fur', 1, 0.7]], biome: 'meadow', style: 'graze_flee', tell: 450, aggro: false, tamable: true },
  grouse: { name: 'Black Grouse', hp: 16, dmg: 4, speed: 70, r: 4, sight: 92, drops: [['meat', 1, 1], ['feather', 2, 1], ['grouse_egg', 1, 0.4]], biome: 'marsh', style: 'flush_flee', tell: 450, aggro: false, tamable: true },
  fox: { name: 'Red Fox', hp: 26, dmg: 9, speed: 72, r: 5, sight: 115, drops: [['fur', 1, 1], ['meat', 1, 0.8]], biome: 'forest', style: 'stalk', tell: 400, aggro: false, night: true, leashTiles: 28 },

  // SOH_PROVISIONAL: 4 Optional Side Bosses (retreat-capable optional sites; run-local unique reward gated once per run)
  boss_greyback: { name: 'Greyback Shaleheart', hp: 260, dmg: 22, speed: 34, r: 12, sight: 150, drops: [['stone', 6, 1], ['rich_iron_ore', 2, 1], ['crystal', 2, 1]], uniqueDrop: 'relic_shaleheart', biome: 'quarry', style: 'sideboss_rock', tell: 680, aggro: true, leashTiles: 22 },
  boss_ronin: { name: 'Oathless Ronin', hp: 220, dmg: 24, speed: 60, r: 10, sight: 165, drops: [['refined_iron_ingot', 2, 1], ['cloth', 3, 1], ['spares', 4, 1]], uniqueDrop: 'ronin_nodachi', biome: 'cairns', style: 'sideboss_ronin', tell: 640, aggro: true, leashTiles: 22 },
  boss_tidemarshal: { name: 'Saltwick Tidemarshal', hp: 235, dmg: 20, speed: 50, r: 10, sight: 155, drops: [['shell', 6, 1], ['essence_water', 2, 1]], uniqueDrop: 'tidemarshal_trident', biome: 'coast', style: 'sideboss_water', tell: 600, aggro: true, leashTiles: 22 },
  boss_custodian: { name: 'Pale Custodian', hp: 210, dmg: 21, speed: 56, r: 9, sight: 155, drops: [['cloth', 4, 1], ['spares', 4, 1], ['essence_spirit', 2, 1]], uniqueDrop: 'custodian_lantern', biome: 'academy', style: 'sideboss_maid', tell: 620, aggro: true, leashTiles: 22 },
};

// ---------- Elders (six, optional, geographically distinct) ----------
export interface ElderDef { name: string; title: string; hpLatent: number; hpAwake: number; stone: string; r: number; size: number; color: string; region: string; patterns: string[]; awakePatterns: string[]; dmg: number; speed: number }
export const ELDERS: Record<string, ElderDef> = {
  frost: { name: 'Glacier Matron', title: 'Elder of the White Crown', hpLatent: 320, hpAwake: 620, stone: 'stone_frost', r: 14, size: 40, color: '#9ad8ff', region: 'Frostcrown Peaks', dmg: 18, speed: 30, patterns: ['shardFan', 'frostRing'], awakePatterns: ['shardFan', 'frostRing', 'icePillars', 'shardSpiral'] },
  magma: { name: 'Caldera Titan', title: 'Elder of the Burning Throat', hpLatent: 380, hpAwake: 700, stone: 'stone_magma', r: 16, size: 44, color: '#ff7a3a', region: 'Caldera Wastes', dmg: 22, speed: 24, patterns: ['fissure', 'slam'], awakePatterns: ['fissure', 'slam', 'meteors', 'fissureTriple'] },
  bog: { name: 'Mire Mother', title: 'Elder of Still Water', hpLatent: 300, hpAwake: 560, stone: 'stone_bog', r: 15, size: 40, color: '#9ad050', region: 'Drowned Fen', dmg: 16, speed: 26, patterns: ['spitPools', 'brood'], awakePatterns: ['spitPools', 'brood', 'submerge', 'tongueSweep'] },
  grove: { name: 'Elder Treant', title: 'Elder of the First Wood', hpLatent: 360, hpAwake: 640, stone: 'stone_grove', r: 15, size: 44, color: '#7ad070', region: 'Oldgrowth', dmg: 18, speed: 20, patterns: ['rootLine', 'seedBombs'], awakePatterns: ['rootLine', 'seedBombs', 'rootCage', 'drainTrees'] },
  tide: { name: 'Tide Serpent', title: 'Elder of the Breaking Shore', hpLatent: 300, hpAwake: 580, stone: 'stone_tide', r: 13, size: 40, color: '#5ac8f0', region: 'Serpent Strand', dmg: 18, speed: 50, patterns: ['spit', 'wave'], awakePatterns: ['spit', 'wave', 'dive', 'whirl'] },
  rust: { name: 'Rust Colossus', title: 'Elder of the Dead Foundry', hpLatent: 400, hpAwake: 720, stone: 'stone_rust', r: 15, size: 44, color: '#f0a050', region: 'Dead Foundry', dmg: 20, speed: 22, patterns: ['beam', 'mines'], awakePatterns: ['beam', 'mines', 'beamSweep', 'overload'] },
};

/** Six Primordials for Veyra runs (`elderSchemaVersion = 2`), mapped 1:1 to the 6 canonical Elder domains. */
export const PRIMORDIAL_ELDERS: Record<string, ElderDef> = {
  surtur: { name: 'Surtur', title: 'The World-Burner', hpLatent: 420, hpAwake: 780, stone: 'stone_surtur', r: 18, size: 52, color: '#ff6a2a', region: 'Volcanic Core', dmg: 22, speed: 34, patterns: ['surtur_m_s1', 'surtur_m_s2', 'surtur_m_s3', 'surtur_m_ult'], awakePatterns: ['surtur_u_s1', 'surtur_u_s2', 'surtur_u_s3', 'surtur_u_ult'] },
  typhon: { name: 'Typhon', title: 'Father of All Monsters', hpLatent: 400, hpAwake: 740, stone: 'stone_typhon', r: 17, size: 50, color: '#9c72ff', region: 'Tempest Lair', dmg: 20, speed: 38, patterns: ['typhon_m_s1', 'typhon_m_s2', 'typhon_m_s3', 'typhon_m_ult'], awakePatterns: ['typhon_u_s1', 'typhon_u_s2', 'typhon_u_s3', 'typhon_u_ult'] },
  aion: { name: 'Aion', title: 'The Unmoving Clock', hpLatent: 360, hpAwake: 680, stone: 'stone_aion', r: 16, size: 48, color: '#ffd86a', region: 'Elderwood Sanctum', dmg: 18, speed: 36, patterns: ['aion_m_s1', 'aion_m_s2', 'aion_m_s3', 'aion_m_ult'], awakePatterns: ['aion_u_s1', 'aion_u_s2', 'aion_u_s3', 'aion_u_ult'] },
  atlas: { name: 'Atlas', title: 'Bearer of the Sky-Weight', hpLatent: 450, hpAwake: 820, stone: 'stone_atlas', r: 18, size: 52, color: '#8ac4f0', region: 'Gate of Pillars', dmg: 22, speed: 28, patterns: ['atlas_m_s1', 'atlas_m_s2', 'atlas_m_s3', 'atlas_m_ult'], awakePatterns: ['atlas_u_s1', 'atlas_u_s2', 'atlas_u_s3', 'atlas_u_ult'] },
  argus: { name: 'Argus Panoptes', title: 'The All-Seeing', hpLatent: 350, hpAwake: 660, stone: 'stone_argus', r: 16, size: 48, color: '#5ef0ff', region: 'Hall of Eyes', dmg: 18, speed: 36, patterns: ['argus_m_s1', 'argus_m_s2', 'argus_m_s3', 'argus_m_ult'], awakePatterns: ['argus_u_s1', 'argus_u_s2', 'argus_u_s3', 'argus_u_ult'] },
  anubis: { name: 'Anubis', title: 'Judge of the Feather', hpLatent: 380, hpAwake: 710, stone: 'stone_anubis', r: 16, size: 48, color: '#f0c45a', region: 'The Necropolis', dmg: 20, speed: 38, patterns: ['anubis_m_s1', 'anubis_m_s2', 'anubis_m_s3', 'anubis_m_ult'], awakePatterns: ['anubis_u_s1', 'anubis_u_s2', 'anubis_u_s3', 'anubis_u_ult'] },
};

export const LEGACY_TO_PRIMORDIAL_ELDER: Record<string, string> = {
  magma: 'surtur',
  rust: 'typhon',
  grove: 'aion',
  tide: 'atlas',
  frost: 'argus',
  bog: 'anubis',
};

export const PRIMORDIAL_TO_LEGACY_DOMAIN: Record<string, string> = {
  surtur: 'magma',
  typhon: 'rust',
  aion: 'grove',
  atlas: 'tide',
  argus: 'frost',
  anubis: 'bog',
};

export function lookupElderDef(key: string): ElderDef | undefined {
  return ELDERS[key] ?? PRIMORDIAL_ELDERS[key];
}

/** Maps any legacy (`stone_frost`) or Primordial (`stone_argus`) Elder stone item key to its canonical 6-slot domain. */
export function elderStoneDomain(itemKey: string): string | null {
  for (const [k, d] of Object.entries(ELDERS)) if (d.stone === itemKey) return k;
  for (const [k, d] of Object.entries(PRIMORDIAL_ELDERS)) if (d.stone === itemKey) return PRIMORDIAL_TO_LEGACY_DOMAIN[k] ?? k;
  return null;
}

// Knowledge and equipment are independent: tier never implies a station upgrade.
export const permitsDirectedResearch = (recipe: RecipeDef) => recipe.tier < 3;
// Recovery is a base recipe introduced after older run snapshots were saved.
/** B01-D: the ONLY recipe-knowledge authority is the run-local knowledge.recipes list. These keys are seeded
 * into new runs and migrated into existing saves (persist.validate); no static 'always known' path remains. */
// PA1: building shells are NOT inventory, but physical devices are items until placed.
// Powered Door is deliberately excluded: it needs a separately designed lock/electrical
// module applied to an existing door; it is not a second stand-alone wall tier.
// Keep this explicit list stable for recipe knowledge migration in old saves.
export const DEPLOYABLE_TYPES = [
  'claim','bed_straw','chest_small','chest_large','campfire','furnace',
  'oil_pump','refinery','workbench','research','garden','farm_controller',
  'barrel','feed_trough','base_generator','power_cable','power_switch',
  'pressure_switch','ir_sensor','arrow_turret','bear_trap','spikes',
  'barricade','torch_post'
] as const;
/** Actual wooden Building palette in the current top-down 1-tile physics.
 * The triangle/corner forms have dedicated silhouettes, but do NOT claim
 * fractional tile collision, curved walls or independently built floors.
 * Those require a separate occupancy/multistorey engine contract.
 */
export const PA1_BUILD_PAGES = {
  Foundation:['floor_wood'],
  Wall:['wall_edge_wood','window_edge_wood','door_edge_wood','fence_edge_wood','door_fence_wood'],
  Roof:['roof_thatch'],
} as const;
export const PA1_BASE_GEOMETRY = [
  ...PA1_BUILD_PAGES.Foundation,...PA1_BUILD_PAGES.Wall,...PA1_BUILD_PAGES.Roof
] as const;
export const PA1_UPGRADE_ONLY_GEOMETRY = [
  'floor_stone','floor_iron','wall_edge_stone','wall_edge_iron','window_edge_stone','window_edge_iron',
  'door_edge_stone','door_edge_iron','roof_tile','roof_iron',
  // block pieces of the old kit: reached only by upgrading an old block piece that has not been converted
  'wall_stone','door_iron',
] as const;
/** Block pieces of the kit before 29/11/2026: one whole tile each. The player can no longer place them: the build bar
 *  offers the edge kit only, and a save made with them is converted when it loads (legacy-walls.ts). The engine still
 *  knows them, because survivor camps are raised with them and a converted save must load. */
export const LEGACY_BLOCK_GEOMETRY = [
  'floor_triangle_wood','ceiling_wood','ceiling_triangle_wood','wall_wood','wall_window_wood','wall_doorframe_wood',
  'door_wood','wall_half_wood','wall_pillar_wood','wall_triangle_wood','fence_wood','roof_slope_thatch','roof_corner_thatch',
] as const;
/** Structures taken out of the game, and the live structure a saved one becomes on load.
 *  Creator ruling 2026-11-23: no Plank Wall or Iron-braced (brick) Wall. As in Last Island a base is built in wood
 *  and raised at the Territory Cabinet: Wood Wall, then Stone Wall. Neither retired wall could be placed or reached
 *  by an upgrade, so a save holds one only if it was made by an older build. */
export const RETIRED_STRUCTURES: Readonly<Record<string,string>> = { wall_plank: 'wall_wood', wall_brick: 'wall_stone' };
export const PA1_STRUCTURE_ITEM = (type:string):string|null =>
  type === 'escrow' ? 'escrow_chest' : (DEPLOYABLE_TYPES as readonly string[]).includes(type) ? 'deploy_'+type : null;

/** Items whose numbers are SOH_PROVISIONAL (reversible tuning, no LI parity claim). The marker used to be
 * typed into the player-facing description; Item Ontology V2 keeps it as data so the tooltip reads clean and
 * the ontology manifest still reports `authority_status`. */
export const SOH_PROVISIONAL_ITEMS: readonly string[] = Object.freeze(['lead_rope', 'animal_feed', 'feather', 'grouse_egg', 'relic_shaleheart', 'ronin_nodachi', 'tidemarshal_trident', 'custodian_lantern']);

export const ALWAYS_KNOWN_RECIPES: readonly string[] = ['pump_crude','refinery_fuel','refinery_fuel_batch','vehicle_frame','energy_refined_industrial','energy_basic','energy_refined','essence_fire','essence_nature','essence_water','essence_spirit','core_blast','core_earthmother',...DEPLOYABLE_TYPES.map(k=>'deploy_'+k).filter(id=>!isFamilyGated(id))];

/** The single authority for "what a run knows without paying for it". A family whose gate is
 *  priced AND approved for enforcement is excluded here, and that exclusion is the only way a
 *  formula leaves starter knowledge — new runs and legacy-save re-grants both come through this
 *  function, so a save can never lose a recipe it already paid for or was given. */
export const starterKnowledge = (): string[] => Array.from(new Set([
  ...Object.keys(RECIPES).filter(k => RECIPES[k].base && !isFamilyGated(k)),
  ...ALWAYS_KNOWN_RECIPES.filter(k => !isFamilyGated(k)),
]));
/** Equipment slots, in container order. Indices 0..2 are the pre-v3 layout; legs and feet were appended, so an old
 *  three-slot `eq` container is extended with two empty slots on load and nothing moves. */
export const EQ_SLOTS = ['head', 'body', 'back', 'legs', 'feet'] as const;
export const ARMOR_CAP = 0.6;
/** One authority for what the worn set does. `armor` is the capped general reduction (all four armour pieces add up);
 *  `steady` (legs) and `ground` (feet) are separate effects no other slot can supply, so every piece matters even when
 *  the general cap is already reached. */
export function wornProtection(slots: readonly ({ key: string } | null)[]): { armor: number; steady: number; ground: number } {
  let armor = 0, steady = 0, ground = 0;
  for (const s of slots) if (s) { const d = ITEMS[s.key]; armor += d?.armor || 0; steady = Math.max(steady, d?.steady || 0); ground = Math.max(ground, d?.ground || 0); }
  return { armor: Math.min(ARMOR_CAP, armor), steady: Math.min(0.9, steady), ground: Math.min(0.9, ground) };
}
export const isRecipeKnown = (known: readonly string[], key: string) => known.includes(key);
export const requiredStationLevel = (recipe: RecipeDef): 1 | 2 | 3 => recipe.stationLevel ?? 1;

// ---------- Recipes (K4: one run-local authority) ----------
export type Recipe = RecipeDef;
function refineryRecipe(key: 'single' | 'batch'): RecipeDef {
  const R = BAL.oilRefineryV1.recipes[key];
  const outs = R.outs as [string, number][];
  const [out, qty] = outs[0];
  return { out, qty, ...(outs.length > 1 ? { outs } : {}), ins: R.ins as [string, number][], station: 'refinery', secs: R.secs, base: true, tier: 1 };
}
export const RECIPES: Record<string, Recipe> = {
  // SOH_NEW_TUNED v1. Furnace fuel is separate from consumed input.
  // Item Ontology V2 P3 (rev 3): the Metal Pipe is the tubing of THE frame recipe. The rev-2 plain frame and the
  // rev-2 `vehicle_frame_piped` alternative are frozen in recipe-migration.ts; this line is the former piped BOM.
  vehicle_frame: { out:'vehicle_frame', qty:1, ins:[['metal_pipe',1],['iron_ingot',4],['refined_iron_ingot',2],['spares',4]], station:'workbench', stationLevel:2, secs:22, base:true, tier:1, rev:5 },
  // PA1 v1.2 DRY KIT (docs/design/PA1_OIL_MOBILITY_V1_2_ACCEPTANCE.md §1, superseding the
  // recovered v1.1 row): Frame + Drive + 2 Iron Plate + 2 Fasteners. The kit carries NO
  // fuel — `placeMotorbike` starts at fuel 0 and `vehicleRefuel` consumes one real
  // physical Fuel Can afterwards. Rev 1 (2 raw ingots, paper also charged a can) is frozen.
  motorbike_kit: { out:'motorbike_kit', qty:1, ins:[['vehicle_frame',1],['mechanical_gear',2],['iron_plate',3],['refined_iron_ingot',4]], station:'workbench', stationLevel:3, secs:40, tier:2, rev:4 },
  // SOH_PROVISIONAL v1 Oil Refinery: batch-efficient fuel + dedicated lubricant, distinct from furnace single-pot.
  // Refinery recipes are derived from BAL.oilRefineryV1 (single runtime authority).
  refinery_fuel: refineryRecipe('single'),
  refinery_fuel_batch: refineryRecipe('batch'),
  // B05-R: crude petroleum → fuel canister in the existing refinery (SOH_PROVISIONAL).
  // B05-R: the pump's extraction cycle. No inputs; the source stock is checked and decremented at completion.
  pump_crude: { out: 'crude_petroleum', qty: 1, ins: [], station: 'oil_pump', secs: BAL.oilPumpV1.secs, base: true, tier: 1 },
  energy_basic: { out:'energy_basic', qty:8, ins:[['stone',2],['fiber',2]], station:null, secs:2, base:true, tier:0 },
  energy_refined_industrial: { out:'energy_refined', qty:12, ins:[['crystal',2],['iron_ingot',2],['charcoal',2]], station:'workbench', stationLevel:3, secs:40, base:true, tier:2 },
  energy_refined: { out:'energy_refined', qty:4, ins:[['crystal',1],['iron_ingot',1]], station:'workbench', stationLevel:2, secs:16, base:true, tier:2 },
  essence_fire: { out:'essence_fire', qty:2, ins:[['sulfur',2],['charcoal',1]], station:'workbench', stationLevel:2, secs:16, base:true, tier:2, rev:5 },
  essence_nature: { out:'essence_nature', qty:2, ins:[['herb',2],['seed_bitterleaf',2]], station:'workbench', stationLevel:2, secs:16, base:true, tier:2, rev:4 },
  essence_water: { out:'essence_water', qty:2, ins:[['shell',2],['crystal',1]], station:'workbench', stationLevel:2, secs:16, base:true, tier:2 },
  essence_spirit: { out:'essence_spirit', qty:2, ins:[['crawler_optic',1],['crystal',1]], station:'workbench', stationLevel:2, secs:16, base:true, tier:2 },
  core_blast: { out:'core_blast', qty:1, ins:[['iron_ingot',2],['spares',4],['crystal',1]], station:'workbench', secs:30, base:true, tier:1 },
  core_earthmother: { out:'core_earthmother', qty:1, ins:[['iron_ingot',2],['spares',4],['crystal',1]], station:'workbench', secs:30, base:true, tier:1 },
  core_mjolnir: { out:'core_mjolnir', qty:1, ins:[['iron_ingot',4],['spares',9],['crystal',4],['electronic_parts',2]], station:'workbench', stationLevel:2, secs:50, tier:2, rev:5 },
  core_demon: { out:'core_demon', qty:1, ins:[['iron_ingot',4],['spares',12],['crystal',5],['crawler_optic',2]], station:'workbench', stationLevel:2, secs:55, tier:2 },
  core_meteor: { out:'core_meteor', qty:1, ins:[['iron_ingot',4],['spares',8],['crystal',3],['sulfur',3]], station:'workbench', stationLevel:2, secs:45, tier:2 },
  core_dragon: { out:'core_dragon', qty:1, ins:[['iron_ingot',8],['spares',16],['crystal',6],['sulfur',6]], station:'workbench', stationLevel:3, secs:75, tier:3 },
  core_elsa: { out:'core_elsa', qty:1, ins:[['iron_ingot',3],['spares',8],['crystal',4],['shell',3]], station:'workbench', stationLevel:2, secs:45, tier:2 },
  trail_pack: { out: 'trail_pack', qty: 1, ins: [['cloth', 2], ['leather', 2], ['needle_thread', 2], ['rope', 2]], station: 'workbench', stationLevel: 2, secs: 22, tier: 2, rev: 5 },
  trail_canteen: { out: 'trail_canteen', qty: 1, ins: [['cloth', 2], ['leather', 1], ['glass', 1], ['needle_thread', 1]], station: 'workbench', stationLevel: 2, secs: 20, tier: 2, rev: 5 },
  // PA1 R1: the direct `fuel_can` workbench recipe is RETIRED (v1.2 §2) — a canister is
  // no longer improvised from charcoal + sulfur + glass at a bench. The definition is
  // frozen in recipe-migration.ts so an older queued job or held blueprint still loads.
  // Fuel now comes from `refine_salvaged_oil` (furnace, learned by studying real oil) or
  // the Oil Refinery recipes. `ITEMS.fuel_can.studyRecipe` is removed with it.
  // Item Ontology V2 P4 (rev 3): one Machine Part becomes one Metal Blade. Rev 2 frozen in recipe-migration.ts.
  industrial_axe: { out: 'industrial_axe', qty: 1, ins: [['iron_axe', 1], ['metal_blade', 1], ['refined_iron_ingot', 2], ['metal_pipe', 1]], station: 'workbench', stationLevel: 2, secs: 25, tier: 2, rev: 5 },
  // Recipe revision 7: the Salvager Pick's starter-known Parts route moves to the axe with the rest of the pickaxe's work,
  // so a found Mechanical Gear still has a tool to go into (the Motorbike kit is its other consumer). SOH_PROVISIONAL bill
  // (no Last Island figure; the Creator approved these numbers on 2026-11-24):
  // a Gear and 2 Parts stand in for the Pipe and ONE of the two Refined Iron; the Blade stays because an axe cuts. One Refined
  // Iron has to stay: the recycler's v4 row pays a Salvager Axe in full condition one Refined Iron, and a route that held none
  // would turn plain iron into refined metal (industrial-proof.ts).
  industrial_axe_geared: { out: 'industrial_axe', qty: 1, alias: 'Salvager Axe (geared)', ins: [['iron_axe', 1], ['metal_blade', 1], ['refined_iron_ingot', 1], ['mechanical_gear', 1], ['spares', 2]], station: 'workbench', stationLevel: 2, secs: 25, base: true, tier: 2, rev: 7 },
  // rev 6: ONE spear formula. The old researched bill (2 Iron, 20 s) was strictly dominated by the starter-known alias
  // `reinforced_spear_blade` (1 Iron, 16 s); the alias is retired and its bill lives here, starter-known as it was.
  reinforced_spear: { out: 'reinforced_spear', qty: 1, ins: [['metal_blade', 1], ['iron_ingot', 1], ['wood', 2]], station: 'workbench', stationLevel: 2, secs: 16, base: true, tier: 2, rev: 6 },
  // ---- PA1 R1 cutover (recovered paper v1.1 BOMs, `workbench_ii` rows) ----
  // Rev 1 definitions are frozen in recipe-migration.ts; jobs keep what they paid for.
  metal_pipe: { out: 'metal_pipe', qty: 2, ins: [['refined_iron_ingot', 2], ['spares', 2]], station: 'workbench', stationLevel: 2, secs: 18, base: true, tier: 2, rev: 5 },
  // rev 6: 4 -> 3 Iron. LI prices a blade (30 iron + 15 Parts) well below a gear (50 + 65); at 4 + 1 the SOH blade cost as
  // much as the gear (2 + 3). 3 + 1 restores the order and still exceeds the 2-ingot recycle return (X:blade-v2).
  metal_blade: { out: 'metal_blade', qty: 1, ins: [['iron_ingot', 3], ['spares', 1]], station: 'workbench', stationLevel: 2, secs: 16, base: true, tier: 2, rev: 6 },
  mechanical_gear: { out: 'mechanical_gear', qty: 1, ins: [['iron_ingot', 2], ['spares', 3]], station: 'workbench', stationLevel: 2, secs: 20, base: true, tier: 2, rev: 5 },
  iron_plate: { out: 'iron_plate', qty: 2, ins: [['refined_iron_ingot', 2], ['spares', 2]], station: 'workbench', stationLevel: 2, secs: 18, base: true, tier: 2, rev: 5 },
  // ===== ARENA 1 — item set v2 formulas. Provenance (LI original -> SOH value, reason, impact) for every row is in
  // `LI_RECIPE_LEDGER` (final-item-ledger.ts); nothing here claims to be a verbatim Last Island number unless that
  // ledger says LI_EXACT. =====
  wood_club: { out: 'wood_club', qty: 1, ins: [['wood', 12]], station: null, secs: 3, base: true, tier: 0, rev: 4 },
  cleaver: { out: 'cleaver', qty: 1, ins: [['iron_ingot', 1], ['metal_blade', 1]], station: 'workbench', secs: 14, tier: 1, rev: 4 },
  machete: { out: 'machete', qty: 1, ins: [['iron_ingot', 4], ['metal_blade', 3]], station: 'workbench', stationLevel: 2, secs: 22, tier: 2, rev: 4 },
  needle_thread: { out: 'needle_thread', qty: 2, ins: [['cloth', 2], ['iron_ingot', 1]], station: 'workbench', secs: 10, tier: 1, rev: 4 },
  syringe: { out: 'syringe', qty: 1, ins: [['needle_tube', 1], ['animal_fat', 2], ['iron_ingot', 1]], station: 'workbench', stationLevel: 2, secs: 14, tier: 2, rev: 4 },
  low_quality_fuel: { out: 'fuel_can', qty: 1, alias: 'Fuel Canister (rendered fat)', ins: [['animal_fat', 6], ['cloth', 1]], station: 'furnace', secs: 24, tier: 1, rev: 4 },
  iron_plate_helmet: { out: 'iron_plate_helmet', qty: 1, ins: [['iron_plate', 1], ['hide', 3], ['needle_thread', 3]], station: 'workbench', stationLevel: 2, secs: 24, tier: 2, rev: 4 },
  iron_plate_chest: { out: 'iron_plate_chest', qty: 1, ins: [['iron_plate', 3], ['hide', 4], ['needle_thread', 3]], station: 'workbench', stationLevel: 2, secs: 30, tier: 2, rev: 4 },
  // rev 6 (knowledge only, bills unchanged): the four Refined Iron pieces are tier 2 so a Research Table can study them
  // directly; at tier 3 they could only come from random tinkering and no blueprint source exists.
  refined_iron_helmet: { out: 'refined_iron_helmet', qty: 1, ins: [['refined_iron_ingot', 3], ['hide', 5], ['needle_thread', 6]], station: 'workbench', stationLevel: 2, secs: 30, tier: 2, rev: 4 },
  refined_iron_chest: { out: 'refined_iron_chest', qty: 1, ins: [['refined_iron_ingot', 5], ['hide', 5], ['needle_thread', 8]], station: 'workbench', stationLevel: 2, secs: 38, tier: 2, rev: 4 },
  // Item set v3 (rev 5): leg and foot armour. LI numbers scaled by the same unit rule as the helmet / chest rows.
  wooden_ladder: { out: 'wooden_ladder', qty: 1, ins: [['wood', 12], ['rope', 1]], station: 'workbench', secs: 14, tier: 1, rev: 5 },
  steel_folding_ladder: { out: 'steel_folding_ladder', qty: 1, ins: [['refined_iron_ingot', 6], ['wooden_ladder', 1], ['mechanical_gear', 1]], station: 'workbench', stationLevel: 2, secs: 30, tier: 2, rev: 5 },   // tier 2 so the Research Table can study it directly (round 2: a tier-3 formula is only ever found by random tinkering)
  large_furnace: { out: 'large_furnace', qty: 1, ins: [['stone', 36], ['iron_ingot', 8], ['iron_plate', 4], ['charcoal', 4]], station: 'workbench', stationLevel: 2, secs: 40, tier: 2, rev: 5 },   // tier 2 so the Research Table can study it directly (round 2: a tier-3 formula is only ever found by random tinkering)
  iron_plate_pants: { out: 'iron_plate_pants', qty: 1, ins: [['iron_plate', 2], ['hide', 3], ['needle_thread', 3]], station: 'workbench', stationLevel: 2, secs: 26, tier: 2, rev: 5 },
  iron_plate_boots: { out: 'iron_plate_boots', qty: 1, ins: [['iron_plate', 1], ['hide', 3], ['needle_thread', 3]], station: 'workbench', stationLevel: 2, secs: 22, tier: 2, rev: 5 },
  refined_iron_legs: { out: 'refined_iron_legs', qty: 1, ins: [['refined_iron_ingot', 3], ['hide', 5], ['needle_thread', 6]], station: 'workbench', stationLevel: 2, secs: 32, tier: 2, rev: 5 },
  refined_iron_boots: { out: 'refined_iron_boots', qty: 1, ins: [['refined_iron_ingot', 3], ['hide', 5], ['needle_thread', 6]], station: 'workbench', stationLevel: 2, secs: 28, tier: 2, rev: 5 },
  dried_meat: { out: 'dried_meat', qty: 1, ins: [['meat', 1]], station: 'campfire', secs: 20, base: true, tier: 0, rev: 4 },
  grilled_mushroom: { out: 'grilled_mushroom', qty: 1, ins: [['mushroom', 1]], station: 'campfire', secs: 6, base: true, tier: 0, rev: 4 },
  mushroom_soup: { out: 'mushroom_soup', qty: 1, ins: [['mushroom', 5], ['tin_can', 1]], station: 'campfire', secs: 14, base: true, tier: 0, rev: 4 },
  canned_meat: { out: 'canned_meat', qty: 1, ins: [['meat', 3], ['tin_can', 1]], station: 'campfire', secs: 18, base: true, tier: 0, rev: 4 },
  fruit_juice: { out: 'fruit_juice', qty: 1, ins: [['berries', 3]], station: null, secs: 2, base: true, tier: 0, rev: 4 },
  fruit_wine: { out: 'fruit_wine', qty: 1, ins: [['berries', 5], ['tin_can', 1]], station: 'campfire', secs: 30, base: true, tier: 0, rev: 4 },
  jam: { out: 'jam', qty: 1, ins: [['berries', 10], ['cloth', 1], ['tin_can', 1]], station: 'campfire', secs: 20, base: true, tier: 0, rev: 4 },
  rope: { out: 'rope', qty: 1, ins: [['fiber', 3]], station: null, secs: 1, base: true, tier: 0 },
  lead_rope: { out: 'lead_rope', qty: 1, ins: [['rope', 2], ['berries', 2]], station: null, secs: 2, base: true, tier: 0 },
  animal_feed: { out: 'animal_feed', qty: 3, ins: [['fiber', 3], ['seed_wildberry', 1]], station: null, secs: 2, base: true, tier: 0, rev: 4 },
  arrow_fletched: { out: 'arrow', qty: 8, alias: 'Arrow (fletched)', ins: [['wood', 1], ['stone', 1], ['feather', 1]], station: 'workbench', secs: 4, base: true, tier: 1 },
  torch: { out: 'torch', qty: 1, ins: [['wood', 1], ['fiber', 2]], station: null, secs: 1, base: true, tier: 0 },
  // Play test 2026-11-29: the first tool no longer needs a Rope (an extra craft the survivor had to discover before they
  // could chop anything). The fiber goes in directly; the amount is the same three a Rope was twisted from.
  stone_axe: { out: 'stone_axe', qty: 1, ins: [['wood', 3], ['stone', 3], ['fiber', 3]], station: null, secs: 2, base: true, tier: 0 },
  wood_spear: { out: 'wood_spear', qty: 1, ins: [['wood', 4], ['rope', 1]], station: null, secs: 2, base: true, tier: 0 },
  bandage: { out: 'bandage', qty: 1, ins: [['fiber', 4]], station: null, secs: 1, base: true, tier: 0 },
  water_flask: { out: 'water_flask', qty: 1, ins: [['hide', 2], ['rope', 1]], station: null, secs: 2, base: true, tier: 0 },
  cooked_meat: { out: 'cooked_meat', qty: 1, ins: [['meat', 1]], station: 'campfire', secs: 8, base: true, tier: 0 },
  charcoal: { out: 'charcoal', qty: 1, ins: [['wood', 2]], station: 'campfire', secs: 12, base: true, tier: 0 },
  stew: { out: 'stew', qty: 1, ins: [['crop', 2], ['meat', 1], ['herb', 1]], station: 'campfire', secs: 14, tier: 1 },
  iron_ingot: { out: 'iron_ingot', qty: 1, ins: [['iron_ore', 1]], station: 'furnace', secs: 10, base: true, tier: 0 },
  refined_iron_ingot: { out: 'refined_iron_ingot', qty: 2, ins: [['iron_ingot', 3], ['charcoal', 2]], station: 'furnace', secs: 20, base: true, tier: 1, rev: 5 },
  refined_iron_rich: { out: 'refined_iron_ingot', qty: 2, ins: [['rich_iron_ore', 1], ['charcoal', 2]], station: 'furnace', secs: 14, base: true, tier: 1, rev: 5 },
  shell_glass: { out: 'glass', qty: 1, ins: [['stone', 2], ['shell', 2]], station: 'furnace', secs: 16, base: true, tier: 1 },
  glass: { out: 'glass', qty: 1, ins: [['crystal', 1], ['stone', 1]], station: 'furnace', secs: 14, tier: 2 },
  leather: { out: 'leather', qty: 1, ins: [['hide', 1]], station: 'workbench', secs: 8, base: true, tier: 0 },
  cloth: { out: 'cloth', qty: 1, ins: [['fiber', 6]], station: 'workbench', secs: 8, base: true, tier: 0 },
  // rev 6 (knowledge only): starter-known. The better fletched arrow was starter-known while this plainer one needed study.
  arrow: { out: 'arrow', qty: 6, ins: [['wood', 1], ['stone', 1], ['fiber', 1]], station: 'workbench', secs: 5, base: true, tier: 1 },
  bow: { out: 'bow', qty: 1, ins: [['wood', 5], ['rope', 3]], station: 'workbench', secs: 12, tier: 1 },
  plank: { out: 'plank', qty: 1, ins: [['wood', 2]], station: 'workbench', secs: 6, base: true, tier: 1 },
  iron_axe: { out: 'iron_axe', qty: 1, ins: [['iron_ingot', 3], ['wood', 2], ['leather', 1]], station: 'workbench', secs: 15, base: true, tier: 1 },
  leather_armor: { out: 'leather_armor', qty: 1, ins: [['leather', 5], ['rope', 2]], station: 'workbench', secs: 15, tier: 1 },
  chitin_armor: { out: 'chitin_armor', qty: 1, ins: [['chitin', 6], ['leather', 2]], station: 'workbench', secs: 20, tier: 3 },
  fur_cloak: { out: 'fur_cloak', qty: 1, ins: [['fur', 4], ['rope', 2]], station: 'workbench', secs: 14, tier: 2 },
  gas_mask: { out: 'gas_mask', qty: 1, ins: [['glass', 1], ['cloth', 2], ['spares', 3]], station: 'workbench', secs: 16, tier: 2 },
  scrap_helm: { out: 'scrap_helm', qty: 1, ins: [['iron_ingot', 2], ['leather', 1]], station: 'workbench', secs: 12, tier: 1, rev: 5 },
  medkit: { out: 'medkit', qty: 1, ins: [['bandage', 2], ['herb', 2]], station: 'workbench', secs: 8, tier: 1 },
  antirad: { out: 'antirad', qty: 1, ins: [['gland', 1], ['herb', 2]], station: 'workbench', secs: 10, tier: 2 },
  cart_kit: { out: 'cart_kit', qty: 1, ins: [['wood', 24], ['iron_ingot', 3], ['rope', 4]], station: 'workbench', secs: 25, tier: 1 },
  core_fire: { out: 'core_fire', qty: 1, ins: [['sulfur', 3], ['spares', 8], ['crystal', 1]], station: 'workbench', secs: 40, tier: 3 },
  core_earth: { out: 'core_earth', qty: 1, ins: [['iron_ingot', 3], ['spares', 8], ['crystal', 1]], station: 'workbench', secs: 40, tier: 3 },
  core_storm: { out: 'core_storm', qty: 1, ins: [['glass', 2], ['spares', 10], ['crystal', 1]], station: 'workbench', secs: 40, tier: 3 },
  core_frost: { out: 'core_frost', qty: 1, ins: [['crystal', 3], ['spares', 8]], station: 'workbench', secs: 40, tier: 3 },
};
// Core study → recipe (specimen-study path)
/** Paid upgrade; old workbenches without a level remain level 1. */
export const WORKBENCH_UPGRADE: { toLevel: 2; cost: [string, number][] } = { toLevel: 2, cost: [['iron_ingot', 2], ['spares', 4]] };
/** SOH_NEW_TUNED v1; knowledge tier remains independent of this physical upgrade. */
export const WORKBENCH_UPGRADE_III: { toLevel: 3; cost: [string, number][] } = { toLevel: 3, cost: [['mechanical_gear', 2], ['iron_plate', 2], ['iron_ingot', 8], ['spares', 12]] };
export const CORE_STUDY: Record<string, string> = { core_fire: 'core_fire', core_earth: 'core_earth', core_storm: 'core_storm', core_frost: 'core_frost', core_meteor: 'core_meteor', core_dragon: 'core_dragon', core_elsa: 'core_elsa', core_mjolnir: 'core_mjolnir', core_demon: 'core_demon' };

// ---------- Structures (K6) ----------
export interface StructDef { name: string; cost: [string, number][]; hp: number; need: 'claim' | 'any' | 'free'; block: boolean; layer: 'floor' | 'wall' | 'obj' | 'roof' | 'edge'; slots?: number; station?: 'campfire' | 'furnace' | 'workbench' | 'research' | 'refinery' | 'oil_pump'; light?: number; desc: string; item?: string; shelter?: boolean; warmth?: number;
  /** false for fences, half-walls and pillars: physical barriers, NOT sealed rooms. */
  sealsRoom?: boolean;
  /** Can see through this wall, but physical collision still blocks passage. */
  visionTransparent?: boolean;
  /** Edge piece: stands on the border between two tiles (edges.ts). `layer` is then 'edge' and `block` is false:
   *  the piece stops a body at the border, not on a tile. */
  edge?: 'wall' | 'window' | 'door' | 'fence' | 'gate';
  /** Material tier of a building piece: 1 wood, 2 stone, 3 iron. */
  tier?: 1 | 2 | 3;
}
export const STRUCTS: Record<string, StructDef> = {
  claim: { name: 'Territory Cabinet', cost: [['wood', 10], ['stone', 5]], hp: 200, need: 'free', block: true, layer: 'obj', slots: 24, desc: 'Place on your foundation. 24 physical slots fund upkeep within 25 SOH tiles.' },
  floor_wood: { name: 'Wood Floor', cost: [['wood', 4]], hp: 120, need: 'any', block: false, layer: 'floor', desc: 'Foundation tile. Roofs need it.' },
  floor_triangle_wood: { name:'Wood Triangle Foundation', cost:[['wood',4]], hp:120, need:'any', block:false, layer:'floor', desc:'Triangular top-view foundation piece. Current physics reserves one whole tile; half-cell join rules remain a separate gate.' },
  floor_stone: { name: 'Stone Floor', cost: [['stone', 6]], hp: 260, need: 'any', block: false, layer: 'floor', desc: 'Sturdy foundation.' },
  wall_wood: { name: 'Wood Wall', cost: [['wood', 5]], hp: 160, need: 'any', block: true, layer: 'wall', desc: 'Blocks movement and paths.' },
  wall_window_wood: { name:'Wood Window Wall', cost:[['wood',5]], hp:160, need:'any', block:true, layer:'wall', visionTransparent:true, desc:'Seals shelter, blocks movement; vision goes through its framed opening. No fake shoot-through guarantee.' },
  wall_doorframe_wood: { name:'Wood Door Frame', cost:[['wood',5]], hp:160, need:'any', block:false, layer:'wall', sealsRoom:false, desc:'Walkable frame opening. Does not seal a room; door is a separate building piece.' },
  wall_half_wood: { name:'Wood Half Wall', cost:[['wood',5]], hp:160, need:'any', block:true, layer:'wall', sealsRoom:false, visionTransparent:true, desc:'Low obstacle: blocks traversal, not sight or full shelter closure.' },
  wall_pillar_wood: { name:'Wood Pillar', cost:[['wood',5]], hp:160, need:'any', block:true, layer:'wall', sealsRoom:false, visionTransparent:true, desc:'One-tile support post and obstacle. True point footprint not yet modeled.' },
  wall_triangle_wood: { name:'Wood Triangle Gable', cost:[['wood',5]], hp:160, need:'any', block:true, layer:'wall', desc:'Triangular upper wall silhouette. One-tile top-down collision pending height-aware support.' },
  fence_wood: { name:'Wood Fence', cost:[['wood',5]], hp:160, need:'any', block:true, layer:'wall', sealsRoom:false, visionTransparent:true, desc:'Open fence: blocks walkers, lets sight through, never seals shelter.' },
  wall_stone: { name: 'Stone Wall', cost: [['stone', 8], ['wood', 1]], hp: 380, need: 'any', block: true, layer: 'wall', desc: 'Heavy wall.' },
  door_wood: { name: 'Wood Door', cost: [['wood', 6], ['rope', 1]], hp: 140, need: 'any', block: true, layer: 'wall', desc: 'E to open/close. Creatures cannot open doors.' },
  door_iron: { name: 'Iron Door', cost: [['iron_ingot', 4]], hp: 420, need: 'any', block: true, layer: 'wall', desc: 'Reinforced door.' },
  roof_thatch: { name: 'Thatch Roof', cost: [['wood', 2], ['fiber', 5]], hp: 80, need: 'any', block: false, layer: 'roof', desc: 'Over a floor. Enclosed + roofed = shelter.', shelter: true },
  ceiling_wood: { name:'Wood Ceiling', cost:[['wood',2],['fiber',5]], hp:80, need:'any', block:false, layer:'roof', shelter:true, desc:'Flat overhead tile, visually separate from thatch. Not a standable upper-storey floor.' },
  ceiling_triangle_wood: { name:'Wood Triangle Ceiling', cost:[['wood',2],['fiber',5]], hp:80, need:'any', block:false, layer:'roof', shelter:true, desc:'Triangular overhead silhouette, top-down one-tile cover until half-cell support exists.' },
  roof_slope_thatch: { name:'Thatch Slope Roof', cost:[['wood',2],['fiber',5]], hp:80, need:'any', block:false, layer:'roof', shelter:true, desc:'Sloping roof silhouette. Does not provide a climbable ramp.' },
  roof_corner_thatch: { name:'Thatch Corner Roof', cost:[['wood',2],['fiber',5]], hp:80, need:'any', block:false, layer:'roof', shelter:true, desc:'Corner roof silhouette with cover, not independent roof physics.' },
  roof_tile: { name: 'Stone Tile Roof', cost: [['stone', 5]], hp: 200, need: 'any', block: false, layer: 'roof', desc: 'Durable roof.', shelter: true },
  // ---- Building kit of 29/11/2026: floors by tile, everything upright on the BORDER of a floor tile, three tiers. ----
  // SOH_PROVISIONAL numbers: the iron tier and the thin pieces have no owner-set cost; wood and stone keep the cost and
  // health of the block pieces they replace.
  floor_iron: { name: 'Iron Floor', cost: [['iron_ingot', 2], ['stone', 2]], hp: 520, need: 'any', block: false, layer: 'floor', tier: 3, desc: 'Iron-plated foundation. The last step of a floor: wood, then stone, then iron.' },
  wall_edge_wood: { name: 'Wood Wall', cost: [['wood', 5]], hp: 160, need: 'any', block: false, layer: 'edge', edge: 'wall', tier: 1, desc: 'Thin wall on the edge of a floor tile. Stops walkers and sight, and closes a room. The floor beside it stays free.' },
  wall_edge_stone: { name: 'Stone Wall', cost: [['stone', 8], ['wood', 1]], hp: 380, need: 'any', block: false, layer: 'edge', edge: 'wall', tier: 2, desc: 'Thin stone wall on the edge of a floor tile. More than twice as tough as wood.' },
  wall_edge_iron: { name: 'Iron Wall', cost: [['iron_ingot', 3], ['stone', 2]], hp: 700, need: 'any', block: false, layer: 'edge', edge: 'wall', tier: 3, desc: 'Thin iron-plated wall on the edge of a floor tile. The toughest wall you can raise.' },
  window_edge_wood: { name: 'Wood Window', cost: [['wood', 5]], hp: 160, need: 'any', block: false, layer: 'edge', edge: 'window', tier: 1, visionTransparent: true, desc: 'Wall with an opening: closes the room and stops walkers, but you see through it.' },
  window_edge_stone: { name: 'Stone Window', cost: [['stone', 8], ['wood', 1]], hp: 380, need: 'any', block: false, layer: 'edge', edge: 'window', tier: 2, visionTransparent: true, desc: 'Stone wall with an opening: closes the room and stops walkers, but you see through it.' },
  window_edge_iron: { name: 'Iron Window', cost: [['iron_ingot', 3], ['stone', 2]], hp: 700, need: 'any', block: false, layer: 'edge', edge: 'window', tier: 3, visionTransparent: true, desc: 'Iron wall with a barred opening: closes the room and stops walkers, but you see through it.' },
  door_edge_wood: { name: 'Wood Door', cost: [['wood', 6], ['rope', 1]], hp: 140, need: 'any', block: false, layer: 'edge', edge: 'door', tier: 1, desc: 'Door and frame in one piece, on the edge of a floor tile. E opens and closes it. Creatures cannot open doors.' },
  door_edge_stone: { name: 'Stone-framed Door', cost: [['wood', 4], ['stone', 6], ['rope', 1]], hp: 300, need: 'any', block: false, layer: 'edge', edge: 'door', tier: 2, desc: 'Heavy plank door in a stone frame. E opens and closes it.' },
  door_edge_iron: { name: 'Iron Door', cost: [['iron_ingot', 4]], hp: 420, need: 'any', block: false, layer: 'edge', edge: 'door', tier: 3, desc: 'Iron door in an iron frame. E opens and closes it.' },
  fence_edge_wood: { name: 'Wood Fence', cost: [['wood', 2]], hp: 100, need: 'any', block: false, layer: 'edge', edge: 'fence', tier: 1, sealsRoom: false, visionTransparent: true, desc: 'Fence on the edge of a tile. Needs no floor: use it to pen animals. Stops walkers, not sight, and never closes a room.' },
  door_fence_wood: { name: 'Fence Gate', cost: [['wood', 3], ['rope', 1]], hp: 100, need: 'any', block: false, layer: 'edge', edge: 'gate', tier: 1, sealsRoom: false, visionTransparent: true, desc: 'Gate for a fence. E opens and closes it. An open gate lets penned animals out.' },
  roof_iron: { name: 'Iron Sheet Roof', cost: [['iron_ingot', 2]], hp: 420, need: 'any', block: false, layer: 'roof', tier: 3, shelter: true, desc: 'Riveted iron roof. The last step of a roof: thatch, then stone tile, then iron.' },
  bed_straw: { name: 'Straw Bed', cost: [['fiber', 10], ['wood', 2]], hp: 60, need: 'any', block: false, layer: 'obj', desc: 'Respawn point within this run.' },
  chest_small: { name: 'Wood Chest', cost: [['wood', 8]], hp: 100, need: 'any', block: true, layer: 'obj', slots: 12, desc: '12-slot storage.' },
  chest_large: { name: 'Iron-bound Chest', cost: [['wood', 12], ['iron_ingot', 2]], hp: 220, need: 'any', block: true, layer: 'obj', slots: 24, desc: '24-slot storage.' },
  campfire: { name: 'Campfire', cost: [['wood', 5], ['stone', 3]], hp: 60, need: 'any', block: true, layer: 'obj', station: 'campfire', light: 90, warmth: 1, desc: 'Cooks with fuel. Warmth + light while burning.' },
  furnace: { name: 'Furnace', cost: [['stone', 18], ['wood', 4]], hp: 300, need: 'any', block: true, layer: 'obj', station: 'furnace', light: 50, warmth: 1, desc: 'Smelts with fuel. Output waits in its slots.' },
  oil_pump: { name: 'Oil Pump', cost: BAL.oilPumpV1.cost as [string, number][], hp: BAL.oilPumpV1.hp, need: 'any', block: true, layer: 'obj', station: 'oil_pump', light: 0, desc: 'Draws Crude Petroleum from a crude seep: a dark, shining pool on open ground. It stands only on a seep and stops when the seep runs dry.' },
  refinery: { name: 'Oil Refinery', cost: BAL.oilRefineryV1.cost as [string, number][], hp: BAL.oilRefineryV1.hp, need: BAL.oilRefineryV1.need as 'any', block: true, layer: 'obj', station: 'refinery', light: 40, desc: 'Refines Crude Petroleum into Fuel Canisters. Needs a level-2 Workbench nearby and fuel to run. The batch run is more oil-efficient.' },
  workbench: { name: 'Workbench', cost: [['wood', 14], ['stone', 4]], hp: 160, need: 'any', block: true, layer: 'obj', station: 'workbench', desc: 'Timed crafting for tools, armor and parts.' },
  research: { name: 'Research Table', cost: [['wood', 10], ['spares', 6], ['iron_ingot', 1]], hp: 160, need: 'any', block: true, layer: 'obj', station: 'research', desc: 'Spend Parts or study specimens to unlock recipes.' },
  garden: { name: 'Garden Plot', cost: [['wood', 4], ['fiber', 4]], hp: 60, need: 'any', block: false, layer: 'obj', desc: 'Plant seeds; grows only while watered (rain counts).' },
  farm_controller: { name: 'Garden Tender', cost: [['wood', 12], ['iron_ingot', 2], ['mechanical_gear', 1], ['electronic_parts', 2], ['spares', 2]], hp: 140, need: 'any', block: true, layer: 'obj', slots: 3, desc: 'Optional fuelled garden machinery. Link one nearby plot, barrel and chest; needs an improved workbench to build.' },
  barrel: { name: 'Rain Barrel', cost: [['wood', 8], ['rope', 1]], hp: 80, need: 'any', block: true, layer: 'obj', desc: 'Collects rainwater; refill flasks.' },
  feed_trough: { name: 'Feed & Water Trough', cost: [['wood', 6], ['stone', 2], ['rope', 1]], hp: 110, need: 'any', block: true, layer: 'obj', slots: 6, desc: '6-slot livestock trough. Stock fodder/crops/berries and filled water flasks (or rain/barrel) inside an enclosed pen.' },
  base_generator: { name: 'Field Generator', cost: [['iron_ingot', 4], ['refined_iron_ingot', 2], ['electronic_parts', 2], ['spares', 4]], hp: 180, need: 'any', block: true, layer: 'obj', slots: 3, desc: 'Fuel one connected load; reinforce for two. New generators require paid physical cable.' },
  power_cable: { name:'Power Cable', cost:BAL.homeCircuit.cableCost, hp:BAL.homeCircuit.cableHp, need:'any', block:false, layer:'obj', desc:'One paid cable tile. Orthogonal connections only; dry ground, no walls.' },
  power_switch: { name:'Power Switch', cost:BAL.homeCircuit.switchCost, hp:BAL.homeCircuit.switchHp, need:'any', block:false, layer:'obj', desc:'E toggles this physical branch on or off.' },
  pressure_switch: { name:'Pressure Switch', cost:BAL.homeCircuit.plateCost, hp:BAL.homeCircuit.plateHp, need:'any', block:false, layer:'obj', desc:'Conducts only while the player stands on this plate.' },
  ir_sensor: { name:'Infrared Sensor', cost:BAL.irSensorV1.cost as [string,number][], hp:BAL.irSensorV1.hp, need:'any', block:false, layer:'obj', desc:'Paid sensor on a cable tile. Conducts only while it has a cable path to fuelled generator capacity and sees a player or awake hostile in a clear line (range 6 tiles, walls block). E toggles it.' },
  door_powered: { name:'Powered Door', cost:BAL.homeCircuit.doorCost, hp:BAL.homeCircuit.doorHp, need:'any', block:true, layer:'wall', desc:'Lock module fitted into a door you own. Stand outside when you fit it: the side you stand on needs power, the other side keeps a hand release.' },
  arrow_turret: { name: 'Arrow Turret', cost: [['wood', 10], ['iron_ingot', 2], ['mechanical_gear', 1], ['rope', 2]], hp: 130, need: 'any', block: true, layer: 'obj', slots: 3, desc: 'Linked power and real arrows; shoots visible hostile creatures.' },
  bear_trap: { name:'Bear Trap', cost:BAL.bearTrapV1.cost as [string,number][], hp:BAL.bearTrapV1.hp, need:'any', block:false, layer:'obj', desc:'Mechanical jaw: place, arm with an Iron Plate, one paid hit when a creature steps on it, then re-arm with a plate. Three hits, then worn. Live only.' },
  spikes: { name: 'Spike Trap', cost: [['wood', 6]], hp: 90, need: 'any', block: false, layer: 'obj', desc: 'Hurts creatures that walk over it.' },
  barricade: { name: 'Barricade', cost: [['wood', 8]], hp: 220, need: 'any', block: true, layer: 'obj', desc: 'Cheap blocking defense.' },
  torch_post: { name: 'Torch Post', cost: [['wood', 2], ['torch', 1]], hp: 40, need: 'any', block: true, layer: 'obj', light: 80, desc: 'Permanent light.' },
  // Item set v3: the three Last Island devices that had an item row but no placed form.
  ladder_wood: { name: 'Wooden Ladder', cost: [['wooden_ladder', 1]], hp: 60, need: 'any', block: false, layer: 'obj', desc: 'Climbs a cliff face one tile thick. On foot only.', item: 'wooden_ladder' },
  ladder_steel: { name: 'Steel Folding Ladder', cost: [['steel_folding_ladder', 1]], hp: 240, need: 'any', block: false, layer: 'obj', desc: 'Climbs a cliff up to three tiles thick. On foot only.', item: 'steel_folding_ladder' },
  large_furnace: { name: 'Large Furnace', cost: [['large_furnace', 1]], hp: 520, need: 'any', block: true, layer: 'obj', station: 'furnace', light: 60, warmth: 1, desc: 'Smelts twice as fast as a Furnace on the same fire. 12 output stacks.', item: 'large_furnace' },
  escrow: { name: 'Escrow Chest', cost: [['escrow_chest', 1]], hp: 400, need: 'claim', block: true, layer: 'obj', desc: 'Deposit physical Ragnarok cash into profile-secured cash.', item: 'escrow_chest' },
};
// PA1 item custody: the existing material cost of each device is now consumed
// exactly once by its known hand-crafting recipe. Placing it consumes the item,
// preserving its unique stack UID in Entity.deployed; reclaim returns that UID.
// No new speculative materials, drop tables or hidden research paywalls.
for (const type of DEPLOYABLE_TYPES) {
  const d=STRUCTS[type];
  if(!d || d.layer!=='obj' && type!=='power_cable' && type!=='power_switch' &&
    type!=='pressure_switch' && type!=='ir_sensor' && type!=='bear_trap')
    throw new Error('PA1_INVALID_DEPLOYABLE:'+type);
  const id='deploy_'+type;
  if(ITEMS[id] || RECIPES[id] || d.item)throw new Error('PA1_DUPLICATE_DEPLOYABLE:'+id);
  const packWeight=d.cost.reduce((sum,[ingredient,qty])=>sum+ITEMS[ingredient].w*qty,0);
  // §24 puts a device's CONDITION on the pack, and `reclaim` hands that condition back verbatim
  // (dur = structure hp, never healed). Without a paid recovery rule that made the row's own advice
  // a lie — the Deploy screen said "repair it" while `maintainItem` had nothing to accept. The price
  // is the game's EXISTING bounded patch arithmetic for structures (a quarter of the build list, never
  // less than one), so no new material, drop or sink is invented.
  const repairCost = d.cost.map(([k, q]) => [k, Math.max(1, Math.ceil(q * 0.25))] as [string, number]);
  // A packed Workbench re-forges at a placed Furnace, not at a Workbench: repairing a device at its
  // own station is the one self-softlock this table would otherwise create (you cannot build a bench
  // at that bench). Every other pack, including the Furnace's, is accepted at a placed Workbench.
  const repairStation = type === 'workbench' ? 'furnace' : 'workbench';
  ITEMS[id]=I({name:d.name,cat:'place',icon:'parts',c1:'#758995',c2:'#d4c9a8',
    w:Math.round(packWeight*100)/100,max:1,dur:d.hp,repair:{station:repairStation,cost:repairCost},
    // Play test 2026-11-29: every pack used to carry one paragraph about packing with only its name changed, so the card
    // never said what a Campfire or a Rain Barrel is FOR. The card now leads with the device's own description; what
    // being packed means follows in one short line.
    desc:d.desc+' Comes packed: hold it and place it; placing costs nothing more. A worn pack re-forges at the '+(repairStation==='furnace'?'Furnace':'Workbench')+' for a quarter of its materials.'});
  // PA1 WP3: family membership is recorded, and a family whose gate is BOTH priced and
  // approved for enforcement stops being free spawn knowledge (the family study is then the
  // paid authority). No pack is locked today: the recovered paper does not say the shipped
  // Refinery / Oil Pump / Field Generator packs were behind a study, and pulling them would
  // regress starter crafting. `isFamilyGated` returns false for every family in this build.
  // `base` stays the "physical starter craft availability" flag the ontology test pins:
  // every pack is craftable by hand from its own materials. Whether a family WITHHOLDS the
  // formula from a new run is decided once, by `starterKnowledge()`, from the approved
  // enforcement flag — so no pack can end up half-locked.
  RECIPES[id]={out:id,qty:1,ins:d.cost.map(([k,q])=>[k,q]),
    station:null,secs:1,base:true,tier:0};
  d.item=id;
}

/** Reverse lookup for the physical device pack that owns a placeable structure. */
export function structureForPackItem(itemKey: string | undefined): string | null {
  if (!itemKey) return null;
  if (itemKey === 'escrow_chest') return STRUCTS.escrow?.item === itemKey ? 'escrow' : null;
  if (!itemKey.startsWith('deploy_')) return null;
  const type = itemKey.slice('deploy_'.length);
  return STRUCTS[type]?.item === itemKey ? type : null;
}

/** Full target materials are paid again; condition is preserved, never a free repair. */
// Steel and iron wall-tier material costs are NOT specified by the owner. The
// stone→brick historical path is frozen; do not pretend that brick is steel.
export const STRUCTURE_UPGRADES: Record<string, string> = {
  floor_wood:'floor_stone',floor_stone:'floor_iron',
  wall_edge_wood:'wall_edge_stone',wall_edge_stone:'wall_edge_iron',
  window_edge_wood:'window_edge_stone',window_edge_stone:'window_edge_iron',
  door_edge_wood:'door_edge_stone',door_edge_stone:'door_edge_iron',
  roof_thatch:'roof_tile',roof_tile:'roof_iron',
  wall_wood:'wall_stone',door_wood:'door_iron',chest_small:'chest_large'
};
export const BUILD_ORDER = [...PA1_BASE_GEOMETRY, 'claim','bed_straw','chest_small','chest_large','campfire','furnace','refinery','oil_pump','workbench','research','garden','barrel','feed_trough','farm_controller','base_generator','power_cable','power_switch','pressure_switch','ir_sensor','bear_trap','arrow_turret','spikes','barricade','torch_post','escrow','large_furnace','ladder_wood','ladder_steel','door_powered'];

// Run-2 vendor stock purchasable with SECURED profile cash (PROPOSED prices) → run-local items
/** §24/§25: a powered door is a working electrical STRUCTURE but its module design (ID, steel cost,
 * higher-tier geometry) is still unapproved, so it has no packed-device formula and is deliberately
 * absent from BUILD_ORDER. The Survivor 'Devices' list must therefore show it as PENDING rather than
 * as a device the player is merely under-equipped for, and it must never be counted as a deployed pack.
 * The assertions below keep that list from growing silently into a way of hiding an unbuilt feature. */
export const MODULE_PENDING_STRUCTURES: readonly (keyof typeof STRUCTS & string)[] = [];
for (const k of MODULE_PENDING_STRUCTURES) {
  const d = STRUCTS[k];
  if (!d || d.item || (DEPLOYABLE_TYPES as readonly string[]).includes(k) || (BUILD_ORDER as readonly string[]).includes(k))
    throw new Error('PA1_MODULE_PENDING_CONTRADICTION:' + k);
}
/** Item set v3. How far each ladder reaches across a cliff, in tiles. SOH_PROVISIONAL: Last Island gives the
 * recipes, not a reach; the 1-tile top-down physics has no height, so a ladder is a foot-only crossing. */
export const LADDER_SPAN: Record<string, number> = { ladder_wood: 1, ladder_steel: 3 };
/** Speed on a ladder tile, as a share of walking speed. */
export const LADDER_CLIMB_SPEED = 0.45;
/** Large Furnace: job progress per second of fire, and output stacks. SOH_PROVISIONAL (no LI numbers in the source set). */
export const LARGE_FURNACE = { speed: 2, outSlots: 12 } as const;
/** A Powered Door is installed into an owned door of one of these types; it is never a free-standing wall. */
export const POWERED_DOOR_HOSTS: readonly string[] = ['door_wood', 'door_iron', 'door_edge_wood', 'door_edge_stone', 'door_edge_iron'];
export const modulePending = (type: string) => MODULE_PENDING_STRUCTURES.includes(type);

/** Item set v2 r2: retired with Salvaged Oil. Kept at 0 so historical audit modules still compile. */
export const SALVAGED_OIL_WRECK_CHANCE = 0; // SOH_NEW_TUNED v1 per finite wreck stock unit
/** R8D: the highest tier whose minPower the caller's tool reaches, if the source grants that capability. No tier -> no roll.
 *  Expected extra per 5-unit iron vein: 0.4 rich (Iron Axe, +24% iron-equivalent on the vein), 0.6 rich (salvager, +36%).
 *  Last Island v5 D03: one observation (~2 rare per ~272 iron, scope unknown); SOH_PROVISIONAL, not copied. */
export function qualityTierFor(src: SourceDef, power: Partial<Record<string, number>>, capability: ExtractionCapability): { item: string; chance: number } | null {
  const q = src.qualityBonus; if (!q || capability !== q.capability) return null;
  const p = power[q.power] || 0; let best: { item: string; chance: number; minPower: number } | null = null;
  for (const t of q.tiers) if (p >= t.minPower && (!best || t.minPower > best.minPower)) best = t;
  return best ? { item: best.item, chance: best.chance } : null;
}
// SOH_NEW_TUNED v1. One-way, finite run-local stock; no automatic restock or resale.
export const VENDOR_SPARES: Record<string, {price:number; qty:number; stock:number}> = {
  iron_ore:{price:3,qty:2,stock:5}, charcoal:{price:3,qty:3,stock:4}, glass:{price:4,qty:1,stock:3}, crude_petroleum:{price:5,qty:1,stock:4},
};
export const VENDOR_SECURED: Record<string, { price: number; stock: number }> = {
  iron_axe: { price: 12, stock: 1 }, medkit: { price: 4, stock: 4 },
  cart_kit: { price: 20, stock: 1 }, leather_armor: { price: 10, stock: 1 }, water_flask: { price: 3, stock: 2 },
};
export const ACHIEVEMENTS: Record<string, { name: string; score: number }> = {
  first_home: { name: 'A Roof of One\'s Own', score: 40 }, first_ingot: { name: 'First Smelt', score: 15 },
  first_research: { name: 'Curious Mind', score: 20 }, first_core: { name: 'Core Unleashed', score: 25 },
  vault: { name: 'Into the Vault', score: 50 }, first_deposit: { name: 'Secured', score: 60 },
  evacuated: { name: 'Got Out', score: 120 }, elder_1: { name: 'Elderslayer', score: 100 },
  six_stones: { name: 'Crown of Six Stones', score: 600 }, cart: { name: 'Freight Runner', score: 20 },
  recover_bag: { name: 'Nothing Left Behind', score: 20 }, ragnarok: { name: 'Witness the End', score: 40 },
};

/** Inputs are separate data so authored catalog changes can be validated without runtime branches. */
export interface GameplayCatalogData {
  items: Record<string, ItemDef>;
  sources: Record<string, SourceDef>;
  recipes: Record<string, Recipe>;
  structures: Record<string, StructDef>;
}
/** Validate cross-catalog references once at boot and in content negative tests. */
export function validateGameplayCatalog(catalog: GameplayCatalogData = { items: ITEMS, sources: SOURCES, recipes: RECIPES, structures: STRUCTS }) {
  const { items, sources, recipes, structures } = catalog;
  const errors: string[] = []; const placementOwners = new Map<string, string>();
  const validTerrains = new Set(['sand', 'marsh', 'ash', 'snow', 'hill']);
  for (const [id, source] of Object.entries(sources)) {
    if (!source.name || !source.mat || source.hp <= 0 || source.stock <= 0 || !source.yields.length) errors.push(`source ${id}: invalid physical source definition`);
    for (const [item, qty] of [...source.yields, ...(source.bonus || [])]) if (!items[item] || !Number.isFinite(qty) || qty <= 0) errors.push(`source ${id}: invalid yield ${item} x${qty}`);
    // R9: only wild plants renew. Finite industrial, wreck, iron, rare and cash sources may never carry a regrow timer.
    if (source.regrow !== undefined) {
      if (source.mat !== 'plant') errors.push(`source ${id}: only wild plants may regrow (finite ${source.mat} source)`);
      if (!source.regrowClass) errors.push(`source ${id}: regrow needs a regrowClass (crop|herb)`);
      if (!(source.regrow > 0)) errors.push(`source ${id}: regrow must be a positive number of seconds`);
    } else if (source.regrowClass) errors.push(`source ${id}: regrowClass without regrow`);
    if (source.qualityBonus) {
      const q = source.qualityBonus; const mins = q.tiers.map(t => t.minPower);
      if (q.capability !== 'playerTool' || q.power !== source.mat) errors.push(`source ${id}: quality contract must name the playerTool capability and the source material`);
      if (new Set(mins).size !== mins.length || mins.some(m => !Number.isFinite(m) || m <= 0)) errors.push(`source ${id}: quality tiers need distinct positive thresholds`);
      for (const t of q.tiers) if (!items[t.item] || !(t.chance > 0 && t.chance < 1)) errors.push(`source ${id}: invalid quality tier ${t.item} ${t.chance}`);
    }
    for (const rule of source.placement || []) {
      if (!validTerrains.has(rule.terrain) || !Number.isFinite(rule.chance) || rule.chance <= 0 || rule.chance > 1) errors.push(`source ${id}: invalid placement rule ${rule.terrain}/${rule.chance}`);
      const previous = placementOwners.get(rule.terrain);
      if (previous) errors.push(`source ${id}: placement conflicts with ${previous} on ${rule.terrain}`);
      else placementOwners.set(rule.terrain, id);
    }
  }
  for (const [id, item] of Object.entries(items)) {
    if (item.studyRecipe && (!recipes[item.studyRecipe] || recipes[item.studyRecipe].out !== id)) errors.push(`item ${id}: invalid equipment study recipe`);
    for (const [label, operation] of [['repair', item.repair], ['salvage', item.salvage]] as const) {
      if (!operation) continue;
      if (!structures[operation.station] || structures[operation.station].station !== operation.station) errors.push(`item ${id}: invalid ${label} station`);
      const entries = 'cost' in operation ? operation.cost : operation.yields;
      if (!entries.length || entries.some(([key, qty]) => !items[key] || !Number.isSafeInteger(qty) || qty <= 0 || key === id)) errors.push(`item ${id}: invalid ${label} inputs/outputs`);
      if (label === 'repair' && (!item.dur || item.max !== 1)) errors.push(`item ${id}: invalid repair durability`);
      if (item.core) errors.push(`item ${id}: Core lifecycle needs a separate contract`);
    }
  }
  for (const [id, recipe] of Object.entries(recipes)) {
    if (!items[recipe.out] || !Number.isInteger(recipe.qty) || recipe.qty <= 0 || !Number.isFinite(recipe.secs) || recipe.secs <= 0) errors.push(`recipe ${id}: invalid output/time`);
    for (const [item, qty] of recipe.ins) if (!items[item] || !Number.isInteger(qty) || qty <= 0) errors.push(`recipe ${id}: invalid input ${item} x${qty}`);
    if (recipe.stationLevel !== undefined && (recipe.station !== 'workbench' || ![1, 2, 3].includes(recipe.stationLevel))) errors.push(`recipe ${id}: invalid station level`);
    if (recipe.station && (!structures[recipe.station] || structures[recipe.station].station !== recipe.station)) errors.push(`recipe ${id}: missing station ${recipe.station}`);
    if (recipe.outs !== undefined && (recipe.outs.length < 1 || recipe.outs[0][0] !== recipe.out || recipe.outs[0][1] !== recipe.qty || recipe.outs.some(([k, q]) => !items[k] || !Number.isSafeInteger(q) || q <= 0) || new Set(recipe.outs.map(([k]) => k)).size !== recipe.outs.length)) errors.push(`recipe ${id}: invalid output list`);
  }
  // ---- PA1 R1 migration + research-family contracts (authored data, no runtime branch) ----
  for (const retired of RETIRED_RECIPES) {
    if (recipes[retired]) errors.push(`recipe ${retired}: retired by the PA1 cutover but still live in the catalog`);
    for (const [id, item] of Object.entries(items)) if (item.studyRecipe === retired) errors.push(`item ${id}: studyRecipe points at the retired recipe ${retired}`);
  }
  for (const [id, fam] of Object.entries(RECIPE_FAMILY)) {
    const def = RESEARCH_FAMILIES[fam];
    if (!def) errors.push(`recipe ${id}: research family ${fam} is not declared`);
    else if (def.price === null) errors.push(`recipe ${id}: family ${fam} has no authorized price, so it must not gate a recipe`);
    if (!recipes[id]) errors.push(`recipe ${id}: RECIPE_FAMILY names a recipe that does not exist`);
    // A gate is either on or off for the whole family, never half-applied: an enforced
    // family's members must not be free starter knowledge, and a family that is not an
    // enforced gate must not leave a member locked out of starter knowledge by hand.
    const gated = !!def && def.price !== null && def.enforce;
    // `base` is the pack's physical-craft flag and stays true; what a run is GIVEN is computed
    // by starterKnowledge(). So the only authoring mistake this can catch is naming a family
    // that cannot actually gate (unpriced / unapproved) while still holding a member, or
    // locking a formula that no family owns.
    if (!gated && !isFamilyGated(id)) { /* membership is informational until enforcement is approved */ }
    if (gated && !recipes[id]) errors.push(`recipe ${id}: enforced family ${fam} has no recipe to gate`);
    if (!def) continue;
  }
  for (const [id, recipe] of Object.entries(recipes)) {
    if (recipe.rev !== undefined && (recipe.rev < 1 || recipe.rev > RECIPE_REVISION)) errors.push(`recipe ${id}: rev ${recipe.rev} is outside the migration ledger (1..${RECIPE_REVISION})`);
  }
  if (errors.length) throw new Error(`Invalid gameplay catalog:\n${errors.join('\n')}`);
  return true;
}
validateGameplayCatalog();

/** B05-R one station fuel policy, used by engine (burn + deposit) and UI (readiness + legend).
 *  A station burns any item with a fuel value EXCEPT the Fuel Canister: canisters are refinery/furnace/pump output
 *  (60 s of burn per 12–26 s cycle), so a station burning them would pay for its own output. Canisters remain valid for
 *  generators and motorbikes; those consumers do not use this policy. */
export function stationBurnable(key: string | undefined | null): boolean {
  return !!key && !!ITEMS[key]?.fuel && key !== 'fuel_can';
}
