import type { Vector2Like } from '../core/math.js';
import { formatRoomId, parseCoordinateRoomId } from '../world/roomAddress.js';
import {
  localRoomKey,
  subworldRoomId,
  RACETRACK_ROUTE,
  type LocalRoomCoordinate,
} from '../world/subworldAddress.js';
import type { PortalConfig } from '../world/types.js';
import type { CaveDirection, CaveTemplateId, CaveZone } from './caveTypes.js';

const origin: LocalRoomCoordinate = { x: 0, y: 0, z: 0 };
const routes: Partial<Record<CaveTemplateId, LocalRoomCoordinate[]>> = {
  undergroundRacetrack: [...RACETRACK_ROUTE],
  windingCavern: [origin, { x: 0, y: -1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 1, y: -2, z: 0 }],
  deepPassage: Array.from({ length: 6 }, (_, i) => ({ x: 0, y: 0, z: -i })),
  crystalLabyrinth: [
    origin,
    { x: 1, y: 0, z: 0 },
    { x: 0, y: -1, z: 0 },
    { x: 1, y: -1, z: 0 },
    { x: 2, y: -1, z: 0 },
    { x: 1, y: -2, z: 0 },
  ],
};

const offsets: Record<CaveDirection, LocalRoomCoordinate> = {
  north: { x: 0, y: -1, z: 0 },
  south: { x: 0, y: 1, z: 0 },
  east: { x: 1, y: 0, z: 0 },
  west: { x: -1, y: 0, z: 0 },
  up: { x: 0, y: 0, z: 1 },
  down: { x: 0, y: 0, z: -1 },
};
const reverse: Record<CaveDirection, CaveDirection> = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
  up: 'down',
  down: 'up',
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
    for (const [direction, offset] of Object.entries(offsets) as [
      CaveDirection,
      LocalRoomCoordinate,
    ][]) {
      const target = localRoomKey({
        x: zone.localCoord.x + offset.x,
        y: zone.localCoord.y + offset.y,
        z: zone.localCoord.z + offset.z,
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
    case 'north':
      return { x, y: 1 };
    case 'south':
      return { x, y: rows - 4 };
    case 'west':
      return { x: 1, y };
    case 'east':
      return { x: cols - 2, y };
    case 'up':
      return { x: x - 3, y: rows - 5 };
    case 'down':
      return { x: x + 3, y: 3 };
  }
}

export function expeditionPortals(
  instanceId: string,
  zone: CaveZone,
  zones: Record<string, CaveZone>,
  cols: number,
  rows: number,
): PortalConfig[] {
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
    return {
      ...from,
      destRoomId: subworldRoomId(instanceId, zones[target]!.localCoord),
      destX: arrival.x,
      destY: arrival.y,
    };
  });
}

export function deepPassageDestination(parentRoomId: string, zoneId: string): string | undefined {
  if (zoneId !== '0,0,-5') return undefined;
  const parent = parseCoordinateRoomId(parentRoomId);
  return parent ? formatRoomId({ x: parent.x, y: parent.y, z: parent.z - 5 }) : undefined;
}

interface ExpeditionChamber {
  title: string;
  background: number;
  wall: number;
  density: number;
  water?: boolean;
  cache?: boolean;
}
const stone = { background: 0x211d24, wall: 0x544753, density: 0.15 };
const crystal = { background: 0x172536, wall: 0x4c7b91, density: 0.23 };
const deep = { background: 0x191419, wall: 0x55403d, density: 0.19 };
export function expeditionChamber(
  template: CaveTemplateId,
  zoneId: string,
): ExpeditionChamber | undefined {
  const route = routes[template];
  if (!route || template === 'undergroundRacetrack') return undefined;
  const index = route.findIndex((point) => localRoomKey(point) === zoneId);
  if (index < 0) return undefined;
  if (template === 'windingCavern')
    return {
      ...stone,
      title: ['The Mouth', 'Dripstone Hall', 'Flooded Grotto', 'Smuggler’s Cache'][index]!,
      water: index === 2,
      cache: index === 3,
    };
  if (template === 'crystalLabyrinth')
    return {
      ...crystal,
      title: [
        'Blue Vestibule',
        'Quartz Gallery',
        'Hall of Echoes',
        'Prism Crossing',
        'Lost Prospector’s Cache',
        'Stillwater Chamber',
      ][index]!,
      water: index === 5,
      cache: index === 4,
    };
  return {
    ...deep,
    title: [
      'Old Stairwell',
      'Fault Line',
      'Underground Spring',
      'Abandoned Shaft',
      'Deepstone Hall',
      'The Lower Mouth',
    ][index]!,
    water: index === 2,
    cache: index === 4,
  };
}
