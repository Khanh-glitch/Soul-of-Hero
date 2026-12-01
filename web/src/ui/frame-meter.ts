/**
 * Frame meter (Menu > Display > Frame meter). Tells, on the player's own machine, how many frames a second the game
 * reaches and where the time of a frame goes, so a low frame rate can be traced to the simulation, to the drawing
 * calls, or to neither (then the browser's own painting or the graphics card is the limit).
 * Pure bookkeeping: the game loop hands in four times per frame and gets a line of text back twice a second.
 */
export interface FrameSample {
  /** Real time since the previous frame started (ms). */
  gapMs: number;
  /** Time inside the simulation step of this frame (ms). */
  simMs: number;
  /** Time inside the drawing calls of this frame (ms). The browser paints afterwards; that part is not in here. */
  drawMs: number;
  /** Time inside the whole frame callback (ms): simulation, drawing, sound, interface. */
  workMs: number;
}
export interface FrameReading { fps: number; simMs: number; drawMs: number; workMs: number; worstGapMs: number; frames: number }

/** A gap this long or longer is a pause (tab in the background, a dialog), not a frame: it is left out. */
export const METER_PAUSE_MS = 1000;

export function createFrameMeter(windowMs = 500) {
  let frames = 0, gap = 0, sim = 0, draw = 0, work = 0, worst = 0;
  return {
    /** Add one frame; returns a reading each time `windowMs` of frames have been collected, otherwise null. */
    add(s: FrameSample): FrameReading | null {
      if (!(s.gapMs > 0) || s.gapMs >= METER_PAUSE_MS) return null;
      frames++; gap += s.gapMs; sim += s.simMs; draw += s.drawMs; work += s.workMs; if (s.gapMs > worst) worst = s.gapMs;
      if (gap < windowMs) return null;
      const out: FrameReading = { fps: frames * 1000 / gap, simMs: sim / frames, drawMs: draw / frames, workMs: work / frames, worstGapMs: worst, frames };
      frames = 0; gap = 0; sim = 0; draw = 0; work = 0; worst = 0;
      return out;
    },
  };
}

const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
/** One line for the screen, e.g. `58 fps · game 3.1 + draw 2.4 of 7.9 ms · worst 41 ms · 1280×720 ×2 · 612 objects`. */
export function frameMeterLine(r: FrameReading, extra: { view?: string; objects?: number } = {}): string {
  const parts = [`${Math.round(r.fps)} fps`, `game ${one(r.simMs)} + draw ${one(r.drawMs)} of ${one(r.workMs)} ms`, `worst ${Math.round(r.worstGapMs)} ms`];
  if (extra.view) parts.push(extra.view);
  if (extra.objects !== undefined) parts.push(`${extra.objects} objects`);
  return parts.join(' · ');
}
