import * as pfx from './pixelfx';
import * as comp from './compositor';
// Canvas 2D renderer — draws authoritative state + observed effects. Never mutates game state.
import { BAL, TILE, WW, WH, T, hash2, clamp, type GameState, type RunState, type Creature, type Entity } from './core';
import { viewW, viewH, MAX_VIEW_W, MAX_VIEW_H } from './viewport';
import { STRUCTS, ELDERS, PRIMORDIAL_ELDERS, lookupElderDef, CREATURES, ITEMS } from './catalog';
import { hasCreatureAtlas, preloadCreatureAtlases, drawCreatureAtlasSprite, creatureHeadTopY } from './creature-sprites';
import { drawNpcSprite, drawNpcShadow, preloadNpcArt, resolveNpcClip } from './npc-art';
import { watchCue, drawWatchCue } from './watch-cue';
import { humanWorldPosition } from './humanworld';
import { isCreatureRenderedByPrimordialRig, renderPrimordialOverlay } from './primordials/host-bridge';
import { getFrame as getPrimordialRasterFrame, frameRGBA } from './primordials/art/sprites';
import { drawFogDots } from './fog-layer';
import { getWorld, getActiveLayout, SRC_KEYS, fbm } from './world';
import { isVeyra05Layout } from '../veyra05/scenes';
import { activeFloor, onActiveFloor } from '../veyra05/floors';
import { observeVeyraDecor } from '../veyra05/decor-client';
import { drawArchitecturalBuilding } from '../veyra05/building-art';
import { onVeyraWindowShift, windowOrigin } from '../veyra05/continuity';
import * as life from '../veyra05/living/life';
import { oakArt, pineArt, palmArt, willowArt, rockArt, bushArt, type TreeArt } from '../veyra05/living/flora';
import { treeCanopyCoversPlayer } from './tree-visibility';
import { effTile, sourceAt, darkness, weatherAt, isRagnarok, entsAt, buildReason, C, roofRoom, clearPhysicalLine, irSensorVisual,workLightPowered } from './engine';
import { airdropView } from './airdrop';
import { lootSpriteKey } from './loot-ecology';
import { vehicleView, vehicleVisualKey, refineryStateKey, pumpStateKey } from './industrial-art';
import { valuesOf } from './values';
const lootFamilyCache = new WeakMap<object, string | null>();
/** B04-P4: the physical family sprite of a classed cache (memoised per entity; unclassed crates keep the generic art). */
function lootFamilySprite(r: RunState, e: Entity): string | null {
  if (!r.lootEcology) return null;
  if (lootFamilyCache.has(e)) return lootFamilyCache.get(e)!;
  const site = getWorld(r.layoutId || 'shipping').statics.find(s => s.kind === 'loot' && s.tx === e.tx && s.ty === e.ty);
  const key = lootSpriteKey(site); lootFamilyCache.set(e, key); return key;
}
import { FX, PROJ, HAZ, activeStack } from './sim';
import * as vfxDirector from './vfx/director';
import { drawG1bChest } from './g1b-art';
import { g1bHidden } from './g1b';
import * as vfxStage from './vfx/stage';
import { getArt, pixelText, mk, type Sprite } from './art';
import { atlasIconCell, itemVisualArtKey, structureIconCell } from './item-atlas';
import { HERO_FRAMES } from './hero-art';
import { drawAdventurer, drawAdventurerEquipment } from './avatar-presentation';
import { gradeWorld, bloomStrength, shakeScale, flashScale } from '../visual/direction';
import { invWeight, carryLimit } from './engine';
import { canonEdge, edgePos } from './edges';

const CH = 16; const chunkCache = new Map<number, HTMLCanvasElement>();
let creatureAtlasesBooted = false;
const primordialStandbyCache = new Map<string, HTMLCanvasElement>();
function getPrimordialStandbySprite(key: string, awake: boolean, dead: boolean, frameIdx: number): HTMLCanvasElement | null {
  const form = awake ? 'ultimate' : 'mini';
  const clip = dead ? 'death' : 'idle';
  const k = `${key}:${form}:${clip}:${frameIdx}`;
  const hit = primordialStandbyCache.get(k);
  if (hit) return hit;
  try {
    const rf = getPrimordialRasterFrame(key as any, form, clip, 'down', frameIdx);
    const cv = document.createElement('canvas');
    cv.width = rf.w; cv.height = rf.h;
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(rf.w, rf.h);
    img.data.set(frameRGBA(rf));
    ctx.putImageData(img, 0, 0);
    primordialStandbyCache.set(k, cv);
    return cv;
  } catch {
    return null;
  }
}
let terrSig = ''; let terrSigT = 0; let lastRunId = ''; let lastActiveFloor = 0;
// ---------- terrain palette ----------
type RGB = [number, number, number];
const H = (c: string): RGB => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const PAL: Record<number, RGB[]> = {
  // VISUAL ARENA: terrain chroma pulled down ~18% and shifted cooler so the
  // ground stops reading as a flat green carpet and warm lamp / Core light has
  // somewhere to land. Hue families are unchanged — this is the same island.
  [T.GRASS]: ['#4a7440', '#547e46', '#3a6033', '#6b9450', '#d8c878'].map(H), [T.MEADOW]: ['#6d9450', '#789c58', '#5c8244', '#93b46e', '#b886c8'].map(H),
  [T.FOREST]: ['#2f5a34', '#2a5030', '#1b3d22', '#3d6b3c', '#5a4a2a'].map(H), [T.SAND]: ['#d4c094', '#ddc9a0', '#bda67c', '#e8dcb8', '#e6d8cc'].map(H),
  [T.SNOW]: ['#e6eef6', '#dce6f0', '#b8c8dc', '#ffffff', '#a8c0e0'].map(H), [T.HILL]: ['#8a7a62', '#94846a', '#6e604c', '#a8987c', '#5e5446'].map(H),
  [T.CLIFF]: ['#6e6a66', '#7a7672', '#4e4a48', '#9a9690', '#3a3634'].map(H), [T.MARSH]: ['#4a6a3e', '#42603a', '#2e4a2a', '#6a8a4e', '#4a3e2a'].map(H),
  [T.ASH]: ['#4a4044', '#423a3e', '#2e2a2c', '#5e5458', '#c0501e'].map(H), [T.TOXIC]: ['#6a7038', '#5e6634', '#464c28', '#8a9040', '#a8b840'].map(H),
  [T.ROAD]: ['#a08060', '#9a7a58', '#7a5e40', '#b89470', '#6a5a4a'].map(H), [T.BRIDGE]: ['#8a6038', '#7a5430', '#4a2e1a', '#a87a4a', '#3a2414'].map(H),
  [T.FLOOR]: ['#9a6a3e', '#8a5e36', '#5a3a22', '#b0804a', '#7a7a7e'].map(H), [T.PWALL]: ['#4a4048', '#544a52', '#2e2830', '#6a5e66', '#7a5a4a'].map(H),
  [T.DEEP]: ['#1e3c6a', '#22426e', '#183058', '#2a5288', '#3a6aa0'].map(H), [T.SHALLOW]: ['#2e6ea0', '#3478aa', '#24609a', '#4a90c0', '#3a82a8'].map(H),
  [T.RIVER]: ['#3478a8', '#3a80ae', '#2a6a9a', '#56a0c8', '#3a82a8'].map(H), [T.LAVA]: ['#c83a1e', '#d8481e', '#6a1e14', '#ffb040', '#ff7a2a'].map(H),
  [T.BURNT]: ['#2e2826', '#36302c', '#1e1a18', '#4a423c', '#8a3a1e'].map(H), [T.ICE]: ['#b8e0f0', '#c8ecf8', '#8ac0dc', '#ffffff', '#a0d8f0'].map(H),
};
const PRIO: Record<number, number> = { [T.DEEP]: 0, [T.SHALLOW]: 1, [T.RIVER]: 1, [T.ICE]: 2, [T.LAVA]: 3, [T.SAND]: 3, [T.MARSH]: 4, [T.ASH]: 4, [T.TOXIC]: 4, [T.SNOW]: 5, [T.BURNT]: 5, [T.MEADOW]: 6, [T.GRASS]: 6, [T.FOREST]: 7, [T.HILL]: 7, [T.ROAD]: 8, [T.BRIDGE]: -1, [T.FLOOR]: -1, [T.CLIFF]: -1, [T.PWALL]: -1 };
const water = (t: number) => t === T.DEEP || t === T.SHALLOW || t === T.RIVER;
function texel(t: number, wx: number, wy: number, tx: number, ty: number, r: RunState, ctx: { s: number; n: number; e: number; w: number; zone: number; sea: number }): RGB {
  const p = PAL[t] || PAL[T.GRASS]; const h = hash2(wx, wy, t * 13 + 1); const m = fbm(wx / 48, wy / 48, 7 + t, 2);
  let c = m > 0.5 ? p[1] : p[0];
  switch (t) {
    case T.GRASS: case T.MEADOW: case T.FOREST: { const hb = hash2(wx, wy >> 1, t); if (hb < 0.11) c = p[2]; else if (hb > 0.94) c = p[3]; { const patch = fbm(wx / 22, wy / 22, 41 + t, 2); if (patch > 0.6) c = [c[0] + 10, c[1] + 12, c[2] + 2]; else if (patch < 0.36) c = [c[0] - 10, c[1] - 8, c[2] - 2]; const bk = (wy + ((hash2(wx, 3, 5) * 4) | 0)) & 3; if (hash2(wx, (wy + ((hash2(wx, 3, 5) * 4) | 0)) >> 2, 31 + t) > 0.78) { if (bk === 0) c = p[3]; else if (bk === 3) c = p[2]; } } if (hash2(wx >> 1, wy >> 1, t + 9) > (t === T.MEADOW ? 0.988 : 0.996)) c = p[4]; if (t === T.FOREST && m < 0.36 && h < 0.3) c = p[4]; break; }
    case T.SAND: { if (h < 0.08) c = p[2]; else if (h > 0.96) c = p[3]; if (ctx.sea <= 1) c = [c[0] - 22, c[1] - 24, c[2] - 20]; if (hash2(wx >> 1, wy >> 1, 3) > 0.997) c = p[4]; break; }
    case T.SNOW: if (h < 0.06) c = p[2]; else if (h > 0.985) c = p[3]; if (m < 0.42 && hash2(wx, wy >> 1, 5) < 0.18) c = p[4]; break;
    case T.HILL: if (h < 0.1) c = p[2]; else if (h > 0.93) c = p[3]; if (hash2(wx >> 1, wy >> 1, 4) > 0.985) c = p[4]; break;
    case T.MARSH: { if (m < 0.38) c = p[4]; if (h < 0.1) c = p[2]; if (fbm(wx / 14, wy / 14, 99, 2) > 0.66) c = H('#3a5a5a'); break; }
    case T.ASH: if (h < 0.1) c = p[2]; else if (h > 0.95) c = p[3]; if (hash2(wx, wy, 11) > 0.996) c = p[4]; break;
    case T.TOXIC: { if (h < 0.1) c = p[2]; if (fbm(wx / 16, wy / 16, 55, 2) > 0.68) c = p[4]; if (hash2(wx, wy >> 2, 2) > 0.985) c = p[2]; break; }
    case T.ROAD: { if (h < 0.12) c = p[2]; else if (h > 0.95) c = p[3]; { const pb = hash2(wx >> 1, wy >> 1, 12); if (pb > 0.975) c = (wx & 1) === 0 && (wy & 1) === 0 ? p[3] : (wx & 1) && (wy & 1) ? p[2] : [c[0] + 12, c[1] + 10, c[2] + 8]; const rut = fbm(wx / 30, wy / 30, 17, 2); if (rut > 0.63) c = [c[0] - 12, c[1] - 12, c[2] - 10]; } if (hash2(wx >> 1, wy >> 1, 6) > 0.98) c = p[4]; const lx = wx % 16, ly = wy % 16; if ((ctx.n !== T.ROAD && ctx.n !== T.BRIDGE && ly < 1) || (ctx.s !== T.ROAD && ctx.s !== T.BRIDGE && ly > 14) || (ctx.w !== T.ROAD && ctx.w !== T.BRIDGE && lx < 1) || (ctx.e !== T.ROAD && ctx.e !== T.BRIDGE && lx > 14)) c = p[2]; break; }
    case T.BRIDGE: { const horiz = (ctx.e === T.BRIDGE || ctx.e === T.ROAD || ctx.w === T.BRIDGE || ctx.w === T.ROAD) && !(ctx.n === T.BRIDGE || ctx.s === T.BRIDGE); const a = horiz ? wx % 16 : wy % 16, b = horiz ? wy % 16 : wx % 16;
      c = (a % 4 === 3) ? p[2] : (Math.floor(a / 4) % 2 ? p[0] : p[1]); if (h > 0.95) c = p[3];
      const sideA = horiz ? ctx.n : ctx.w, sideB = horiz ? ctx.s : ctx.e; if ((b < 2 && water(sideA)) || (b > 13 && water(sideB))) c = b === 0 || b === 15 ? p[4] : p[3]; break; }
    case T.FLOOR: { if (ctx.zone === 7) { c = h < 0.1 ? H('#5e5e62') : m > 0.5 ? H('#7a7a7e') : H('#727276'); if (hash2(wx >> 2, wy, 8) > 0.97) c = H('#4e4e52'); } else { const ly = wy % 16; c = ly % 4 === 3 ? p[2] : (Math.floor(ly / 4) % 2 ? p[0] : p[1]); if ((wx + Math.floor(ly / 4) * 5) % 16 === 0) c = p[2]; if (h > 0.96) c = p[3]; } break; }
    case T.PWALL: case T.CLIFF: { const ly = wy % 16; const face = ctx.s !== t && ctx.s !== T.PWALL && ctx.s !== T.CLIFF;
      if (t === T.CLIFF) { if (h < 0.12) c = p[2]; else if (h > 0.93) c = p[3]; if (face && ly >= 7) { c = (wx % 5 === 0 || hash2(wx, wy, 3) < 0.08) ? p[4] : (ly % 3 ? H('#5a5450') : H('#625c58')); if (ly === 15) c = p[4]; } if (ly === 0 && ctx.n !== T.CLIFF) c = p[3]; }
      else { const metal = ctx.zone === 7; c = metal ? (h < 0.15 ? H('#3a4048') : H('#4a5058')) : p[0]; if (face && ly >= 6) { c = metal ? (wx % 4 === 0 ? H('#3a4048') : H('#6a7280')) : (ly % 3 === 0 || (wx + (Math.floor(ly / 3) % 2) * 3) % 6 === 0) ? H('#4a3428') : p[4]; } if (ly === 5 && face) c = p[2]; }
      break; }
    case T.DEEP: { const wv = Math.sin(wx * 0.15 + Math.sin(wy * 0.09) * 2 + wy * 0.05); c = wv > 0.92 ? p[3] : m > 0.5 ? p[1] : p[0]; if (h < 0.04) c = p[2]; break; }
    case T.SHALLOW: case T.RIVER: { const fresh = getWorld().fresh[ty * WW + tx]; const pp = fresh ? PAL[T.RIVER] : p; const wv = Math.sin(wx * 0.22 + wy * 0.08 + Math.sin(wy * 0.2)); c = wv > 0.9 ? pp[3] : m > 0.5 ? pp[1] : pp[0]; if (!fresh && ctx.sea === 0) { /* sea */ } if (h < 0.05) c = pp[2]; break; }
    case T.LAVA: { const v = fbm(wx / 6, wy / 6, 3, 2); c = v > 0.62 ? p[3] : v > 0.5 ? p[4] : v < 0.3 ? p[2] : p[0]; break; }
    case T.BURNT: if (h < 0.15) c = p[2]; else if (h > 0.93) c = p[3]; if (hash2(wx, wy, 7) > 0.993) c = p[4]; break;
    case T.ICE: { if (h > 0.97 || (Math.abs(((wx + wy * 0.6) % 23)) < 0.7)) c = p[3]; else if (h < 0.08) c = p[2]; break; }
  }
  return c;
}
function renderChunk(r: RunState, cx: number, cy: number) {
  const cv = document.createElement('canvas'); cv.width = CH * TILE; cv.height = CH * TILE; const g = cv.getContext('2d')!;
  const img = g.createImageData(cv.width, cv.height); const buf = new Uint32Array(img.data.buffer); const w = getWorld();
  const tt = (x: number, y: number) => { if(x<0||y<0||x>=WW||y>=WH)return T.DEEP;const t=effTile(r,x,y);return t===T.PWALL&&!r.terrain[y*WW+x]&&w.statics.some(s=>s.kind==='door'&&s.tx===x&&s.ty===y)?T.FLOOR:t; };
  const ctxD = (x: number, y: number) => tt(x, y);
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const tx = cx * CH + i, ty = cy * CH + j; const t = tt(tx, ty);
    const ctx = { n: tt(tx, ty - 1), s: tt(tx, ty + 1), e: tt(tx + 1, ty), w: tt(tx - 1, ty), zone: w.zone[ty * WW + tx] ?? 0, sea: w.seaDist[ty * WW + tx] ?? 9 };
    const pr = PRIO[t] ?? 0; const nb: [number, number][] = [[ctx.w, 0], [ctx.e, 1], [ctx.n, 2], [ctx.s, 3]];
    const tallN = ctx.n === T.CLIFF || ctx.n === T.PWALL;
    const cNW = ctxD(tx - 1, ty - 1), cNE = ctxD(tx + 1, ty - 1), cSW = ctxD(tx - 1, ty + 1), cSE = ctxD(tx + 1, ty + 1);
    for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) {
      const wx = tx * 16 + px, wy = ty * 16 + py; let use = t, uc = ctx;
      if (pr >= 0) { const ds = [px, 15 - px, py, 15 - py]; let bd = 99; const warp = (fbm(wx / 7, wy / 7, 913, 2) - 0.5) * 9 + (hash2(wx, wy, 5) - 0.5) * 1.5;
        for (const [nt, k] of nb) { const np = PRIO[nt] ?? -1; if (np <= pr) continue; const reach = nt === T.ROAD ? 3.5 : 6; const d = ds[k] + warp * (nt === T.ROAD ? 0.55 : 1); if (d < reach && d < bd) { use = nt; bd = d; } }
        for (const [cnt, ax, ay] of [[cNW, px, py], [cNE, 15 - px, py], [cSW, px, 15 - py], [cSE, 15 - px, 15 - py]] as [number, number, number][]) { const np = PRIO[cnt] ?? -1; if (np <= pr || cnt === T.ROAD) continue; const d = Math.hypot(ax, ay) + warp; if (d < 6 && d < bd) { use = cnt; bd = d; } }
        if (use !== t) uc = { ...ctx, n: use, s: use, e: use, w: use };
      }
      let c = texel(use, wx, wy, tx, ty, r, uc);
      if (tallN && t !== T.CLIFF && t !== T.PWALL && py < 4) { const k = 0.55 + py * 0.11; c = [c[0] * k, c[1] * k, c[2] * k]; }
      if (water(t) && !water(use)) { /* fringe land into water */ }
      buf[(j * 16 + py) * cv.width + i * 16 + px] = (255 << 24) | ((c[2] & 255) << 16) | ((c[1] & 255) << 8) | (c[0] & 255);
    }
  }
  g.putImageData(img, 0, 0); return cv;
}
function getChunk(r: RunState, cx: number, cy: number) { const k = cy * 100 + cx; let c = chunkCache.get(k); if (!c) { c = renderChunk(r, cx, cy); chunkCache.set(k, c); } return c; }
function syncTerrain(r: RunState, now: number) {
  const fl = activeFloor(r);
  if (r.id !== lastRunId || fl !== lastActiveFloor) { chunkCache.clear(); lastRunId = r.id; lastActiveFloor = fl; terrSig = ''; vfxDirector.reset(); }
  if (now - terrSigT < 300) return; terrSigT = now;
  const sig = Object.keys(r.terrain).map(k => k + ':' + r.terrain[+k].t).join(',');
  if (sig === terrSig) return; const old = new Set(terrSig.split(',')), nw = new Set(sig.split(','));
  for (const s of [...old, ...nw]) { if (!s || (old.has(s) && nw.has(s))) continue; const i = +s.split(':')[0]; const tx = i % WW, ty = (i / WW) | 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) chunkCache.delete((((ty + dy) / CH) | 0) * 100 + (((tx + dx) / CH) | 0)); }
  terrSig = sig;
}
export function resetRenderCaches() { life.resetLife(); chunkCache.clear(); lastRunId = ''; mapCanvas = null; vfxDirector.reset(); }

// ---------- particles ----------
interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; s: number; g: number; kind?: string; text?: string; a?: number; reach?: number; arc?: number; x1?: number; y1?: number; key?: string; z?: number }
const PARTS: Part[] = []; const ARCS: Part[] = []; const TEXTS: Part[] = [];
const shakeT = new Map<number, number>();
const add = (p: Partial<Part>) => { if (PARTS.length < 900) PARTS.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 400, col: '#fff', s: 1, g: 0, ...p } as Part); };
const burst = (x: number, y: number, n: number, cols: string[], sp = 60, g = 120, life = 450, s = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.5, col: cols[i % cols.length], max: life * (0.6 + Math.random() * 0.6), g, s }); } };
/** R8D: gold flecks for a rare ore strike, distinct from ordinary ore dust. */
const RICH_CHIP = ['#f0c040', '#fff3b0', '#4f4560'];
// G1A hit feedback per archetype: bale = steel shards + strap flecks, relay = board/wire sparks, fuel rack = rust + can paint.
const G1A_CHIP: Record<string, string[]> = { road_salvage_bale: ['#c4cad2', '#b8862e', '#6b6f76'], road_relay_wreck: ['#9be07a', '#e8c040', '#9be0ff', '#d04a3a'], road_fuel_rack: ['#b8845a', '#c8a030', '#5d6a3a'] };
const G1A_FELL: Record<string, string[]> = { road_salvage_bale: ['#a3a9b1', '#565a61', '#b8862e'], road_relay_wreck: ['#566270', '#2f8a55', '#e0c040'], road_fuel_rack: ['#8a5a3a', '#c8a030', '#4a6a86'] };
const MATC: Record<string, string[]> = { wood: ['#c9935a', '#8a5a32', '#e0b070', '#6aa84a'], stone: ['#b9bcc4', '#7d8088', '#ffffff'], ore: ['#d08a5a', '#7d8088', '#ffe0a0'], plant: ['#8ac25a', '#5a9a3c', '#e05a7a'], scrap: ['#c0a07a', '#ffd070', '#6f7378', '#ffffff'] };
const SURFC: Record<number, string[]> = { [T.SNOW]: ['#ffffff', '#c8d8e8'], [T.SAND]: ['#e8d8a0', '#c4aa74'], [T.MARSH]: ['#4a3e2a', '#3a5a5a'], [T.SHALLOW]: ['#a0d0ff', '#ffffff'], [T.RIVER]: ['#a0d0ff', '#ffffff'], [T.ASH]: ['#6a5a5a', '#3a3236'], [T.ROAD]: ['#b89470', '#9a7a58'] };
export let shake = 0; export let flash = 0; export const banners: { text: string; sub: string; t: number }[] = [];
if (import.meta.hot) { comp.unregisterVfxClient('pixelfx'); comp.unregisterVfxClient('soh-stage'); }
comp.registerVfxClient({id:'pixelfx',depthItems:g=>pfx.depthItems(g),drawAuras:(g,c)=>pfx.drawAuras(g,c),drawWarpPass:(g,c,n)=>pfx.drawWarpPass(g,c,n),drawScreen:g=>pfx.drawScreen(g),drawPostNight:(g,c,d)=>pfx.drawPostNight(g,c,d)});
comp.registerVfxClient({id:'soh-stage',depthItems:g=>vfxStage.depthItems(g),drawAuras:(g,c)=>vfxStage.drawOver(g,c),drawScreen:g=>vfxStage.drawScreen(g),drawPostNight:(g,c,d)=>vfxStage.drawPostNight(g,c,d)});
vfxStage.onKick((s,f)=>{shake=Math.max(shake,s);flash=Math.max(flash,f);});

export function consumeFX(onFx: (e: any) => void) {
  while (FX.length) {
    const e = FX.shift(); onFx(e);
    switch (e.type) {
      case 'slash': ARCS.push({ x: e.x, y: e.y, a: e.a, reach: e.reach, arc: e.arc, life: 0, max: 150, key: e.key } as Part); break;
      case 'chip': if (G1A_CHIP[e.key]) burst(e.x, e.y - 8, e.depleted ? 8 : 4, G1A_CHIP[e.key], 70, 120, 420); burst(e.x, e.y - 6, e.depleted ? 14 : 7, e.rich ? RICH_CHIP : (MATC[e.mat] || MATC.wood), 55, 160, 500); shakeT.set(Math.floor(e.x / 16) + Math.floor(e.y / 16) * WW, 160); break;
      case 'fell': burst(e.x, e.y - 14, 16, G1A_FELL[e.key] || ['#6aa84a', '#3f7a32', '#c9935a'], 70, 60, 900); break;
      case 'clank': burst(e.x, e.y - 6, e.soft ? 2 : 5, ['#ffffff', '#ffe070'], 80, 200, 220); break;
      case 'turretshot': burst(e.x, e.y - 4, 7, ['#fff6b5', '#ffc653', '#ffffff'], 50, 100, 350); break;
      case 'mhit': burst(e.x, e.y - 6, e.big ? 12 : 8, ['#ffffff', '#ff5a4a', '#a01e1e'], 90, 220, 380); TEXTS.push({ x: e.x, y: e.y - 14, vx: 0, vy: -28, life: 0, max: 700, col: '#ffffff', text: String(e.n) } as Part); break;
      case 'phit': burst(e.x, e.y - 8, 8, ['#ff3a3a', '#ffffff', '#a01e1e'], 80, 200, 350); TEXTS.push({ x: e.x, y: e.y - 18, vx: 0, vy: -24, life: 0, max: 800, col: '#ff5a5a', text: '-' + e.n } as Part); flash = Math.max(flash, 0.25); break;
      case 'mdeath': burst(e.x, e.y - 6, 18, e.type === 'crawler' ? ['#ffd070', '#6f7378', '#ffffff'] : ['#3a2a2a', '#a01e1e', '#e0e0e0'], 70, 120, 700); break;
      case 'pickup': TEXTS.push({ x: e.x, y: e.y - 20, vx: 0, vy: -20, life: 0, max: 900, col: '#ffe27a', text: '+' + e.q, key: e.key } as Part); break;
      case 'step': { const c = SURFC[e.t]; if (c) burst(e.x, e.y, 2, c, 14, 20, 300); break; }
      case 'roll': burst(e.x, e.y + 6, 6, ['#c8b890', '#a89870'], 30, 20, 350); break;
      case 'boom': burst(e.x, e.y, e.small ? 14 : 34, ['#fff0a0', '#ffb040', '#ff6a1e', '#5a4a4a'], e.small ? 60 : 110, 40, 700, 2); break;
      case 'bolt': ARCS.push({ x: e.x0, y: e.y0, x1: e.x1, y1: e.y1, life: 0, max: 180, kind: 'bolt' } as Part); flash = Math.max(flash, 0.15); break;
      case 'lightning': ARCS.push({ x: e.x, y: e.y - 300, x1: e.x, y1: e.y, life: 0, max: 260, kind: 'bolt' } as Part); flash = 0.7; shake = Math.max(shake, 3); break;
      case 'ignite': burst(e.x, e.y - 12, 10, ['#ffb040', '#ff6a1e', '#fff0a0'], 30, -40, 700); break;
      case 'steam': burst(e.x, e.y - 10, 8, ['#e0e8f0', '#b0b8c0'], 20, -30, 900, 2); break;
      case 'scorch': burst(e.x, e.y, 4, ['#3a302a', '#8a3a1e'], 20, -10, 500); break;
      case 'spiritHit': burst(e.x,e.y-5,6,['#d79aff','#fff2ff'],25,10,260); break;
      case 'spiritDepart': case 'spiritArrive': burst(e.x,e.y-6,24,['#bd7bff','#f5e2ff','#69328c'],42,-15,750,2);break;
      case 'cast': burst(e.x, e.y, 16, e.core === 'fire' ? ['#ffb040', '#fff0a0'] : e.core === 'frost' ? ['#c8f0ff', '#ffffff'] : e.core === 'storm' ? ['#c0e0ff', '#ffffff'] : e.core === 'spirit' ? ['#bd7bff','#f4dfff'] : ['#e0c080', '#7a5a32'], 70, 0, 400); break;
      case 'fizzle': burst(e.x, e.y - 8, 8, ['#8a8a9a', '#c0c0d0'], 30, -20, 500); break;
      case 'dodge': burst(e.x, e.y - 6, 5, ['#ffffff', '#c0e0ff'], 40, 0, 250); break;
      case 'structhit': burst(e.x, e.y - 6, 10, ['#ffe3a0', '#c9935a', '#8a8a90'], 60, 150, 500); TEXTS.push({ x: e.x, y: e.y - 20, vx: 0, vy: -20, life: 0, max: 1100, col: '#ffbd77', text: '-' + e.n } as Part); break;
      case 'structbreak': burst(e.x, e.y - 6, 20, ['#c9935a', '#8a8a90', '#5a3a22'], 80, 150, 700); break;
      case 'drain': ARCS.push({ x: e.x0, y: e.y0 - 10, x1: e.x1, y1: e.y1 - 10, life: 0, max: 600, kind: 'drain' } as Part); break;
      case 'emerge': burst(e.x, e.y, e.big ? 26 : 12, ['#7a6a50', '#a09070', '#5a4a3a'], e.big ? 90 : 50, 150, 600); break;
      case 'hazfire': if (e.style === 'meteor') burst(e.x, e.y, 18, ['#fff0a0', '#ff6a1e', '#5a4a4a'], 80, 60, 600); else if (e.kind === 'circle') burst(e.x, e.y, 8, hazCol(e.style, true), 50, 80, 450); break;
      case 'shake': shake = Math.max(shake, e.m); break;
      case 'banner': banners.push({ text: e.text, sub: e.sub, t: 0 }); break;
      case 'tell': add({ x: e.x, y: e.y - 4, vx: 0, vy: -10, max: 500, col: '#ff3a2a', s: 1, g: 0, kind: 'bang' }); break;
      case 'sniff': add({ x: e.x, y: e.y, vx: 0, vy: -8, max: 900, col: '#ffe070', s: 1, g: 0, kind: 'q' }); break;
      case 'stun': for (let i = 0; i < 3; i++) add({ x: e.x, y: e.y, vx: 0, vy: 0, max: 900, col: '#ffe070', s: 1, g: 0, kind: 'star', a: i * 2.1 }); break;
      case 'eat': burst(e.x, e.y - 8, 6, ['#8ae05a', '#ffffff'], 25, -30, 500); break;
      case 'break': burst(e.x, e.y - 8, 12, ['#a0a0a8', '#7a5232'], 70, 160, 600); break;
    }
  }
}
function hazCol(style: string, arr = false): any { const m: Record<string, string[]> = { frost: ['#bff0ff', '#ffffff'], magma: ['#ff7a2a', '#ffe070'], meteor: ['#ff7a2a', '#ffe070'], bog: ['#a0d050', '#e0f080'], pool: ['#6a9a2a', '#a0d050'], grove: ['#8ae05a', '#c9935a'], root: ['#8ae05a', '#7a5232'], seed: ['#d0a050', '#8ae05a'], tide: ['#6ad0ff', '#ffffff'], rust: ['#ff5a3a', '#ffd0a0'], beam: ['#ff3a2a', '#ffffff'], steam: ['#e0e8f0', '#ffffff'], erupt: ['#c0603a', '#ffe070'], spike: ['#c9a070', '#ffffff'], frostnova: ['#c8f0ff', '#ffffff'], burn: ['#ff6a1e', '#ffd070'] }; const c = m[style] || ['#ff5a4a', '#ffffff']; return arr ? c : c[0]; }

// ---------- helpers ----------
const whiteCache = new WeakMap<Sprite, Sprite>();
function white(s: Sprite) { let w = whiteCache.get(s); if (!w) { w = mk(s.width, s.height, g => { g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, s.width, s.height); }, null); whiteCache.set(s, w); } return w; }
const shadowCache = new Map<number, Sprite>();
function shadow(g: CanvasRenderingContext2D, x: number, y: number, rw: number) { let s = shadowCache.get(rw); if (!s) { const SW = rw * 2 + 2, SH = Math.max(3, rw) + 2; s = mk(SW, SH, gg => { gg.fillStyle = 'rgba(10,8,20,0.32)'; const ry = Math.max(1.5, rw * 0.45); for (let yy = 0; yy < SH; yy++) for (let xx = 0; xx < SW; xx++) { const nx = (xx + 0.5 - rw - 1) / rw, ny = (yy + 0.5 - (ry + 1)) / ry; if (nx * nx + ny * ny <= 1) gg.fillRect(xx, yy, 1, 1); } }, null); shadowCache.set(rw, s); } g.drawImage(s, Math.round(x - rw - 1), Math.round(y - s.height / 2)); }
function pixCircle(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, step = 1) { g.fillStyle = col; const n = Math.max(12, Math.floor(r * 6.3 / step)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); } }
function pixLine(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, col: string, w = 1) { g.fillStyle = col; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); g.fillRect(Math.round(x0 + (x1 - x0) * t - (w >> 1)), Math.round(y0 + (y1 - y0) * t - (w >> 1)), w, w); } }

// ---------- camera ----------
export const cam = { x: 0, y: 0, init: false };
onVeyraWindowShift((dx,dy) => {
  cam.x -= dx * TILE; cam.y -= dy * TILE;
  resetRenderCaches();
});
let mapCanvas: HTMLCanvasElement | null = null; let mapCacheKey = '';
export function getMapCanvas(run?: RunState) {
  const version = run?.sourceLayoutVersion ?? 1;
  const key = `${run?.layoutId || getActiveLayout()}:${version}:${run ? activeFloor(run) : 0}`;
  if (mapCanvas && mapCacheKey === key) return mapCanvas;
  mapCacheKey = key; const w = getWorld(); mapCanvas = document.createElement('canvas'); mapCanvas.width = WW; mapCanvas.height = WH; const g = mapCanvas.getContext('2d')!; const img = g.createImageData(WW, WH);
  for (let i = 0; i < WW * WH; i++) { const t = w.tiles[i]; let c = (PAL[t] || PAL[T.GRASS])[0]; const source = version === 3 ? w.sourceV3[i] : w.src[i] >= 0 ? SRC_KEYS[w.src[i]] : version === 2 && w.sourceOverlayV2[i] >= 0 ? SRC_KEYS[w.sourceOverlayV2[i]] : null; if (source && ['oak', 'pine', 'snowpine', 'palm', 'willow'].includes(source)) c = [c[0] * 0.75, c[1] * 0.8, c[2] * 0.75]; img.data.set([c[0], c[1], c[2], 255], i * 4); }
  g.putImageData(img, 0, 0); return mapCanvas;
}

/** One piece of a build plan drawn as a ghost: green can be built now, amber waits (for a floor, for materials, for the
 *  player to come closer), red cannot stand there. `edge` highlights a placed piece the upgrade / repair / dismantle tool points at. */
export interface BuildGhost { type: string; tx: number; ty: number; side?: 'n' | 'e' | 's' | 'w'; tone: 'ok' | 'wait' | 'no' | 'pick' }
export interface RenderOpts { buildType: string | null; reclaim: boolean; mouseX: number; mouseY: number; target: { x: number; y: number } | null; time: number; working?: boolean; ghosts?: BuildGhost[]; ghostOnly?: boolean }
const PACKED_STRUCTURE_ICON_SIZE = 22;
/** Prefer the structure's canonical packed-item art on world, preview and ghost renders. */
function drawStructureArt(g: CanvasRenderingContext2D, type: string, fallback: HTMLCanvasElement | undefined, x: number, y: number, roofOffset = 0) {
  const icon = structureIconCell(type);
  if (icon) {
    const size = PACKED_STRUCTURE_ICON_SIZE;
    g.drawImage(icon, Math.round(x - size / 2), Math.round(y + 8 - size + roofOffset), size, size);
  } else if (fallback) {
    g.drawImage(fallback, Math.round(x - fallback.width / 2), Math.round(y + 8 - fallback.height + roofOffset));
  }
}
function drawStructureTileArt(g: CanvasRenderingContext2D, type: string, fallback: HTMLCanvasElement | undefined, x: number, y: number) {
  const icon = structureIconCell(type);
  if (icon) g.drawImage(icon, Math.round(x - PACKED_STRUCTURE_ICON_SIZE / 2), Math.round(y - PACKED_STRUCTURE_ICON_SIZE / 2), PACKED_STRUCTURE_ICON_SIZE, PACKED_STRUCTURE_ICON_SIZE);
  else if (fallback) g.drawImage(fallback, Math.round(x - 8), Math.round(y - 8));
}
// ---------- main draw ----------
export function draw(g: CanvasRenderingContext2D, gs: GameState, now: number, dtMs: number, o: RenderOpts) {
  const r = gs.run!; const A = getArt(); const w = getWorld(); const p = r.player; const time = o.time;
  observeVeyraDecor(gs);
  updateActorTransition(r, time);
  syncTerrain(r, now);
  // camera
  const tx0 = clamp(p.x - viewW / 2, 0, WW * TILE - viewW), ty0 = clamp(p.y - viewH / 2 - 6, 0, WH * TILE - viewH);
  if (!cam.init) { cam.x = tx0; cam.y = ty0; cam.init = true; } cam.x += (tx0 - cam.x) * Math.min(1, dtMs / 90); cam.y += (ty0 - cam.y) * Math.min(1, dtMs / 90);
  shake = Math.max(0, shake - dtMs * 0.02); const shk = shake * shakeScale();
  const sx = shk > 0.3 ? Math.round((Math.random() - 0.5) * shk) : 0, sy = shk > 0.3 ? Math.round((Math.random() - 0.5) * shk) : 0;
  const cx = Math.round(cam.x) + sx, cy = Math.round(cam.y) + sy;
  g.save(); g.translate(-cx, -cy);
  if (!creatureAtlasesBooted && typeof Image !== 'undefined') { creatureAtlasesBooted = true; preloadCreatureAtlases(); preloadNpcArt(); }
  life.setRun(r); life.beginFrame(r, now, time, cx, cy, dtMs); upgradeLivingArt(A);
  // terrain chunks
  const c0 = Math.floor(cx / (CH * TILE)), c1 = Math.floor((cx + viewW) / (CH * TILE)), r0 = Math.floor(cy / (CH * TILE)), r1 = Math.floor((cy + viewH) / (CH * TILE));
  for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) if (i >= 0 && j >= 0 && i < Math.ceil(WW / CH) && j < Math.ceil(WH / CH)) g.drawImage(getChunk(r, i, j), i * CH * TILE, j * CH * TILE);
  const vx0 = Math.max(0, Math.floor(cx / TILE) - 1), vx1 = Math.min(WW - 1, Math.floor((cx + viewW) / TILE) + 1), vy0 = Math.max(0, Math.floor(cy / TILE) - 1), vy1 = Math.min(WH - 1, Math.floor((cy + viewH) / TILE) + 3);
  // living ground: water bodies, lava flow, marsh, snow/ice, ash — each with its own cause and rhythm
  for (let ty = vy0; ty <= vy1; ty++) for (let tx = vx0; tx <= vx1; tx++) {
    const t = effTile(r, tx, ty);
    if (water(t)) life.drawWaterTile(g, r, tx, ty, t);
    else if (t === T.LAVA) life.drawLavaTile(g, r, tx, ty);
    else if (t === T.MARSH || t === T.SNOW || t === T.ICE || t === T.ASH || t === T.BURNT) life.drawGroundTile(g, tx, ty, t);
  }
  if (isVeyra05Layout(r.layoutId || '')) { life.drawElderGround(g, r, vx0, vx1, vy0, vy1); life.drawUnderground(g, r, vx0, vx1, vy0, vy1); }
  // footprints
  for (const tr of r.traces) { if (tr.x < cx - 4 || tr.x > cx + viewW + 4 || tr.y < cy - 4 || tr.y > cy + viewH + 4) continue; const a = clamp(tr.life / 60000, 0.12, 0.6);
    const col = tr.s === T.SNOW ? `rgba(65,85,120,${a + 0.25})` : tr.s === T.SAND ? `rgba(150,120,80,${a})` : tr.s === T.MARSH ? `rgba(30,30,20,${a + 0.1})` : tr.s === T.ASH ? `rgba(20,16,18,${a})` : tr.s === T.ROAD ? `rgba(90,60,40,${a * 0.7})` : `rgba(30,60,25,${a * 0.8})`;
    g.fillStyle = col; const px = Math.round(tr.x + Math.cos(tr.a + Math.PI / 2) * 1.5 * ((tr.t / 100) % 2 > 1 ? 1 : -1)), py = Math.round(tr.y); g.fillRect(px, py, 4, 2); g.fillRect(px + 1, py - 2, 2, 2); }
  // ground layer structures
  const ents = valuesOf(r.entities).filter(e => onActiveFloor(r, e));
  // Coverage is world geometry, not part of the culled cabinet sprite. Canvas clips it to the viewport.
  if (o.buildType || o.reclaim) {
    const R=BAL.economy.claimRadius*TILE;
    for(const e of ents) if(e.kind==='struct' && e.type==='claim' && e.x+R>=cx && e.x-R<=cx+viewW && e.y+R>=cy && e.y-R<=cy+viewH) {
      g.save(); g.strokeStyle='rgba(255,208,64,0.8)';g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.arc(e.x,e.y,R,0,Math.PI*2);g.fillStyle='rgba(255,208,64,0.06)';g.fill();g.stroke();g.restore();
    }
  }
  for (const e of ents) { if (e.kind !== 'struct') continue; if (e.x < cx - 32 || e.x > cx + viewW + 32 || e.y < cy - 32 || e.y > cy + viewH + 48) continue; const d = STRUCTS[e.type!];
    if (d.layer === 'floor') g.drawImage(A.st[e.type!], e.x - 8, e.y - 8);
    if (e.type === 'garden') { drawStructureTileArt(g, e.type, A.st.garden, e.x, e.y); const gd = e.garden!; if (gd.water > 0) { g.fillStyle = 'rgba(40,60,90,0.35)'; g.fillRect(e.x - 7, e.y - 5, 14, 11); } if (gd.crop) { const st = gd.growth; for (let k = 0; k < 3; k++) { const X = e.x - 5 + k * 5, Y = e.y + 3; const hgt = 1 + Math.round(st * 5); g.fillStyle = '#4a9a3a'; g.fillRect(X, Y - hgt, 1, hgt); if (st > 0.4) { g.fillStyle = '#6ac04a'; g.fillRect(X - 1, Y - hgt, 3, 1); } if (st >= 1) { g.fillStyle = gd.crop === 'herb' ? '#7ad08a' : '#f0b050'; g.fillRect(X - 1, Y - 1, 3, 2); } } } }
    if (e.type === 'garden' && e.garden?.coldFrame) { g.strokeStyle='#c5e5df';g.lineWidth=1;g.strokeRect(e.x-7.5,e.y-7.5,15,13);g.fillStyle='rgba(156,211,203,.24)';g.fillRect(e.x-7,e.y-7,14,12); }
    if (e.type === 'spikes') drawStructureTileArt(g, e.type, A.st.spikes, e.x, e.y);
  }
  // Item set v3: crude seeps — a dark pool with a slow sheen, drawn on the ground under any pump.
  if (activeFloor(r) === 0) for (const s of Object.values(r.oilSources ?? {})) {
    const sx = s.tx * 16 + 8, sy = s.ty * 16 + 8; if (sx < cx - 16 || sx > cx + viewW + 16 || sy < cy - 16 || sy > cy + viewH + 16) continue;
    g.fillStyle = s.stock > 0 ? '#14110f' : '#3a342c'; g.beginPath(); g.ellipse(sx, sy + 1, 7, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = s.stock > 0 ? '#2a2420' : '#4a443a'; g.beginPath(); g.ellipse(sx - 1, sy, 5, 3, 0, 0, Math.PI * 2); g.fill();
    if (s.stock > 0) { const k = Math.floor(time / 500) % 4; g.fillStyle = ['#6a5a8a', '#4a7a8a', '#8a7a4a', '#4a7a8a'][k]; g.fillRect(sx - 3 + k, sy - 1, 2, 1); g.fillRect(sx + 1 - k, sy + 2, 1, 1); }
  }
  vfxDirector.sync(gs,now,HAZ,PROJ);pfx.syncHazards(HAZ.filter(h=>!vfxDirector.ownsHaz(h)),p);
  // hazard telegraphs (ground)
  for (const h of HAZ) if (!vfxDirector.ownsHaz(h) || (h.owner !== 'player' && h.t < h.tell)) drawHaz(g, h, time);
  vfxStage.drawFloor(g);
  // A short source-local impact pulse, not a global creature-location marker.
  for(const s of r.worldStimuli||[])if(now>=s.at&&now<s.expiresAt&&Math.hypot(s.x-p.x,s.y-p.y)<s.range&&clearPhysicalLine(r,p,s,true,true)){const age=(now-s.at)/(s.expiresAt-s.at);g.save();g.strokeStyle=`rgba(255,218,148,${(1-age)*0.8})`;g.lineWidth=1;g.beginPath();g.arc(s.x,s.y,6+age*16,0,Math.PI*2);g.stroke();g.restore();}
  // y-sorted drawables
  const list: { y: number; f: () => void }[] = [];
  let watch:ReturnType<typeof watchCue>;
  for (let ty = vy0; ty <= vy1 + 1 && ty < WH; ty++) for (let tx = vx0; tx <= vx1; tx++) {
    const s = sourceAt(r, tx, ty, now); if (!s) continue; if (life.undergroundHides(r, tx * 16 + 8, ty * 16 + 8)) continue; if (s.stock <= 0 && entsAt(r, tx, ty).length) continue; list.push({ y: ty * 16 + 14, f: () => drawSource(g, r, s, tx, ty, time, p) });
  }
  for (const e of ents) { if (e.x < cx - 40 || e.x > cx + viewW + 40 || e.y < cy - 20 || e.y > cy + viewH + 60) continue; if (e.kind === 'struct' && ['floor', 'roof'].includes(STRUCTS[e.type!].layer)) continue; if (e.type === 'garden' || e.type === 'spikes') continue; list.push({ y: e.y + (e.kind === 'drop' ? -2 : e.edge === 'n' ? 3 : 6), f: () => drawEntity(g, r, e, time, now) }); }
  for (const q of r.natureTrees || []) {
    const x = q.tx * TILE, y = q.ty * TILE;
    if (life.undergroundHides(r, x + 8, y + 8) || x < cx - 32 || x >= cx + viewW + 32 || y < cy - 32 || y >= cy + viewH + 32) continue;
    list.push({ y: y + 14, f: () => {
      const ta = LIVING_TREES.oak[(q.tx + q.ty) % LIVING_TREES.oak.length], baseX = x + 8, baseY = y + 16;
      life.drawLivingTree(g, ta, baseX, baseY, q.tx * 7 + q.ty, treeCanopyCoversPlayer(p, baseX, baseY, ta.spr.width, ta.spr.height) ? 0.5 : 1, false);
    } });
  }
  for (const m of r.creatures) { if (((m as any).floor ?? 0) !== activeFloor(r)) continue; if (life.undergroundHides(r, m.x, m.y)) continue; if (m.x < cx - 40 || m.x > cx + viewW + 40 || m.y < cy - 40 || m.y > cy + viewH + 60) continue; list.push({ y: m.y + 4, f: () => drawCreature(g, r, m, time, now) }); }
  // Humans — projected from the authoritative HumanWorld ledger, drawn once per actor.
  if (r.humanWorld) {
    const [ox, oy] = isVeyra05Layout(r.layoutId || '') ? windowOrigin(r) : [0, 0];
    for (const h of valuesOf(r.humanWorld.people)) {
      if (h.state === 'EVACUATED') continue;
      if (h.floor !== activeFloor(r)) continue;
      const pos = humanWorldPosition(h, now);
      const wx = (pos.gx - ox) * TILE, wy = (pos.gy - oy) * TILE;
      if (wx < cx - 40 || wx > cx + viewW + 40 || wy < cy - 40 || wy > cy + viewH + 60) continue;
      if (life.undergroundHides(r, wx, wy)) continue;
      const cue=watchCue(r,h,{x:wx,y:wy},now);
      if(cue && (!watch || cue.priority>watch.priority || cue.priority===watch.priority && Math.hypot(wx-p.x,wy-p.y)<Math.hypot(watch.body.x-p.x,watch.body.y-p.y)))watch=cue;
      const moving = h.state === 'MOVING' || (h.intent?.route?.length ?? 0) > 0;
      list.push({ y: wy + 4, f: () => { drawNpcShadow(g, wx, wy + 2, 6, 3, 0.32); drawNpcSprite(g, h, wx, wy, now / 1000, moving);
        if((h.iceUntil??0)>now){g.save();g.globalAlpha=.7;g.drawImage(A.st.icepillar,Math.round(wx)-8,Math.round(wy)-16);g.restore();}
        if(h.spiritStep && h.spiritStep.arriveAt>now)pixCircle(g,Math.round(wx),Math.round(wy)-6,8,'#bc97ed',2);
      } });
    }
  }
  // Evacuation vessels: a real hull at the authored berth while it is actually there. A vessel
  // at sea is NOT drawn on the island (it is offshore), so the picture cannot lie about transit.
  if (r.humanWorld) {
    const [vox, voy] = isVeyra05Layout(r.layoutId || '') ? windowOrigin(r) : [0, 0];
    for (const trip of Object.values(r.humanWorld.evacuation)) {
      if (trip.phase !== 'BOARDING') continue; // BERTHED is the pilot's return leg, not an open dock
      const wx = (trip.siteGx - vox) * TILE, wy = (trip.siteGy - voy) * TILE;
      if (wx < cx - 60 || wx > cx + viewW + 60 || wy < cy - 60 || wy > cy + viewH + 60) continue;
      if (life.undergroundHides(r, wx, wy)) continue;
      const aboard = (trip.manifest ?? []).length;
      list.push({ y: wy + 8, f: () => drawEvacVessel(g, wx, wy, time, aboard, trip.capacity) });
    }
  }
  // While mounted the rider is composited onto the bike sprite (vehicle case); skip the standalone player to avoid a double draw.
  if(!r.spiritTransit && r.player.vehicle == null)list.push({ y: p.y + 4, f: () => drawPlayer(g, gs, time, o.working) });
  const dragon=r.dragonDive;if(!vfxDirector.ownsDragon() && dragon?.phase && dragon.dragonX!==undefined && dragon.dragonY!==undefined) list.push({y:dragon.dragonY+4,f:()=>{const x=dragon.dragonX!,y=dragon.dragonY!;g.save();g.translate(x,y);g.fillStyle='#70241e';g.beginPath();g.moveTo(-19,-12);g.lineTo(-7,-22);g.lineTo(0,-14);g.lineTo(10,-21);g.lineTo(18,-10);g.lineTo(7,-12);g.lineTo(3,-3);g.lineTo(-5,-3);g.lineTo(-9,-11);g.closePath();g.fill();g.fillStyle='#ff8c2b';g.fillRect(-7,-14,14,6);g.fillStyle='#ffe6a0';g.fillRect(3,-13,2,2);g.restore();}});
  for(const item of comp.depthItems(g))list.push(item);
  // POI terrain walls need y-sorting vs player? They are flat tiles; fine.
  list.sort((a, b) => a.y - b.y); for (const d of list) d.f();
  // temporary terrain sprites (ice pillars, root cages)
  for (const k in r.terrain) { const m: any = r.terrain[+k]; if (!m.until || m.t !== T.PWALL) continue; const i = +k; const X = (i % WW) * 16, Y = ((i / WW) | 0) * 16; if (X < cx - 20 || X > cx + viewW || Y < cy - 30 || Y > cy + viewH) continue; g.drawImage(m.by === 'grove' ? A.st.rootwall : A.st.icepillar, X, Y - 8); }
  // projectiles
  for (const pr of PROJ) { if (pr.delay && pr.delay > 0) continue; const visual=pr.kind==='spirit_ray'?'arcane/arcane-orb':pr.kind==='fireball'?'fire/fireball':pr.kind==='fire_tornado'?'fire/fire-tornado':pr.kind==='elsa_shard'?'ice/ice-lance':null; void visual; if(!vfxDirector.ownsProj(pr))drawProj(g, pr, time); }
  // roofs — existing game geometry with VEYRA's already authored 2.5D painter.
  const room = roofRoom(r, p.x, p.y);
  const isCanonicalVeyra = !!r.layoutId && isVeyra05Layout(r.layoutId);
  const doorSet = isCanonicalVeyra
    ? new Set(w.statics.filter(q => q.kind === 'door').map(q => q.ty * WW + q.tx))
    : null;
  for (const b of w.buildings) {
    if ((b.x + b.w) * 16 < cx || b.x * 16 > cx + viewW || (b.y + b.h) * 16 < cy - 16 || b.y * 16 > cy + viewH) continue;
    if (isCanonicalVeyra) {
      drawArchitecturalBuilding({g,b,art:A,roomCells:room.cells,darknessAlpha:darkness(r,now),stoneZone:w.zone,doorSet:doorSet!});
    } else {
      const spr = A.st['roof_' + b.roof] || A.st.roof_wood;
      for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
        g.globalAlpha = room.cells.has((b.y + y) * WW + b.x + x) ? 0.12 : 1;
        g.drawImage(spr, (b.x + x) * 16, (b.y + y) * 16 - 10);
      }
      g.globalAlpha = 1;
    }
  }
  for (const e of ents) { if (e.kind !== 'struct' || STRUCTS[e.type!].layer !== 'roof') continue; if (e.x < cx - 20 || e.x > cx + viewW + 20 || e.y < cy - 20 || e.y > cy + viewH + 30) continue; g.globalAlpha = room.cells.has(e.ty! * WW + e.tx!) ? 0.15 : 1; g.drawImage(A.st[e.type!], e.x - 8, e.y - 18); if (!entsAt(r, e.tx!, e.ty! + 1).some(o => o.kind === 'struct' && STRUCTS[o.type!].layer === 'roof')) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(e.x - 8, e.y - 3, 16, 2); } g.globalAlpha = 1; }
  // particles & arcs
  drawFx(g, dtMs, time);
  life.drawAir(g);
  // build ghost / target
  if (o.ghosts?.length) drawBuildGhosts(g, o.ghosts);
  if ((o.buildType || o.reclaim) && !o.ghostOnly) { const tx = Math.floor(o.mouseX / 16), ty = Math.floor(o.mouseY / 16);
    if (o.buildType) { const why = buildReason(gs, o.buildType, tx, ty); const spr = o.buildType === 'farm_controller' ? A.st.gen : A.st[o.buildType]; g.globalAlpha = 0.65; drawStructureArt(g, o.buildType, spr, tx * 16 + 8, ty * 16 + 8, STRUCTS[o.buildType].layer === 'roof' ? -2 : 0); g.globalAlpha = 1; g.strokeStyle = why ? '#ff4a3a' : '#7aff6a'; g.lineWidth = 1; g.strokeRect(tx * 16 + 0.5, ty * 16 + 0.5, 15, 15); }
    else { g.strokeStyle = '#ffb040'; g.setLineDash([2, 2]); g.strokeRect(tx * 16 + 0.5, ty * 16 + 0.5, 15, 15); g.setLineDash([]); } }
  if (o.target) { const bob = Math.round(Math.sin(time / 160) * 1.5); g.fillStyle = '#ffe27a'; const X = Math.round(o.target.x), Y = Math.round(o.target.y) - 20 + bob; g.fillRect(X - 2, Y, 5, 1); g.fillRect(X - 1, Y + 1, 3, 1); g.fillRect(X, Y + 2, 1, 1); }
  g.restore();
  renderPrimordialOverlay(g, r, cx, cy);
  comp.drawAuras(g,{x:cx,y:cy});comp.drawWarpPass(g,{x:cx,y:cy},now);comp.drawScreen(g);
  // weather & light (screen space)
  life.heatShimmer(g);
  drawWeather(g, r, now, time, cx, cy);
  drawLight(g, r, now, time, cx, cy, ents);
  comp.drawPostNight(g,{x:cx,y:cy},Math.min(0.85,darkness(r,now)+(weatherAt(r,now)==='storm'?0.15:0)));
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * flashScale()})`; g.fillRect(0, 0, viewW, viewH); flash = Math.max(0, flash - dtMs / 400); }
  gradeWorld(g, viewW, viewH, Math.min(1, darkness(r, now)));
  if(watch){g.save();g.translate(-cx,-cy);drawWatchCue(g,watch);g.restore();}
  if (p.hp < 30 && !p.dead) { const a = (1 - p.hp / 30) * (0.25 + Math.sin(time / 200) * 0.08); g.fillStyle = `rgba(160,0,0,${a})`; g.fillRect(0, 0, viewW, 6); g.fillRect(0, viewH - 6, viewW, 6); g.fillRect(0, 0, 6, viewH); g.fillRect(viewW - 6, 0, 6, viewH); }
}

function drawSource(g: CanvasRenderingContext2D, r: RunState, s: NonNullable<ReturnType<typeof sourceAt>>, tx: number, ty: number, time: number, p: any) {
  const A = getArt(); const X = tx * 16, Y = ty * 16; const v = (hash2(tx, ty, 5) * 10) | 0; const key = s.key;
  const k = ty * WW + tx; let sh = shakeT.get(k) || 0; if (sh > 0) { shakeT.set(k, sh - 16); } const jx = sh > 0 ? Math.round(Math.sin(sh / 12) * 1.5) : 0;
  const depleted = s.stock <= 0;
  const art = s.def.art; const tall = s.def.tall;
  if (tall) {
    if (depleted) { g.drawImage(A.src.stump[0], X, Y); return; }
    const burning = !!(s.fire && s.fire > r.clock.simMs);
    const living = LIVING_TREES[art];
    const ox = X + 8 - 12 + jx + ((hash2(tx, ty, 9) * 3) | 0) - 1, oy = Y + 16 - 32;
    if (living) {
      const ta = living[v % living.length], baseX = X + 8 + jx + ((hash2(tx, ty, 9) * 3) | 0) - 1, baseY = Y + 16;
      shadow(g, X + 8, Y + 14, 5);
      life.drawLivingTree(g, ta, baseX, baseY, tx * 13 + ty * 7, treeCanopyCoversPlayer(p, baseX, baseY, ta.spr.width, ta.spr.height) ? 0.5 : 1, burning);
    }
    else { const covers = p.x > ox - 2 && p.x < ox + 26 && p.y > Y - 26 && p.y < Y + 6; const arr = A.src[art]; const spr = arr[v % arr.length]; shadow(g, X + 8, Y + 14, 8); if (covers) g.globalAlpha = 0.5; g.drawImage(spr, ox, oy); g.globalAlpha = 1; }
    if (s.fire && s.fire > r.clock.simMs) { for (let i = 0; i < 3; i++) { const fx0 = ox + 6 + hash2(i, Math.floor(time / 90), tx) * 12, fy0 = oy + 6 + hash2(i, Math.floor(time / 90), ty) * 16; g.fillStyle = i % 2 ? '#ffb040' : '#ff6a1e'; g.fillRect(fx0 | 0, fy0 | 0, 2, 3); g.fillStyle = '#fff0a0'; g.fillRect(fx0 | 0, (fy0 | 0) + 1, 1, 1); } if (Math.random() < 0.3) add({ x: ox + 12, y: oy + 8, vx: (Math.random() - 0.5) * 10, vy: -20, col: '#5a4a4a', max: 1200, s: 2, g: -5 }); }
    return;
  }
  let spr: Sprite;
  if (art === 'bush') spr = depleted ? A.src.bush_empty[v % 2] : A.src.bush[v % 2];
  else if (['grass', 'reed', 'herb', 'mush'].includes(art)) { if (depleted) { g.drawImage(A.src.picked[0], X, Y); return; } const arr = A.src[art]; spr = arr[v % arr.length];
    const sway = Math.round(Math.sin(time / 600 + tx * 0.8 + ty * 0.3) * 1); g.drawImage(spr, 0, 0, 16, 9, X + sway + jx, Y - 2, 16, 9); g.drawImage(spr, 0, 9, 16, 7, X + jx, Y + 7, 16, 7); return; }
  else if (art === 'salvage_bale' || art === 'relay_wreck' || art === 'fuel_rack') {
    // G1A industrial salvage: intact / half-broken / depleted debris, anchored bottom-centre so the sprite stays on its tile.
    const stage = depleted ? 2 : s.hp <= s.def.hp / 2 ? 1 : 0; spr = A.src[art][stage];
    shadow(g, X + 8, Y + 14, depleted ? 4 : art === 'salvage_bale' ? 8 : 6);
    g.drawImage(spr, X + 8 - (spr.width >> 1) + jx, Y + 16 - spr.height);
    if (art === 'relay_wreck' && !depleted && hash2(tx, ty, Math.floor(time / 140)) < 0.04) add({ x: X + 9, y: Y + 4, vx: (Math.random() - 0.5) * 30, vy: -20, col: '#9be0ff', max: 220, s: 1 } as any);
    return; }
  else if (art === 'scrap') { if (depleted) return; spr = A.src.scrap[v % 2]; }
  else if (art === 'wreck') { spr = A.src.wreck[v % 2]; shadow(g, X + 8, Y + 13, 13); if (depleted) g.globalAlpha = 0.7; g.drawImage(spr, X + 8 - 16 + jx, Y + 14 - 20); g.globalAlpha = 1; return; }
  else { if (depleted) { g.drawImage(A.src.rubble[0], X, Y); return; } const arr = A.src[art] || A.src.rock; spr = arr[v % arr.length]; if (art === 'sulfur' && Math.random() < 0.05) add({ x: X + 8, y: Y + 4, vx: 0, vy: -12, col: '#e8e0a0', max: 1200, s: 1, g: -4 }); if (art === 'crystal' && hash2(tx, ty, Math.floor(time / 500)) > 0.9) add({ x: X + 4 + Math.random() * 8, y: Y + 4 + Math.random() * 6, vx: 0, vy: 0, col: '#ffffff', max: 300, s: 1, g: 0 }); }
  shadow(g, X + 8, Y + 13, 6); g.drawImage(spr, X + jx, Y);
}

/** Sprite of an edge piece (edges.ts): `_h` on a north border, `_v` on a west border; doors and gates have an open form.
 *  A lock module is drawn as the door it was fitted into. */
function edgeSprite(type: string, side: 'n' | 'w', open: boolean, host?: string) {
  const A = getArt(), base = type === 'door_powered' ? (host && A.st[host] ? host : 'door_edge_iron') : type;
  return A.st[base + (side === 'w' ? '_v' : '') + (open ? '_open' : '')] ?? A.st[base + (side === 'w' ? '_v' : '')] ?? A.st[base];
}
/** Where the sprite of an edge piece goes, from the pixel centre of its border. East-west pieces stand 16 px (fences 10)
 *  above the border and reach 2 px below it; north-south pieces are 4 px wide, centred on the border, and end 2 px
 *  below the south end of it. */
function edgeSpriteAt(spr: HTMLCanvasElement, side: 'n' | 'w', X: number, Y: number): [number, number] {
  return side === 'n' ? [X - 8, Y + 2 - spr.height] : [X - 2, Y + 10 - spr.height];
}
function drawEdgePiece(g: CanvasRenderingContext2D, e: Entity) {
  const A = getArt(), X = Math.round(e.x), Y = Math.round(e.y), side = e.edge!;
  const spr = edgeSprite(e.type!, side, !!e.open, e.poweredHost); if (!spr) return;
  const [dx, dy] = edgeSpriteAt(spr, side, X, Y); g.drawImage(spr, dx, dy);
  const frac = e.maxHp ? (e.hp ?? 0) / e.maxHp : 1, kind = STRUCTS[e.type!]?.edge;
  if (side === 'n' && frac < 0.67 && (kind === 'wall' || kind === 'window')) g.drawImage(frac < 0.34 ? A.st.edge_crack_2 : A.st.edge_crack_1, X - 8, Y - 12);
  if (e.electricDoor) { g.fillStyle = '#e2bf52'; if (side === 'n') g.fillRect(X + 3, Y - 9, 3, 3); else g.fillRect(X - 1, Y - 2, 3, 3); }
  if (frac < 0.9) { g.fillStyle = '#140c14'; g.fillRect(X - 6, Y + 4, 12, 3); g.fillStyle = '#ffb04a'; g.fillRect(X - 5, Y + 5, Math.round(10 * frac), 1); }
}
/** The ghosts of a build plan, over everything on the ground. */
function drawBuildGhosts(g: CanvasRenderingContext2D, ghosts: BuildGhost[]) {
  const A = getArt(), TONE = { ok: '#7aff6a', wait: '#ffd24a', no: '#ff4a3a', pick: '#ffb040' } as const;
  for (const gh of ghosts) {
    const d = STRUCTS[gh.type]; if (!d) continue; const col = TONE[gh.tone];
    if (d.layer === 'edge' && gh.side) {
      const k = canonEdge(gh.tx, gh.ty, gh.side), pos = edgePos(k.tx, k.ty, k.side), spr = edgeSprite(gh.type, k.side, false);
      if (spr && gh.tone !== 'pick') { const [dx, dy] = edgeSpriteAt(spr, k.side, pos.x, pos.y); g.globalAlpha = gh.tone === 'ok' ? 0.7 : 0.4; g.drawImage(spr, dx, dy); g.globalAlpha = 1; }
      g.fillStyle = col; g.globalAlpha = gh.tone === 'ok' || gh.tone === 'pick' ? 0.9 : 0.6;
      if (k.side === 'n') g.fillRect(pos.x - 8, pos.y - 1, 16, 2); else g.fillRect(pos.x - 1, pos.y - 8, 2, 16);
      g.globalAlpha = 1; continue;
    }
    const spr = gh.type === 'farm_controller' ? A.st.gen : A.st[gh.type];
    if ((spr || structureIconCell(gh.type)) && gh.tone !== 'pick') { g.globalAlpha = gh.tone === 'ok' ? 0.6 : 0.35; drawStructureArt(g, gh.type, spr, gh.tx * 16 + 8, gh.ty * 16 + 8, d.layer === 'roof' ? -10 : 0); g.globalAlpha = 1; }
    g.strokeStyle = col; g.lineWidth = 1; g.globalAlpha = gh.tone === 'ok' || gh.tone === 'pick' ? 1 : 0.7;
    if (d.layer === 'roof') { g.setLineDash([2, 2]); g.strokeRect(gh.tx * 16 + 0.5, gh.ty * 16 - 9.5, 15, 15); g.setLineDash([]); }
    else g.strokeRect(gh.tx * 16 + 0.5, gh.ty * 16 + 0.5, 15, 15);
    g.globalAlpha = 1;
  }
}
function drawEntity(g: CanvasRenderingContext2D, r: RunState, e: Entity, time: number, now: number) {
  const A = getArt(); const X = Math.round(e.x), Y = Math.round(e.y);
  switch (e.kind) {
    case 'drop': { const s = C(r, e.c!)?.slots[0]; if (!s) return; const bob = Math.round(Math.sin(time / 250 + e.x) * 1.5); shadow(g, X, Y + 4, 4); const artKey = itemVisualArtKey(s.key); const cell = atlasIconCell(s.key); const ic = cell ?? (artKey.startsWith('st:') ? A.st[artKey.slice(3)] : A.icon[artKey]); if (!ic) return; g.imageSmoothingEnabled = false; g.drawImage(ic, X - 6, Y - 9 + bob, 12, 12); g.imageSmoothingEnabled = true; if (s.key === 'rcash' || ITEMS[s.key].cat === 'core' || ITEMS[s.key].cat === 'stone') if (hash2(Math.floor(time / 120), X, Y) > 0.7) { g.fillStyle = '#ffffff'; g.fillRect(X - 5 + (hash2(X, Y, Math.floor(time / 120)) * 10 | 0), Y - 8 + bob, 1, 1); } return; }
    case 'bag': { shadow(g, X, Y + 5, 5); g.drawImage(e.parcel ? A.st.parcel : A.st.bag, X - 8, Y - 10); const a = 0.5 + Math.sin(time / 300) * 0.3; g.fillStyle = `rgba(255,226,122,${a})`; g.fillRect(X, Y - 18 - Math.round(Math.sin(time / 300) * 2), 1, 4); g.fillRect(X - 1, Y - 15 - Math.round(Math.sin(time / 300) * 2), 3, 1); return; }
    case 'cart': { shadow(g, X, Y + 6, 11); g.drawImage(A.st.cart, X - 14, Y - 14); if (C(r, e.c!).slots.some(Boolean)) g.drawImage(A.st.cargo, X - 14, Y - 16); if (r.player.pulling === e.id) { g.fillStyle = '#c8a060'; const p = r.player; const n = 8; for (let i = 0; i <= n; i++) { const t = i / n; g.fillRect(Math.round(X + 12 + (p.x - X - 12) * t), Math.round(Y - 4 + (p.y - Y + 2) * t + Math.sin(t * Math.PI) * 2), 1, 1); } } return; }
    case 'vehicle': {
      // The vehicle is machine art only. Rider identity, body, hair, armor and
      // equipment are composed from the live Adventurer renderer below.
      const v = e.vehicle; const { view, mirror } = vehicleView(v?.angle || 0); const variant = vehicleVisualKey(v?.fuel ?? 0, e.hp ?? 0); const rider = r.player.vehicle === e.id;
      const spr = A.st[`vehicle_${view}_${variant}`]; const half = view === 'side' ? [-12, -8] : [-6, -11];
      const st = vehViz.get(e.id) || { x: e.x, y: e.y, odo: v?.odometer ?? 0, angle: v?.angle ?? 0, speed: 0 };
      const disp = Math.hypot(e.x - st.x, e.y - st.y);
      const rolling = disp > 0.15 || (v?.odometer ?? 0) > st.odo + 0.05;
      const accel = disp - st.speed;
      const dAng = Math.atan2(Math.sin((v?.angle ?? 0) - st.angle), Math.cos((v?.angle ?? 0) - st.angle));
      st.x = e.x; st.y = e.y; st.odo = v?.odometer ?? st.odo; st.angle = v?.angle ?? st.angle; st.speed = disp;
      vehViz.set(e.id, st);

      const idleHum = variant === 'ok' && rider ? Math.round(Math.sin(time / 45)) : 0;
      const pitchY = rolling ? (accel > 0.18 ? -1 : accel < -0.18 ? 1 : 0) : 0;
      const bankX = rolling && Math.abs(dAng) > 0.04 ? (dAng > 0 ? 1 : -1) : 0;

      if (variant === 'ok' && rider) {
        const ang = v?.angle || 0;
        g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,226,138,0.14)';
        g.beginPath(); g.moveTo(X + Math.cos(ang) * 8, Y + Math.sin(ang) * 6);
        g.arc(X + Math.cos(ang) * 36, Y + Math.sin(ang) * 30, 18, ang - 0.55, ang + 0.55);
        g.closePath(); g.fill(); g.restore();
      }

      shadow(g, X, Y + (view === 'side' ? 5 : 8), view === 'side' ? 10 : 7);
      g.save(); g.translate(X + bankX, Y + pitchY + (rolling ? 0 : idleHum)); if (mirror) g.scale(-1, 1);
      g.drawImage(spr, half[0], half[1]);
      if (view === 'side' && rolling) {
        const ph = Math.floor((v?.odometer ?? 0) / 3) % 2;
        g.fillStyle = '#e8f0f8';
        for (const wx of [-7, 7]) {
          if (ph === 0) { g.fillRect(wx, 2, 1, 3); } else { g.fillRect(wx - 1, 3, 3, 1); }
        }
      }
      if (C(r, e.c!).slots.some(Boolean)) { const at = view === 'side' ? [-10, -7] : view === 'front' ? [-3, -11] : [-3, 4]; g.drawImage(A.st.vehicle_crate, at[0], at[1]); }
      g.restore();

      const trans = actorVisual.transition?.vehicleId === e.id ? actorVisual.transition : null;
      const elapsed = trans ? Math.max(0, Math.min(1, (time - trans.start) / trans.duration)) : 1;
      const eased = elapsed * elapsed * (3 - 2 * elapsed);
      if (rider || (trans && trans.kind === 'dismount')) {
        const ax = trans ? trans.fromX + (trans.toX - trans.fromX) * eased + bankX : X + bankX;
        const ay = trans ? trans.fromY + (trans.toY - trans.fromY) * eased + pitchY + (rolling ? 0 : idleHum) : Y + 1 + pitchY + (rolling ? 0 : idleHum);
        const pose = trans
          ? trans.kind === 'mount'
            ? (elapsed < 0.42 ? 'vault' : 'ride')
            : (elapsed < 0.62 ? 'ride' : elapsed < 0.9 ? 'vault' : 'idle')
          : 'ride';
        const frame = Math.floor(time / (rolling ? 115 : 330) + (v?.odometer ?? 0) / 6) % (HERO_FRAMES.ride || 1);
        drawAdventurer(g, r, ax, ay, r.player.dir, pose, frame);
      }

      if (rolling && variant === 'ok') {
        const ang = v?.angle || 0;
        if (Math.random() < 0.45) add({ x: X - Math.cos(ang) * 10, y: Y - Math.sin(ang) * 8 - 2, vx: -Math.cos(ang) * 12 + (Math.random() - 0.5) * 6, vy: -8, col: '#9aa5b0', max: 420, s: 1, g: -6 });
        const surfT = effTile(r, Math.floor(e.x / 16), Math.floor(e.y / 16));
        const dust = SURFC[surfT] || ['#b89470', '#8a7a62'];
        if (Math.random() < 0.55) add({ x: X - Math.cos(ang) * 8, y: Y + 4, vx: -Math.cos(ang) * 16 + (Math.random() - 0.5) * 10, vy: -6, col: dust[0], max: 320, s: 1, g: 24 });
      }
      // fuel gauge: tank fraction as a 12-px bar above the bike (pixel-snapped; no text)
      const frac = Math.max(0, Math.min(1, (v?.fuel ?? 0) / BAL.motorbike.tank)); const by = Y + half[1] - 3;
      g.fillStyle = '#140c14'; g.fillRect(X - 6, by, 12, 2);
      g.fillStyle = frac > 0.25 ? '#9cf26b' : '#ff7a3a'; g.fillRect(X - 6, by, Math.round(12 * frac), 2);
      if ((v?.fuel ?? 0) <= 0 && Math.floor(time / 500) % 2) { g.fillStyle = 'rgba(200,200,205,0.6)'; g.fillRect(X + (mirror ? -6 : 5), Y + half[1] - 2, 2, 2); }
      return;
    }
    case 'airdrop': { const a=e.airdrop;if(!a||a.phase==='signal')return;let lift=0;if(a.phase==='descending')lift=Math.max(0,Math.min(1,(a.landAt-now)/(a.landAt-a.descentAt)))*75;
      const stacks=C(r,e.c!).slots.filter(Boolean).length, v=airdropView(a,e.tx!,e.ty!,now,stacks);
      shadow(g,X,Y+5,7);g.drawImage(A.st[now>=a.unlockAt?'airdrop_open':'airdrop_locked'],X-8,Y-10-lift); // padlock until the lock time, then the lid is open
      if(lift>0){g.strokeStyle='#f0d7a0';g.beginPath();g.moveTo(X-6,Y-10-lift);g.lineTo(X-13,Y-27-lift);g.moveTo(X+6,Y-10-lift);g.lineTo(X+13,Y-27-lift);g.stroke();g.fillStyle='#d77948';g.beginPath();g.ellipse(X,Y-27-lift,15,5,0,Math.PI,0);g.fill();return;}
      // Landing puff: brief local dust for 1.2 s after touchdown; no terrain or entity damage.
      const since=now-a.landAt; if(since>=0&&since<1200){const k=since/1200;g.fillStyle=`rgba(214,196,160,${(1-k)*0.6})`;for(const [dx,dy] of [[-9,2],[9,2],[0,-2]]){g.beginPath();g.arc(X+dx*(0.6+k),Y+dy+4-k*3,2+k*3,0,Math.PI*2);g.fill();}}
      // Physical status marks on the crate (pixel-snapped, no text).
      const lampCol=v.key==='locked'?'#ff5a4a':v.key==='accessible'?'#7dff8a':v.key==='expiring'?'#ffd040':v.key==='partial'?'#ffb84a':'#c0c0c0';
      if(v.key==='accessible'||v.key==='expiring'){const pulse=0.35+0.25*Math.sin(now/220);g.strokeStyle=`rgba(125,255,138,${pulse})`;g.beginPath();g.ellipse(X,Y+5,10,4,0,0,Math.PI*2);g.stroke();}
      if(v.key==='locked'){g.fillStyle='#1a1020';g.fillRect(X-2,Y-19,5,4);g.fillStyle='#ffb750';g.fillRect(X-1,Y-18,3,2);g.fillStyle='#2a1a1a';g.fillRect(X-3,Y-15,7,6);g.fillStyle='#ff5a4a';g.fillRect(X-1,Y-13,3,2);}
      for(let k=0;k<3;k++){g.fillStyle=k<stacks?'#f0d060':'#3a2a2a';g.fillRect(X-5+k*4,Y+3,2,2);}
      g.fillStyle=lampCol;g.fillRect(X+5,Y-16,3,3);g.fillStyle='#120c18';g.fillRect(X+5,Y-16,3,1);
      return; }
    case 'loot': {
      if (e.g1b) {
        const gb = e.g1b; if (g1bHidden(gb)) return;   // looted: nothing stands here until a chest returns
        shadow(g, X, Y + 5, gb.kind === 'chest' ? 11 : 7);
        if (gb.kind === 'chest') { if (!drawG1bChest(g, gb.sid, gb.state, X, Y + 6, time, gb.variant)) g.drawImage(gb.state === 'closed' ? A.st.loot : A.st.loot_open, X - 8, Y - 10); return; }
        if (gb.kind === 'gen') { const run = (gb.poweredUntil ?? 0) > now; g.drawImage(A.st.gen, X - 8 + (run ? Math.round(Math.sin(time / 40)) : 0), Y - 10); g.fillStyle = run ? '#7aff6a' : '#ff5a3a'; g.fillRect(X + 4, Y - 8, 2, 2); return; }
        // access-card case: a small lock-box whose stripe is the colour of the card it holds; dark when taken
        const col = gb.sid.endsWith('green') ? '#5fd67a' : gb.sid.endsWith('blue') ? '#5aa8ff' : '#b47aff';
        g.fillStyle = '#17131d'; g.fillRect(X - 6, Y - 9, 12, 13); g.fillStyle = '#5b6470'; g.fillRect(X - 5, Y - 8, 10, 11); g.fillStyle = '#8a95a1'; g.fillRect(X - 5, Y - 8, 10, 1);
        g.fillStyle = gb.state === 'empty' ? '#2a2630' : col; g.fillRect(X - 4, Y - 5, 8, 3); g.fillStyle = '#17131d'; g.fillRect(X - 1, Y, 2, 2);
        return;
      }
      const empty = !C(r, e.c!).slots.some(Boolean); const fam = lootFamilySprite(r, e); shadow(g, X, Y + 5, 7); g.drawImage(fam ? A.st[fam] : (empty ? A.st.loot_open : A.st.loot), X - 8, Y - 10); return; }
    case 'cash': { const rag = isRagnarok(r, now); shadow(g, X, Y + 5, 7); g.drawImage(e.minted && !C(r, e.c!).slots.some(Boolean) ? A.st.cash_open : A.st.cash, X - 8, Y - 10); if (rag && !e.minted) { const a = 0.4 + Math.sin(time / 200) * 0.3; g.fillStyle = `rgba(255,208,64,${a})`; g.fillRect(X - 7, Y - 12, 14, 1); if (Math.random() < 0.2) add({ x: X - 6 + Math.random() * 12, y: Y - 8, vx: 0, vy: -16, col: '#ffe27a', max: 700, s: 1, g: -4 }); } return; }
    case 'vendor': { shadow(g, X, Y + 6, 5); const bob = Math.floor(time / 600) % 2; g.drawImage(A.st.vendor, X - 8, Y - 18 + bob); return; }
    case 'recycler': {
      // Taller crusher silhouette, hopper, teeth and striped output: distinct from the generator.
      shadow(g, X, Y+6, 9);
      g.fillStyle='#201e29'; g.fillRect(X-10,Y-19,20,25);
      g.fillStyle='#53666a'; g.fillRect(X-9,Y-18,18,23);
      g.fillStyle='#24363c'; g.fillRect(X-7,Y-16,14,7);
      g.fillStyle='#a1b3a4'; g.fillRect(X-7,Y-16,14,1);
      g.fillStyle='#c99435'; g.fillRect(X-6,Y-13,12,2);
      g.fillStyle='#25242b'; for(let i=0;i<4;i++) g.fillRect(X-5+i*3,Y-13,1,2);
      g.fillStyle='#829496'; g.fillRect(X-7,Y-8,14,8);
      g.fillStyle='#26343a'; g.fillRect(X-4,Y-6,8,5);
      g.fillStyle='#d99f32'; g.fillRect(X-3,Y-5,6,1); g.fillRect(X-1,Y-7,2,4);
      g.fillStyle='#e6bd4b'; g.fillRect(X-8,Y+1,16,3);
      g.fillStyle='#342d29'; for(let i=0;i<4;i++) g.fillRect(X-7+i*4,Y+1,2,3);
      g.fillStyle=e.station?.queue.length?'#80ef85':'#e6d596'; g.fillRect(X+6,Y-7,2,2);
      if(e.station?.queue.length){const j=e.station.queue[0];g.fillStyle='#120c18';g.fillRect(X-7,Y-23,14,3);g.fillStyle='#7aff6a';g.fillRect(X-6,Y-22,Math.round(12*(1-j.left/j.total)),1);} return;
    }
    case 'gen': { shadow(g, X, Y + 5, 7); const run = (e.power || 0) > 0; g.drawImage(A.st.gen, X - 8 + (run ? Math.round(Math.sin(time / 40)) : 0), Y - 10); if (run && Math.random() < 0.15) add({ x: X + 5, y: Y - 10, vx: 0, vy: -14, col: '#6a6a6a', max: 1000, s: 2, g: -3 }); return; }
    case 'evac': { g.drawImage(A.st.evac, X - 8, Y - 34); if (Math.floor(time / 500) % 2) { g.fillStyle = '#ff5a3a'; g.fillRect(X - 1, Y - 32, 3, 2); } return; }
    case 'door': { g.drawImage(e.open ? A.st.poi_door_open : A.st.poi_door, X - 8, Y - 16); return; }
    case 'struct': {
      if (e.edge) { drawEdgePiece(g, e); return; }
      const d = STRUCTS[e.type!]; const packedIcon = structureIconCell(e.type!); let spr = A.st[e.type!];
      if ((e.type==='power_cable'||e.type==='power_switch'||e.type==='pressure_switch') && !packedIcon) {
        g.fillStyle='#302b2a';g.fillRect(X-7,Y+2,14,4);g.fillStyle='#d99a38';g.fillRect(X-7,Y+3,14,2);g.fillRect(X-1,Y-4,2,11);
        if(e.type!=='power_cable'){g.fillStyle='#474750';g.fillRect(X-5,Y-5,10,8);g.fillStyle=e.wireSwitch?.on?'#79ed83':e.type==='pressure_switch'?'#e3c65a':'#d76760';g.fillRect(X-3,Y-3,6,3);}return;
      }
      if (e.type==='door_powered') spr=A.st[e.open?'door_iron_open':'door_iron'];
      if (e.type === 'farm_controller') spr = A.st.gen;
      // B05: oil refinery sprite follows real burn state (lit only while fuelled and processing); it was previously unregistered and invisible.
      // B05-R oil pump: state from the real burn, queue and source stock; running beam alternates frames.
      if (e.type === 'oil_pump') { const src = e.tx !== undefined && e.ty !== undefined ? r.oilSources?.[`oil:${e.tx}:${e.ty}`] : undefined; const ps = pumpStateKey(e.station?.burn, e.station?.queue.length ?? 0, src?.stock); spr = ps === 'run' ? A.st[`oil_pump_run_${Math.floor(time / 400) % 2}`] : A.st[`oil_pump_${ps}`]; }
      if (e.type === 'refinery') spr = A.st[refineryStateKey(e.station?.burn, e.station?.queue.length ?? 0) === 'lit' ? 'refinery_lit' : 'refinery'];
      // B04-P4: physical states of the bear trap (and a 0.4 s spring-snap frame after a live hit)
      if (e.type === 'bear_trap') { const b = e.bearTrap; const snapping = b?.snapAt !== undefined && now - b.snapAt >= 0 && now - b.snapAt < 400; spr = A.st['bear_trap_' + (snapping ? 'snap' : b?.state ?? 'unarmed')] ?? A.st.bear_trap; }
      // B04-P4: IR sensor lens/cable state from the same rule as the prompt readout
      if (e.type === 'ir_sensor') spr = A.st['ir_sensor_' + (({ off: 'off', unpowered: 'unpowered', ready: 'ready', detect: 'detect', blocked: 'blocked' } as const)[irSensorVisual(r, e)])];
      if (e.type!.startsWith('door') && e.type!=='door_powered' && e.open) spr = A.st[e.type + '_open'];
      if (e.type === 'furnace' && e.station && e.station.burn > 0 && e.station.queue.length) spr = A.st.furnace_lit;
      if (e.type === 'large_furnace' && e.station && e.station.burn > 0 && e.station.queue.length) spr = A.st.large_furnace_lit;
      // The item master owns the identity. Dynamic state is still shown by the overlays below.
      if (packedIcon) spr = packedIcon;
      // Open doors keep their readable opening geometry; their packed art remains the closed-state identity.
      if (e.open && e.type!.startsWith('door')) spr = (e.type === 'door_powered' ? A.st.door_iron_open : A.st[e.type + '_open']) ?? spr;
      if (e.ladder) {
        // Item set v3: rails and rungs across every cliff tile the ladder covers, along its direction.
        const steel = e.type === 'ladder_steel', rail = steel ? '#71c3c6' : '#7a5a32', rung = steel ? '#e4f4f4' : '#c9a064';
        const [dx, dy] = e.ladder.dir, L = e.ladder.len * 16;
        if (dx) { const x0 = dx > 0 ? X - 8 : X + 8 - L; g.fillStyle = rail; g.fillRect(x0, Y - 4, L, 2); g.fillRect(x0, Y + 2, L, 2); g.fillStyle = rung; for (let k = 2; k < L; k += 4) g.fillRect(x0 + k, Y - 2, 1, 4); }
        else { const y0 = dy > 0 ? Y - 8 : Y + 8 - L; g.fillStyle = rail; g.fillRect(X - 4, y0, 2, L); g.fillRect(X + 2, y0, 2, L); g.fillStyle = rung; for (let k = 2; k < L; k += 4) g.fillRect(X - 2, y0 + k, 4, 1); }
        if (steel) { g.fillStyle = '#2c4a52'; g.fillRect(X - 1, Y - 1, 2, 2); }
        return;
      }
      if (!spr) return; if (d.layer !== 'wall') shadow(g, X, Y + 5, 7);
      if (packedIcon) g.drawImage(spr, X - PACKED_STRUCTURE_ICON_SIZE / 2, Y + 8 - PACKED_STRUCTURE_ICON_SIZE, PACKED_STRUCTURE_ICON_SIZE, PACKED_STRUCTURE_ICON_SIZE);
      else g.drawImage(spr, X - spr.width / 2, Y + 8 - spr.height);
      if(e.electricDoor){g.fillStyle='#e2bf52';g.fillRect(X+3,Y-7,3,3);}
      if (e.type === 'power_cable') { g.fillStyle='#302b2a'; g.fillRect(X-7,Y+3,14,3); g.fillStyle='#d99a38'; g.fillRect(X-7,Y+4,14,1); }
      if (e.type === 'power_switch' || e.type === 'pressure_switch') { g.fillStyle=e.wireSwitch?.on?'#79ed83':e.type==='pressure_switch'?'#e3c65a':'#d76760'; g.fillRect(X+5,Y-12,3,3); }
      if (e.basePower) { g.fillStyle=e.basePower.enabled && e.basePower.energy>0 ? '#9cf26b' : '#d96758'; g.fillRect(X+3,Y-5,2,2); }
      if (e.turret) { const a=e.turret.angle; g.strokeStyle=e.turret.cooldown>750?'#ffe36a':e.turret.enabled?'#e2d4a0':'#746d5f'; g.lineWidth=2; g.beginPath(); g.moveTo(X,Y-4); g.lineTo(Math.round(X+Math.cos(a)*8),Math.round(Y-4+Math.sin(a)*8)); g.stroke(); if(e.turret.tracking){ g.fillStyle='#ffd76a'; g.fillRect(X+6,Y-15,2,5); g.fillRect(X+6,Y-9,2,2); } }
      if (e.type === 'campfire' && e.station && e.station.burn > 0) drawFlame(g, X, Y - 1, time, 1);
      if ((e.type === 'furnace' || e.type === 'large_furnace') && e.station?.burn && e.station.queue.length) drawFlame(g, X, Y - 2, time, e.type === 'large_furnace' ? 1.25 : 0.85);
      if (e.type === 'oil_pump') { const src = e.tx !== undefined && e.ty !== undefined ? r.oilSources?.[`oil:${e.tx}:${e.ty}`] : undefined; const state = pumpStateKey(e.station?.burn, e.station?.queue.length ?? 0, src?.stock); g.fillStyle = state === 'run' ? '#7aff8a' : state === 'dry' ? '#ff6a5c' : '#e7bf62'; g.fillRect(X + 5, Y - 12, 3, 3); }
      if (e.type === 'refinery') { g.fillStyle = refineryStateKey(e.station?.burn, e.station?.queue.length ?? 0) === 'lit' ? '#7aff8a' : '#d87557'; g.fillRect(X + 5, Y - 12, 3, 3); }
      if (e.type === 'bear_trap') { const snapping = e.bearTrap?.snapAt !== undefined && now - e.bearTrap.snapAt >= 0 && now - e.bearTrap.snapAt < 400; g.fillStyle = snapping ? '#ffe27a' : e.bearTrap?.state === 'armed' ? '#7aff8a' : e.bearTrap?.state === 'unarmed' ? '#8b7b68' : '#ff6a5c'; g.fillRect(X + 4, Y + 1, 3, 3); }
      if (e.type === 'ir_sensor') { const color = ({off:'#777782',unpowered:'#ff6a5c',ready:'#7aff8a',detect:'#ffe27a',blocked:'#e5a5ff'} as const)[irSensorVisual(r,e)]; g.fillStyle=color; g.fillRect(X-1,Y-5,3,3); }
      if(e.workLight){g.fillStyle=workLightPowered(r,e)?'#fff2b4':'#4e5254';g.fillRect(X-3,Y-13,6,3);}
      else if (e.type === 'torch_post') drawFlame(g, X, Y - 12, time, 0.6);
      if (e.type === 'escrow' && Math.random() < 0.06) add({ x: X - 6 + Math.random() * 12, y: Y - 6, vx: 0, vy: -10, col: '#c8a0ff', max: 900, s: 1, g: -2 });
      if (e.station && e.station.queue.length) { const j = e.station.queue[0]; const f = 1 - j.left / j.total; g.fillStyle = '#140c14'; g.fillRect(X - 7, Y - 16, 14, 3); g.fillStyle = (e.station.burn > 0 || d.station === 'workbench' || d.station === 'research') ? '#7aff6a' : '#ff7a3a'; g.fillRect(X - 6, Y - 15, Math.round(12 * f), 1); }
      if (e.station && C(r, e.station.outC)?.slots.some(Boolean) && Math.floor(time / 400) % 2) { g.fillStyle = '#ffe27a'; g.fillRect(X + 5, Y - 14, 2, 2); }
      if (e.hp! < e.maxHp!) { g.fillStyle = '#140c14'; g.fillRect(X - 8, Y + 6, 16, 4); g.fillStyle = '#ffb04a'; g.fillRect(X - 7, Y + 7, Math.round(14 * e.hp! / e.maxHp!), 2); }
      return;
    }
  }
}
function drawFlame(g: CanvasRenderingContext2D, x: number, y: number, time: number, s: number) {
  const f = Math.floor(time / 90); for (let i = 0; i < 6; i++) { const h = hash2(i, f, 3); const fx0 = x - 3 * s + h * 6 * s, hgt = (3 + hash2(i, f, 4) * 5) * s; g.fillStyle = i % 3 === 0 ? '#fff0a0' : i % 3 === 1 ? '#ffb040' : '#ff6a1e'; g.fillRect(Math.round(fx0), Math.round(y - hgt), 1, Math.round(hgt)); }
  if (Math.random() < 0.25) add({ x: x + (Math.random() - 0.5) * 4, y: y - 6, vx: (Math.random() - 0.5) * 8, vy: -26, col: '#ffb040', max: 600, s: 1, g: -10 });
}
function drawCreature(g: CanvasRenderingContext2D, r: RunState, m: Creature, time: number, now: number) {
  const A = getArt(); const X = Math.round(m.x), Y = Math.round(m.y);
  if (m.elder) {
    if (isCreatureRenderedByPrimordialRig(r, m)) {
      if ((m.rootedUntil||0)>now) g.drawImage(A.st.rootwall, X - 8, Y - 7);
      if ((m.frozenUntil||0)>now) { g.save(); g.globalAlpha = 0.7; g.drawImage(A.st.icepillar, X - 8, Y - 18); g.restore(); }
      return;
    }
    if (PRIMORDIAL_ELDERS[m.elder.key]) {
      const pd = PRIMORDIAL_ELDERS[m.elder.key];
      const fIdx = m.state === 'dead' ? Math.min(3, Math.floor(m.t / 320)) : (Math.floor(time / 420) % 2);
      const spr = getPrimordialStandbySprite(m.elder.key, m.elder.awake, m.state === 'dead', fIdx);
      if (spr) {
        shadow(g, X, Y + 5, pd.r + 3);
        g.save();
        if (m.state === 'dead') g.globalAlpha = Math.max(0, 1 - m.t / 1800);
        g.drawImage(spr, Math.round(X - spr.width / 2), Math.round(Y + 6 - spr.height));
        g.restore();
      }
      if (m.state === 'sleep') { const z = Math.floor(time / 700) % 3; g.fillStyle = '#c0d0ff'; g.fillRect(X + 10 + z * 3, Y - 40 - z * 4, 3, 1); g.fillRect(X + 12 + z * 3, Y - 39 - z * 4, 1, 1); g.fillRect(X + 10 + z * 3, Y - 38 - z * 4, 3, 1); }
      return;
    }
    const d = ELDERS[m.elder.key]; const set = A.elder[m.elder.key]; if (!d || !set) return; const aw = m.elder.awake;
    if (m.state === 'dead') { if (m.t < 1500) { g.globalAlpha = 1 - m.t / 1500; g.drawImage(set.lidle[0], X - 24, Y - 40); g.globalAlpha = 1; } return; }
    if (m.elder.submerged) { for (let i = 0; i < 3; i++) pixCircle(g, X, Y, 6 + ((time / 60 + i * 8) % 22), 'rgba(200,220,240,0.6)', 2); return; }
    if (m.state !== 'sleep') {
      const pulse = 20 + Math.round(Math.sin(time / 280) * 2);
      pixCircle(g, X, Y + 4, pulse, aw ? d.color : 'rgba(255,255,255,0.28)', aw ? 2 : 3);
      if (aw) pixCircle(g, X, Y + 4, pulse + 5, 'rgba(255,255,255,0.18)', 4);
    }
    let spr = m.state === 'sleep' ? set.sleep[0] : m.state === 'tell' ? set[(aw ? 'a' : 'l') + 'tell'][0] : set[(aw ? 'a' : 'l') + 'idle'][Math.floor(time / 380) % 2];
    shadow(g, X, Y + 6, d.r + 4); const jx = m.state === 'tell' ? Math.round(Math.sin(time / 30)) : 0;
    const flip = Math.cos(m.angle) < 0; g.save(); if (flip) { g.translate(X * 2, 0); g.scale(-1, 1); }
    g.drawImage(m.flash > 0 ? white(spr) : spr, X - 24 + jx, Y - 40); g.restore();
    if (aw && Math.random() < 0.45) add({ x: X + (Math.random() - 0.5) * 36, y: Y - Math.random() * 30, vx: 0, vy: -14, col: d.color, max: 800, s: 1, g: -6 });
    if (m.state === 'tell') { pixCircle(g, X, Y - 14, 18 + Math.round(Math.sin(time / 45) * 3), '#ff5a3a', 2); }
    if (m.atk?.vuln > 0) { pixCircle(g, X, Y - 16, 22 + Math.sin(time / 80) * 2, '#ffe070', 1); pixelText(g, '2X', X - 4, Y - 48, '#ffe27a'); }
    if ((m.rootedUntil||0)>now) g.drawImage(A.st.rootwall,X-8,Y-7);
    if ((m.frozenUntil||0)>now) {g.save();g.globalAlpha=0.7;g.drawImage(A.st.icepillar,X-8,Y-18);g.restore();}
    if (m.state === 'sleep') { const z = Math.floor(time / 700) % 3; g.fillStyle = '#c0d0ff'; g.fillRect(X + 10 + z * 3, Y - 40 - z * 4, 3, 1); g.fillRect(X + 12 + z * 3, Y - 39 - z * 4, 1, 1); g.fillRect(X + 10 + z * 3, Y - 38 - z * 4, 3, 1); }
    return;
  }
  const d = CREATURES[m.type]; if (!d) return;
  if (hasCreatureAtlas(m.type) && (!A.cre[m.type] || (r.layoutId && isVeyra05Layout(r.layoutId)))) {
    const jx = m.state === 'tell' ? Math.round(Math.sin(time / 25)) : 0;
    const drawn = drawCreatureAtlasSprite(g, m, X + jx, Y, r.clock.simMs / 1000);
    if (!drawn) {
      shadow(g, X, Y + 4, Math.max(4, Math.round(d.r * (m.husbandry?.stage === 'juvenile' ? 0.65 : 0.9))));
      g.fillStyle = (d as any).color || '#8a7a6a';
      g.beginPath(); g.arc(X, Y - 6, d.r, 0, Math.PI * 2); g.fill();
    }
    const headTop = Y - creatureHeadTopY(m);
    if ((m.rootedUntil||0)>now) g.drawImage(A.st.rootwall, X - 8, Y - 7);
    if ((m.frozenUntil||0)>now) { g.save(); g.globalAlpha = 0.7; g.drawImage(A.st.icepillar, X - 8, Y - 14); g.restore(); }
    if (m.knows?.kind === 'stimulus' && m.state !== 'dead' && clearPhysicalLine(r, r.player, m, true, true)) pixelText(g, '?', X - 2, headTop - 13, '#ffe59a');
    if (m.state === 'tell' && (d.style === 'charge' || d.style === 'sideboss_maid' || d.style === 'sideboss_ronin')) pixLine(g, X, Y, X + Math.cos(m.angle) * 68, Y + Math.sin(m.angle) * 68, 'rgba(255,90,60,0.4)');
    if (m.atk?.vuln > 0 && m.state !== 'dead') pixCircle(g, X, Y - 10, 15 + Math.sin(time / 80) * 1.5, '#ffe070', 2);
    if (m.husbandry?.tamed && m.state !== 'dead') {
      const col = (m.husbandry.hunger <= 10 || m.husbandry.hydration <= 10) ? '#ff5a4a' : m.husbandry.following ? '#66e0ff' : m.husbandry.penned ? '#8cff7a' : '#ffd25a';
      g.fillStyle = '#140c14'; g.fillRect(X - 2, headTop - 4, 5, 3);
      g.fillStyle = col; g.fillRect(X - 1, headTop - 3, 3, 1);
    }
    if (m.hp < m.maxHp && m.state !== 'dead' && !m.sideBoss) {
      g.fillStyle = '#140c14'; g.fillRect(X - 7, headTop - 8, 14, 3);
      g.fillStyle = '#e04a3a'; g.fillRect(X - 6, headTop - 7, Math.max(0, Math.round(12 * m.hp / m.maxHp)), 1);
    }
    return;
  }
  const set = A.cre[m.type]; if (!set) return;
  if (m.atk?.burrow) { g.fillStyle = '#5a4a3a'; g.fillRect(X - 4, Y + 2, 8, 2); g.fillStyle = '#7a6a50'; g.fillRect(X - 3, Y + 1, 6, 1); if (Math.random() < 0.5) add({ x: X, y: Y + 2, vx: (Math.random() - 0.5) * 30, vy: -20, col: '#6a5a4a', max: 300, s: 1, g: 100 }); return; }
  let spr: Sprite; let a = 1;
  if (m.state === 'dead') { spr = set.walk[0]; a = Math.max(0, 1 - m.t / 1600); }
  else if (m.state === 'tell') spr = set.tell[0]; else if (m.state === 'attack') spr = set.attack[0];
  else { const moving = m.state !== 'idle'; spr = set.walk[moving ? Math.floor(time / (m.state === 'chase' || m.state === 'track' ? 110 : 200) + m.homeX) % 4 : 0]; }
  shadow(g, X, Y + 5, d.r); g.save(); g.globalAlpha = a; const flip = Math.cos(m.angle) < 0; const jx = m.state === 'tell' ? Math.round(Math.sin(time / 25)) : 0;
  if (flip) { g.translate(X * 2, 0); g.scale(-1, 1); }
  if (m.state === 'dead') { g.translate(X, Y); g.rotate(Math.PI / 2 * Math.min(1, m.t / 200)); g.translate(-X, -Y); }
  g.drawImage(m.flash > 0 ? white(spr) : spr, X - 12 + jx, Y - 14); g.restore();
  if ((m.rootedUntil||0)>now) g.drawImage(A.st.rootwall,X-8,Y-7);
  if ((m.frozenUntil||0)>now) {g.save();g.globalAlpha=0.7;g.drawImage(A.st.icepillar,X-8,Y-14);g.restore();}
  if(m.knows?.kind==='stimulus' && m.state!=='dead' && clearPhysicalLine(r,r.player,m,true,true)) pixelText(g,'?',X-2,Y-25,'#ffe59a');
  if (m.type === 'crab' && m.atk?.tuck > 0) pixCircle(g, X, Y - 3, 8, 'rgba(255,255,255,0.6)', 3);
  if (m.state === 'tell' && d.style === 'tongue') { pixLine(g, X, Y - 4, X + Math.cos(m.angle) * 84, Y - 4 + Math.sin(m.angle) * 84, 'rgba(255,80,80,0.35)'); }
  if (m.state === 'attack' && d.style === 'tongue') { const len = Math.min(1, m.t / 120) * 84; pixLine(g, X + Math.cos(m.angle) * 6, Y - 4 + Math.sin(m.angle) * 6, X + Math.cos(m.angle) * len, Y - 4 + Math.sin(m.angle) * len, '#e05a7a', 2); }
  if (m.state === 'tell' && d.style === 'charge') pixLine(g, X, Y, X + Math.cos(m.angle) * 60, Y + Math.sin(m.angle) * 60, 'rgba(255,90,60,0.35)');
  if (m.hp < m.maxHp && m.state !== 'dead') { g.fillStyle = '#140c14'; g.fillRect(X - 7, Y - 18, 14, 3); g.fillStyle = '#e04a3a'; g.fillRect(X - 6, Y - 17, Math.max(0, Math.round(12 * m.hp / m.maxHp)), 1); }
}
// VISUAL ARENA: gait is driven by DISTANCE TRAVELLED, not wall time, so the boots
// stop skating. Purely presentational — it reads p.vx/p.vy and never writes them.
const gait = { dist: 0, x: 0, y: 0, dir: 0, turn: 0, id: '' };
const vehViz = new Map<string, { x: number; y: number; odo: number; angle: number; speed: number }>();
interface ActorTransition { vehicleId: string; kind: 'mount' | 'dismount'; fromX: number; fromY: number; toX: number; toY: number; start: number; duration: number }
const actorVisual: { runId: string; vehicleId: string | null; x: number; y: number; transition: ActorTransition | null } = { runId: '', vehicleId: null, x: 0, y: 0, transition: null };

function updateActorTransition(r: RunState, time: number) {
  const p = r.player;
  if (actorVisual.runId !== r.id) {
    actorVisual.runId = r.id; actorVisual.vehicleId = p.vehicle ?? null;
    actorVisual.x = p.x; actorVisual.y = p.y; actorVisual.transition = null; vehViz.clear();
    return;
  }
  const current = p.vehicle ?? null;
  if (current !== actorVisual.vehicleId) {
    const vehicleId = current ?? actorVisual.vehicleId;
    if (vehicleId) actorVisual.transition = {
      vehicleId, kind: current ? 'mount' : 'dismount',
      fromX: actorVisual.x, fromY: actorVisual.y + (current ? 0 : 1),
      toX: p.x, toY: p.y + (current ? 1 : 0), start: time, duration: 360,
    };
    actorVisual.vehicleId = current;
  }
  actorVisual.x = p.x; actorVisual.y = p.y;
  if (actorVisual.transition && time - actorVisual.transition.start >= actorVisual.transition.duration) actorVisual.transition = null;
}

function drawPlayer(g: CanvasRenderingContext2D, gs: GameState, time: number, working = false) {
  const r = gs.run!; const p = r.player; const A = getArt(); const set = A.hero[r.character]; const X = Math.round(p.x), Y = Math.round(p.y);
  if (gait.id !== r.id) { gait.id = r.id; gait.dist = 0; gait.x = p.x; gait.y = p.y; gait.dir = p.dir; gait.turn = 0; }
  shadow(g, X, Y + 5, 5);
  if (p.dead) { g.drawImage(set.dead[0], X - 8, Y - 18); return; }
  const act = p.action; let spr: Sprite; const speed = Math.hypot(p.vx, p.vy); const moving = speed > 4;
  const step = Math.hypot(p.x - gait.x, p.y - gait.y);
  if (step < 40) gait.dist += step; gait.x = p.x; gait.y = p.y;
  if (gait.dir !== p.dir) { gait.dir = p.dir; gait.turn = 80; }
  if (gait.turn > 0) gait.turn -= 16;
  const laden = invWeight(r) > carryLimit(r);
  const pulling = !!p.pulling;
  const cycle = HERO_FRAMES.walk, pxPerFrame = pulling ? 4.0 : laden ? 4.2 : 5.0;
  const walkFrame = Math.floor(gait.dist / pxPerFrame) % cycle;
  const locoKey = pulling ? 'pull' : laden ? 'laden' : 'walk';
  const locomotion = () => set[locoKey + p.dir][gait.turn > 0 ? 2 : walkFrame];
  let pose: string = moving ? locoKey : 'idle';
  if (act?.kind === 'roll') { spr = set.roll[Math.min(HERO_FRAMES.roll - 1, Math.floor((act.t / Math.max(1, act.dur)) * HERO_FRAMES.roll))]; pose = 'roll'; }
  else if (act?.kind === 'hurt') { spr = set['hit' + p.dir][0]; pose = 'hit'; }
  else if (act?.kind === 'swing') {
    const c = act.contact || 1;
    if (act.t < c) { spr = set['wind' + p.dir][act.t < c * 0.5 ? 0 : 1]; pose = 'wind'; }
    else if (act.t < c + 70) { spr = set['strike' + p.dir][0]; pose = 'strike'; }
    else if (act.t < c + 150) { spr = set['strike' + p.dir][1]; pose = 'strike'; }
    else { spr = set['recover' + p.dir][0]; pose = 'recover'; }
  }
  else if (act?.kind === 'cast') { spr = set['cast' + p.dir][act.t < (act.contact || 1) ? 0 : 1]; pose = 'cast'; }
  else if (moving) spr = locomotion();
  else if (working) { spr = set['work' + p.dir][Math.floor(time / 280) % 2]; pose = 'work'; }
  else if (pulling) { spr = set['pull' + p.dir][0]; pose = 'pull'; }
  else spr = set['idle' + p.dir][Math.floor(time / 900) % HERO_FRAMES.idle];
  void pose;
  const blink = p.invuln > 0 && act?.kind !== 'roll' && Math.floor(time / 70) % 2 === 0;
  const s = activeStack(r); const icon = s && (ITEMS[s.key].dmg || ITEMS[s.key].core || ITEMS[s.key].creatorCore || ITEMS[s.key].ranged) ? (atlasIconCell(s.key) ?? A.icon[s.key]) : null;
  const drawWeapon = () => { if (!icon || act?.kind === 'roll') return; let ang = p.aim; const d = ITEMS[s!.key];
    if (act?.kind === 'swing' && !d.ranged) { const arc = d.arc || 1.2; const t = act.t / act.dur; const k = act.t < (act.contact || 0) ? -0.5 - 0.15 * (act.t / (act.contact || 1)) : -0.5 + Math.min(1, (act.t - (act.contact || 0)) / 80); ang = p.aim + arc * k * (Math.cos(p.aim) >= 0 ? 1 : -1); void t; }
    const hx = X + Math.cos(ang) * 5, hy = Y - 6 + Math.sin(ang) * 4; g.save(); g.translate(Math.round(hx), Math.round(hy)); g.rotate(ang + Math.PI / 4); if (d.core || d.creatorCore) g.rotate(-ang - Math.PI / 4); g.imageSmoothingEnabled = false; g.drawImage(icon, (d.core||d.creatorCore) ? -6 : -3, (d.core||d.creatorCore) ? -6 : -12, (d.core||d.creatorCore) ? 12 : 14, (d.core||d.creatorCore) ? 12 : 14); g.imageSmoothingEnabled = true; g.restore(); };
  if (p.dir === 3) drawWeapon();
  g.drawImage(blink ? white(spr) : spr, X - 8, Y - 19);
  drawAdventurerEquipment(g, r, X, Y, p.dir);
  if (p.dir !== 3) drawWeapon();
  if (act?.kind === 'cast') {
    const f = Math.min(1, act.t / (act.contact || 1));
    const d = ITEMS[s?.key || ''];
    const cc = d?.creatorCore;
    const core = cc || d?.core || 'fire';
    const PAL_CAST: Record<string, [string, string]> = {
      blast: ['#ff8a3a', '#ffe27a'], meteor: ['#ff5a2a', '#fff0a0'], dragon: ['#e03a28', '#ffb84a'],
      elsa: ['#7fd8ff', '#ffffff'], earthmother: ['#7ae06a', '#d8ffa8'], mjolnir: ['#9fc4e0', '#ffffff'],
      demon: ['#c87aff', '#f6dcff'], fire: ['#ffb040', '#fff0a0'], frost: ['#c8f0ff', '#ffffff'],
      storm: ['#a0c8ff', '#ffffff'], earth: ['#e0c080', '#a8e070'],
    };
    const [c1, c2] = PAL_CAST[core] || ['#ffb040', '#ffffff'];
    const rad = Math.round(18 * (1 - f) + 4);
    pixCircle(g, X, Y - 6, rad, c1, 2);
    if (cc === 'dragon' || cc === 'meteor') pixCircle(g, X, Y - 6, rad + 4, c2, 3);
    if (cc === 'elsa') { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + time / 400; pixLine(g, X, Y - 6, X + Math.cos(a) * (rad + 3), Y - 6 + Math.sin(a) * (rad + 3), c2); } }
    if (cc === 'mjolnir') { const a = p.aim; pixLine(g, X, Y - 6, X + Math.cos(a) * (rad + 6), Y - 6 + Math.sin(a) * (rad + 6), c2); }
    if (cc === 'demon') { pixCircle(g, X + Math.cos(p.aim) * 6, Y - 6 + Math.sin(p.aim) * 6, 5, c2, 1); }
    for (let i = 0; i < 4; i++) { const a = time / 90 + i * 1.57; add({ x: X + Math.cos(a) * 14, y: Y - 6 + Math.sin(a) * 14, vx: -Math.cos(a) * 42, vy: -Math.sin(a) * 42, col: i % 2 ? c1 : c2, max: 280, s: 1, g: 0 }); }
  }
  if (!vfxDirector.ownsDragon() && (p.iceUntil||0)>Date.now()) {g.save();g.globalAlpha=0.7;g.drawImage(A.st.icepillar,X-8,Y-16);g.restore();}
  if (s?.key === 'torch') drawFlame(g, X + Math.cos(p.aim) * 7, Y - 12 + Math.sin(p.aim) * 4, time, 0.5);
}
function drawProj(g: CanvasRenderingContext2D, pr: any, time: number) {
  const X = Math.round(pr.x), Y = Math.round(pr.y); const a = Math.atan2(pr.vy, pr.vx);
  switch (pr.kind) {
    case 'arrow': pixLine(g, X - Math.cos(a) * 6, Y - Math.sin(a) * 6, X, Y, '#8a5a32'); g.fillStyle = '#e0e0e8'; g.fillRect(X, Y, 1, 1); break;
    case 'bolt': g.fillStyle = '#ff6a3a'; g.fillRect(X - 1, Y - 1, 3, 3); g.fillStyle = '#fff0c0'; g.fillRect(X, Y, 1, 1); add({ x: X, y: Y, vx: 0, vy: 0, col: '#ff6a3a', max: 160, s: 1, g: 0 }); break;
    case 'spirit_ray': g.fillStyle='#b86bff';g.fillRect(X-5,Y-2,10,4);g.fillStyle='#f7e6ff';g.fillRect(X-3,Y-1,6,2);break;
    case 'nature_rock': g.fillStyle='#797369';g.fillRect(X-4,Y-3,8,6);g.fillStyle='#b2a99a';g.fillRect(X-2,Y-3,4,2);break;
    case 'elsa_shard': case 'shard': g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = '#bff0ff'; g.fillRect(-4, -1, 8, 2); g.fillStyle = '#ffffff'; g.fillRect(1, 0, 3, 1); g.restore(); break;
    case 'spit': g.fillStyle = pr.kind === 'spit' ? '#6ad0ff' : '#a0d050'; g.fillRect(X - 2, Y - 2, 4, 4); g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y - 1, 1, 1); add({ x: X, y: Y, vx: 0, vy: 10, col: '#a0e0ff', max: 200, s: 1, g: 0 }); break;
    case 'mine': g.fillStyle = '#3a3e46'; g.fillRect(X - 3, Y - 3, 6, 6); g.fillStyle = Math.floor(time / 150) % 2 ? '#ff3a2a' : '#6a1e14'; g.fillRect(X - 1, Y - 1, 2, 2); for (const [dx, dy] of [[-4, 0], [3, 0], [0, -4], [0, 3]]) { g.fillStyle = '#6a7280'; g.fillRect(X + dx, Y + dy, 1, 1); } break;
    case 'fire_tornado': case 'blast_round': case 'blast_bomb': case 'blast_signature': case 'fireball': g.fillStyle = '#ff6a1e'; g.fillRect(X - 3, Y - 3, 6, 6); g.fillStyle = '#ffb040'; g.fillRect(X - 2, Y - 2, 4, 4); g.fillStyle = '#fff0a0'; g.fillRect(X - 1, Y - 1, 2, 2); for (let i = 0; i < 2; i++) add({ x: X, y: Y, vx: -pr.vx * 0.2 + (Math.random() - 0.5) * 30, vy: -pr.vy * 0.2 + (Math.random() - 0.5) * 30, col: i ? '#ff6a1e' : '#ffb040', max: 300, s: 1, g: -20 }); break;
  }
}
function drawHaz(g: CanvasRenderingContext2D, h: any, time: number) {
  const col = hazCol(h.style); const tell = h.t < h.tell; const f = tell ? h.t / h.tell : 1;
  if(h.owner==='player' && h.effect==='spiritBeam' && !tell && pfx.ready('arcane/arcane-beam')) return;
  if(h.owner==='player' && h.effect==='spiritBeam' && !tell){const growth=Math.min(1,0.45+h.t/220),collapse=Math.min(1,Math.max(0,(h.tell+h.dur-h.t)/300)),width=Math.max(1,h.w*growth*collapse);g.save();g.translate(h.x,h.y);g.rotate(h.angle);g.fillStyle='rgba(143,57,213,0.65)';g.fillRect(0,-width/2,h.len,width);g.fillStyle='#f3d5ff';g.fillRect(0,-Math.max(1,width/6),h.len,Math.max(2,width/3));g.fillStyle='#b978fa';for(let x=5;x<h.len;x+=12)g.fillRect(x,Math.sin((x+time)/14)*width/4-1,4,2);g.restore();return;}
  if (h.owner === 'player' && h.style !== 'meteor' && h.style !== 'burn') { if (!tell && h.style === 'spike') { const X = Math.round(h.x), Y = Math.round(h.y); const k = Math.min(1, (h.t - h.tell) / 60); g.fillStyle = '#7a5a32'; g.fillRect(X - 3, Y - Math.round(10 * k), 2, Math.round(10 * k)); g.fillStyle = '#c9a070'; g.fillRect(X + 1, Y - Math.round(7 * k), 2, Math.round(7 * k)); g.fillStyle = '#e0d0b0'; g.fillRect(X - 3, Y - Math.round(10 * k), 1, 1); } if (h.kind === 'ring' && !tell) { const rr = h.r * Math.min(1, (h.t - h.tell) / h.dur); pixCircle(g, h.x, h.y, rr, '#e0ffff'); pixCircle(g, h.x, h.y, rr - 2, 'rgba(160,220,255,0.6)', 2); } return; }
  g.save(); g.globalAlpha = tell ? 0.18 + f * 0.25 : 0.55;
  if (h.kind === 'circle' || h.kind === 'pool') {
    g.fillStyle = h.kind === 'pool' ? 'rgba(90,140,40,0.55)' : col; g.beginPath(); g.arc(h.x, h.y, tell ? h.r * f : h.r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; pixCircle(g, h.x, h.y, h.r, tell ? col : '#ffffff', 2);
    if (h.kind === 'pool') for (let i = 0; i < 2; i++) if (Math.random() < 0.1) add({ x: h.x + (Math.random() - 0.5) * h.r, y: h.y + (Math.random() - 0.5) * h.r, vx: 0, vy: -8, col: '#c8f070', max: 500, s: 1, g: 0 });
    if (!tell && h.style === 'root') { g.fillStyle = '#7a5232'; for (let k = 0; k < 3; k++) g.fillRect(Math.round(h.x - 4 + k * 3), Math.round(h.y - 8), 1, 8); }
  } else if (h.kind === 'ring') {
    const rr = tell ? h.r * 0.2 : h.r * Math.min(1, (h.t - h.tell) / h.dur); g.globalAlpha = 1; pixCircle(g, h.x, h.y, tell ? 14 + f * 6 : rr, col); if (!tell) pixCircle(g, h.x, h.y, rr - 3, col, 2); if (tell) pixCircle(g, h.x, h.y, h.r, 'rgba(255,255,255,0.25)', 4);
  } else {
    let a = h.angle; if (h.kind === 'sweep') a = h.a0 + (h.a1 - h.a0) * clamp((h.t - h.tell) / h.dur, 0, 1);
    let ox = h.x, oy = h.y; if (h.kind === 'wave') { const prog = tell ? 0 : (h.t - h.tell) / 1000 * 130; ox += Math.cos(a) * prog; oy += Math.sin(a) * prog; }
    g.translate(ox, oy); g.rotate(h.kind === 'wave' ? a + Math.PI / 2 : a);
    if (h.kind === 'wave') { g.fillStyle = tell ? col : '#a0e0ff'; g.fillRect(-h.len / 2, -h.w / 2, h.len, h.w); g.globalAlpha = 1; if (!tell) { g.fillStyle = '#ffffff'; for (let x = -h.len / 2; x < h.len / 2; x += 3) g.fillRect(Math.round(x), Math.round(-h.w / 2 + Math.sin(x + time / 60) * 1.5), 2, 1); } }
    else { g.fillStyle = col; g.fillRect(0, -h.w / 2, tell ? h.len * f : h.len, h.w); g.globalAlpha = 1; g.fillStyle = tell ? col : '#ffffff'; g.fillRect(0, -h.w / 2, h.len, 1); g.fillRect(0, h.w / 2 - 1, h.len, 1); if (!tell && h.style === 'beam') { g.fillStyle = '#ffffff'; g.fillRect(0, -1, h.len, 2); } }
  }
  g.restore();
}
function drawFx(g: CanvasRenderingContext2D, dtMs: number, time: number) {
  const dt = dtMs / 1000;
  for (let i = PARTS.length - 1; i >= 0; i--) { const p = PARTS[i]; p.life += dtMs; if (p.life >= p.max) { PARTS.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97;
    if (p.kind === 'bang') { g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y) - 6, 1, 4); g.fillRect(Math.round(p.x), Math.round(p.y) - 1, 1, 1); continue; }
    if (p.kind === 'q') { g.fillStyle = p.col; const X = Math.round(p.x), Y = Math.round(p.y) - 6; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X + 1, Y + 1, 1, 1); g.fillRect(X, Y + 2, 1, 1); g.fillRect(X, Y + 4, 1, 1); continue; }
    if (p.kind === 'star') { const a = p.a! + p.life / 150; g.fillStyle = p.col; g.fillRect(Math.round(p.x + Math.cos(a) * 6), Math.round(p.y + Math.sin(a) * 2), 1, 1); continue; }
    g.fillStyle = p.col; g.globalAlpha = Math.min(1, (1 - p.life / p.max) * 1.6); g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); g.globalAlpha = 1; }
  for (let i = ARCS.length - 1; i >= 0; i--) { const a = ARCS[i]; a.life += dtMs; if (a.life >= a.max) { ARCS.splice(i, 1); continue; } const f = a.life / a.max;
    if (a.kind === 'spiritRing') {pixCircle(g,a.x,a.y,a.reach!*(0.35+f),'#d49bff',2);continue;}
    if (a.kind === 'ring') { pixCircle(g, a.x, a.y, a.reach! * (0.3 + f), f < 0.5 ? '#fff0a0' : '#ff8a3a'); continue; }
    if (a.kind === 'bolt' || a.kind === 'drain') { const n = 7; let px = a.x, py = a.y; const col = a.kind === 'drain' ? '#8ae05a' : '#e0f0ff'; for (let k = 1; k <= n; k++) { const t = k / n; const nx = a.x + (a.x1! - a.x) * t + (k < n ? (hash2(k, Math.floor(time / 40), 1) - 0.5) * (a.kind === 'drain' ? 6 : 12) : 0), ny = a.y + (a.y1! - a.y) * t + (k < n ? (hash2(k, Math.floor(time / 40), 2) - 0.5) * (a.kind === 'drain' ? 6 : 12) : 0); pixLine(g, px, py, nx, ny, col); if (a.kind === 'bolt') pixLine(g, px + 1, py, nx + 1, ny, 'rgba(120,160,255,0.6)'); px = nx; py = ny; } continue; }
    // weapon slash arc — drawn exactly at the hitbox reach/angle
    const steps = 18; const half = a.arc! / 2; const sweep = Math.min(1, f * 2.2); for (let k = 0; k <= steps; k++) { const t = k / steps; if (t > sweep) break; const ang = a.a! - half + a.arc! * t; const fade = 1 - f; for (let d = 0; d < 3; d++) { const rr = a.reach! - d * 2.2; g.fillStyle = d === 0 ? `rgba(255,255,255,${fade})` : d === 1 ? `rgba(220,235,255,${fade * 0.7})` : `rgba(160,190,255,${fade * 0.35})`; g.fillRect(Math.round(a.x + Math.cos(ang) * rr), Math.round(a.y + Math.sin(ang) * rr), 1, 1); } } }
  for (let i = TEXTS.length - 1; i >= 0; i--) { const t = TEXTS[i]; t.life += dtMs; if (t.life >= t.max) { TEXTS.splice(i, 1); continue; } t.y += t.vy * dt; t.vy *= 0.94; const X = Math.round(t.x), Y = Math.round(t.y);
    if (t.key) { const ic = getArt().icon[t.key]; if (ic) g.drawImage(ic, X - 12, Y - 3, 8, 8); pixelText(g, t.text!, X - 2, Y, t.col); } else pixelText(g, t.text!, X - t.text!.length * 2, Y, t.col); }
}
// ---------- evacuation vessels ----------
/** A berthed evacuation hull. Purely a projection of the trip record: the berth tile, the
 *  current phase and the real seat count. It never mutates state and is not an authority. */
function drawEvacVessel(g: CanvasRenderingContext2D, X: number, Y: number, time: number, aboard: number, capacity: number) {
  const bob = Math.round(Math.sin(time / 420));
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X - 17, Y + 5, 34, 3);
  g.fillStyle = '#2a1d16'; g.fillRect(X - 16, Y + 2 + bob, 32, 3);
  g.fillStyle = '#3a2a20'; g.fillRect(X - 15, Y - 4 + bob, 30, 7);
  g.fillStyle = '#6b4a2e'; g.fillRect(X - 13, Y - 7 + bob, 26, 4);
  g.fillStyle = '#8a6a44'; g.fillRect(X - 11, Y - 8 + bob, 22, 2);
  g.fillStyle = '#4a3524'; g.fillRect(X - 1, Y - 21 + bob, 2, 13);
  for (let i = 0; i < aboard && i < capacity; i++) { g.fillStyle = i % 2 ? '#cfd6e6' : '#a8b3c8'; g.fillRect(X - 12 + i * 4, Y - 11 + bob, 2, 3); }
  const lamp = aboard >= capacity ? '#e8c060' : '#7fd8ff';
  g.fillStyle = lamp; g.fillRect(X - 4, Y - 24 + bob, 8, 3);
  if (Math.floor(time / 600) % 2) { g.fillStyle = 'rgba(232,192,96,.55)'; g.fillRect(X - 2, Y - 23 + bob, 4, 1); }
}
// ---------- weather ----------
const rain: { x: number; y: number; s: number }[] = Array.from({ length: 220 }, () => ({ x: Math.random() * MAX_VIEW_W, y: Math.random() * MAX_VIEW_H, s: 0.6 + Math.random() * 0.6 }));
function drawWeather(g: CanvasRenderingContext2D, r: RunState, now: number, time: number, cx: number, cy: number) {
  const w = weatherAt(r, now); const zone = getWorld().zone[Math.floor(r.player.y / 16) * WW + Math.floor(r.player.x / 16)];
  const cold = zone === 5; const ash = zone === 6 || isRagnarok(r, now);
  if (w === 'cloudy' || w === 'rain' || w === 'storm' || w === 'fog') { g.fillStyle = w === 'storm' ? 'rgba(20,24,40,0.28)' : 'rgba(30,36,50,0.14)'; g.fillRect(0, 0, viewW, viewH);
    for (let k = 0; k < 4; k++) { const X = ((k * 230 + time / 40 - cx * 0.9) % (viewW + 300) + viewW + 300) % (viewW + 300) - 150, Y = ((k * 137 - cy * 0.9) % (viewH + 160) + viewH + 160) % (viewH + 160) - 80; g.fillStyle = 'rgba(10,12,30,0.12)'; for (let yy = -30; yy < 30; yy += 2) { const wd = Math.sqrt(1 - (yy / 30) ** 2) * 90; g.fillRect(Math.round(X - wd), Math.round(Y + yy), Math.round(wd * 2), 2); } } }
  if (w === 'rain' || w === 'storm') { const n = w === 'storm' ? 220 : 130; g.fillStyle = 'rgba(180,200,240,0.55)'; const wind = w === 'storm' ? 3 : 1;
    for (let i = 0; i < n; i++) { const d = rain[i]; d.y += 7 * d.s; d.x += wind * d.s; if (d.y > viewH) { d.y = -6; d.x = Math.random() * viewW; if (Math.random() < 0.5) { g.fillRect(Math.round(d.x), viewH - 2 - Math.random() * viewH | 0, 2, 1); } } if (d.x > viewW) d.x -= viewW; g.fillRect(Math.round(d.x), Math.round(d.y), 1, 4); if (wind > 1) g.fillRect(Math.round(d.x) + 1, Math.round(d.y) + 2, 1, 2); }
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(200,220,255,0.5)'; g.fillRect(hash2(i, Math.floor(time / 100), 1) * viewW | 0, hash2(i, Math.floor(time / 100), 2) * viewH | 0, 2, 1); } }
  if (w === 'fog') { g.fillStyle = 'rgba(200,205,215,0.16)'; g.fillRect(0, 0, viewW, viewH); drawFogDots(g, Math.floor(time / 70 + cx * 0.5), Math.floor(cy * 0.5)); }
  if (cold) { g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 90; i++) { const X = (hash2(i, 1, 1) * viewW + time / 30 * (0.5 + hash2(i, 2, 2)) + Math.sin(time / 700 + i) * 6 - cx * 0.2) % viewW, Y = (hash2(i, 3, 3) * viewH + time / 25 * (0.6 + hash2(i, 4, 4))) % viewH; g.fillRect((X + viewW) % viewW | 0, Y | 0, i % 7 ? 1 : 2, 1); } }
  if (ash) { g.fillStyle = isRagnarok(r, now) ? 'rgba(255,140,80,0.7)' : 'rgba(120,110,110,0.7)'; for (let i = 0; i < 40; i++) { const X = (hash2(i, 5, 1) * viewW - time / 50 * (0.5 + hash2(i, 6, 2))) % viewW, Y = (hash2(i, 7, 3) * viewH + time / 60) % viewH; g.fillRect((X + viewW) % viewW | 0, Y | 0, 1, 1); } }
  if (zone === 7) { g.fillStyle = 'rgba(140,170,40,0.08)'; g.fillRect(0, 0, viewW, viewH); }
}
// ---------- lighting ----------
let lightCv: HTMLCanvasElement | null = null;
/** The four nested circles a light cuts out of the dark layer, drawn once per size. Laid over each other they leave
 *  1 - (1-a0)(1-a1)(1-a2)(1-a3) of alpha, which is exactly what four `destination-out` fills removed one after another. */
interface LightStamp { cv: HTMLCanvasElement; half: number }
const holeStamps = new Map<number, LightStamp>(), glowStamps = new Map<string, LightStamp>();
function holeStamp(rad: number): LightStamp {
  const key = Math.round(rad * 8); let st = holeStamps.get(key); if (st) return st;
  if (holeStamps.size > 400) holeStamps.clear();
  const half = Math.round(rad) + 2, cv = document.createElement('canvas'); cv.width = cv.height = half * 2; const c = cv.getContext('2d')!;
  for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(0,0,0,${0.32 + k * 0.17})`; c.beginPath(); c.arc(half, half, Math.round(rad * (1 - k * 0.2)), 0, Math.PI * 2); c.fill(); }
  st = { cv, half }; holeStamps.set(key, st); return st;
}
/** The three additive halo circles of `bloomAt`, drawn once per size and colour at GLOW_STAMP_GAIN times their unit
 *  strength; the caller's globalAlpha carries the darkness and the bloom preference. Additive light simply sums. */
const GLOW_STAMP_GAIN = 1.5;   // 0.09 x (1+2+3) x 1.5 = 0.81: the stamp never saturates, so the sum stays exact
function glowStamp(r0: number, col: string): LightStamp {
  const key = col + Math.round(r0 * 8); let st = glowStamps.get(key); if (st) return st;
  if (glowStamps.size > 400) glowStamps.clear();
  const half = Math.round(r0 * 1.24) + 2, cv = document.createElement('canvas'); cv.width = cv.height = half * 2; const c = cv.getContext('2d')!;
  c.globalCompositeOperation = 'lighter'; c.fillStyle = col;
  for (let i = 3; i >= 1; i--) { c.globalAlpha = 0.09 * i * GLOW_STAMP_GAIN; c.beginPath(); c.arc(half, half, Math.round(r0 * (0.4 + i * 0.28)), 0, Math.PI * 2); c.fill(); }
  st = { cv, half }; glowStamps.set(key, st); return st;
}
function drawLight(g: CanvasRenderingContext2D, r: RunState, now: number, time: number, cx: number, cy: number, ents: Entity[]) {
  let dark = darkness(r, now); const rag = isRagnarok(r, now); const w = weatherAt(r, now); if (w === 'storm') dark = Math.min(0.85, dark + 0.15);
  if (rag) { g.fillStyle = 'rgba(160,40,10,0.12)'; g.fillRect(0, 0, viewW, viewH); }
  if (dark < 0.04) return;
  if (!lightCv) lightCv = document.createElement('canvas');
  if (lightCv.width !== viewW || lightCv.height !== viewH) { lightCv.width = viewW; lightCv.height = viewH; }
  const l = lightCv.getContext('2d')!; l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, viewW, viewH); l.fillStyle = `rgba(6,8,26,${dark})`; l.fillRect(0, 0, viewW, viewH);
  const lights: [number, number, number, string][] = []; const p = r.player;
  lights.push([p.x, p.y - 6, 34, '']);
  if (activeStack(r)?.key === 'torch') lights.push([p.x, p.y - 8, 78 + Math.sin(time / 90) * 3, '#ffb040']);
  for (const e of ents) { if (e.x < cx - 100 || e.x > cx + viewW + 100 || e.y < cy - 100 || e.y > cy + viewH + 100) continue;
    if (e.kind === 'struct') { const d = STRUCTS[e.type!]; if (d.light && ((e.type === 'torch_post' && (!e.workLight || workLightPowered(r,e))) || (e.station && e.station.burn > 0 && (e.type === 'campfire' || e.station.queue.length)))) lights.push([e.x, e.y - 4, d.light + Math.sin(time / 110 + e.x) * 3, '#ff9a3a']); }
    if (e.kind === 'vehicle' && e.vehicle && (e.vehicle.fuel ?? 0) > 0 && (e.hp ?? 0) > 0 && r.player.vehicle === e.id) { const a = e.vehicle.angle || 0; lights.push([e.x + Math.cos(a) * 18, e.y + Math.sin(a) * 14, 52, '#ffe89a']); lights.push([e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 32, 34, '#ffd070']); }
    if (e.kind === 'evac') lights.push([e.x, e.y - 30, 40, '#ff5a3a']); if (e.kind === 'vendor') lights.push([e.x, e.y - 10, 50, '#ffd070']); if (e.kind === 'cash' && rag && !e.minted) lights.push([e.x, e.y, 30, '#ffd040']); if (e.kind === 'bag') lights.push([e.x, e.y, 20, '#ffe27a']); }
  for (const pr of PROJ) if (pr.kind === 'fireball' || pr.kind === 'bolt') lights.push([pr.x, pr.y, pr.kind === 'fireball' ? 50 : 18, '#ff7a2a']);
  for (const k in r.sources) { const st: any = r.sources[+k]; if (st.fire && st.fire > r.clock.simMs) { const i = +k; lights.push([(i % WW) * 16 + 8, ((i / WW) | 0) * 16, 60, '#ff7a2a']); } }
  const moving = lights.length;   // everything above can move or flicker: its reach is worked out afresh each frame
  const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16); for (let ty = ty0; ty < ty0 + 24; ty += 2) for (let tx = tx0; tx < tx0 + 41; tx += 2) if (effTile(r, tx, ty) === T.LAVA) lights.push([tx * 16 + 8, ty * 16 + 8, 34, '#ff6a1e']);
  const still = lights.length;    // lava lights sit on their tile: their reach is cached (life.lightReach)
  l.globalCompositeOperation = 'destination-out';
  for (const lt of life.sceneLights) lights.push(lt);
  // Play test 2026-11-29 (lava fields at night). Each light used to march its 48 rays twice a frame (once for the dark
  // layer, once for the glow), clip twice and fill seven circles; a lava field has up to 250 of them. Now: the reach is
  // worked out once (and kept for lights that never move), a light no wall touches is not clipped at all, and the
  // circles are stamped from a small picture drawn once per size. Same alpha arithmetic; the picture is not
  // bit-identical (a stamp is rounded to 8 bits before it is drawn): measured difference at most 6 of 255, mean 0.8.
  const reach: (life.LightReach | null)[] = [];
  for (let i = 0; i < lights.length; i++) { const [x, y, rad] = lights[i]; const X = x - cx, Y = y - cy; const rc = rad > 20 ? life.lightReach(r, x, y, rad, i >= moving && i < still) : null; reach.push(rc);
    const st = holeStamp(rad), clip = !!rc && !rc.open;
    if (clip) { l.save(); life.clipTo(l, rc!.pts, cx, cy); }
    l.drawImage(st.cv, Math.round(X) - st.half, Math.round(Y) - st.half);
    if (clip) l.restore(); }
  g.drawImage(lightCv, 0, 0);
  g.globalCompositeOperation = 'lighter';
  const bs = bloomStrength(), ba = dark * 1.5;
  if (bs > 0.01 && ba > 0) for (let i = 0; i < lights.length; i++) {
    const [x, y, rad, col] = lights[i]; if (!col) continue; const rc = reach[i], clip = !!rc && !rc.open;
    const st = glowStamp(rad * 0.7, col);
    if (clip) { g.save(); life.clipTo(g, rc!.pts, cx, cy); }
    g.globalAlpha = Math.min(1, ba * bs / GLOW_STAMP_GAIN); g.drawImage(st.cv, Math.round(x - cx) - st.half, Math.round(y - cy) - st.half);
    if (clip) g.restore();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// ---------- VEYRA living art (redrawn flora & rocks; see src/veyra05/living) ----------
const LIVING_TREES: Record<string, TreeArt[]> = {};
let livingArtDone = false;
function upgradeLivingArt(A: ReturnType<typeof getArt>) {
  if (livingArtDone) return; livingArtDone = true;
  LIVING_TREES.oak = [0, 1, 2].map(v => oakArt(v)); LIVING_TREES.pine = [0, 1].map(v => pineArt(v, false)); LIVING_TREES.snowpine = [0, 1].map(v => pineArt(v, true));
  LIVING_TREES.palm = [0, 1].map(v => palmArt(v)); LIVING_TREES.willow = [0, 1].map(v => willowArt(v));
  if (A.src.rock) A.src.rock = A.src.rock.map((_: Sprite, i: number) => rockArt(i, true));
  if (A.src.bush) A.src.bush = A.src.bush.map((_: Sprite, i: number) => bushArt(i, true));
  if (A.src.bush_empty) A.src.bush_empty = A.src.bush_empty.map((_: Sprite, i: number) => bushArt(i + 3, false));
}
