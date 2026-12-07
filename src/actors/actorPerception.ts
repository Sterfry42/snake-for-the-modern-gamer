import { manhattanDistance, type Vector2Like } from '../core/math.js';
import { isSolidTile, tileHasTag } from '../world/tiles.js';
import type { RoomSnapshot } from '../world/types.js';

type PerceptionRoom = Pick<RoomSnapshot, 'layout' | 'vegetation' | 'mosaicCoast'>;
type ExtraBlocker = (position: Vector2Like) => boolean;

/** A long but bounded sight radius for active wilderness encounters. */
export function encounterSightRadius(roomWidth: number): number {
  return Math.max(1, Math.floor(roomWidth * 0.75));
}

/** Close observers can see a player beneath overhead foliage. */
function hasOverheadCover(room: PerceptionRoom, position: Vector2Like): boolean {
  return Boolean(
    room.vegetation?.some((tree) => {
      if (!tree.ambientTree || !tree.canopySize) return false;
      const radius = Math.floor(tree.canopySize / 2);
      return (
        Math.abs(tree.x - position.x) <= radius && Math.abs(tree.y - position.y) <= radius
      );
    }) ||
      room.mosaicCoast?.canopyTrees.some((tree) =>
        tree.canopy.some((cell) => cell.x === position.x && cell.y === position.y),
      ),
  );
}

/** Shared sight for loaded humanoids, police and combat encounters. */
export function canDetectActorTarget(
  room: PerceptionRoom,
  from: Vector2Like,
  to: Vector2Like,
  radius: number,
  extraBlocker?: ExtraBlocker,
): boolean {
  const distance = manhattanDistance(from, to);
  if (distance > radius || !room.layout[to.y]?.[to.x]) return false;
  if (distance > 2 && hasOverheadCover(room, to)) return false;
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  for (let i = 1; i < steps; i += 1) {
    const x = Math.round(from.x + ((to.x - from.x) * i) / steps);
    const y = Math.round(from.y + ((to.y - from.y) * i) / steps);
    const tile = room.layout[y]?.[x];
    if (
      !tile ||
      isSolidTile(tile) ||
      tileHasTag(tile, 'townBlocking') ||
      extraBlocker?.({ x, y })
    ) {
      return false;
    }
  }
  return true;
}

export function trackActorTarget(
  room: PerceptionRoom,
  from: Vector2Like,
  target: Vector2Like | undefined,
  lastKnown: Vector2Like | undefined,
  radius: number,
  extraBlocker?: ExtraBlocker,
): { visible: boolean; lastKnown: Vector2Like | undefined } {
  const visible = Boolean(
    target && canDetectActorTarget(room, from, target, radius, extraBlocker),
  );
  return {
    visible,
    lastKnown:
      visible && target
        ? { ...target }
        : lastKnown && manhattanDistance(from, lastKnown) > 1
          ? lastKnown
          : undefined,
  };
}
