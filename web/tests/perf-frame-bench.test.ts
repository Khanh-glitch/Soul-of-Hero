/**
 * Frame-cost bench (a measuring tool, not a check: it is skipped unless SOH_BENCH=1).
 *
 *   SOH_BENCH=1 npx vitest run tests/perf-frame-bench.test.ts
 *
 * Starts a real Veyra run, steps `tick` and `draw` at 16.7 ms and prints how long they take, first on the untouched
 * start and then with HOUSES (default 6) "keep" houses built by the game's own build command (588 pieces).
 * The canvas is a stub: "draw" is the script side of drawing only, never what the browser or the graphics card do.
 * Environment: SECS (measured seconds per phase, 15), SEED (7), HOUSES, TEMPLATE, WORK=1 (the engine's own per-label
 * timings), PROFILE=empty|base|both (CPU profile; TOP, FOCUS=fn,fn for callers, CHILDREN=fn@file:line for callees).
 * Figures from 01/12/2026 are in web/ref/bible.md §8.6.
 */
const noopFn: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : noopFn), apply: () => noopFn, set: () => true });
const makeCtx = () => { let e = 0, f = 0; const stack: [number, number][] = []; const own: any = {
  canvas: { width: 640, height: 360 }, save() { stack.push([e, f]); }, restore() { const t = stack.pop(); if (t) [e, f] = t; }, translate(x: number, y: number) { e += x; f += y; },
  setTransform(_a: number, _b: number, _c: number, _d: number, x = 0, y = 0) { e = x; f = y; }, resetTransform() { e = 0; f = 0; }, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e, f }),
  getImageData: (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }), measureText: () => ({ width: 10 }), createImageData: (w = 1, h = 1) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }),
  globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', imageSmoothingEnabled: false, filter: 'none', shadowBlur: 0 };
  return new Proxy(own, { get: (t, k) => (k in t ? t[k] : noopFn), set: (t, k, v) => { t[k] = v; return true; } }); };
const noopCtx: any = makeCtx();
(globalThis as any).document ??= { createElement: () => { const c: any = { width: 0, height: 0, toDataURL: () => 'data:image/png;base64,' }; const ctx = makeCtx(); c.getContext = () => ctx; return c; } };
import { it } from 'vitest';
import inspector from 'node:inspector';
import { TILE, WW, WH } from '../src/game/core';
import { newGame, startRun, dispatch, addItem, markDirty, allRunEntities, planTerritory } from '../src/game/engine';
import { checkPlan, type PlanPiece } from '../src/game/build-plan';
import { templatePlan } from '../src/game/build-templates';
import { tick, type Input } from '../src/game/sim';
import { profileWorldWork } from '../src/game/world-work';
import { draw } from '../src/game/render';
import { getWorld, setActiveLayout } from '../src/game/world';
import { U05_WORLD_LAYOUT_ID } from '../src/veyra05/scenes';

const T0 = Date.UTC(2026, 10, 14, 12); const STEP = 16.7; let serial = 0;
const HOUSES = +(process.env.HOUSES || 6), SECS = +(process.env.SECS || 15), PROFILE = process.env.PROFILE || '';
it.skipIf(!process.env.SOH_BENCH)('frame cost: untouched start, then a base of several houses', async () => {
  setActiveLayout(U05_WORLD_LAYOUT_ID);
  const gs = newGame(); const rc = startRun(gs, 'female', T0, null, +(process.env.SEED || 7)); if (!rc.ok) throw new Error(JSON.stringify(rc));
  const r = gs.run!; let now = T0; r.creatures = [];
  const input = (): Input => ({ up: false, down: false, left: false, right: false, mx: r.player.x + 20, my: r.player.y, attack: false, attackPressed: false, roll: false, cancel: false } as Input);
  const run = (secs: number, rec?: number[], drawRec?: number[]) => { const n = Math.round(secs * 1000 / STEP); for (let i = 0; i < n; i++) { now += STEP; const a = performance.now(); tick(gs, input(), STEP, now); const b = performance.now(); if (rec) rec.push(b - a);
    if (drawRec) { draw(noopCtx, gs, now, STEP, { buildType: null, reclaim: false, mouseX: r.player.x, mouseY: r.player.y, target: null, time: now - T0 }); drawRec.push(performance.now() - b); } } };
  const stat = (label: string, rec: number[]) => { const s = [...rec].sort((a, b) => a - b); const q = (p: number) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); console.log(`BENCH ${label.padEnd(28)} mean ${(rec.reduce((a, b) => a + b, 0) / rec.length).toFixed(2)} p50 ${q(.5)} p90 ${q(.9)} p99 ${q(.99)} max ${q(1)}`); };
  const measure = async (label: string) => {
    run(3, [], []);   // settle caches
    const session = new inspector.Session(); session.connect(); const post = (m: string, p?: object) => new Promise<any>((res, rej) => session.post(m, p as any, (e, v) => e ? rej(e) : res(v)));
    if (PROFILE === label || PROFILE === 'both') { await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 200 }); await post('Profiler.start'); }
    const t: number[] = [], d: number[] = []; run(SECS, t, d);
    stat(`${label} tick`, t); stat(`${label} draw (JS only)`, d);
    console.log(`BENCH ${label} entities ${Object.keys(r.entities).length} structs ${Object.values(r.entities).filter(e => e.kind === 'struct').length}`);
    if (process.env.WORK) { const N = 600; const out = profileWorldWork(() => run(N * STEP / 1000));
      console.log(`BENCH ${label} work/frame over ${N} frames: ` + Object.entries(out.counts).filter(([, v]) => v).map(([k, v]) => `${k} ${(v / N).toFixed(2)}`).join(', ') + ` off ${Object.keys(r.veyraOffscreenEntities ?? {}).length}`);
      console.log(Object.entries(out.timings).sort((a, b) => b[1].ms - a[1].ms).slice(0, 28).map(([k, v]) => `   ${(v.ms / N).toFixed(3).padStart(7)} ms/frame ${(v.calls / N).toFixed(2).padStart(7)} calls/frame  ${k}`).join('\n')); }
    if (PROFILE === label || PROFILE === 'both') { const { profile } = await post('Profiler.stop');
      const nodes = new Map<number, any>(profile.nodes.map((n: any) => [n.id, n])); const parent = new Map<number, number>(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
      const self = new Map<number, number>(); profile.samples.forEach((id: number, i: number) => self.set(id, (self.get(id) || 0) + profile.timeDeltas[i]));
      const incl = new Map<string, number>(), own = new Map<string, number>();
      for (const [id, tt] of self) { const n = nodes.get(id); const nm = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`; own.set(nm, (own.get(nm) || 0) + tt);
        const seen = new Set<string>(); for (let p: number | undefined = id; p; p = parent.get(p)) { const f = nodes.get(p).callFrame; const k = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + tt); } } }
      const show = (m: Map<string, number>, n: number) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `   ${(v / 1000).toFixed(0).padStart(6)} ms ${(v / 1000 / t.length).toFixed(3).padStart(7)}/frame  ${k}`).join('\n');
      console.log('BENCH inclusive\n' + show(incl, +(process.env.TOP || 50))); console.log('BENCH self\n' + show(own, 30));
      { const inclNode = new Map<number, number>(); for (const [id, tt] of self) for (let p: number | undefined = id; p; p = parent.get(p)) inclNode.set(p, (inclNode.get(p) || 0) + tt);
        for (const key of (process.env.CHILDREN || '').split(',').filter(Boolean)) { const kids = new Map<string, number>();
          for (const n of profile.nodes) { const f = n.callFrame; if (`${f.functionName || '(anon)'}@${f.url.split('/').pop()}:${f.lineNumber + 1}` !== key) continue; kids.set('(self)', (kids.get('(self)') || 0) + (self.get(n.id) || 0)); for (const c of n.children || []) { const cf = nodes.get(c).callFrame; const k = `${cf.functionName || '(anon)'}@${cf.url.split('/').pop()}:${cf.lineNumber + 1}`; kids.set(k, (kids.get(k) || 0) + (inclNode.get(c) || 0)); } }
          console.log(`BENCH children of ${key}\n` + show(kids, 40)); } }
      for (const focus of (process.env.FOCUS || '').split(',').filter(Boolean)) { const callers = new Map<string, number>();
        // inclusive time of `focus` attributed to its nearest 4 distinct callers
        const inclNode = new Map<number, number>(); for (const [id, tt] of self) for (let p: number | undefined = id; p; p = parent.get(p)) inclNode.set(p, (inclNode.get(p) || 0) + tt);
        for (const [id, tt] of inclNode) { const n = nodes.get(id); if (n.callFrame.functionName !== focus) continue; const par = parent.get(id); if (par && nodes.get(par).callFrame.functionName === focus) continue; const chain: string[] = []; for (let p = parent.get(id); p && chain.length < 5; p = parent.get(p)) { const f = nodes.get(p).callFrame; chain.push(`${f.functionName || '(anon)'}@${f.url.split('/').pop()}:${f.lineNumber + 1}`); } const k = chain.join(' < '); callers.set(k, (callers.get(k) || 0) + tt); }
        console.log(`BENCH callers of ${focus}\n` + show(callers, 12)); } }
  };
  run(20);
  await measure('empty');
  // Natural sites only (no terrain edits): each house goes where the game's own plan check accepts every piece.
  const w = getWorld(); const xx = Math.floor(r.player.x / TILE), yy = Math.floor(r.player.y / TILE);
  const act = (type: string, p: object = {}) => dispatch(gs, { id: 'bb-' + ++serial, type, ...p } as any, now);
  const stock = () => { for (const s of r.custody.inv.slots.keys()) r.custody.inv.slots[s] = null; for (const [k, n] of [['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['wood', 60], ['fiber', 60], ['fiber', 60], ['fiber', 60], ['fiber', 60], ['rope', 20]] as const) addItem(r, 'inv', k, n); };
  let built = 0; const why = new Map<string, number>(); const spots: [number, number][] = []; const TEMPLATE = process.env.TEMPLATE || 'keep';
  const cand: [number, number][] = []; for (let y = 12; y < WH - 12; y += 2) for (let x = 12; x < WW - 12; x += 2) cand.push([x, y]);
  cand.sort((a, b) => Math.hypot(a[0] - xx, a[1] - yy) - Math.hypot(b[0] - xx, b[1] - yy));
  { let src = 0, prot = 0, corr = 0, nb = 0; for (let i = 0; i < WW * WH; i++) { if (w.sourceV3[i]) src++; if (w.economyMap.protected[i]) prot++; if (w.accessCorridors?.mask[i]) corr++; if (w.enforceMasks && !w.economyMap.buildable[i]) nb++; } console.log(`BENCH window ${WW}x${WH} sources ${src} protected ${prot} corridor ${corr} notBuildable ${nb} enforce ${w.enforceMasks}`); }
  for (const [hx, hy] of cand) { if (spots.length >= HOUSES) break; if (spots.some(([sx, sy]) => Math.abs(sx - hx) < 15 && Math.abs(sy - hy) < 13)) continue;
    let clear = true; for (let dy = -7; dy <= 7 && clear; dy++) for (let dx = -8; dx <= 8; dx++) { const i = (hy + dy) * WW + hx + dx; if (w.economyMap.protected[i] || w.accessCorridors?.mask[i] || (w.enforceMasks && !w.economyMap.buildable[i])) { clear = false; break; } }
    if (!clear) { why.set('mask', (why.get('mask') || 0) + 1); continue; }
    // the player fells what stands on the plot first: here the plot's trees and rocks are marked used up
    const saved = new Map<number, any>(); for (let dy = -7; dy <= 7; dy++) for (let dx = -8; dx <= 8; dx++) { const i = (hy + dy) * WW + hx + dx; if (w.sourceV3[i]) { saved.set(i, r.sources[i]); r.sources[i] = { stock: 0, hp: 0 } as any; } }
    const undo = () => { for (const [i, v] of saved) { if (v === undefined) delete r.sources[i]; else r.sources[i] = v; } };
    r.player.x = hx * TILE + 8; r.player.y = hy * TILE + 8; markDirty(); stock();
    const plan: PlanPiece[] = templatePlan(TEMPLATE, hx, hy, 0); const first = checkPlan(gs, plan);
    const bad = first.filter(c => c.state === 'blocked'); if (bad.length) { for (const c of bad) why.set('site: ' + c.reason, (why.get('site: ' + c.reason) || 0) + 1); undo(); markDirty(); continue; }
    spots.push([hx, hy]);
    for (let pass = 0; pass < 600; pass++) {
      stock(); const checks = checkPlan(gs, plan); const next = checks.find(c => c.state === 'ok');
      if (next) { const res = act('build', { struct: next.type, tx: next.tx, ty: next.ty, side: next.side }); if (res.ok) built++; else { why.set((res as any).reason, (why.get((res as any).reason) || 0) + 1); break; } continue; }
      const far = checks.find(c => c.state === 'far'); if (!far) break;
      r.player.x = far.tx * TILE + 8; r.player.y = far.ty * TILE + 8; markDirty();
      const again = checkPlan(gs, plan).find(c => c.tx === far.tx && c.ty === far.ty && c.type === far.type && c.side === far.side)!;
      if (again.state === 'far' || again.state === 'blocked') { r.player.x = far.tx * TILE + 8 + (far.side === 'w' || far.side === 'e' ? -TILE : 0); r.player.y = far.ty * TILE + 8 + (far.side === 'n' || far.side === 's' ? -TILE : 0); markDirty(); }
    }
  }
  if (process.env.STATIONS === '1' && spots.length) { const [sx, sy] = spots[0]; r.player.x = sx * TILE + 8; r.player.y = sy * TILE + 8; markDirty(); }
  console.log(`BENCH built ${built} pieces in ${HOUSES} houses; refusals ${JSON.stringify([...why])}`);
  if (spots.length) { r.player.x = spots[0][0] * TILE + 8; r.player.y = (spots[0][1] + 8) * TILE + 8; } markDirty(); r.creatures = [];
  console.log(`BENCH houses at ${JSON.stringify(spots)} terrain entries ${Object.keys(r.terrain).length} sources ${Object.keys(r.sources).length}`);
  await measure('base');
  { const N = 2000; const time = (label: string, f: () => unknown) => { let sink = 0; const at = performance.now(); for (let i = 0; i < N; i++) sink += (f() as any)?.length ?? 0; console.log(`BENCH micro ${label.padEnd(26)} ${((performance.now() - at) / N * 1000).toFixed(1)} µs/call (${sink / N})`); };
    const ents = r.entities, off = r.veyraOffscreenEntities ?? {};
    time('allRunEntities', () => allRunEntities(r));
    time('Object.values(live)', () => Object.values(ents));
    time('Object.values(off)', () => Object.values(off));
    const live = Object.values(ents), ids = live.map(e => e.id), prev = live.slice();
    time('every identity', () => live.every((e, i) => e === prev[i]) ? live : []);
    time('every identity+id', () => live.every((e, i) => e === prev[i] && e.id === ids[i]) ? live : []);
    time('for-in keys', () => { let n = 0; for (const k in ents) n++; return { length: n }; });
    time('scan e.poiPower', () => { let n = 0; for (const e of Object.values(ents)) if (e.poiPower) n++; return { length: n }; });
    time('scan kind+type', () => { let n = 0; for (const e of live) if (e.kind === 'struct' && e.type === 'claim') n++; return { length: n }; });
    time('for-in + lookup', () => { const out: any[] = []; for (const k in ents) out.push(ents[k]); return out; });
    time('Object.keys', () => Object.keys(ents));
    time('Object.keys + lookup', () => { const ks = Object.keys(ents), out = new Array(ks.length); for (let i = 0; i < ks.length; i++) out[i] = ents[ks[i]]; return out; });
    time('Object.entries', () => Object.entries(ents));
    const m = new Map(Object.entries(ents)); time('Map values', () => [...m.values()]); time('Array.from(Map.values)', () => Array.from(m.values()));
    const fresh: Record<string, any> = {}; for (const k in ents) fresh[k] = ents[k]; time('Object.values(fresh copy)', () => Object.values(fresh));
    const nullp: Record<string, any> = Object.create(null); for (const k in ents) nullp[k] = ents[k]; time('Object.values(null proto)', () => Object.values(nullp));
    console.log('BENCH micro sample ids ' + Object.keys(ents).slice(0, 6).join(' ') + ' … ' + Object.keys(ents).slice(-3).join(' '));
    time('planTerritory', () => planTerritory(r).structures); }
}, 1800000);
