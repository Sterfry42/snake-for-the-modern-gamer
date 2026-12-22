import { describe, expect, it } from 'vitest';
import {
  BICYCLE_HEIGHT_TILES,
  BICYCLE_MAX_HEARTS,
  BICYCLE_WIDTH_TILES,
  CAR_HEIGHT_TILES,
  CAR_WIDTH_TILES,
  GARAGE_BICYCLE_PRICE_SCORE,
  GARAGE_CAR_PRICE_SCORE,
  createParkedCar,
  vehicleMaxHearts,
} from './car.js';
import {
  BICYCLE_MAX_FORWARD_SPEED,
  BICYCLE_WALL_DAMAGE_SPEED,
  CAR_MAX_FORWARD_SPEED,
  CAR_WALL_DAMAGE_SPEED,
  findNearestValidCarPose,
  carForwardVector,
  getInvalidCarCollisionCells,
  getCarCollisionCells,
  getCarCollisionRooms,
  resolveCarRoomPosition,
  shouldDamageCarWallImpact,
  updateArcadeCarMotion,
  advanceCarPhysics,
} from './carPhysics.js';

describe('car physics helpers', () => {
  const grid = { cols: 60, rows: 34 };

  it('checks intermediate poses during long frames and stops at the first collision', () => {
    let x = 0;
    let checks = 0;
    advanceCarPhysics(250, (elapsedMs) => {
      checks++;
      const nextX = x + (10.5 * elapsedMs) / 1000;
      if (nextX >= 1 && nextX < 2) return false;
      x = nextX;
      return true;
    });
    expect(checks).toBeGreaterThan(1);
    expect(x).toBeLessThan(1);
  });

  it('bounds catch-up and preserves elapsed time across collision substeps', () => {
    const steps: number[] = [];
    advanceCarPhysics(1000, (elapsedMs) => {
      steps.push(elapsedMs);
      return true;
    });
    expect(Math.max(...steps)).toBeLessThanOrEqual(8);
    expect(steps.reduce((sum, value) => sum + value, 0)).toBeCloseTo(250);
    advanceCarPhysics(Number.NaN, () => {
      throw new Error('Invalid frame must not advance');
    });
  });

  function expectCellsInsideGrid(cells: readonly { x: number; y: number }[]): void {
    for (const cell of cells) {
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.x).toBeLessThan(grid.cols);
      expect(cell.y).toBeGreaterThanOrEqual(0);
      expect(cell.y).toBeLessThan(grid.rows);
    }
  }

  it('checks the part of a rotated hull in the next room before the center crosses', () => {
    const current = { roomId: '0,0,0', x: 57.35, y: 10, angle: Math.PI / 2 };
    const next = { ...current, x: 57.55 };
    const resolved = resolveCarRoomPosition(current, next, grid);
    expect(resolved.transitioned).toBe(false);
    const hull = getCarCollisionRooms(resolved.car, grid);
    expect([...hull.keys()].sort()).toEqual(['0,0,0', '1,0,0']);
    for (const cells of hull.values()) expectCellsInsideGrid(cells);
    expect([...hull.values()].flat()).toHaveLength(getCarCollisionCells(next).length);
  });

  it.each([
    { x: 18, y: -1.6, angle: 0, roomId: '0,-1,0', sides: ['north'] },
    { x: 18, y: 32.6, angle: Math.PI, roomId: '0,1,0', sides: ['south'] },
    { x: 59.2, y: 12, angle: Math.PI / 2, roomId: '1,0,0', sides: ['east'] },
    { x: -1.1, y: 12, angle: -Math.PI / 2, roomId: '-1,0,0', sides: ['west'] },
    { x: 59.2, y: -1.7, angle: Math.PI / 4, roomId: '1,-1,0', sides: ['east', 'north'] },
  ])('preserves the world pose at the $roomId seam', ({ x, y, angle, roomId, sides }) => {
    const current = { roomId: '0,0,0', x: 18, y: 12, angle };
    const next = { ...current, x, y };
    const resolved = resolveCarRoomPosition(current, next, grid);
    const [rx, ry] = roomId.split(',').map(Number);
    expect(resolved.transitioned).toBe(true);
    expect(resolved.car.roomId).toBe(roomId);
    expect(resolved.boundarySides).toEqual(sides);
    expect(resolved.car.x + rx * grid.cols).toBeCloseTo(x);
    expect(resolved.car.y + ry * grid.rows).toBeCloseTo(y);
    const hull = getCarCollisionRooms(resolved.car, grid);
    expect([...hull.values()].flat()).toHaveLength(getCarCollisionCells(next).length);
    for (const cells of hull.values()) expectCellsInsideGrid(cells);
  });

  it('keeps the boundary cells valid when the hull is exactly on the seam', () => {
    const car = { roomId: '0,0,0', x: 19, y: 0, angle: 0 };
    const hull = getCarCollisionRooms(car, grid);
    expect([...hull.keys()]).toEqual([car.roomId]);
    expectCellsInsideGrid(hull.get(car.roomId)!);
  });

  it('keeps a traditional car footprint two wide and three tall when facing up', () => {
    expect(CAR_WIDTH_TILES).toBe(2);
    expect(CAR_HEIGHT_TILES).toBe(3);
    expect(carForwardVector(0)).toEqual({ x: 0, y: -1 });
    expect(getCarCollisionCells({ x: 10, y: 10, angle: 0 })).toEqual([
      { x: 10, y: 10 },
      { x: 11, y: 10 },
      { x: 10, y: 11 },
      { x: 11, y: 11 },
      { x: 10, y: 12 },
      { x: 11, y: 12 },
    ]);
  });

  it('keeps a bicycle footprint one wide and two tall, cheaper and slower than a car', () => {
    expect(BICYCLE_WIDTH_TILES).toBe(1);
    expect(BICYCLE_HEIGHT_TILES).toBe(2);
    expect(getCarCollisionCells({ x: 10, y: 10, angle: 0, kind: 'bicycle' })).toEqual([
      { x: 10, y: 10 },
      { x: 10, y: 11 },
    ]);
    expect(GARAGE_BICYCLE_PRICE_SCORE).toBeLessThan(GARAGE_CAR_PRICE_SCORE);
    expect(BICYCLE_MAX_FORWARD_SPEED).toBeLessThan(CAR_MAX_FORWARD_SPEED);
    expect(BICYCLE_WALL_DAMAGE_SPEED).toBeLessThan(CAR_WALL_DAMAGE_SPEED);
    expect(vehicleMaxHearts('bicycle')).toBe(BICYCLE_MAX_HEARTS);
    expect(createParkedCar('bike', { x: 1, y: 2 }, 0, 'bicycle')).toMatchObject({
      kind: 'bicycle',
      health: BICYCLE_MAX_HEARTS,
    });
    expect(shouldDamageCarWallImpact(BICYCLE_WALL_DAMAGE_SPEED + 0.1, 1000, 0, 'bicycle')).toBe(
      true,
    );
    expect(shouldDamageCarWallImpact(CAR_WALL_DAMAGE_SPEED - 0.1, 1000, 0, 'bicycle')).toBe(true);
  });

  it('caps bicycle speed below a car under full throttle', () => {
    const controls = { throttle: 0, steering: 0, steeringVelocity: 0 };
    let bicycle = { roomId: '0,0,0', x: 10, y: 10, angle: 0, speed: 0, kind: 'bicycle' as const };
    let car = { roomId: '0,0,0', x: 10, y: 10, angle: 0, speed: 0 };
    for (let i = 0; i < 120; i++) {
      bicycle = updateArcadeCarMotion(bicycle, controls, { throttle: 1, steering: 0 }, 0.1).car;
      car = updateArcadeCarMotion(car, controls, { throttle: 1, steering: 0 }, 0.1).car;
    }
    expect(bicycle.speed).toBeLessThanOrEqual(BICYCLE_MAX_FORWARD_SPEED + 0.001);
    expect(car.speed).toBeGreaterThan(bicycle.speed);
  });

  it('uses rotated rectangle cells so diagonal object collisions cover swept corners', () => {
    const cells = getCarCollisionCells({ x: 10, y: 10, angle: Math.PI / 4 });
    expect(cells).toContainEqual({ x: 10, y: 10 });
    expect(cells).toContainEqual({ x: 12, y: 11 });
    expect(cells).toContainEqual({ x: 9, y: 12 });
  });

  it('smooths keyboard steering toward the requested arcade input', () => {
    const initial = { roomId: '0,0,0', x: 10, y: 10, angle: 0, speed: 5 };
    const first = updateArcadeCarMotion(
      initial,
      { throttle: 0, steering: 0, steeringVelocity: 0 },
      { throttle: 1, steering: 1 },
      1 / 60,
    );
    expect(first.controls.steering).toBeGreaterThan(0);
    expect(first.controls.steering).toBeLessThan(1);
    expect(first.car.angle).toBeGreaterThan(0);
    const released = updateArcadeCarMotion(
      first.car,
      first.controls,
      { throttle: 0, steering: 0 },
      1 / 60,
    );
    expect(released.controls.steering).toBeLessThan(first.controls.steering);
  });

  it('uses wall damage cooldown without depending on entity run-over checks', () => {
    expect(shouldDamageCarWallImpact(CAR_WALL_DAMAGE_SPEED + 0.1, 1000, 0)).toBe(true);
    expect(shouldDamageCarWallImpact(CAR_WALL_DAMAGE_SPEED - 0.1, 2000, 0)).toBe(false);
    expect(shouldDamageCarWallImpact(CAR_WALL_DAMAGE_SPEED + 0.1, 1200, 1000)).toBe(false);
    expect(shouldDamageCarWallImpact(CAR_WALL_DAMAGE_SPEED + 0.1, 1700, 1000)).toBe(true);
  });

  it('repairs invalid parked poses to the nearest nonblocking footprint', () => {
    const blocked = new Set(['10,10', '11,10', '10,11', '11,11']);
    const repaired = findNearestValidCarPose(
      { roomId: '0,0,0', x: 10, y: 10, angle: 0 },
      grid,
      (cell) => blocked.has(`${cell.x},${cell.y}`),
      { maxRadius: 3, step: 0.5 },
    );
    expect(repaired).not.toBeNull();
    expect(repaired!.angle).toBe(0);
    expect(getInvalidCarCollisionCells(repaired!, grid)).toEqual([]);
    expect(getCarCollisionCells(repaired!).some((cell) => blocked.has(`${cell.x},${cell.y}`))).toBe(
      false,
    );
  });
});
