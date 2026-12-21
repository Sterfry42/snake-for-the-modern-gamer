import type { GridConfig } from '../config/gameConfig.js';
import { clamp, smoothstep, type Vector2Like } from '../core/math.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import { racetrackAddress } from '../world/subworldAddress.js';
import { physicalRoomNeighbor } from '../world/roomTileMovement.js';
import type { VehicleTraction } from './vehicleTerrain.js';
import { vehicleDimensions, vehicleHeight, vehicleWidth, type VehicleKind } from './car.js';

export interface CarPhysicsState {
  roomId: string;
  x: number;
  y: number;
  angle: number;
  kind?: VehicleKind;
}

export type CarBoundarySide = 'west' | 'east' | 'north' | 'south';

export interface CarRoomResolution<T extends CarPhysicsState> {
  car: T;
  transitioned: boolean;
  boundarySides: CarBoundarySide[];
  occupiedCellsBefore: Vector2Like[];
  occupiedCellsAfter: Vector2Like[];
}

export interface CarControlInput {
  throttle: number;
  brake?: boolean;
  steering: number;
}

export interface CarControlState extends CarControlInput {
  steeringVelocity: number;
}

export interface ArcadeCarMotionResult<T extends CarPhysicsState & { speed: number }> {
  car: T;
  controls: CarControlState;
}

export const CAR_MAX_FORWARD_SPEED = 10.5;
export const CAR_MAX_REVERSE_SPEED = 3.6;
export const CAR_WALL_DAMAGE_SPEED = CAR_MAX_FORWARD_SPEED * 0.23;
export const BICYCLE_MAX_FORWARD_SPEED = 6.5;
export const BICYCLE_MAX_REVERSE_SPEED = 2.0;
export const BICYCLE_WALL_DAMAGE_SPEED = BICYCLE_MAX_FORWARD_SPEED * 0.23;

export function vehicleMaxForwardSpeed(kind?: VehicleKind): number {
  return kind === 'bicycle' ? BICYCLE_MAX_FORWARD_SPEED : CAR_MAX_FORWARD_SPEED;
}

export function vehicleMaxReverseSpeed(kind?: VehicleKind): number {
  return kind === 'bicycle' ? BICYCLE_MAX_REVERSE_SPEED : CAR_MAX_REVERSE_SPEED;
}

export function vehicleWallDamageSpeed(kind?: VehicleKind): number {
  return kind === 'bicycle' ? BICYCLE_WALL_DAMAGE_SPEED : CAR_WALL_DAMAGE_SPEED;
}
export const CAR_WALL_DAMAGE_COOLDOWN_MS = 650;
const CAR_EDGE_EPSILON = 0.001;
const CAR_INTERSECTION_EPSILON = 0.000001;

/** Check the hull between poses instead of jumping across a whole long frame. */
export function advanceCarPhysics(deltaMs: number, step: (elapsedMs: number) => boolean): void {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
  const elapsed = Math.min(deltaMs, 250);
  const steps = Math.ceil(elapsed / 8);
  for (let index = 0; index < steps; index++) {
    if (!step(elapsed / steps)) break;
  }
}

export function carForwardVector(angle: number): Vector2Like {
  return { x: Math.sin(angle), y: -Math.cos(angle) };
}

export function carRightVector(angle: number): Vector2Like {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** Distance from a tile center to the rotated vehicle hull, for interaction prompts and authority. */
export function distanceToCarHull(
  point: Vector2Like,
  car: Pick<CarPhysicsState, 'x' | 'y' | 'angle' | 'kind'>,
): number {
  const width = vehicleWidth(car.kind);
  const height = vehicleHeight(car.kind);
  const dx = point.x + 0.5 - (car.x + width / 2);
  const dy = point.y + 0.5 - (car.y + height / 2);
  const forward = carForwardVector(car.angle);
  const right = carRightVector(car.angle);
  return Math.hypot(
    Math.max(0, Math.abs(dx * right.x + dy * right.y) - width / 2),
    Math.max(0, Math.abs(dx * forward.x + dy * forward.y) - height / 2),
  );
}

export function resolveCarRoomPosition<T extends CarPhysicsState>(
  current: T,
  next: T,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
): CarRoomResolution<T> {
  const track = racetrackAddress(current.roomId);
  const parsed = parseCoordinateRoomId(current.roomId) ?? track?.local;
  const occupiedCellsBefore = getCarCollisionCells(next);
  if (!parsed) {
    return {
      car: next,
      transitioned: false,
      boundarySides: [],
      occupiedCellsBefore,
      occupiedCellsAfter: occupiedCellsBefore,
    };
  }
  let roomX = parsed.x;
  let roomY = parsed.y;
  let x = next.x;
  let y = next.y;
  const centerX = next.x + vehicleWidth(next.kind) / 2;
  const centerY = next.y + vehicleHeight(next.kind) / 2;
  const boundarySides: CarBoundarySide[] = [];
  if (centerX < 0) {
    roomX -= 1;
    boundarySides.push('west');
  } else if (centerX >= grid.cols) {
    roomX += 1;
    boundarySides.push('east');
  }
  if (centerY < 0) {
    roomY -= 1;
    boundarySides.push('north');
  } else if (centerY >= grid.rows) {
    roomY += 1;
    boundarySides.push('south');
  }
  if (boundarySides.includes('west')) {
    x += grid.cols;
  } else if (boundarySides.includes('east')) {
    x -= grid.cols;
  }
  if (boundarySides.includes('north')) {
    y += grid.rows;
  } else if (boundarySides.includes('south')) {
    y -= grid.rows;
  }
  const roomId = physicalRoomNeighbor(current.roomId, roomX - parsed.x, roomY - parsed.y);
  if (!roomId)
    return {
      car: next,
      transitioned: false,
      boundarySides,
      occupiedCellsBefore,
      occupiedCellsAfter: occupiedCellsBefore,
    };
  const pose = { ...next, roomId, x, y };
  return {
    car: pose,
    transitioned: roomId !== current.roomId,
    boundarySides,
    occupiedCellsBefore,
    occupiedCellsAfter: getCarCollisionCells(pose),
  };
}

/** Assign each tile of a seam-straddling hull to its physical room. */
export function getCarCollisionRooms(
  car: CarPhysicsState,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
  cells = getCarCollisionCells(car),
): ReadonlyMap<string, Vector2Like[]> {
  const rooms = new Map<string, Vector2Like[]>();
  const crossesBoundary = cells.some(
    (cell) => cell.x < 0 || cell.y < 0 || cell.x >= grid.cols || cell.y >= grid.rows,
  );
  const track = crossesBoundary ? racetrackAddress(car.roomId) : undefined;
  const coordinate = crossesBoundary ? (parseCoordinateRoomId(car.roomId) ?? track?.local) : null;
  if (!coordinate) {
    rooms.set(car.roomId, cells);
    return rooms;
  }
  const neighbors = new Map<string, string | undefined>();
  for (const cell of cells) {
    const dx = Math.floor(cell.x / grid.cols);
    const dy = Math.floor(cell.y / grid.rows);
    const key = `${dx},${dy}`;
    if (!neighbors.has(key)) neighbors.set(key, physicalRoomNeighbor(car.roomId, dx, dy));
    const destination = neighbors.get(key);
    const roomId = destination ?? car.roomId;
    // An unconnected boundary remains outside the room and therefore solid.
    const local = destination ? { x: cell.x - dx * grid.cols, y: cell.y - dy * grid.rows } : cell;
    const existing = rooms.get(roomId);
    if (existing) existing.push(local);
    else rooms.set(roomId, [local]);
  }
  return rooms;
}

export function getCarCollisionCells(
  car: Pick<CarPhysicsState, 'x' | 'y' | 'angle' | 'kind'>,
): Vector2Like[] {
  const { width, height } = vehicleDimensions(car.kind);
  const center = {
    x: car.x + width / 2,
    y: car.y + height / 2,
  };
  const forward = carForwardVector(car.angle);
  const right = carRightVector(car.angle);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const halfX = halfWidth * Math.abs(right.x) + halfHeight * Math.abs(forward.x);
  const halfY = halfWidth * Math.abs(right.y) + halfHeight * Math.abs(forward.y);
  const minX = Math.floor(center.x - halfX);
  const maxX = Math.floor(center.x + halfX);
  const minY = Math.floor(center.y - halfY);
  const maxY = Math.floor(center.y + halfY);
  const cells: Vector2Like[] = [];
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (carIntersectsTile(center, right, forward, halfWidth, halfHeight, { x, y })) {
        cells.push({ x, y });
      }
    }
  }
  return cells;
}

export function getCarBounds(car: Pick<CarPhysicsState, 'x' | 'y' | 'angle' | 'kind'>): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const { width, height } = vehicleDimensions(car.kind);
  const center = {
    x: car.x + width / 2,
    y: car.y + height / 2,
  };
  const forward = carForwardVector(car.angle);
  const right = carRightVector(car.angle);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const halfX = halfWidth * Math.abs(right.x) + halfHeight * Math.abs(forward.x);
  const halfY = halfWidth * Math.abs(right.y) + halfHeight * Math.abs(forward.y);
  return {
    minX: center.x - halfX,
    maxX: center.x + halfX,
    minY: center.y - halfY,
    maxY: center.y + halfY,
  };
}

export function updateArcadeCarMotion<T extends CarPhysicsState & { speed: number }>(
  car: T,
  controls: CarControlState,
  input: CarControlInput,
  dt: number,
  traction: VehicleTraction = { speed: 1, grip: 1 },
): ArcadeCarMotionResult<T> {
  const targetThrottle = clamp(input.throttle, -1, 1);
  const targetSteering = clamp(input.steering, -1, 1);
  const nextThrottle = approach(controls.throttle, targetThrottle, 8.5 * dt);
  const nextSteering = approach(controls.steering, targetSteering, 6.8 * dt);
  const acceleration =
    nextThrottle > 0.03 ? 11.5 * nextThrottle : nextThrottle < -0.03 ? 8.5 * nextThrottle : 0;
  const drag = Math.abs(nextThrottle) < 0.03 ? 7.2 : 2.4;
  let speed = car.speed + acceleration * traction.grip * dt;
  if (Math.abs(nextThrottle) < 0.03) {
    speed = approach(speed, 0, drag * traction.grip * dt);
  }
  if (input.brake) speed = approach(car.speed, 0, 13 * traction.grip * dt);
  const maxForward = vehicleMaxForwardSpeed(car.kind);
  const speedLimit = clamp(
    speed,
    -vehicleMaxReverseSpeed(car.kind) * traction.speed,
    maxForward * traction.speed,
  );
  speed = approach(speed, speedLimit, 12 * dt);
  const speedRatio = Math.min(1, Math.abs(speed) / maxForward);
  const lowSpeedAuthority = smoothstep(0.08, 0.32, speedRatio);
  const highSpeedEase = 1 - Math.max(0, speedRatio - 0.72) * 0.42;
  // A bicycle is lighter and turns sharper than a car, though it caps out sooner.
  const turnRate =
    2.25 * (car.kind === 'bicycle' ? 1.3 : 1) * lowSpeedAuthority * highSpeedEase * traction.grip;
  const reverseFactor = speed >= 0 ? 1 : -1;
  const angle = car.angle + nextSteering * turnRate * dt * reverseFactor;
  return {
    car: { ...car, speed, angle },
    controls: {
      throttle: nextThrottle,
      steering: nextSteering,
      steeringVelocity: nextSteering,
    },
  };
}

export function shouldDamageCarWallImpact(
  impactSpeed: number,
  nowMs: number,
  lastWallImpactAtMs: number,
  kind?: VehicleKind,
): boolean {
  return (
    impactSpeed >= vehicleWallDamageSpeed(kind) &&
    nowMs - lastWallImpactAtMs > CAR_WALL_DAMAGE_COOLDOWN_MS
  );
}

export function getInvalidCarCollisionCells(
  car: Pick<CarPhysicsState, 'x' | 'y' | 'angle' | 'kind'>,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
): Vector2Like[] {
  return getCarCollisionCells(car).filter(
    (cell) => cell.x < 0 || cell.x >= grid.cols || cell.y < 0 || cell.y >= grid.rows,
  );
}

export function isCarPoseInsideGrid(
  car: Pick<CarPhysicsState, 'x' | 'y' | 'angle' | 'kind'>,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
): boolean {
  return getInvalidCarCollisionCells(car, grid).length === 0;
}

export function findNearestValidCarPose<T extends CarPhysicsState>(
  car: T,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
  isBlockingCell: (cell: Vector2Like) => boolean,
  options: { maxRadius?: number; step?: number } = {},
): T | null {
  const step = options.step ?? 0.25;
  const maxRadius = options.maxRadius ?? 2;
  const contained = containCarPoseInRoom(car, grid);
  if (isValidCarPose(contained, grid, isBlockingCell)) {
    return contained;
  }
  let best: T | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let radius = step; radius <= maxRadius + CAR_INTERSECTION_EPSILON; radius += step) {
    for (let dx = -radius; dx <= radius + CAR_INTERSECTION_EPSILON; dx += step) {
      for (let dy = -radius; dy <= radius + CAR_INTERSECTION_EPSILON; dy += step) {
        if (
          Math.abs(dx) < radius - CAR_INTERSECTION_EPSILON &&
          Math.abs(dy) < radius - CAR_INTERSECTION_EPSILON
        ) {
          continue;
        }
        const candidate = containCarPoseInRoom({ ...car, x: car.x + dx, y: car.y + dy }, grid);
        if (!isValidCarPose(candidate, grid, isBlockingCell)) {
          continue;
        }
        const distance = Math.hypot(candidate.x - car.x, candidate.y - car.y);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = candidate;
        }
      }
    }
    if (best) {
      return best;
    }
  }
  return null;
}

function containCarPoseInRoom<T extends CarPhysicsState>(
  car: T,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
): T {
  let x = car.x;
  let y = car.y;
  let bounds = getCarBounds({ ...car, x, y });
  if (bounds.minX < CAR_EDGE_EPSILON) {
    x += CAR_EDGE_EPSILON - bounds.minX;
  } else if (bounds.maxX > grid.cols - CAR_EDGE_EPSILON) {
    x -= bounds.maxX - (grid.cols - CAR_EDGE_EPSILON);
  }
  bounds = getCarBounds({ ...car, x, y });
  if (bounds.minY < CAR_EDGE_EPSILON) {
    y += CAR_EDGE_EPSILON - bounds.minY;
  } else if (bounds.maxY > grid.rows - CAR_EDGE_EPSILON) {
    y -= bounds.maxY - (grid.rows - CAR_EDGE_EPSILON);
  }
  return { ...car, x, y };
}

function isValidCarPose(
  car: CarPhysicsState,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
  isBlockingCell: (cell: Vector2Like) => boolean,
): boolean {
  if (!isCarPoseInsideGrid(car, grid)) {
    return false;
  }
  return !getCarCollisionCells(car).some(isBlockingCell);
}

function carIntersectsTile(
  center: Vector2Like,
  right: Vector2Like,
  forward: Vector2Like,
  halfWidth: number,
  halfHeight: number,
  tile: Vector2Like,
): boolean {
  const tileCenter = { x: tile.x + 0.5, y: tile.y + 0.5 };
  const delta = { x: tileCenter.x - center.x, y: tileCenter.y - center.y };
  const tileHalf = 0.5;
  const carX = Math.abs(dot(delta, right));
  const carY = Math.abs(dot(delta, forward));
  const tileProjectedOnRight = tileHalf * Math.abs(right.x) + tileHalf * Math.abs(right.y);
  const tileProjectedOnForward = tileHalf * Math.abs(forward.x) + tileHalf * Math.abs(forward.y);
  if (carX >= halfWidth + tileProjectedOnRight - CAR_INTERSECTION_EPSILON) return false;
  if (carY >= halfHeight + tileProjectedOnForward - CAR_INTERSECTION_EPSILON) return false;
  const worldXProjection = halfWidth * Math.abs(right.x) + halfHeight * Math.abs(forward.x);
  const worldYProjection = halfWidth * Math.abs(right.y) + halfHeight * Math.abs(forward.y);
  if (Math.abs(delta.x) >= tileHalf + worldXProjection - CAR_INTERSECTION_EPSILON) return false;
  if (Math.abs(delta.y) >= tileHalf + worldYProjection - CAR_INTERSECTION_EPSILON) return false;
  return true;
}

function dot(a: Vector2Like, b: Vector2Like): number {
  return a.x * b.x + a.y * b.y;
}

function approach(value: number, target: number, amount: number): number {
  if (value < target) return Math.min(target, value + amount);
  if (value > target) return Math.max(target, value - amount);
  return target;
}
