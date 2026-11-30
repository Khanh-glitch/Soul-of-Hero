// Island Memory on screen: the book pages and the chart's place card show what the record holds, in both languages,
// and show "not known yet" where the evidence is missing.
// No-op canvas stub for static markup rendering in Node (matches gold-intake-integration.test.tsx).
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : noop), apply: () => noop, set: () => true });
if (typeof (globalThis as any).document === 'undefined') {
  (globalThis as any).document = { createElement: () => ({ getContext: () => noop, toDataURL: () => 'data:,', width: 0, height: 0 }) };
}

import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { RunState } from '../src/game/core';
import { TILE } from '../src/game/core';
import { endRun, newProfile } from '../src/game/engine';
import { buildQaSandbox } from '../src/game/qa-sandbox';
import { getWorld, setActiveLayout } from '../src/game/world';
import { tick, type Input } from '../src/game/sim';
import { placesByDistance } from '../src/game/map-atlas';
import { CREATURES, ITEMS } from '../src/game/catalog';
import { translateVi } from '../src/game/i18n-vi';
import { memoryBook, placeMemory, rememberRun } from '../src/game/island-memory';
import { MemoryLeft, MemoryRight } from '../src/ui/IslandMemory';
import { PlaceCard } from '../src/ui/ExpeditionMap';

const text = (html: string) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const finished = (id: string, patch: Partial<RunState>): RunState => ({ id, qaUsed: false, poiSeen: [], intel: [], ...patch } as unknown as RunState);

describe('the book pages', () => {
  const p = newProfile();
  rememberRun(p, finished('run-1', { lore: { v: 1, subjects: { 'c:wolf': { met: 1, struck: 2, kills: 1, drops: ['meat'] }, 'c:boar': { met: 1, tamed: 1 } } }, poiSeen: ['po_hook'] }));
  const live = finished('run-2', { lore: { v: 1, subjects: { 'c:deer': { met: 1 } } } });
  const book = memoryBook(p, live);

  it('the list names what is known and tags only what this run found', () => {
    const html = renderToStaticMarkup(<MemoryLeft book={book} sel="c:wolf" onSel={() => {}} lang="en" />);
    expect(html.match(/data-memory="[^"]+"/g)).toEqual(['data-memory="c:boar"', 'data-memory="c:wolf"', 'data-memory="c:deer"']);
    expect(html.match(/this run/g)?.length).toBe(1);
    expect(text(html)).toContain('Greyfang Wolf seen to fall ×1');
    expect(text(html)).toContain('Bristleback Boar tamed ×1');
    expect(text(html)).toContain('Meadow Deer seen');
  });
  it('a fought and fallen creature: attack, wind-up, health and the one drop that was seen', () => {
    const t = text(renderToStaticMarkup(<MemoryRight book={book} sel="c:wolf" lang="en" />));
    expect(t).toContain('Attacks on sight. It lunges at you after a wind-up of 0.38 s, for 9 before armour.');
    expect(t).toContain('Health: 30.');
    expect(t).toContain(ITEMS.meat.name);
    expect(t).toContain('Only what you saw fall is listed. There may be more.');
    expect(CREATURES.wolf.drops.map(d => d[0])).toContain('wolf_fang');
    expect(t).not.toContain(ITEMS.wolf_fang.name);       // in the catalog list, never seen to fall
    expect(t).toContain('Remembered from 1 earlier run · 1 place reached before');
  });
  it('a creature only seen: both fight and remains are marked not known', () => {
    const t = text(renderToStaticMarkup(<MemoryRight book={book} sel="c:deer" lang="en" />));
    expect(t).toContain('Not known yet. You have not fought it.');
    expect(t).toContain('Not known yet. You have not seen one fall.');
    expect(t).toContain('first met this run');
    expect(t).not.toMatch(/Health:|wind-up/);
  });
  it('a tamed creature shows what it eats', () => {
    const t = text(renderToStaticMarkup(<MemoryRight book={book} sel="c:boar" lang="en" />));
    expect(t).toContain('Takes food from your hand 2 times before it stays:');
  });
  it('Vietnamese pages carry Vietnamese sentences and keep creature names in English', () => {
    const t = text(renderToStaticMarkup(<MemoryRight book={book} sel="c:wolf" lang="vi" />));
    expect(t).toContain('KÝ ỨC ĐẢO');
    expect(t).toContain('Thấy là tấn công.');
    expect(t).toContain('Greyfang Wolf');
    expect(t).toContain('Nhớ từ 1 lượt trước · 1 địa điểm từng tới');
    expect(t).not.toMatch(/Not known|Attacks on sight|Health:/);
  });
  it('an empty book explains how pages are filled', () => {
    const empty = memoryBook(newProfile(), null);
    expect(text(renderToStaticMarkup(<MemoryLeft book={empty} sel={null} onSel={() => {}} lang="en" />))).toContain('Nothing recorded yet.');
    expect(text(renderToStaticMarkup(<MemoryRight book={empty} sel={null} lang="en" />))).toContain('See it alive: its name and where it lives.');
  });
});

describe('the chart place card', () => {
  const place = { id: 'po_hook', name: 'Hook', arche: 'village', kind: { group: 'settlement', label: 'Settlement', blurb: 'People live here.' }, gtx: 10, gty: 10, visited: false } as any;
  const card = (memory: any) => renderToStaticMarkup(<PlaceCard place={place} dist={40} bearing={0} isDestination={false} onSet={() => {}} onClear={() => {}} memory={memory} />);
  it('says nothing when earlier runs recorded nothing', () => {
    expect(card(null)).not.toContain('map-place-memory');
    expect(card(placeMemory(newProfile(), 'po_hook'))).not.toContain('map-place-memory');
  });
  it('says how many earlier runs reached it and what its gates asked for', () => {
    const p = newProfile();
    rememberRun(p, finished('a', { poiSeen: ['po_hook'], intel: ['gate:po_hook:power'] }));
    rememberRun(p, finished('b', { poiSeen: ['po_hook'], intel: ['gate:po_hook:keycard_vault'] }));
    const t = text(card(placeMemory(p, 'po_hook')));
    expect(t).toContain('Reached in 2 earlier runs.');
    expect(t).toContain('Remembered: a gate here needs power.');
    expect(t).toContain('Remembered: a gate here needs a vault keycard.');
    const one = newProfile(); rememberRun(one, finished('a', { poiSeen: ['po_hook'] }));
    expect(text(card(placeMemory(one, 'po_hook')))).toContain('Reached in 1 earlier run.');
  });
  it('a place walked to on the real island is on its card in the next run, under the id the chart uses', () => {
    const NOW = 1_800_000_000_000;
    const gs = buildQaSandbox('fresh', 'female', NOW).gs, r = gs.run!;
    setActiveLayout(r.layoutId!);
    r.qaUsed = false;                                    // the sandbox marks itself QA; a QA run leaves no memory
    const idle = { up: false, down: false, left: false, right: false, mx: 0, my: 0, attack: false, attackPressed: false, roll: false, cancel: false } as Input;
    tick(gs, idle, 50, NOW + 50);
    const site = getWorld(r.layoutId!).places.find(pl => !r.poiSeen.includes(pl.id))!;
    r.player.x = site.tx * TILE; r.player.y = site.ty * TILE;
    for (let i = 2; i <= 14; i++) tick(gs, idle, 50, NOW + i * 50);   // the island looks around twice a second
    expect(r.poiSeen).toContain(site.id);
    const g = placesByDistance(r).find(x => x.place.id === site.id)!;
    expect(g.place.visited).toBe(true);
    expect(endRun(gs, 'abandoned', NOW + 800).ok).toBe(true);
    const memory = placeMemory(gs.profile, g.place.id);
    expect(memory).toEqual({ id: site.id, visits: 1, gates: [] });
    const html = renderToStaticMarkup(<PlaceCard place={{ ...g.place, visited: false }} dist={g.dist} bearing={g.bearing} isDestination={false} onSet={() => {}} onClear={() => {}} memory={memory} />);
    expect(text(html)).toContain('Reached in 1 earlier run.');
    expect(text(html)).toContain('Not visited yet');     // this run's own state is still told apart
    expect(memoryBook(gs.profile, null).places).toBe(1);
  });
  it('every line the engine and the card write has a Vietnamese form', () => {
    expect(translateVi('Reached in 2 earlier runs.')).toBe('Từng tới ở 2 lượt trước.');
    expect(translateVi('Reached in 1 earlier run.')).toBe('Từng tới ở 1 lượt trước.');
    expect(translateVi('Remembered: a gate here needs power.')).toBe('Nhớ lại: một cổng ở đây cần điện.');
    expect(translateVi('Remembered: a gate here needs a vault keycard.')).toBe('Nhớ lại: một cổng ở đây cần thẻ vault.');
    expect(translateVi('Island Memory: Bristleback Boar recorded.')).toBe('Ký ức đảo: đã ghi Bristleback Boar.');
    expect(translateVi('Island Memory: learned more about Dusk Stray.')).toBe('Ký ức đảo: biết thêm về Dusk Stray.');
    expect(translateVi('Island Memory: 5 creatures · 0 places')).toBe('Ký ức đảo: 5 sinh vật · 0 địa điểm');
  });
});
