import { findActorGridPath } from '../actors/actorNavigation.js';
import type { GridConfig } from '../config/gameConfig.js';
import { clamp, type Vector2Like } from '../core/math.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import type { TransitionContract } from '../world/generation/transitionContracts.js';
import type { RoomSnapshot } from '../world/types.js';
import { roadPathLength, roomRoads, sampleRoad, type TownRoadSegment } from '../world/townRoads.js';
import { vehicleHeight, vehicleWidth, type DrivingCarState } from './car.js';
import {
  getCarCollisionCells,
  vehicleMaxForwardSpeed,
  type CarControlInput,
} from './carPhysics.js';
import { isVehicleTerrainBlocked, VehicleSimulation } from './vehicleSimulation.js';

export function steerVehicleTo(
  car: DrivingCarState,
  target: Vector2Like,
  speed: number,
): CarControlInput {
  const center = VehicleSimulation.center(car);
  const dx = target.x - center.x;
  const dy = target.y - center.y;
  const difference = Math.atan2(dx, -dy) - car.angle;
  const angle = Math.atan2(Math.sin(difference), Math.cos(difference));
  const reversing = Math.abs(angle) > 2.2 && Math.abs(car.speed) < 2.3;
  const rotation = reversing ? Math.atan2(-Math.sin(angle), -Math.cos(angle)) : angle;
  const desired =
    (reversing ? -1 : 1) *
    Math.min(speed, Math.hypot(dx, dy) * 1.25) *
    (1 - Math.abs(rotation) / Math.PI);
  const error = desired - car.speed;
  return {
    throttle:
      Math.abs(car.speed) > vehicleMaxForwardSpeed(car.kind) ? 0 : clamp(error * 0.75, -1, 1),
    steering: clamp(rotation * (reversing ? -1 : 1) * 2, -1, 1),
  };
}

export function roadDrivingTarget(
  car: DrivingCarState,
  road: TownRoadSegment,
  headingTo: string | undefined,
): { position: Vector2Like; destination: string } {
  const center = VehicleSimulation.center(car);
  const length = roadPathLength(road.points);
  let closest = Infinity;
  let progress = 0;
  let offset = 0;
  for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1];
    const b = road.points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const size = Math.hypot(dx, dy);
    if (size === 0) continue;
    const fraction = clamp(((center.x - a.x) * dx + (center.y - a.y) * dy) / (size * size), 0, 1);
    const distance = Math.hypot(center.x - a.x - dx * fraction, center.y - a.y - dy * fraction);
    if (distance < closest) {
      closest = distance;
      progress = offset + size * fraction;
    }
    offset += size;
  }
  let direction = headingTo === road.townIds[0] ? -1 : 1;
  const gate =
    direction === 1
      ? !road.nextRoomId && road.offset + length >= road.totalLength
      : !road.previousRoomId && road.offset === 0;
  if (gate && (direction === 1 ? length - progress : progress) < 4) direction *= -1;
  const targetDistance = progress + direction * 4;
  const sample = sampleRoad(road.points, clamp(targetDistance, 0, length));
  if (!sample) return { position: center, destination: road.townIds[direction === 1 ? 1 : 0] };
  const overflow = targetDistance - clamp(targetDistance, 0, length);
  const lane = (car.kind === 'bicycle' ? 0.9 : 1.3) * direction;
  return {
    position: {
      x: sample.x + overflow * sample.dx - lane * sample.dy,
      y: sample.y + overflow * sample.dy + lane * sample.dx,
    },
    destination: road.townIds[direction === 1 ? 1 : 0],
  };
}

export function localVehicleWaypoint(
  car: DrivingCarState,
  target: Vector2Like,
  blocked: (cell: Vector2Like) => boolean,
  grid: GridConfig,
): Vector2Like | undefined {
  const center = VehicleSimulation.center(car);
  const tile = (position: Vector2Like) => ({
    x: clamp(Math.floor(position.x), 1, grid.cols - 2),
    y: clamp(Math.floor(position.y), 1, grid.rows - 2),
  });
  const start = tile(center);
  const goal = tile(target);
  const canStandAt = (position: Vector2Like) => {
    for (let y = -1; y <= 1; y++) {
      for (let x = -1; x <= 1; x++) {
        if (blocked({ x: position.x + x, y: position.y + y })) return false;
      }
    }
    return true;
  };
  const direct = (from: Vector2Like, to: Vector2Like) => {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y));
    for (let i = 1; i <= steps; i++) {
      const point = {
        x: Math.round(from.x + ((to.x - from.x) * i) / steps),
        y: Math.round(from.y + ((to.y - from.y) * i) / steps),
      };
      if (!canStandAt(point)) return false;
    }
    return true;
  };
  if (direct(start, goal)) return target;
  const goals: Vector2Like[] = [];
  for (let y = -2; y <= 2; y++) {
    for (let x = -2; x <= 2; x++) {
      const candidate = { x: goal.x + x, y: goal.y + y };
      if (canStandAt(candidate)) goals.push(candidate);
    }
  }
  if (!goals.length) return undefined;
  const path = findActorGridPath({ start, goals, canStandAt, maxNodes: 550 });
  const waypoint =
    path?.path
      .slice(1, 6)
      .reverse()
      .find((point) => direct(start, point)) ?? path?.path[1];
  return waypoint ? { x: waypoint.x + 0.5, y: waypoint.y + 0.5 } : undefined;
}

export function vehicleRoomDistance(a: string, b: string): number {
  if (a === b) return 0;
  const from = parseCoordinateRoomId(a);
  const to = parseCoordinateRoomId(b);
  return from && to && from.z === to.z
    ? Math.abs(from.x - to.x) + Math.abs(from.y - to.y)
    : Infinity;
}

export function vehicleExitToward(
  room: RoomSnapshot,
  destination: string,
  { cols, rows }: GridConfig,
  getTransitions: (roomId: string) => readonly TransitionContract[],
): Vector2Like | undefined {
  const start = parseCoordinateRoomId(room.id);
  if (!start || !Number.isFinite(vehicleRoomDistance(room.id, destination))) return undefined;
  const step = (id: string) => {
    const coordinate = parseCoordinateRoomId(id);
    if (!coordinate) return [];
    return getTransitions(id).flatMap((edge) => {
      if (!edge.passable || edge.openingWidth < 4) return [];
      const horizontal = edge.side === 'east' || edge.side === 'west';
      const direction = edge.side === 'east' || edge.side === 'south' ? 1 : -1;
      const offset = edge.openingCenter + 0.5;
      return [
        {
          roomId: `${coordinate.x + (horizontal ? direction : 0)},${coordinate.y + (horizontal ? 0 : direction)},${coordinate.z}`,
          position: horizontal
            ? { x: direction > 0 ? cols + 2 : -2, y: offset }
            : { x: offset, y: direction > 0 ? rows + 2 : -2 },
        },
      ];
    });
  };
  // Search contracts without generating rooms. Actual edge cells still decide whether a hull fits.
  const roadExit = roomRoads(room).flatMap((road) => {
    const point =
      road.previousRoomId === destination
        ? road.points[0]
        : road.nextRoomId === destination
          ? road.points[road.points.length - 1]
          : undefined;
    if (!point) return [];
    return [
      {
        x: point.x === 0 ? -2 : point.x === cols ? cols + 2 : point.x,
        y: point.y === 0 ? -2 : point.y === rows ? rows + 2 : point.y,
      },
    ];
  })[0];
  if (roadExit) return roadExit;
  const starts = step(room.id).filter(({ position }) => {
    const edge = {
      x: Math.max(0, Math.min(cols - 1, Math.floor(position.x))),
      y: Math.max(0, Math.min(rows - 1, Math.floor(position.y))),
    };
    return !isVehicleTerrainBlocked(room, edge) && room.layout[edge.y]?.[edge.x] !== '~';
  });
  const visited = new Set([room.id, ...starts.map((next) => next.roomId)]);
  const queue = starts.map((edge) => ({ roomId: edge.roomId, first: edge.position }));
  const closest = [...queue].sort(
    (a, b) =>
      vehicleRoomDistance(a.roomId, destination) - vehicleRoomDistance(b.roomId, destination),
  )[0];
  for (let i = 0; i < queue.length && i < 40; i++) {
    const node = queue[i];
    if (node.roomId === destination) return node.first;
    for (const next of step(node.roomId)) {
      if (visited.has(next.roomId)) continue;
      visited.add(next.roomId);
      queue.push({ roomId: next.roomId, first: node.first });
    }
  }
  return closest?.first;
}

/** Choose a real road surface ahead of a sighted suspect, never an invisible barrier. */
export function findPoliceRoadblock(
  room: RoomSnapshot,
  suspect: Vector2Like,
  direction: Vector2Like,
  cruiser: DrivingCarState,
  grid: GridConfig,
  blocked: (cell: Vector2Like) => boolean,
): { position: Vector2Like; angle: number } | undefined {
  const center = VehicleSimulation.center(cruiser);
  const candidates: { position: Vector2Like; angle: number; score: number }[] = [];
  for (const road of roomRoads(room)) {
    const length = roadPathLength(road.points);
    for (let distance = 3; distance < length - 3; distance += 2) {
      const sample = sampleRoad(road.points, distance);
      if (
        !sample ||
        sample.x < 3 ||
        sample.y < 3 ||
        sample.x > grid.cols - 3 ||
        sample.y > grid.rows - 3
      )
        continue;
      const dx = sample.x - suspect.x;
      const dy = sample.y - suspect.y;
      const range = Math.hypot(dx, dy);
      const ahead = dx * direction.x + dy * direction.y;
      if (range < 6 || range > 16 || ahead < 4) continue;
      const angle = Math.atan2(sample.dx, -sample.dy) + Math.PI / 2;
      const pose = {
        ...cruiser,
        x: sample.x - vehicleWidth(cruiser.kind) / 2,
        y: sample.y - vehicleHeight(cruiser.kind) / 2,
        angle,
      };
      if (getCarCollisionCells(pose).some(blocked)) continue;
      candidates.push({
        position: { x: sample.x, y: sample.y },
        angle,
        score: Math.hypot(sample.x - center.x, sample.y - center.y) + range * 0.35,
      });
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  return candidates[0];
}
