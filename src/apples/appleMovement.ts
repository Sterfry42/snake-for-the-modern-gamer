import type { Vector2Like } from '../core/math.js';
import { isChasmTile } from '../world/chasms.js';
import { getSpawnPolicy } from '../world/safeZones.js';
import {
  resolveRoomTileStep,
  roomTileToWorld,
  roomsShareTileSpace,
} from '../world/roomTileMovement.js';
import type { AppleMoveContext } from './types.js';

export function canOccupyAppleMoveTile(
  context: AppleMoveContext,
  roomId: string,
  position: Vector2Like,
): boolean {
  if (!roomsShareTileSpace(context.currentRoom.id, roomId)) return false;
  const room = context.getRoom(roomId);
  if (
    getSpawnPolicy(room).apples !== 'allow' ||
    room.layout[position.y]?.[position.x] !== '.' ||
    isChasmTile(room, position.x, position.y) ||
    context.isAppleOccupied(roomId, position)
  ) {
    return false;
  }
  const global = roomTileToWorld(roomId, position, context.grid);
  return !context.snake.some((segment) => segment.x === global.x && segment.y === global.y);
}

export function resolveAppleMove(
  context: AppleMoveContext,
  roomId: string,
  position: Vector2Like,
  direction: Vector2Like,
): { roomId: string; position: Vector2Like } | null {
  const target = resolveRoomTileStep(roomId, position, direction, context.grid);
  return target && canOccupyAppleMoveTile(context, target.roomId, target.position) ? target : null;
}
