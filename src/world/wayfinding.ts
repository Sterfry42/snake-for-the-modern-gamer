import { createRng } from '../core/rng.js';
import { vectorKey, type Vector2Like } from '../core/math.js';
import { parseCoordinateRoomId } from './roomAddress.js';
import { roomRoads, townRoadCells } from './townRoads.js';
import type { RoomSnapshot } from './types.js';
import {
  getHumanTownEntranceRoomId,
  HUMAN_TOWN_REGION_SIZE as SIZE,
  type MultiRoomStructureResolver,
} from './generation/townStructureResolver.js';
import { isRuinedTownPlacement } from './ruins.js';
import { plannedTownName } from './town.js';
import type { WorldGenerationIdentity } from './generation/worldGenerationIdentity.js';

export interface Destination {
  roomId: string;
  label: string;
}
export interface Signpost extends Vector2Like {
  lit: boolean;
  towns: Destination[];
}

export function placeSign(
  room: RoomSnapshot,
  world: WorldGenerationIdentity,
  resolver: Pick<MultiRoomStructureResolver, 'resolveRegionTown'>,
): Signpost | undefined {
  const origin = parseCoordinateRoomId(room.id);
  if (
    !origin ||
    origin.z !== 0 ||
    room.town ||
    room.townPerimeter ||
    room.id === '0,0,0' ||
    room.id === '0,-1,0'
  )
    return;
  const roads = roomRoads(room);
  const rng = createRng(world.seed + ':wayfinding:' + room.id);
  if (rng() >= (roads.length > 1 ? 0.85 : roads.length ? 0.34 : room.village ? 0.42 : 0.055))
    return;
  const rows = room.layout.length,
    cols = room.layout[0].length;
  const lanes = new Set(roads.flatMap((r) => [...townRoadCells(r, { rows, cols })]));
  let spot: Vector2Like | undefined;
  for (let i = 0; i < 120; i++) {
    const x = 2 + Math.floor(rng() * (cols - 4)),
      y = 2 + Math.floor(rng() * (rows - 4));
    if (![y - 1, y, y + 1].every((j) => room.layout[j]?.slice(x - 1, x + 2) === '...')) continue;
    if (
      lanes.size &&
      (lanes.has(vectorKey({ x, y })) ||
        ![
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].some(([dx, dy]) => lanes.has(vectorKey({ x: x + dx, y: y + dy }))))
    )
      continue;
    if (
      room.portals.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 3) ||
      room.vegetation?.some((p) => p.x === x && p.y === y)
    )
      continue;
    spot = { x, y };
    break;
  }
  if (!spot) return;
  const towns: Destination[] = [];
  const regions = new Set<string>();
  function visit(x: number, y: number) {
    const rx = Math.floor(x / SIZE),
      ry = Math.floor(y / SIZE),
      key = rx + ',' + ry;
    if (regions.has(key)) return;
    regions.add(key);
    const town = resolver.resolveRegionTown(rx, ry, 0);
    if (!town?.townBiomeId || isRuinedTownPlacement(town, world.terrainVersion ?? 0)) return;
    const roomId = getHumanTownEntranceRoomId(town);
    if (roomId !== room.id)
      towns.push({ roomId, label: plannedTownName(town.townBiomeId, town.seed) });
  }
  visit(origin.x, origin.y);
  for (const road of roads)
    for (const gate of road.gateRoomIds ?? []) {
      const p = parseCoordinateRoomId(gate);
      if (p) visit(p.x, p.y);
    }
  // Look across the nearest regional borders without generating any rooms.
  const rx = origin.x - Math.floor(origin.x / SIZE) * SIZE,
    ry = origin.y - Math.floor(origin.y / SIZE) * SIZE;
  if (towns.length < 2) visit(origin.x + (rx < SIZE / 2 ? -SIZE : SIZE), origin.y);
  if (towns.length < 2) visit(origin.x, origin.y + (ry < SIZE / 2 ? -SIZE : SIZE));
  if (!towns.length) return;
  return { ...spot, towns, lit: !!roads.length || rng() < 0.35 };
}

export function bearing(from: string, to: string) {
  const a = parseCoordinateRoomId(from),
    b = parseCoordinateRoomId(to);
  if (!a || !b || a.z !== b.z || from === to) return;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const arrow = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][
    (Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8
  ];
  return { arrow, distance: Math.abs(dx) + Math.abs(dy) };
}

// Consult only already available rooms when the player reads a sign.
export function readSign(room: RoomSnapshot, peek: (id: string) => RoomSnapshot | undefined) {
  const from = parseCoordinateRoomId(room.id);
  if (!from || !room.signpost) return [];
  const destinations = [...room.signpost.towns];
  for (let r = 1; r <= 8; r++)
    for (let x = -r; x <= r; x++) {
      const y = r - Math.abs(x);
      for (const off of y ? [y, -y] : [0]) {
        const id = [from.x + x, from.y + off, from.z].join(',');
        const nearby = peek(id);
        if (!nearby || nearby.town) continue;
        const label =
          nearby.village?.name ??
          nearby.michelinRestaurant?.restaurantName ??
          nearby.allNiteDiner?.dinerName ??
          nearby.roadsideMonument?.monumentName ??
          (nearby.snakeCanes
            ? "Snake Cane's"
            : nearby.snakeMcDonalds
              ? "Snake McDonald's"
              : nearby.ramenStand
                ? 'Ramen stand'
                : nearby.garage
                  ? 'Garage'
                  : nearby.bank
                    ? 'Bank'
                    : undefined);
        if (label) destinations.push({ roomId: id, label });
      }
    }
  return destinations
    .flatMap((d) => {
      const route = bearing(room.id, d.roomId);
      return route ? [{ ...d, ...route }] : [];
    })
    .sort(
      (a, b) =>
        Number(b.roomId === room.signpost?.towns[0].roomId) -
          Number(a.roomId === room.signpost?.towns[0].roomId) || a.distance - b.distance,
    )
    .slice(0, 4);
}
