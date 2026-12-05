import type { Vector2Like } from '../core/math.js';
import { roadPathLength, roomRoads, type TownRoadSegment } from './townRoads.js';

interface RoadJunction {
  position: Vector2Like;
  routes: readonly [TownRoadSegment, TownRoadSegment];
  towns: readonly [string, string];
}

function crossing(
  a: Vector2Like,
  b: Vector2Like,
  c: Vector2Like,
  d: Vector2Like,
): Vector2Like | undefined {
  const left = Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x));
  const right = Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x));
  const top = Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y));
  const bottom = Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y));
  if (left > right || top > bottom) return undefined;
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
}

function nearestTown(road: TownRoadSegment, leg: number, point: Vector2Like): string {
  const offset =
    road.offset +
    roadPathLength(road.points.slice(0, leg)) +
    Math.hypot(point.x - road.points[leg - 1].x, point.y - road.points[leg - 1].y);
  return road.townIds[offset * 2 < road.totalLength ? 0 : 1];
}

export function getRoadJunctions(room: Parameters<typeof roomRoads>[0]): readonly RoadJunction[] {
  const roads = roomRoads(room);
  const junctions: RoadJunction[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < roads.length; i++) {
    const a = roads[i];
    for (const b of roads.slice(i + 1)) {
      for (let m = 1; m < a.points.length; m++) {
        for (let n = 1; n < b.points.length; n++) {
          const point = crossing(a.points[m - 1], a.points[m], b.points[n - 1], b.points[n]);
          if (!point) continue;
          const key = JSON.stringify([a.id, b.id, point]);
          if (seen.has(key)) continue;
          seen.add(key);
          junctions.push({
            position: point,
            routes: [a, b],
            towns: [nearestTown(a, m, point), nearestTown(b, n, point)],
          });
        }
      }
    }
  }
  return junctions;
}

export function collectRoadLinks(
  rooms: Iterable<Parameters<typeof roomRoads>[0]>,
): ReadonlyArray<readonly [string, string]> {
  const links = new Map<string, readonly [string, string]>();
  const add = (towns: readonly [string, string]) => {
    if (towns[0] !== towns[1]) links.set(JSON.stringify([...towns].sort()), towns);
  };
  for (const room of rooms) {
    for (const road of roomRoads(room)) add(road.townIds);
    for (const junction of getRoadJunctions(room)) add(junction.towns);
  }
  return [...links.values()];
}
