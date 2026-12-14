import { CARDINAL_DIRECTIONS, manhattanDistance, type Vector2Like } from '../core/math.js';
import { isChasmTile } from './chasms.js';
import { isSolidTile, tileHasTag } from './tiles.js';
import type { RoomSnapshot } from './types.js';
import { connectionAt, roomConnections } from './roomConnections.js';

export interface TraversalArrival {
  position: Vector2Like;
  direction: Vector2Like;
}

function sameTile(a: Vector2Like, b: Vector2Like): boolean {
  return a.x === b.x && a.y === b.y;
}

function isConnection(room: RoomSnapshot, position: Vector2Like): boolean {
  return Boolean(connectionAt(room, position));
}

/** Resolve local arrival geometry before mutating a body or any traversal state.
 * A return connection may be the authored landing, but never an automatic next step.
 */
export function resolveTraversalArrival(options: {
  room: RoomSnapshot;
  position: Vector2Like;
  direction: Vector2Like;
  returnConnection?: Vector2Like;
  radius?: number;
  /** Manual arrivals stop before the next step; only the landing must be available. */
  manualStop?: boolean;
  allowConnectionLanding?: boolean;
  isBlocked?: (position: Vector2Like) => boolean;
  canClearTerrain?: (position: Vector2Like) => boolean;
}): TraversalArrival | undefined {
  const { room, position, direction, returnConnection } = options;
  if (!Number.isInteger(position.x) || !Number.isInteger(position.y)) return undefined;
  const canStand = (point: Vector2Like, checkOccupancy = true) => {
    const tile = room.layout[point.y]?.[point.x];
    if (
      !tile ||
      isChasmTile(room, point.x, point.y) ||
      (checkOccupancy && options.isBlocked?.(point))
    )
      return false;
    if (options.canClearTerrain?.(point) && tile === '#') return true;
    return !isSolidTile(tile) && !tileHasTag(tile, 'townBlocking') && !tileHasTag(tile, 'liquid');
  };
  const radius = options.radius ?? 0;
  const positions = [position];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if ((!dx && !dy) || Math.abs(dx) + Math.abs(dy) > radius) continue;
      positions.push({ x: position.x + dx, y: position.y + dy });
    }
  }
  positions.sort((a, b) => manhattanDistance(a, position) - manhattanDistance(b, position));
  for (const point of positions) {
    if (
      !canStand(point) ||
      (isConnection(room, point) && !(options.allowConnectionLanding && sameTile(point, position)))
    )
      continue;
    const away =
      returnConnection && manhattanDistance(point, returnConnection) === 1
        ? { x: point.x - returnConnection.x, y: point.y - returnConnection.y }
        : undefined;
    const facings = [away, direction, ...CARDINAL_DIRECTIONS].filter(
      (value): value is Vector2Like =>
        Boolean(value && Math.abs(value.x) + Math.abs(value.y) === 1),
    );
    for (const facing of facings) {
      const next = { x: point.x + facing.x, y: point.y + facing.y };
      if (canStand(next, !options.manualStop) && !isConnection(room, next)) {
        return { position: { ...point }, direction: { ...facing } };
      }
    }
    if (options.manualStop && facings.length)
      return { position: { ...point }, direction: { ...facings[0]! } };
  }
  return undefined;
}

/** Match a return portal to the arrival, not merely the first portal in a chamber. */
export function reciprocalPortal(
  room: RoomSnapshot,
  sourceRoomId: string,
  arrival: Vector2Like,
): Vector2Like | undefined {
  return roomConnections(room)
    .filter((link) => link.kind === 'portal' && link.destinationRoomId === sourceRoomId)
    .sort((a, b) => manhattanDistance(a.from, arrival) - manhattanDistance(b.from, arrival))[0]
    ?.from;
}
