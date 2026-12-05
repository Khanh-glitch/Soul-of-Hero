/** The canonical run clock, kept free of simulation and world imports for lightweight read-only UI. */
export type RunClockState = { startedAt: number; qaOffset: number };

/** Clamp a device clock that moved backwards without changing the run's one authoritative chronology. */
export const runClockMs = (r: RunClockState, at: number): number =>
  Math.max(0, at - r.startedAt + r.qaOffset);
