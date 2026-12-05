import { describe, expect, it } from 'vitest';
import { treeCanopyCoversPlayer } from '../src/game/tree-visibility';

describe('tree canopy player visibility', () => {
  const tree = { x: 32, y: 100, width: 32, height: 44 };
  const covered = (x: number, y: number) => treeCanopyCoversPlayer({ x, y }, tree.x, tree.y, tree.width, tree.height);

  it('detects a player beneath the canopy where the tree is drawn in front', () => {
    expect(covered(32, 74)).toBe(true);
  });

  it('does not fade the tree outside its horizontal or vertical bounds', () => {
    expect(covered(17, 74)).toBe(false);
    expect(covered(32, 57)).toBe(false);
    expect(covered(32, 90)).toBe(false);
  });
});
