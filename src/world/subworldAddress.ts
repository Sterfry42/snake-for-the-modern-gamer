import type { Vector2Like } from '../core/math.js';

export type SubworldBoundaryMode = 'solidWalls' | 'wrap';

/** Shared identity and entry contracts; legacy instance-specific fields remain serialized. */
export interface SubworldInstanceIdentity<
  TTemplate extends string,
  TState extends string,
  TSeed extends string | number,
> {
  id: string;
  parentRoomId: string;
  templateId: TTemplate;
  seed: TSeed;
  state: TState;
  returnPosition: Vector2Like;
}

export interface SubworldEntryContext<TTemplate extends string> {
  parentRoomId: string;
  entranceId: string;
  returnPosition: Vector2Like;
  templateId: TTemplate;
}
export interface LocalRoomCoordinate {
  x: number;
  y: number;
  z: number;
}
export type SubworldAnchor =
  | { kind: 'room'; roomId: string }
  | { kind: 'entity'; entityId: string }
  | { kind: 'independent' };
export interface SubworldRoomAddress {
  instanceId: string;
  local: LocalRoomCoordinate;
}
export const SUBWORLD_ORIGIN: LocalRoomCoordinate = { x: 0, y: 0, z: 0 };
export function localRoomKey(local: LocalRoomCoordinate): string {
  if (![local.x, local.y, local.z].every(Number.isSafeInteger))
    throw new Error('Invalid subworld coordinate');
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
export function findSubworldLink(
  links: readonly SubworldLink[] | undefined,
  x: number,
  y: number,
): SubworldLink | undefined {
  return links?.find((link) => link.from.x === x && link.from.y === y);
}

/** A circuit is a bounded local road network, not a set of overworld coordinates. */
export const RACETRACK_ROUTE: readonly LocalRoomCoordinate[] = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 2, y: 0, z: 0 },
  { x: 2, y: 1, z: 0 },
  { x: 1, y: 1, z: 0 },
  { x: 0, y: 1, z: 0 },
];
export function racetrackAddress(roomId: string): SubworldRoomAddress | undefined {
  const address = parseSubworldRoomId(roomId);
  return address?.instanceId.endsWith(':track') &&
    RACETRACK_ROUTE.some((local) => localRoomKey(local) === localRoomKey(address.local))
    ? address
    : undefined;
}
export function racetrackNeighbor(roomId: string, dx: number, dy: number): string | undefined {
  const address = racetrackAddress(roomId);
  if (!address) return undefined;
  if (!dx && !dy) return roomId;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return undefined;
  const index = RACETRACK_ROUTE.findIndex(
    (point) => localRoomKey(point) === localRoomKey(address.local),
  );
  const length = RACETRACK_ROUTE.length;
  const neighbors = [
    RACETRACK_ROUTE[(index + 1) % length]!,
    RACETRACK_ROUTE[(index + length - 1) % length]!,
  ];
  const target = neighbors.find(
    (point) => point.x === address.local.x + dx && point.y === address.local.y + dy,
  );
  return target ? subworldRoomId(address.instanceId, target) : undefined;
}
