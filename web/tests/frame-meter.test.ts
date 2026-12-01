import { describe, expect, it } from 'vitest';
import { createFrameMeter, frameMeterLine, METER_PAUSE_MS } from '../src/ui/frame-meter';
import { valuesOf } from '../src/game/values';

describe('frame meter', () => {
  it('reports once per window, with the frame rate and the mean time of each part', () => {
    const m = createFrameMeter(500);
    let out = null, calls = 0;
    // 20 ms frames: 50 a second; the 25th frame completes the first half second
    while (!out) { out = m.add({ gapMs: 20, simMs: 4, drawMs: 2, workMs: 7 }); calls++; }
    expect(calls).toBe(25);
    expect(out.fps).toBeCloseTo(50, 5);
    expect(out.simMs).toBeCloseTo(4, 5); expect(out.drawMs).toBeCloseTo(2, 5); expect(out.workMs).toBeCloseTo(7, 5);
    expect(out.worstGapMs).toBe(20); expect(out.frames).toBe(25);
  });
  it('starts each window afresh and keeps the longest gap of the window', () => {
    const m = createFrameMeter(100);
    for (let i = 0; i < 5; i++) m.add({ gapMs: 16, simMs: 1, drawMs: 1, workMs: 2 });
    const first = m.add({ gapMs: 90, simMs: 30, drawMs: 1, workMs: 31 })!;
    expect(first.worstGapMs).toBe(90); expect(first.frames).toBe(6);
    let second = null; for (let i = 0; i < 10 && !second; i++) second = m.add({ gapMs: 10, simMs: 1, drawMs: 1, workMs: 2 });
    expect(second!.worstGapMs).toBe(10); expect(second!.fps).toBeCloseTo(100, 5); expect(second!.simMs).toBeCloseTo(1, 5);
  });
  it('leaves a pause out (tab in the background), and a first frame with no gap', () => {
    const m = createFrameMeter(100);
    expect(m.add({ gapMs: 0, simMs: 1, drawMs: 1, workMs: 2 })).toBeNull();
    expect(m.add({ gapMs: METER_PAUSE_MS, simMs: 1, drawMs: 1, workMs: 2 })).toBeNull();
    expect(m.add({ gapMs: 60000, simMs: 1, drawMs: 1, workMs: 2 })).toBeNull();
    let out = null; for (let i = 0; i < 10 && !out; i++) out = m.add({ gapMs: 25, simMs: 1, drawMs: 1, workMs: 2 });
    expect(out!.fps).toBeCloseTo(40, 5); expect(out!.frames).toBe(4);
  });
  it('writes one line', () => {
    const line = frameMeterLine({ fps: 57.6, simMs: 3.14, drawMs: 2.44, workMs: 7.91, worstGapMs: 41.3, frames: 29 }, { view: '640×360 ×2', objects: 612 });
    expect(line).toBe('58 fps · game 3.1 + draw 2.4 of 7.9 ms · worst 41 ms · 640×360 ×2 · 612 objects');
    expect(frameMeterLine({ fps: 30, simMs: 0, drawMs: 0, workMs: 0, worstGapMs: 33, frames: 15 })).toBe('30 fps · game 0.0 + draw 0.0 of 0.0 ms · worst 33 ms');
  });
});

describe('valuesOf', () => {
  it('gives what Object.values gives, in the same order, for a large table with removals and number-like keys', () => {
    const table: Record<string, { id: string }> = {};
    for (let i = 0; i < 700; i++) { const id = 'e' + (i * 37 % 701).toString(36); table[id] = { id }; }
    for (let i = 0; i < 700; i += 3) delete table['e' + (i * 37 % 701).toString(36)];
    table['12'] = { id: '12' }; table['e_new'] = { id: 'e_new' }; table['3'] = { id: '3' };
    const want = Object.values(table), got = valuesOf(table);
    expect(got.length).toBe(want.length);
    expect(got.every((v, i) => v === want[i])).toBe(true);
    expect(got[0].id).toBe('3');          // number-like keys come first, ascending, as in Object.values
  });
  it('gives a new array each time, and an empty one for an empty table', () => {
    const table = { a: 1, b: 2 };
    const one = valuesOf(table), two = valuesOf(table);
    expect(one).toEqual([1, 2]); expect(one).not.toBe(two);
    one.push(3); expect(valuesOf(table)).toEqual([1, 2]);
    expect(valuesOf({})).toEqual([]);
  });
});
