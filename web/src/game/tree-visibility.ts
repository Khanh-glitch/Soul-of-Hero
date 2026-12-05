export interface Point2 { x: number; y: number }

/** True when the player anchor is inside the portion of a tall tree sprite that can cover them. */
export function treeCanopyCoversPlayer(
  player: Point2,
  baseX: number,
  baseY: number,
  spriteWidth: number,
  spriteHeight: number,
): boolean {
  const halfWidth = Math.max(1, spriteWidth / 2 - 2);
  return player.x > baseX - halfWidth && player.x < baseX + halfWidth
    && player.y > baseY - spriteHeight + 2 && player.y < baseY - 10;
}
