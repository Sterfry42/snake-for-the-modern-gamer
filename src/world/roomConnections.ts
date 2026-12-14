import type { Vector2Like } from '../core/math.js';
import type { LayerEntrance } from '../layers/layerTypes.js';
import type { RoomSnapshot } from './types.js';
import { CAVE_EXIT_TILE, type CaveEntrance } from '../caves/caveTypes.js';

export type RoomConnection =
  | { kind: 'portal'; from: Vector2Like; destinationRoomId: string; arrival: Vector2Like }
  | { kind: 'layer-entry'; from: Vector2Like; destinationRoomId: string; entrance: LayerEntrance }
  | { kind: 'layer-exit'; from: Vector2Like; destinationRoomId: string; arrival: Vector2Like }
  | { kind: 'cave-entry'; from: Vector2Like; destinationRoomId: string; entrance: CaveEntrance }
  | { kind: 'cave-exit'; from: Vector2Like; destinationRoomId: string };

/** Live authored links, derived rather than separately saved or registered. */
export function roomConnections(room: RoomSnapshot): RoomConnection[] {
  const links: RoomConnection[] = room.portals.map((portal) => ({
    kind: 'portal',
    from: { x: portal.x, y: portal.y },
    destinationRoomId: portal.destRoomId,
    arrival: { x: portal.destX, y: portal.destY },
  }));
  for (const entrance of room.layerEntrances ?? [])
    links.push({
      kind: 'layer-entry',
      from: { x: entrance.x, y: entrance.y },
      destinationRoomId: entrance.layerId,
      entrance,
    });
  if (room.layer)
    links.push({
      kind: 'layer-exit',
      from: room.layer.exit,
      destinationRoomId: room.layer.parentRoomId,
      arrival: room.layer.returnPosition,
    });
  for (const entrance of room.caveEntrances ?? [])
    if (!entrance.collapsed)
      links.push({
        kind: 'cave-entry',
        from: { x: entrance.x, y: entrance.y },
        destinationRoomId: entrance.entryRoomId ?? entrance.caveId,
        entrance,
      });
  if (room.cave && room.layout[room.cave.exit.y]?.[room.cave.exit.x] === CAVE_EXIT_TILE)
    links.push({
      kind: 'cave-exit',
      from: room.cave.exit,
      destinationRoomId: room.cave.parentRoomId,
    });
  return links;
}

export function connectionAt(
  room: RoomSnapshot,
  position: Vector2Like,
  kind?: RoomConnection['kind'],
): RoomConnection | undefined {
  if (
    !room.portals.length &&
    !room.layerEntrances?.length &&
    !room.caveEntrances?.length &&
    !room.layer &&
    !room.cave
  )
    return undefined;
  return roomConnections(room).find(
    (link) =>
      (!kind || link.kind === kind) && link.from.x === position.x && link.from.y === position.y,
  );
}

export function actorRoomConnection(
  room: RoomSnapshot,
  destinationRoomId: string,
): RoomConnection | undefined {
  return roomConnections(room).find(
    (link) =>
      link.destinationRoomId === destinationRoomId &&
      (link.kind === 'portal' || link.kind === 'layer-entry' || link.kind === 'layer-exit'),
  );
}

/** Immediate backtracking is a new physical transition, not a simulation rewind. */
export interface PortalReturn {
  sourceRoomId: string;
  destinationRoomId: string;
  position: Vector2Like;
  direction: Vector2Like;
}
