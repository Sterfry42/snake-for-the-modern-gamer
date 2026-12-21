import type { GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import { vectorKey } from '../core/math.js';
import type { DrivingCarState, ParkedCar } from '../vehicles/car.js';

export const TOWN_ROAD_WIDTH = 5;
export {
  BICYCLE_ROAD_TRAFFIC_SPEED,
  getTownRoadTraffic,
  TOWN_ROAD_TRAFFIC_SPEED,
} from './roadTrafficSchedule.js';

export interface RoadPoliceStop {
  roomId: string;
  routeTimeMs?: number;
  patrolRoomId?: string;
  fleetDepotRoomId?: string;
  navigationRouteId?: string;
  destinationTownId?: string;
  returnPosition: Vector2Like;
}

export interface SimulatedRoadCar extends DrivingCarState {
  patrolRoomId: string;
  fleetDepotRoomId?: string;
  navigationRouteId?: string;
  junctionRoomId?: string;
  roadblock?: {
    roomId: string;
    position: Vector2Like;
    angle: number;
    playerId: string;
    expiresAt: number;
  };
  search?: {
    roomId: string;
    position: Vector2Like;
    playerId?: string;
    seenAt: number;
    expiresAt: number;
  };
}

export interface FleetReplacement {
  slotId: string;
  routeId: string;
  depotRoomId: string;
  townId?: string;
  generation: number;
  readyAt: number;
}

export interface RoadTrafficSaveData {
  retiredIds: string[];
  delaysMs?: Record<string, number>;
  policeStops?: Record<string, RoadPoliceStop>;
  active?: SimulatedRoadCar[];
  replacements?: FleetReplacement[];
  parked: Array<{ roomId: string; car: ParkedCar }>;
}

/** Coordinates are tile-space centers, with shared room borders at 0 or grid size. */
export interface TownRoadSegment {
  id: string;
  townIds: readonly [string, string];
  gateRoomIds?: readonly [string, string];
  approachRoomIds?: readonly [string, string];
  points: readonly Vector2Like[];
  previousRoomId?: string;
  nextRoomId?: string;
  offset: number;
  totalLength: number;
}

export function roomRoads(room: {
  townRoad?: TownRoadSegment;
  townRoads?: readonly TownRoadSegment[];
}): readonly TownRoadSegment[] {
  return room.townRoads ?? (room.townRoad ? [room.townRoad] : []);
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
  road: Pick<TownRoadSegment, 'points'>,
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

export function sampleRoad(points: readonly Vector2Like[], distance: number) {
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
