import type { Vector2Like } from '../core/math.js';
import { formatRoomId, parseCoordinateRoomId } from '../world/roomAddress.js';
import { localRoomKey, subworldRoomId, RACETRACK_ROUTE, type LocalRoomCoordinate } from '../world/subworldAddress.js';
import type { PortalConfig } from '../world/types.js';
import type { CaveDirection, CaveTemplateId, CaveZone } from './caveTypes.js';

const origin: LocalRoomCoordinate = { x: 0, y: 0, z: 0 };
const routes: Partial<Record<CaveTemplateId, LocalRoomCoordinate[]>> = {
  undergroundRacetrack: [...RACETRACK_ROUTE],
  windingCavern: [origin, { x: 0, y: -1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 1, y: -2, z: 0 }],
  deepPassage: Array.from({ length: 6 }, (_, i) => ({ x: 0, y: 0, z: -i })),
  crystalLabyrinth: [
    origin, { x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 1, y: -1, z: 0 },
    { x: 2, y: -1, z: 0 }, { x: 1, y: -2, z: 0 },
  ],
};

const offsets: Record<CaveDirection, LocalRoomCoordinate> = {
  north: { x: 0, y: -1, z: 0 }, south: { x: 0, y: 1, z: 0 },
  east: { x: 1, y: 0, z: 0 }, west: { x: -1, y: 0, z: 0 },
  up: { x: 0, y: 0, z: 1 }, down: { x: 0, y: 0, z: -1 },
};
const reverse: Record<CaveDirection, CaveDirection> = {
  north: 'south', south: 'north', east: 'west', west: 'east', up: 'down', down: 'up',
};

export function expeditionZones(template: CaveTemplateId): Record<string, CaveZone> | undefined {
  const route = routes[template];
  if (!route) return undefined;
  const zones: Record<string, CaveZone> = {};
  for (const local of route) {
    const id = localRoomKey(local);
    zones[id] = { id, localCoord: local, templateId: template, completed: false, exits: {} };
  }
  for (const zone of Object.values(zones)) {
    for (const [direction, offset] of Object.entries(offsets) as [CaveDirection, LocalRoomCoordinate][]) {
      const target = localRoomKey({
        x: zone.localCoord.x + offset.x, y: zone.localCoord.y + offset.y, z: zone.localCoord.z + offset.z,
      });
      if (zones[target]) {
        if (template === 'undergroundRacetrack') {
          const i = route.findIndex((point) => localRoomKey(point) === zone.id);
          const j = route.findIndex((point) => localRoomKey(point) === target);
          if (Math.abs(i - j) !== 1 && Math.abs(i - j) !== route.length - 1) continue;
        }
        zone.exits[direction] = target;
      }
    }
  }
  return zones;
}

function doorway(direction: CaveDirection, cols: number, rows: number): Vector2Like {
  const x = Math.floor(cols / 2);
  const y = Math.floor(rows / 2);
  switch (direction) {
    case 'north': return { x, y: 1 };
    case 'south': return { x, y: rows - 4 };
    case 'west': return { x: 1, y };
    case 'east': return { x: cols - 2, y };
    case 'up': return { x: x - 3, y: rows - 5 };
    case 'down': return { x: x + 3, y: 3 };
  }
}

export function expeditionPortals(instanceId: string, zone: CaveZone, zones: Record<string, CaveZone>, cols: number, rows: number): PortalConfig[] {
  return (Object.entries(zone.exits) as [CaveDirection, string][]).map(([direction, target]) => {
    const from = doorway(direction, cols, rows);
    const arrival = doorway(reverse[direction], cols, rows);
    // Arrive one tile clear of the return portal, so normal movement cannot bounce.
    if (direction === 'north') arrival.y--;
    else if (direction === 'south') arrival.y++;
    else if (direction === 'east') arrival.x++;
    else if (direction === 'west') arrival.x--;
    else if (direction === 'down') arrival.y--;
    else arrival.y++;
    return { ...from, destRoomId: subworldRoomId(instanceId, zones[target]!.localCoord), destX: arrival.x, destY: arrival.y };
  });
}

export function deepPassageDestination(parentRoomId: string, zoneId: string): string | undefined {
  if (zoneId !== '0,0,-5') return undefined;
  const parent = parseCoordinateRoomId(parentRoomId);
  return parent ? formatRoomId({ x: parent.x, y: parent.y, z: parent.z - 5 }) : undefined;
}
