// Walk assist: a walker who presses one direction and runs head-first into something slips past
// its nearest edge instead of standing still (Creator request 2026-11-21).
//
// It never passes through anything. It only moves the body sideways, along cells the body may
// stand on, until the pressed direction is free again. A wall with no end within reach still stops
// the walker, and so does a corner pressed with two keys.
//
// Play test 2026-11-29: it answers sooner (hold 130 -> 70 ms, a clipped corner counts up to 8 px instead of 6, the
// sideways step is half again as fast as the walk) and a roll now slips past an edge too, with no wait at all.
//
// Pure geometry: `solid(x, y)` is the collision test of the caller (pixels). No game state here.

export const SLIDE = {
  /** How far to either side an opening is looked for, px. 24 = one and a half tiles: a tree, a rock, a crate, the corner
   *  of a house or a doorway next to the walker. A longer wall is a wall. */
  reach: 24,
  /** A clipped corner (the way is free this close, px) gives way at once... */
  nearPx: 8,
  /** ...a square hit only after the key is held this long, ms, so that walking up to a chest and stopping there stays put. */
  holdMs: 70,
  /** The sideways step is this many walking steps long: the detour takes less time than the walk it interrupts. */
  sideMul: 1.5,
  /** A roll counts as straight (and gets the assist) while its lesser component is below this share of the roll. */
  rollStraight: 0.42,
};

/** Signed sideways distance (px) to the nearest spot from which one `step` along (ax, ay) is free; 0 when there is none
 *  within reach or the way sideways is itself shut. Exactly one of ax, ay is ±1. A tie goes to the positive side. */
export function slideOffset(solid: (x: number, y: number) => boolean, x: number, y: number, ax: number, ay: number, step: number, rad: number, reach = SLIDE.reach): number {
  const alive = [true, true]; // [+ side, - side]
  for (let k = 1; k <= reach; k++) for (let s = 0; s < 2; s++) {
    if (!alive[s]) continue; const sd = s ? -1 : 1, d = sd * k;
    if (ax) {
      // sideways is y: the body must be able to stand at y + d (same probes as a one-pixel move that way)
      if (solid(x - rad + 1, y + d + sd * rad) || solid(x + rad - 1, y + d + sd * rad)) { alive[s] = false; continue; }
      const fx = x + ax * step + ax * rad; if (!solid(fx, y + d - rad + 1) && !solid(fx, y + d + rad - 1)) return d;
    } else {
      if (solid(x + d + sd * rad, y - rad + 1) || solid(x + d + sd * rad, y + rad - 1)) { alive[s] = false; continue; }
      const fy = y + ay * step + ay * rad; if (!solid(x + d - rad + 1, fy) && !solid(x + d + rad - 1, fy)) return d;
    }
  }
  return 0;
}

/** Held-key memory of one walker. */
export interface SlideMemory { dir: number; ms: number }

/** Call after a blocked or unblocked walking step. Returns the sideways move [dx, dy] to make now ([0, 0] for none).
 *  `mx, my` is the pressed direction, `moved` whether the step just made got anywhere. */
export function slideMove(solid: (x: number, y: number) => boolean, mem: SlideMemory, x: number, y: number, mx: number, my: number, moved: boolean, step: number, rad: number, dtMs: number): [number, number] {
  const ax = Math.sign(mx), ay = Math.sign(my), dir = ax + 3 * ay;
  if (moved || (ax !== 0) === (ay !== 0) || step <= 0) { mem.dir = dir; mem.ms = 0; return [0, 0]; }  // free, diagonal or idle: nothing to do
  if (mem.dir !== dir) { mem.dir = dir; mem.ms = 0; }
  mem.ms += dtMs;
  const d = slideOffset(solid, x, y, ax, ay, step, rad); if (!d) return [0, 0];
  if (Math.abs(d) > SLIDE.nearPx && mem.ms < SLIDE.holdMs) return [0, 0];
  const go = Math.sign(d) * Math.min(step * SLIDE.sideMul, Math.abs(d));
  return ax ? [0, go] : [go, 0];
}

/** The same for a roll. `ca, sa` is the roll direction, `moved` whether the roll step got anywhere along its main axis.
 *  A roll is a commitment, so there is no hold: blocked square on, it slips to the nearest edge at once. A diagonal roll
 *  gets nothing here (the body already slides along the wall on its free axis). */
export function slideRoll(solid: (x: number, y: number) => boolean, x: number, y: number, ca: number, sa: number, moved: boolean, step: number, rad: number): [number, number] {
  if (moved || step <= 0) return [0, 0];
  const horizontal = Math.abs(ca) >= Math.abs(sa); if (Math.min(Math.abs(ca), Math.abs(sa)) > SLIDE.rollStraight) return [0, 0];
  const ax = horizontal ? Math.sign(ca) : 0, ay = horizontal ? 0 : Math.sign(sa);
  const d = slideOffset(solid, x, y, ax, ay, Math.min(step, 3), rad); if (!d) return [0, 0];
  const go = Math.sign(d) * Math.min(step, Math.abs(d));
  return ax ? [0, go] : [go, 0];
}
