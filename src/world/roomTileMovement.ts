import type { GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import { formatRoomId, parseCoordinateRoomId } from './roomAddress.js';
import { racetrackNeighbor } from './subworldAddress.js';

type TileGrid = Pick<GridConfig, 'cols' | 'rows'>;

export function roomsShareTileSpace(a: string, b: string): boolean {
  if (a === b) return true;
  const first = parseCoordinateRoomId(a);
  const second = parseCoordinateRoomId(b);
  return first !== null && second !== null && first.z === second.z;
}

export function roomTileToWorld(
  roomId: string,
  position: Vector2Like,
  grid: TileGrid,
): Vector2Like {
  const room = parseCoordinateRoomId(roomId);
  return {
    x: (room?.x ?? 0) * grid.cols + position.x,
    y: (room?.y ?? 0) * grid.rows + position.y,
  };
}

/** Ordinary tile steps never implicitly traverse an instance boundary or portal. */
export function resolveRoomTileStep(
  roomId: string,
  position: Vector2Like,
  direction: Vector2Like,
  grid: TileGrid,
): { roomId: string; position: Vector2Like } | null {
  const x = position.x + direction.x;
  const y = position.y + direction.y;
  const dx = Math.floor(x / grid.cols);
  const dy = Math.floor(y / grid.rows);
  if (dx === 0 && dy === 0) return { roomId, position: { x, y } };
  const room = parseCoordinateRoomId(roomId);
  if (!room) return null;
  return {
    roomId: formatRoomId({ x: room.x + dx, y: room.y + dy, z: room.z }),
    position: { x: x - dx * grid.cols, y: y - dy * grid.rows },
  };
}

/** Explicit physical seam: world grids and the bounded racetrack, never arbitrary instances. */
export function physicalRoomNeighbor(roomId: string, dx: number, dy: number): string | undefined {
  if (!dx && !dy) return roomId;
  const room = parseCoordinateRoomId(roomId);
  return room
    ? formatRoomId({ x: room.x + dx, y: room.y + dy, z: room.z })
    : racetrackNeighbor(roomId, dx, dy);
}
