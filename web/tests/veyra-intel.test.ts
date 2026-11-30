/**
 * Map · Intel on Veyra (the island the game ships).
 *
 * Until this fix nothing was ever written to a Veyra run's intel: every place id there has an underscore (po_falls,
 * rd_11 …) and the key pattern accepted letters and digits only, and the sealed doors, generators and chests of the
 * island belong to the chest system, which the observation commands did not read. So the Intel tab stayed empty for a
 * whole run and Island Memory never learned a gate.
 *
 * Everything here is done with the game's own commands on the real island: stand by the real door, try it, look.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/game/core';
import { C, endRun } from '../src/game/engine';
import { G1B_GATES, G1B_SOURCE_SITES, G1B_FIXTURES } from '../src/game/g1b';
import { expeditionNotes, validIntel, validIntelKey } from '../src/game/expedition-intel';
import { placeMemory } from '../src/game/island-memory';
import { G1bRun } from './helpers/g1b-kit';

const GATES = ['po_academy:green:-', 'po_archive:purple:power', 'po_archive:purple:power', 'po_falls:-:power', 'po_meridian:blue:power'];
const gateDoor = (k: G1bRun, id: string): Entity => {
  const g = G1B_GATES.find(v => v.id === id)!; k.standBy(g.door[0], g.door[1], [-g.interior[0], -g.interior[1]]); k.r.creatures = [];
  const [ox, oy] = k.origin(); const e = Object.values(k.r.entities).find(v => v.kind === 'door' && v.tx! + ox === g.door[0] && v.ty! + oy === g.door[1]);
  if (!e) throw new Error('no door entity at ' + id); return e;
};

describe('Map · Intel records what the survivor saw on Veyra', () => {
  it('place ids with an underscore are valid keys; the separator is still the colon', () => {
    for (const k of ['gate:po_falls:power', 'gate:po_academy:keycard_green', 'gen:po_falls', 'opened:rd_11', 'loot:po_freightyard:bp_iron_axe', 'loot:dk_saltwick_e:fuel_can']) expect(validIntelKey(k), k).toBe(true);
    for (const k of ['gate:po falls:power', 'gate:PO_FALLS:power', 'gate:po_falls:mask', 'gate::power', 'loot:po_falls', 'gate:po_falls:power:x', 'gate:' + 'a'.repeat(25) + ':power']) expect(validIntelKey(k), k).toBe(false);
    // every place the chest system knows fits the key
    for (const site of new Set([...G1B_SOURCE_SITES.map(s => s.site), ...G1B_GATES.map(g => g.site), ...G1B_FIXTURES.map(f => f.site)])) expect(validIntelKey(`opened:${site}`), site).toBe(true);
  });

  it('a sealed door leaves a note for each thing it asks for, once, and the note survives a save', () => {
    const k = new G1bRun(101); const r = k.r;
    // the island's five sealed doors: one on a card alone, one on power alone, three on both (two of them at the Archive)
    expect(G1B_GATES.map(g => `${g.site}:${g.card ?? '-'}:${g.power ? 'power' : '-'}`).sort()).toEqual(GATES);
    const want: string[] = [];
    for (const g of G1B_GATES) {
      const door = gateDoor(k, g.id); const before = (r.intel ?? []).length;
      const tried = k.act('door', { eid: door.id }); expect(tried.ok, `${g.id}: sealed without the card / power`).toBe(false); expect((r.intel ?? []).length, 'a refused door writes nothing by itself').toBe(before);
      const seen = k.act('observeGate', { eid: door.id }); expect(seen.ok).toBe(true);
      const keys = [...(g.card ? [`gate:${g.site}:keycard_${g.card}`] : []), ...(g.power ? [`gate:${g.site}:power`] : [])];
      if (keys.length) { for (const key of keys) expect(r.intel, g.id).toContain(key); want.push(...keys); }
      const again = k.act('observeGate', { eid: door.id }); expect(again).toMatchObject({ ok: true, receipt: 'intel.none' });
    }
    expect([...r.intel!].sort()).toEqual(['gate:po_academy:keycard_green', 'gate:po_archive:keycard_purple', 'gate:po_archive:power', 'gate:po_falls:power', 'gate:po_meridian:keycard_blue', 'gate:po_meridian:power']); expect(new Set(r.intel).size).toBe(r.intel!.length); expect(validIntel(r.intel)).toBe(true); expect(k.valid(), 'the run saves with these notes').toBe(true);

    // The read model names what to bring: the right card item, or fuel for the circuit.
    const notes = expeditionNotes(r); const byPlace = Object.fromEntries(notes.map(n => [n.place, n]));
    for (const g of G1B_GATES) { if (!g.card && !g.power) continue; const n = byPlace[g.site]; expect(n, g.site).toBeTruthy();
      if (g.card) expect(n.gates.some(v => v.requirement === 'keycard' && v.cardClass === g.card && v.item === `${g.card}_card` && !v.carried), `${g.site} card`).toBe(true);
      if (g.power) expect(n.gates.some(v => v.requirement === 'power' && v.item === 'fuel_can'), `${g.site} power`).toBe(true); }

    // Too far away, nothing is noted.
    const far = new G1bRun(101); const d = gateDoor(far, G1B_GATES[0].id); far.r.player.x += 20 * 16;
    expect(far.act('observeGate', { eid: d.id }).ok).toBe(false); expect(far.r.intel ?? []).toEqual([]);

    // When the run ends, Island Memory keeps the gates (never the loot) and the next run's map card can show them.
    r.qaUsed = false; const profile = k.gs.profile; expect(endRun(k.gs, 'abandoned', k.now + 1000).ok).toBe(true);
    for (const key of want) expect(profile.memory?.gates, key).toContain(key);
    const card = G1B_GATES.find(g => g.card)!; expect(placeMemory(profile, card.site)?.gates).toContainEqual({ requirement: 'keycard', cardClass: card.card });
  }, 600_000);

  it('a generator that was looked at and a chest that was opened are noted under their place; a closed chest is not', () => {
    const k = new G1bRun(101); const r = k.r;
    const gen = G1B_FIXTURES.find(f => f.kind === 'gen')!; k.standBy(gen.gx, gen.gy); r.creatures = []; const ge = k.live(gen.id);
    expect(k.act('g1bGenerator', { eid: ge.id }).ok, 'no fuel carried').toBe(false);
    expect(k.act('observeGate', { eid: ge.id }).ok).toBe(true); expect(r.intel).toContain(`gen:${gen.site}`);

    const site = G1B_SOURCE_SITES.find(s => s.site.startsWith('po_') && s.place === 'yard')!; k.standBy(site.gx, site.gy); r.creatures = []; const chest = k.live(site.id);
    const n0 = r.intel!.length; expect(k.act('observeLoot', { eid: chest.id })).toMatchObject({ ok: true, receipt: 'intel.none' }); expect(r.intel!.length, 'a closed chest shows nothing').toBe(n0);
    expect(k.act('g1bOpen', { eid: chest.id }).ok).toBe(true); expect(k.act('observeLoot', { eid: chest.id }).ok).toBe(true);
    expect(r.intel).toContain(`opened:${site.site}`);
    for (const s of C(r, chest.c!).slots) if (s) expect(r.intel, s.key).toContain(`loot:${site.site}:${s.key === 'blueprint' ? `bp_${s.meta}` : s.key}`);
    expect(validIntel(r.intel)).toBe(true); expect(k.valid()).toBe(true);
  }, 600_000);
});
