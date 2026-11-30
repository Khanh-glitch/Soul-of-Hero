/** The build hammer: what the pointer means while the build bar is open.
 *  It only turns the pointer into a plan (game/build-plan.ts); every piece still goes up through one `build` intent. */
import { TILE, WW, type GameState, type RunState, type Entity } from '../game/core';
import { STRUCTS, STRUCTURE_UPGRADES } from '../game/catalog';
import { entsAt } from '../game/engine';
import { edgeAt, nearestEdge, outlineEdges } from '../game/edges';
import { checkPlan, enclosePlan, floorPatch, linePlan, rectPlan, roofPatchPlan, type PlanCheck, type PlanPiece } from '../game/build-plan';
import { templatePlan } from '../game/build-templates';
import type { BuildGhost } from '../game/render';

export interface HammerPointer { wx: number; wy: number }
export const isTemplateTool = (tool: string) => tool.startsWith('tpl:');
/** The plan under the pointer. `drag` is where the button went down, while it is still held. */
export function hammerPlan(r: RunState, tool: string, fill: boolean, turns: number, at: HammerPointer, drag: HammerPointer | null): PlanPiece[] {
  const tx = Math.floor(at.wx / TILE), ty = Math.floor(at.wy / TILE);
  if (isTemplateTool(tool)) return templatePlan(tool.slice(4), tx, ty, turns);
  const d = STRUCTS[tool]; if (!d) return [];
  const sx = drag ? Math.floor(drag.wx / TILE) : tx, sy = drag ? Math.floor(drag.wy / TILE) : ty, dragged = sx !== tx || sy !== ty;
  if (d.layer === 'floor') return rectPlan(tool, sx, sy, tx, ty);
  if (d.layer === 'roof') return fill && !dragged ? roofPatchPlan(r, tool, tx, ty) : rectPlan(tool, sx, sy, tx, ty);
  if (d.layer === 'edge') {
    if (fill) {
      // "Wall it in": a drag rings the rectangle; a click rings the floor under the pointer, or one bare tile.
      if (!dragged && floorPatch(r, tx, ty, 1).length) return enclosePlan(r, tool, tx, ty);
      const cells = rectPlan(tool, sx, sy, tx, ty).map(p => p.ty * WW + p.tx);
      return outlineEdges(cells).filter(e => !edgeAt(r, e.tx, e.ty, e.side)).map(e => ({ type: tool, tx: e.tx, ty: e.ty, side: e.side }));
    }
    const from = nearestEdge(drag ? drag.wx : at.wx, drag ? drag.wy : at.wy);
    return linePlan(tool, from, tx, ty);
  }
  return [{ type: tool, tx, ty }];
}
const TONE: Record<PlanCheck['state'], BuildGhost['tone'] | null> = { ok: 'ok', wait: 'wait', short: 'wait', far: 'wait', blocked: 'no', done: null };
export function ghostsOf(checks: PlanCheck[]): BuildGhost[] {
  const out: BuildGhost[] = [];
  for (const c of checks) { const tone = TONE[c.state]; if (tone) out.push({ type: c.type, tx: c.tx, ty: c.ty, side: c.side, tone }); }
  return out;
}
export interface PlanSummary { total: number; ok: number; wait: number; short: number; far: number; blocked: number; done: number; why?: string;
  /** Why the waiting pieces wait: short of a material, too far, or a wall in between. */
  waitWhy?: string }
export function summarize(checks: PlanCheck[]): PlanSummary {
  const s: PlanSummary = { total: checks.length, ok: 0, wait: 0, short: 0, far: 0, blocked: 0, done: 0 };
  for (const c of checks) { s[c.state]++; if (!s.why && c.reason && (c.state === 'blocked' || (checks.length === 1 && c.state !== 'ok'))) s.why = c.reason; }
  s.waitWhy = checks.find(c => c.state === 'short')?.reason ?? checks.find(c => c.state === 'far')?.reason;
  if (!s.why) s.why = s.waitWhy;
  return s;
}
/** Send every piece of a plan that can go up now, in passes, because a floor laid in one pass lets its walls go up
 *  in the next. Returns what was built and what is left for the blueprint. */
export function raisePlan(gs: GameState, plan: PlanPiece[], build: (p: PlanPiece) => boolean): { built: number; left: PlanCheck[]; refused: PlanCheck[] } {
  let built = 0;
  for (let pass = 0; pass < 8; pass++) {
    let progressed = false;
    for (const c of checkPlan(gs, plan)) if (c.state === 'ok' && build(c)) { built++; progressed = true; }
    if (!progressed) break;
  }
  const after = checkPlan(gs, plan);
  // A piece that only a body, a bush or a parked bike keeps from standing is kept, shown in red: it goes up once the
  // player has cleared the place.
  const waits = (c: PlanCheck) => c.state === 'blocked' && /standing there|in the way|^Clear the |motorbike|doorway first/.test(c.reason ?? '');
  return { built, left: after.filter(c => c.state === 'wait' || c.state === 'short' || c.state === 'far' || c.state === 'ok' || waits(c)), refused: after.filter(c => c.state === 'blocked' && !waits(c)) };
}
/** The placed piece the upgrade / repair / dismantle tool points at: a thin piece when the pointer is on its border,
 *  otherwise the top piece of the tile. */
export function pickPlaced(r: RunState, wx: number, wy: number, layer: string, upgradeOnly: boolean): Entity | undefined {
  const fits = (e: Entity) => !upgradeOnly || !!STRUCTURE_UPGRADES[e.type!];
  if (layer === 'auto' || layer === 'edge') {
    const n = nearestEdge(wx, wy), e = edgeAt(r, n.tx, n.ty, n.side);
    if (e && fits(e) && (layer === 'edge' || n.d <= 5)) return e;
    if (layer === 'edge') return undefined;
  }
  const order = ['wall', 'obj', 'roof', 'floor'];
  return entsAt(r, Math.floor(wx / TILE), Math.floor(wy / TILE))
    .filter(e => e.kind === 'struct' && !e.edge && (layer === 'auto' || STRUCTS[e.type!].layer === layer) && fits(e))
    .sort((a, b) => order.indexOf(STRUCTS[a.type!].layer) - order.indexOf(STRUCTS[b.type!].layer))[0];
}

/** The blueprint is written in the tile numbers of the window the player is in. When the window moves by (dox, doy)
 *  tiles every waiting piece keeps its place in the world, so its numbers move the other way. A piece that leaves the
 *  window is dropped: nothing can be raised outside it. */
export function shiftPlan(plan: PlanPiece[], dox: number, doy: number, w: number, h: number): PlanPiece[] {
  if (!dox && !doy) return plan;
  return plan.map(p => ({ ...p, tx: p.tx - dox, ty: p.ty - doy })).filter(p => p.tx >= 1 && p.ty >= 1 && p.tx < w - 1 && p.ty < h - 1);
}
