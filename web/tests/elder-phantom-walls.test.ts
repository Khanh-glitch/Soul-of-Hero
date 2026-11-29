// The Elder's route check and a guard's line to the Elder read the ground as it is, not the phantom wall rings.
//
// Every place on Veyra is hand-authored, but the walkable mask of a place still carries the wall ring of the generic kit
// building that was never drawn (collision-phantom-walls.test.ts). The player has walked through those rings since that
// fix; the Elder checks still read the mask, so an Elder could be refused a settlement, and a guard a shot, by a wall
// nobody can see. Creator decision: the truth matters, the phantom walls are not kept as barriers.
//
// The ground used here, east of Kestrel (global tiles; '.' open, 'o' open ground the mask calls a wall, '#' a real wall):
//
//        1379       1390                            1422        1434
//   603   ############                                ooooooooooooo
//   608   #..........#        ....................    o.....X.....o        X = 1428,608
//   612   ############                                o...........o
//   613                                               ooooooooooooo
import { describe, it, expect } from 'vitest';
import { buildQaSandbox } from '../src/game/qa-sandbox';
import { T, type RunState } from '../src/game/core';
import { globalOpenGround } from '../src/game/engine';
import { setActiveLayout } from '../src/game/world';
import { elderCrossingOpen, elderRouteExists, ELDER_ROUTE_BUDGET } from '../src/game/humanworld';
import { globalBaseGeometry } from '../src/veyra05/window';
import { FRAME_W } from '../src/veyra05/frame';

let run: RunState | null = null;
function world(): RunState { if (!run) { const gs = buildQaSandbox('fresh', 'female', 1_800_000_000_000).gs; run = gs.run!; } setActiveLayout(run.layoutId!); return run; }
const cell = (r: RunState, x: number, y: number) => globalBaseGeometry(x, y, 0, r.sourceMap!.rules === 4 ? 4 : 3)!;

describe('Elder checks and the phantom wall rings', () => {
  it('the ground is as drawn above: a ring the mask calls a wall on open ground, and a real wall beside it', () => {
    const r = world();
    for (let x = 1422; x <= 1434; x++) for (const y of [603, 613]) { const c = cell(r, x, y); expect(c.walkable, `${x},${y}`).toBe(false); expect(globalOpenGround(c, 0), `${x},${y}`).toBe(true); }
    for (let y = 603; y <= 613; y++) for (const x of [1422, 1434]) { const c = cell(r, x, y); expect(c.walkable, `${x},${y}`).toBe(false); expect(globalOpenGround(c, 0), `${x},${y}`).toBe(true); }
    for (let y = 604; y <= 612; y++) for (let x = 1423; x <= 1433; x++) expect(cell(r, x, y).walkable, `${x},${y}`).toBe(true);     // 99 tiles shut in by the ring
    for (let y = 603; y <= 612; y++) for (const x of [1379, 1390]) expect(cell(r, x, y).tile).toBe(T.PWALL);
  }, 300_000);

  it('an Elder walks out of the ring and into it: there is nothing there', () => {
    const r = world();
    expect(elderRouteExists(r, 1428, 608, 1400, 608)).toBe(true);     // from inside the ring to the open ground west of it
    expect(elderRouteExists(r, 1400, 608, 1428, 608)).toBe(true);     // and back in
    expect(elderRouteExists(r, 1428, 608, 1428, 640)).toBe(true);     // and south, 32 tiles
  }, 300_000);

  it('a guard has a line across the ring', () => {
    const r = world();
    expect(elderCrossingOpen(r, 1415, 608, 1428, 608)).toBe(true);    // crosses 1422,608
    expect(elderCrossingOpen(r, 1428, 598, 1428, 618)).toBe(true);    // crosses both the north and the south side
    expect(elderCrossingOpen(r, 1440, 600, 1420, 616)).toBe(true);    // a slanted line through two sides
  }, 300_000);

  it('a real wall is still a wall, for the route and for the line', () => {
    const r = world();
    expect(elderCrossingOpen(r, 1375, 608, 1385, 608)).toBe(false);   // through the west wall of the building
    expect(elderCrossingOpen(r, 1385, 608, 1400, 608)).toBe(false);   // out through its east wall
    expect(elderRouteExists(r, 1400, 608, 1385, 608)).toBe(false);    // the room inside has no gap in its walls
    expect(elderCrossingOpen(r, 1400, 608, 1415, 608)).toBe(true);    // the open ground between the two
  }, 300_000);

  it('ground that is not known is never crossable', () => {
    const r = world();
    expect(elderRouteExists(r, 1428, 608, FRAME_W + 50, 608)).toBe(false);
    expect(elderCrossingOpen(r, 1428, 608, -5, 608)).toBe(false);
  }, 300_000);

  it('the search bound was raised with the rings gone', () => { expect(ELDER_ROUTE_BUDGET).toBe(6000); });
});
