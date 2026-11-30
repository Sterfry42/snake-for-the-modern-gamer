import type { GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import { vectorKey } from '../core/math.js';
import { CAR_HEIGHT_TILES, CAR_MAX_HEARTS, CAR_WIDTH_TILES } from '../vehicles/car.js';
import type { ParkedCar } from '../vehicles/car.js';
import { hashString, positiveMod } from './generation/worldHash.js';

export const TOWN_ROAD_WIDTH = 5;
export const TOWN_ROAD_TRAFFIC_SPEED = 3.5;
export const POLICE_PURSUIT_SPEED = TOWN_ROAD_TRAFFIC_SPEED * 1.5;

export interface RoadPoliceStop {
  roomId: string;
  routeTimeMs: number;
  returnPosition: Vector2Like;
}

export interface RoadTrafficSaveData {
  retiredIds: string[];
  delaysMs?: Record<string, number>;
  policeStops?: Record<string, RoadPoliceStop>;
  parked: Array<{ roomId: string; car: ParkedCar }>;
}

/** Coordinates are tile-space centers, with shared room borders at 0 or grid size. */
export interface TownRoadSegment {
  id: string;
  townIds: readonly [string, string];
  gateRoomIds?: readonly [string, string];
  points: readonly Vector2Like[];
  offset: number;
  totalLength: number;
}

export function roadPathLength(points: readonly Vector2Like[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return length;
}

/** Each straight piece has a constant five-tile clearance, including corners. */
export function townRoadCells(
  road: TownRoadSegment,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
  width = TOWN_ROAD_WIDTH,
): ReadonlySet<string> {
  const cells = new Set<string>();
  const half = width / 2;
  for (let i = 1; i < road.points.length; i += 1) {
    const a = road.points[i - 1];
    const b = road.points[i];
    const left = Math.max(0, Math.ceil(Math.min(a.x, b.x) - half - 0.5));
    const right = Math.min(grid.cols - 1, Math.floor(Math.max(a.x, b.x) + half - 0.5));
    const top = Math.max(0, Math.ceil(Math.min(a.y, b.y) - half - 0.5));
    const bottom = Math.min(grid.rows - 1, Math.floor(Math.max(a.y, b.y) + half - 0.5));
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        if (
          x + 0.5 > Math.min(a.x, b.x) - half &&
          x + 0.5 < Math.max(a.x, b.x) + half &&
          y + 0.5 > Math.min(a.y, b.y) - half &&
          y + 0.5 < Math.max(a.y, b.y) + half
        ) {
          cells.add(vectorKey({ x, y }));
        }
      }
    }
  }
  return cells;
}

function sampleRoad(points: readonly Vector2Like[], distance: number) {
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length === 0) continue;
    if (distance <= length) {
      const t = Math.max(0, distance) / length;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        dx: (b.x - a.x) / length,
        dy: (b.y - a.y) / length,
      };
    }
    distance -= length;
  }
  return undefined;
}

/**
 * Scheduled poses of the shared road fleet. WorldService filters retired IDs;
 * taking or damaging a car transfers it to the ordinary vehicle lifecycle.
 */
export function getTownRoadTraffic(
  road: TownRoadSegment,
  timeMs: number,
  delayForCar: (carId: string) => number = () => 0,
): ParkedCar[] {
  const length = roadPathLength(road.points);
  const gateClearance = 4;
  const span = road.totalLength - gateClearance * 2;
  if (span <= 0 || length <= 0 || !Number.isFinite(timeMs)) return [];
  const cycle = span * 2;
  const phaseBucket = hashString(road.id) % 10000;
  const phaseFraction = phaseBucket / 10000;
  const phase = phaseFraction * cycle;
  const traffic: ParkedCar[] = [];
  // A municipal patrol shares the existing route clock, but keeps its own identity.
  // Short or legacy routes without actual gates cannot safely fit a third vehicle.
  const fleetSize = road.gateRoomIds && span >= 24 ? 3 : 2;
  for (let index = 0; index < fleetSize; index += 1) {
    const police = index === 2;
    const id = police ? `${road.id}:police:0` : `${road.id}:traffic:${index}`;
    const travel = ((timeMs - delayForCar(id)) / 1000) * TOWN_ROAD_TRAFFIC_SPEED;
    const progress = positiveMod(travel + phase + (police ? span / 2 : index * span), cycle);
    const forward = progress < span;
    const globalDistance = gateClearance + (forward ? progress : cycle - progress);
    const localDistance = globalDistance - road.offset;
    if (localDistance < 0 || localDistance >= length) continue;
    const point = sampleRoad(road.points, localDistance);
    if (!point) continue;
    const dx = forward ? point.dx : -point.dx;
    const dy = forward ? point.dy : -point.dy;
    const lane = 1.5;
    traffic.push({
      id,
      x: point.x - dy * lane - CAR_WIDTH_TILES / 2,
      y: point.y + dx * lane - CAR_HEIGHT_TILES / 2,
      angle: Math.atan2(dx, -dy),
      health: CAR_MAX_HEARTS,
      ...(police ? { kind: 'police' as const } : {}),
      roadTraffic: true,
      driverActorId: `actor:road-driver:${id}`,
      roadTrafficSpeed: TOWN_ROAD_TRAFFIC_SPEED,
      roadDestinationTownId: road.townIds[forward ? 1 : 0],
    });
  }
  return traffic;
}
