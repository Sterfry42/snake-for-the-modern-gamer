import type { Vector2Like } from '../core/math.js';

export type SubworldBoundaryMode = 'solidWalls' | 'wrap';
export interface LocalRoomCoordinate { x: number; y: number; z: number }
export type SubworldAnchor = { kind: 'room'; roomId: string } | { kind: 'entity'; entityId: string } | { kind: 'independent' };
export interface SubworldRoomAddress { instanceId: string; local: LocalRoomCoordinate }
export const SUBWORLD_ORIGIN: LocalRoomCoordinate = { x: 0, y: 0, z: 0 };
export function localRoomKey(local: LocalRoomCoordinate): string {
  if (![local.x, local.y, local.z].every(Number.isSafeInteger)) throw new Error('Invalid subworld coordinate');
  return `${local.x},${local.y},${local.z}`;
}
export function subworldRoomId(instanceId: string, local: LocalRoomCoordinate): string {
  const key = localRoomKey(local);
  return key === '0,0,0' ? instanceId : `${instanceId}:zone:${key}`;
}
export function parseSubworldRoomId(roomId: string): SubworldRoomAddress | undefined {
  if (!roomId.startsWith('cave:') && !roomId.startsWith('layer:')) return undefined;
  const match = /:zone:(-?\d+),(-?\d+),(-?\d+)$/.exec(roomId);
  if (!match) return { instanceId: roomId, local: { ...SUBWORLD_ORIGIN } };
  const local = { x: Number(match[1]), y: Number(match[2]), z: Number(match[3]) };
  if (![local.x, local.y, local.z].every(Number.isSafeInteger)) return undefined;
  return { instanceId: roomId.slice(0, match.index), local };
}
export interface SubworldLink {
  from: Vector2Like;
  destinationRoomId: string;
  arrival: Vector2Like;
  direction: Vector2Like;
}
export function findSubworldLink(links: readonly SubworldLink[] | undefined, x: number, y: number): SubworldLink | undefined {
  return links?.find((link) => link.from.x === x && link.from.y === y);
}
