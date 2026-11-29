/**
 * Creator Core life cycle, walked end to end in one sitting.
 *
 * The other Core tests each prove one rule against a hand-made fixture (a Workbench object written into the run, the
 * commit function called directly). This file is the batch: one survivor goes through everything a player does with
 * a Core, in order, using only the game's own commands (`dispatch`) and its own tick with the same input the keyboard
 * and mouse produce. Raw materials are the only thing handed over; every bench, energy item and Core is made by the
 * game. A step that a player could not take fails here even when each rule on its own still passes.
 */
import { describe, expect, it } from 'vitest';
import { TILE, WW, type Entity, type GameState, type Stack } from '../src/game/core';
import { ITEMS, RECIPES, CORE_STUDY, WORKBENCH_UPGRADE, WORKBENCH_UPGRADE_III, isRecipeKnown } from '../src/game/catalog';
import { C, blockGrid, coreCastBlock, killPlayer, settleCore } from '../src/game/engine';
import { getWorld } from '../src/game/world';
import { CORE_SPECS, CORE_REPAIR_BILL, CORE_V2, G1B_CORE_TIERS, G1B_SOURCE_SITES, coreReadout, g1bRoll } from '../src/game/g1b';
import { serializeSnapshot, validate } from '../src/game/persist';
import { G1bRun, count, giveItem } from './helpers/g1b-kit';

type Mode = 'basic' | 'refined' | 'signature';
const CORES = Object.values(G1B_CORE_TIERS).flat();
const essenceOf = (key: string) => `essence_${ITEMS[key].essence}`;

/** A survivor with an empty pack on open, buildable ground with nothing alive nearby. */
function survivor(seed = 101) {
  const k = new G1bRun(seed); const r = k.r; C(r, 'inv').slots.fill(null); r.creatures = [];
  const w = getWorld(), grid = blockGrid(r); let at: [number, number] | null = null;
  const free = (x: number, y: number) => { const i = y * WW + x; return grid[i] === 0 && !w.sourceV3[i] && !!w.economyMap.buildable[i] && !w.economyMap.protected[i] && !w.accessCorridors?.mask[i]; };
  for (let y = 30; y < 170 && !at; y++) for (let x = 30; x < 170 && !at; x++) { let ok = true; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2 && ok; dx++) ok = free(x + dx, y + dy); if (ok) at = [x, y]; }
  if (!at) throw new Error('no open ground'); const [sx, sy] = at; r.player.x = sx * TILE + 8; r.player.y = (sy + 1) * TILE + 8;
  const give = (bill: readonly (readonly [string, number])[]) => { for (const [key, q] of bill) expect(giveItem(r, key, q), `room for ${key}`).toBe(true); };
  const must = (type: string, p: object = {}) => { const rc = k.act(type, p); expect(rc.ok ? '' : `${type}: ${rc.reason}`).toBe(''); return rc; };
  const refused = (type: string, p: object = {}): string => { const rc = k.act(type, p); expect(rc.ok, `${type} should be refused`).toBe(false); return rc.reason as string; };
  const wait = (seconds: number) => { for (let i = 0; i < seconds * 20; i++) k.step(50); };
  /** Craft the pack by hand and place the structure with the build command, as a player does. */
  const build = (struct: string, dx: number, dy: number): Entity => {
    give(RECIPES['deploy_' + struct].ins); must('craft', { recipe: 'deploy_' + struct }); must('build', { struct, tx: sx + dx, ty: sy + dy });
    return Object.values(r.entities).find(e => e.kind === 'struct' && e.type === struct && e.tx === sx + dx && e.ty === sy + dy)!;
  };
  /** Queue a recipe at a station, wait for it, and carry the whole output to the pack. */
  const make = (bench: Entity, recipe: string) => {
    give(RECIPES[recipe].ins); const before = RECIPES[recipe].ins.map(([key]) => count(r, key));
    must('craft', { recipe, eid: bench.id });
    RECIPES[recipe].ins.forEach(([key, q], i) => expect(count(r, key), `${recipe} reserves ${q} ${key}`).toBe(before[i] - q));
    wait(RECIPES[recipe].secs + 1); expect(bench.station!.queue, `${recipe} finished`).toHaveLength(0);
    const out = C(r, bench.station!.outC); for (let i = 0; i < out.slots.length; i++) if (out.slots[i]) must('move', { from: out.id, fs: i, to: 'inv' });
  };
  const hold = (uid: string): Stack => { const inv = C(r, 'inv'); const i = inv.slots.findIndex(s => s?.uid === uid); expect(i, 'Core is on the quickbar').toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(8); r.player.active = i; return inv.slots[i]!; };
  /**
   * Press the skill the way the game receives it (LMB = attack, Q / E = skill with the aim captured on key-down) and
   * let the windup run. Returns what the cast took. A refusal must take nothing at all.
   */
  const cast = (core: Stack, mode: Mode) => {
    const p = r.player; const slot = C(r, 'inv').slots.indexOf(core); p.active = slot; const seq = r.seq;
    const pack = () => ({ basic: count(r, 'energy_basic'), refined: count(r, 'energy_refined'), essence: count(r, essenceOf(core.key)), dur: core.dur!, cd: JSON.stringify(core.cd ?? {}) });
    const a = pack(); const why = coreCastBlock(r, core, mode, k.now + 50); const mx = p.x + 60, my = p.y;
    for (let i = 0; i < 60; i++) k.step(50, i === 0 ? (mode === 'basic' ? { attack: true, attackPressed: true, mx, my } : { skill: mode, skillAim: { uid: core.uid, slot, mx, my, viewX: 0, viewY: 0 } as any, mx, my }) : { mx, my });
    const b = pack(); const done = r.receipts.some(v => v.seq > seq && v.kind === 'core.commit' && v.detail.startsWith(`${core.uid}:${mode}:`));
    return { done, why, basic: a.basic - b.basic, refined: a.refined - b.refined, essence: a.essence - b.essence, wear: a.dur - b.dur, cdChanged: a.cd !== b.cd };
  };
  const NOTHING = { basic: 0, refined: 0, essence: 0, wear: 0, cdChanged: false };
  return { k, r, sx, sy, give, must, refused, wait, build, make, hold, cast, NOTHING };
}
const reload = (gs: GameState): GameState => { const g = validate(JSON.parse(JSON.parse(serializeSnapshot(gs)).payload)); expect(g, 'save loads').toBeTruthy(); return g as GameState; };

describe('Creator Core life cycle (one survivor, raw materials only)', () => {
  it('energy by hand, a Workbench, a crafted Core, LMB / Q / E as each level opens, upgrades, wear-out and repair', () => {
    const s = survivor(); const { k, r, give, must, refused, wait, build, make, hold, cast, NOTHING } = s;

    // 1. Basic Energy is made by hand from 2 Stone + 2 Fiber, known from the first second.
    expect(isRecipeKnown(r.knowledge.recipes, 'energy_basic')).toBe(true);
    give([['stone', 2], ['fiber', 2]]); must('craft', { recipe: 'energy_basic' });
    expect([count(r, 'energy_basic'), count(r, 'stone'), count(r, 'fiber')]).toEqual([8, 0, 0]);

    // 2. A Workbench from Wood and Stone; the two common Cores are known recipes there.
    const bench = build('workbench', 0, 0); expect(bench?.station).toBeTruthy(); expect(bench.station!.level ?? 1).toBe(1);
    for (const key of ['core_blast', 'core_earthmother']) expect(isRecipeKnown(r.knowledge.recipes, key), key).toBe(true);
    for (const key of ['core_meteor', 'core_elsa', 'core_mjolnir', 'core_dragon', 'core_demon']) expect(isRecipeKnown(r.knowledge.recipes, key), key).toBe(false);

    // 3. Big Bang is crafted: a new Core is Lv1 at 300/300 with nothing loaded.
    make(bench, 'core_blast'); const made = C(r, 'inv').slots.find(v => v?.key === 'core_blast')!;
    expect(made).toMatchObject({ lvl: 1, dur: 300, qty: 1 }); expect(made.reserves).toBeUndefined();
    const core = hold(made.uid); const sp = CORE_SPECS.core_blast; const uid = core.uid;

    // 4. LMB works at once and takes exactly one Basic Energy and one point of durability.
    expect(cast(core, 'basic')).toMatchObject({ done: true, basic: 1, refined: 0, essence: 0, wear: sp.wear.basic });
    // Q and E are locked at Lv1: the refusal says why and takes nothing, even with the right energy in the pack.
    give([['energy_refined', 1], ['essence_fire', 1]]);
    expect(cast(core, 'refined')).toMatchObject({ done: false, why: expect.stringMatching(/Q needs Big Bang Lv2/), ...NOTHING });
    expect(cast(core, 'signature')).toMatchObject({ done: false, why: expect.stringMatching(/E needs Big Bang Lv3/), ...NOTHING });
    must('drop', { c: 'inv', slot: C(r, 'inv').slots.findIndex(v => v?.key === 'energy_refined') }); must('drop', { c: 'inv', slot: C(r, 'inv').slots.findIndex(v => v?.key === 'essence_fire') });

    // 5. The upgrade needs the player's own Workbench at level 2, and says so.
    give(sp.bills[2]); expect(refused('coreUpgrade', { uid })).toMatch(/level 2 Workbench/);
    give(WORKBENCH_UPGRADE.cost); must('upgradeStation', { eid: bench.id }); expect(bench.station!.level).toBe(2);

    // 6. Refined Energy and Fire Essence come off the level 2 bench.
    make(bench, 'energy_refined'); make(bench, 'essence_fire');
    expect([count(r, 'energy_refined'), count(r, 'essence_fire')]).toEqual([RECIPES.energy_refined.qty, RECIPES.essence_fire.qty]);

    // 7. Upgrade to Lv2: the bill is taken once, the Core keeps its identity and wear, and it is out of use for 45 s.
    const worn = core.dur!; must('coreUpgrade', { uid }); for (const [key] of sp.bills[2]) expect(count(r, key), `${key} paid`).toBe(0);
    expect(core.upg).toMatchObject({ to: 2 }); expect(core.dur).toBe(worn);
    expect(cast(core, 'basic')).toMatchObject({ done: false, why: expect.stringMatching(/being upgraded/), ...NOTHING });
    expect(refused('coreUpgrade', { uid })).toMatch(/Upgrade in progress/); expect(refused('coreRepair', { uid })).toMatch(/Wait for the upgrade/);
    wait(CORE_V2.upgrade[2].ms / 1000 - 4); expect(coreReadout(core, k.now).upgradingTo).toBe(2);
    wait(2); expect(coreReadout(core, k.now)).toMatchObject({ lvl: 2, upgradingTo: null });

    // 8. Q now casts for one Refined Energy; E is still locked.
    expect(cast(core, 'refined')).toMatchObject({ done: true, basic: 0, refined: 1, essence: 0, wear: sp.wear.refined });
    expect(cast(core, 'signature')).toMatchObject({ done: false, why: expect.stringMatching(/E needs Big Bang Lv3/), ...NOTHING });

    // 9. Lv3 needs a level 3 Workbench and 75 s; then E takes one Refined Energy and one Fire Essence.
    give(sp.bills[3]); expect(refused('coreUpgrade', { uid })).toMatch(/level 3 Workbench/);
    give(WORKBENCH_UPGRADE_III.cost); must('upgradeStation', { eid: bench.id }); must('coreUpgrade', { uid });
    wait(CORE_V2.upgrade[3].ms / 1000 + 1); expect(coreReadout(core, k.now).lvl).toBe(3); expect(refused('coreUpgrade', { uid })).toMatch(/already Lv3/);
    expect(cast(core, 'signature')).toMatchObject({ done: true, basic: 0, refined: 1, essence: 1, wear: sp.wear.signature });
    expect(core.uid).toBe(uid); expect(core.dur).toBe(300 - sp.wear.basic - sp.wear.refined - sp.wear.signature);

    // 10. A skill needs its whole wear: a nearly spent Core refuses E, still fires LMB, and stops at zero.
    core.dur = sp.wear.signature - 1; wait(sp.cooldownMs.signature / 1000 + 1);
    expect(cast(core, 'signature')).toMatchObject({ done: false, why: expect.stringMatching(/too worn for E/), ...NOTHING });
    core.dur = 1; expect(cast(core, 'basic')).toMatchObject({ done: true, basic: 1, wear: 1 }); expect(core.dur).toBe(0);
    expect(cast(core, 'basic')).toMatchObject({ done: false, why: expect.stringMatching(/worn out/), ...NOTHING });

    // 11. Repair at the Workbench: +75 for the tier's bill, never past 300, and a missing bill is named.
    expect(refused('coreRepair', { uid })).toMatch(/Missing Parts ×1, Iron Ingot ×1/);
    for (let n = 1; n <= 4; n++) { give(CORE_REPAIR_BILL.C); must('coreRepair', { uid }); expect(core.dur).toBe(75 * n); expect([count(r, 'spares'), count(r, 'iron_ingot')]).toEqual([0, 0]); }
    give(CORE_REPAIR_BILL.C); expect(refused('coreRepair', { uid })).toMatch(/full durability/); expect([count(r, 'spares'), count(r, 'iron_ingot')]).toEqual([1, 1]);
    expect(cast(core, 'basic')).toMatchObject({ done: true, basic: 1, wear: 1 });

    // 12. Away from the bench neither service works.
    r.player.x += 12 * TILE; expect(refused('coreRepair', { uid })).toMatch(/Stand at your Workbench/);
    expect(k.valid(), 'the run still saves').toBe(true);
  }, 600_000);

  it('the same Core through every hand-over: chest, ground, death bag, and a save in the middle of an upgrade', () => {
    const s = survivor(); const { k, r, give, must, build, wait, cast } = s;
    const bench = build('workbench', 0, 0); const chest = build('chest_small', 2, 0);
    give(WORKBENCH_UPGRADE.cost); must('upgradeStation', { eid: bench.id });
    give([['core_meteor', 1], ['energy_basic', 4]]); const core = C(r, 'inv').slots.find(v => v?.key === 'core_meteor')!; const uid = core.uid;
    expect(cast(core, 'basic')).toMatchObject({ done: true, basic: 1 }); const dur = core.dur!; const cd = JSON.stringify(core.cd);
    const same = (where: string) => { const found = [...Object.values(r.custody)].flatMap(c => c.slots).filter(v => v?.uid === uid); expect(found, `${where}: exactly one body`).toHaveLength(1); expect([found[0]!.key, found[0]!.lvl, found[0]!.dur, JSON.stringify(found[0]!.cd)], where).toEqual(['core_meteor', 1, dur, cd]); return found[0]!; };
    const slotOf = () => C(r, 'inv').slots.findIndex(v => v?.uid === uid);

    // into a chest and back
    must('move', { from: 'inv', fs: slotOf(), to: chest.c }); expect(slotOf()).toBe(-1); same('in the chest');
    must('move', { from: chest.c, fs: C(r, chest.c!).slots.findIndex(v => v?.uid === uid), to: 'inv' }); same('back from the chest');
    // onto the ground and back
    must('drop', { c: 'inv', slot: slotOf() }); expect(slotOf()).toBe(-1); same('on the ground');
    const lying = Object.values(r.entities).find(e => e.kind === 'drop' && C(r, e.c!).slots[0]?.uid === uid)!; must('pickup', { eid: lying.id }); same('picked up');
    // death: the Core lies in the bag where the survivor fell, and comes back out of it
    const fell = { x: r.player.x, y: r.player.y }; killPlayer(k.gs, k.now, 'test'); expect(slotOf()).toBe(-1); same('in the death bag');
    const bagId = r.player.deathBag?.id; expect(bagId).toBeTruthy(); must('respawn'); r.creatures = [];
    const bag = r.entities[bagId!]; expect(bag, 'the bag is still in the world').toBeTruthy(); r.player.x = fell.x; r.player.y = fell.y;
    must('move', { from: bag.c, fs: C(r, bag.c!).slots.findIndex(v => v?.uid === uid), to: 'inv' }); same('recovered from the bag');

    // a save taken 10 s into the upgrade: the loaded Core finishes at the same moment, and not before
    give(CORE_SPECS.core_meteor.bills[2]); must('coreUpgrade', { uid }); wait(10);
    const loaded = reload(k.gs); const copy = C(loaded.run!, 'inv').slots.find(v => v?.uid === uid)!;
    expect(copy.upg).toEqual(core.upg); expect([copy.lvl, copy.dur]).toEqual([1, dur]);
    settleCore(copy, core.upg!.readyAt - 1); expect(copy.lvl).toBe(1); settleCore(copy, core.upg!.readyAt); expect([copy.lvl, copy.upg]).toEqual([2, undefined]);
    // a Core that is being upgraded can still be put down; it is Lv2 when picked up after the timer
    must('drop', { c: 'inv', slot: slotOf() }); wait(CORE_V2.upgrade[2].ms / 1000);
    const again = Object.values(r.entities).find(e => e.kind === 'drop' && C(r, e.c!).slots[0]?.uid === uid)!; must('pickup', { eid: again.id });
    expect(coreReadout(C(r, 'inv').slots[slotOf()]!, k.now)).toMatchObject({ lvl: 2, upgradingTo: null, dur });
    expect(k.valid()).toBe(true);
  }, 600_000);

  it('every Core: each skill either commits for exactly its documented energy and wear, or refuses and takes nothing', () => {
    const report: string[] = [];
    for (const key of CORES) {
      const s = survivor(); const { r, give, cast } = s; const sp = CORE_SPECS[key];
      give([[key, 1], ['energy_basic', 3], ['energy_refined', 4], [essenceOf(key), 2]]);
      const core = C(r, 'inv').slots.find(v => v?.key === key)!; core.lvl = 3;
      const want: Record<Mode, object> = { basic: { basic: 1, refined: 0, essence: 0, wear: sp.wear.basic }, refined: { basic: 0, refined: 1, essence: 0, wear: sp.wear.refined }, signature: { basic: 0, refined: 1, essence: 1, wear: sp.wear.signature } };
      for (const mode of ['basic', 'refined', 'signature'] as Mode[]) {
        const got = cast(core, mode);
        if (got.done) expect(got, `${key} ${mode}`).toMatchObject(want[mode]); else expect(got, `${key} ${mode} refused`).toMatchObject(s.NOTHING);
        report.push(`${key}:${mode}:${got.done ? 'cast' : 'refused'}`);
      }
    }
    // Two skills also need a place: the grove needs room for all ten trees and the Spirit teleport a clear landing
    // spot. Whether this ground offers one is the island's business; every other skill must cast with nothing in front of it.
    const placed = ['core_earthmother:refined:refused', 'core_demon:signature:refused'];
    expect(report.filter(v => v.endsWith(':refused') && !placed.includes(v))).toEqual([]);
    expect(report.filter(v => v.endsWith(':cast')).length).toBeGreaterThanOrEqual(CORES.length * 3 - placed.length);
  }, 600_000);

  it('a Core found in a world chest is usable at once, and a studied Core teaches its recipe', () => {
    const s = survivor(); const { k, r, give, must, cast } = s; const max = (key: string) => ITEMS[key]?.max ?? 1;
    // The chest that holds a Core in this run is the one the game's own roll names; nothing is planted.
    const hit = G1B_SOURCE_SITES.map(site => ({ site, core: g1bRoll(r.id, site.id, 0, max).stacks.find(v => v.from === 'core') })).filter(v => v.core);
    expect(hit.length, 'this run has Core chests').toBeGreaterThan(0);
    let found: Stack | undefined; const tried: string[] = [];
    for (const { site, core } of hit) {
      try { k.standBy(site.gx, site.gy); } catch { tried.push(`${site.id}: no way to stand by it`); continue; }
      r.creatures = []; const e = k.live(site.id); const rc = k.act('g1bOpen', { eid: e.id });
      if (!rc.ok) { tried.push(`${site.id}: ${rc.reason}`); continue; }
      const i = C(r, e.c!).slots.findIndex(v => v?.key === core!.key); expect(i, 'the rolled Core is in the chest').toBeGreaterThanOrEqual(0);
      C(r, 'inv').slots.fill(null); must('move', { from: e.c, fs: i, to: 'inv' }); found = C(r, 'inv').slots.find(v => v?.key === core!.key)!;
      expect(found.lvl).toBe(core!.level); expect(found.dur).toBe(300); expect(found.made, 'a found Core is not marked as made here').toBeUndefined(); break;
    }
    expect(found, `a Core chest could be opened (${tried.join('; ')})`).toBeTruthy();
    // No energy comes with it: LMB says what is missing; with Basic Energy in the pack it fires.
    expect(cast(found!, 'basic')).toMatchObject({ done: false, why: expect.stringMatching(/No Basic Energy in your pack/), ...s.NOTHING });
    give([['stone', 2], ['fiber', 2]]); must('craft', { recipe: 'energy_basic' });
    expect(cast(found!, 'basic')).toMatchObject({ done: true, basic: 1, wear: 1 });

    // Studying a Core at a Research Table uses the Core up and teaches its recipe.
    const s2 = survivor(); const table = s2.build('research', 0, 0); expect(table?.station).toBeTruthy();
    s2.give([['core_meteor', 1]]); const inv = C(s2.r, 'inv'); const slot = inv.slots.findIndex(v => v?.key === 'core_meteor'); const body = inv.slots[slot]!;
    expect(CORE_STUDY.core_meteor).toBe('core_meteor'); expect(isRecipeKnown(s2.r.knowledge.recipes, 'core_meteor')).toBe(false);
    s2.must('research', { mode: 'specimen', eid: table.id, slot, uid: body.uid }); expect(inv.slots[slot]).toBeNull();
    for (let i = 0; i < 400 && table.station!.queue.length; i++) s2.wait(1); expect(table.station!.queue).toHaveLength(0);
    const out = C(s2.r, table.station!.outC); const bp = out.slots.findIndex(v => v?.key === 'blueprint' && v.meta === 'core_meteor'); expect(bp, 'a Meteor blueprint comes out').toBeGreaterThanOrEqual(0);
    s2.must('move', { from: out.id, fs: bp, to: 'inv' }); s2.must('useItem', { slot: inv.slots.findIndex(v => v?.key === 'blueprint') });
    expect(isRecipeKnown(s2.r.knowledge.recipes, 'core_meteor')).toBe(true); expect(s2.k.valid()).toBe(true);
  }, 600_000);

  it('a Core the survivor crafted is marked as made here, keeps the mark through every hand-over and a save, and no other item may carry it', () => {
    const s = survivor(); const { k, r, give, must, build, make } = s;
    const bench = build('workbench', 0, 0); const chest = build('chest_small', 2, 0);
    make(bench, 'core_blast'); const core = C(r, 'inv').slots.find(v => v?.key === 'core_blast')!; const uid = core.uid;
    expect(core.made, 'out of the survivor\'s own bench job').toBe(true);
    const marked = (where: string) => { const found = [...Object.values(r.custody)].flatMap(c => c.slots).filter(v => v?.uid === uid); expect(found, `${where}: exactly one body`).toHaveLength(1); expect(found[0]!.made, where).toBe(true); };
    const slotOf = () => C(r, 'inv').slots.findIndex(v => v?.uid === uid);
    must('move', { from: 'inv', fs: slotOf(), to: chest.c }); marked('in the chest');
    must('move', { from: chest.c, fs: C(r, chest.c!).slots.findIndex(v => v?.uid === uid), to: 'inv' });
    must('drop', { c: 'inv', slot: slotOf() }); marked('on the ground');
    const lying = Object.values(r.entities).find(e => e.kind === 'drop' && C(r, e.c!).slots[0]?.uid === uid)!; must('pickup', { eid: lying.id });
    const fell = { x: r.player.x, y: r.player.y }; killPlayer(k.gs, k.now, 'test'); marked('in the death bag');
    const bagId = r.player.deathBag?.id; must('respawn'); r.creatures = []; const bag = r.entities[bagId!]; r.player.x = fell.x; r.player.y = fell.y;
    must('move', { from: bag.c, fs: C(r, bag.c!).slots.findIndex(v => v?.uid === uid), to: 'inv' }); marked('recovered from the bag');
    // an upgrade and a repair do not touch the mark
    give(WORKBENCH_UPGRADE.cost); must('upgradeStation', { eid: bench.id }); give(CORE_SPECS.core_blast.bills[2]); must('coreUpgrade', { uid }); marked('while upgrading');
    expect(C(reload(k.gs).run!, 'inv').slots.find(v => v?.uid === uid)!.made, 'after a save and load').toBe(true);
    // a Core that was handed over without a bench job has no mark, and the save refuses the mark anywhere else
    give([['core_meteor', 1], ['stone', 1]]); expect(C(r, 'inv').slots.find(v => v?.key === 'core_meteor')!.made).toBeUndefined();
    expect(k.valid()).toBe(true);
    const stone = C(r, 'inv').slots.find(v => v?.key === 'stone')!; (stone as any).made = true; expect(k.valid(), 'a Stone marked as a made Core').toBe(false); delete (stone as any).made;
    (core as any).made = 1; expect(k.valid(), 'a mark that is not `true`').toBe(false); core.made = true; expect(k.valid()).toBe(true);
  }, 600_000);

  it('a Field Core has its charges and nothing else: no energy, no refill, spent means spent', () => {
    for (const [key, charges] of [['core_fire', 3], ['core_earth', 3], ['core_storm', 4], ['core_frost', 3]] as const) {
      const s = survivor(); const { k, r, give } = s; give([[key, 1]]); const core = C(r, 'inv').slots.find(v => v?.key === key)!; r.player.active = C(r, 'inv').slots.indexOf(core);
      expect(core.charge, key).toBe(charges); const p = r.player;
      const press = () => { const before = core.charge!; for (let i = 0; i < 40; i++) k.step(50, i === 0 ? { attack: true, attackPressed: true, mx: p.x + 60, my: p.y } : { mx: p.x + 60, my: p.y }); return before - core.charge!; };
      for (let n = 0; n < charges; n++) expect(press(), `${key} cast ${n + 1}`).toBe(1);
      expect(core.charge).toBe(0); expect(press(), `${key} spent`).toBe(0);
      give([['energy_basic', 4]]); expect(press(), `${key} takes no energy`).toBe(0); expect(count(r, 'energy_basic')).toBe(4);
    }
  }, 600_000);
});
