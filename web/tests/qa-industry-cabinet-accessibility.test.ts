import { afterAll, describe, expect, it } from 'vitest';
import { buildQaSandbox, resetQaSandboxFlags } from '../src/game/qa-sandbox';
import { clearInteraction } from '../src/game/engine';
import { findInteract } from '../src/game/sim';
import { setActiveLayout } from '../src/game/world';

const NOW = Date.UTC(2026, 11, 5);

afterAll(() => {
  resetQaSandboxFlags();
  setActiveLayout('shipping');
});

describe('QA Industry Cabinet approach', () => {
  it('keeps a clear one-tile approach and resolves the Cabinet prompt at spawn', () => {
    const { gs } = buildQaSandbox('industry', 'female', NOW);
    const r = gs.run!;
    const cabinet = Object.values(r.entities).find(e => e.type === 'claim')!;
    const p = r.player;
    p.aim = Math.atan2(cabinet.y - p.y, cabinet.x - p.x);

    expect(Math.hypot(cabinet.x - p.x, cabinet.y - p.y)).toBeLessThan(24);
    expect(clearInteraction(r, cabinet)).toBe(true);
    expect(findInteract(gs, r.clock.lastSimAt)).toMatchObject({
      eid: cabinet.id,
      label: 'Open Territory Cabinet',
    });
  }, 30_000);
});
