import { vectorKey, type Vector2Like } from '../core/math.js';
import type { SnakeGame } from '../game/snakeGame.js';
import { isBlockingTownTile } from '../world/town.js';
import type { RoomSnapshot } from '../world/types.js';
import { isChasmTile } from '../world/chasms.js';
import {
  CAR_COLLISION_DAMAGE_HEARTS,
  CAR_HEIGHT_TILES,
  CAR_WIDTH_TILES,
  type DrivingCarState,
} from './car.js';
import {
  advanceCarPhysics,
  CAR_WALL_DAMAGE_COOLDOWN_MS,
  carForwardVector,
  getCarCollisionRooms,
  resolveCarRoomPosition,
  shouldDamageCarWallImpact,
  updateArcadeCarMotion,
  type CarControlInput,
  type CarControlState,
} from './carPhysics.js';
import { getVehicleTraction } from './vehicleTerrain.js';

export interface VehicleMotionRuntime {
  controls: CarControlState;
  lastWallImpact: number;
  impacts: Map<string, number>;
}

export function createVehicleMotionRuntime(): VehicleMotionRuntime {
  return {
    controls: { throttle: 0, steering: 0, steeringVelocity: 0 },
    lastWallImpact: -Infinity,
    impacts: new Map(),
  };
}

export function isVehicleTerrainBlocked(room: RoomSnapshot, cell: Vector2Like): boolean {
  const tile = room.layout[cell.y]?.[cell.x];
  return (
    !tile ||
    tile === '#' ||
    tile === '%' ||
    tile === 'N' ||
    isBlockingTownTile(tile) ||
    isChasmTile(room, cell.x, cell.y)
  );
}

export class VehicleSimulation {
  constructor(private readonly game: SnakeGame) {}

  blocker(roomId: string, carId: string): (cell: Vector2Like) => boolean {
    const room = this.game.getRoom(roomId);
    const vehicles = this.game.getVehicleObstacleCells(roomId, carId);
    return (cell) => this.game.isVehicleCellBlocked(room, cell) || vehicles.has(vectorKey(cell));
  }

  contact(
    car: DrivingCarState,
    attempted: DrivingCarState,
    runtime: VehicleMotionRuntime,
    now: number,
  ): void {
    if (now - runtime.lastWallImpact <= CAR_WALL_DAMAGE_COOLDOWN_MS) return;
    const hull = getCarCollisionRooms(attempted, this.game.config.grid);
    const speed = Math.max(
      ...[...hull].map(([roomId, cells]) =>
        this.game.getVehicleContactImpactSpeed({ ...attempted, roomId }, cells),
      ),
    );
    if (!shouldDamageCarWallImpact(speed, now, runtime.lastWallImpact)) return;
    car.health -= CAR_COLLISION_DAMAGE_HEARTS;
    runtime.lastWallImpact = now;
    const damaged = new Set<string>();
    for (const [roomId, cells] of hull) {
      this.game.damageVehiclesAt(roomId, cells, CAR_COLLISION_DAMAGE_HEARTS, car.id, damaged);
    }
  }

  move(
    car: DrivingCarState,
    runtime: VehicleMotionRuntime,
    input: CarControlInput,
    elapsedMs: number,
    now: number,
    onMove?: (previousRoom: string, cells: readonly Vector2Like[], forward: Vector2Like) => void,
  ): void {
    const flying =
      car.kind === 'helicopter' && (car.driver?.kind === 'player' || car.policeAirborne);
    const blockers = new Map<string, ReturnType<VehicleSimulation['blocker']>>();
    const blocker = (roomId: string) => {
      const existing = blockers.get(roomId);
      if (existing) return existing;
      const created = this.blocker(roomId, car.id);
      blockers.set(roomId, created);
      return created;
    };
    const room = this.game.getRoom(car.roomId);
    const traction = flying
      ? { speed: 1.25, grip: 1 }
      : getVehicleTraction(room, this.game.config.grid, car, this.game.getAtmosphereForRoom(room));
    const lastImpactFootprint = new Map<string, string>();
    const hitsObstacle = ([roomId, cells]: [string, Vector2Like[]]) => cells.some(blocker(roomId));
    advanceCarPhysics(elapsedMs, (elapsed) => {
      const dt = elapsed / 1000;
      const motion = updateArcadeCarMotion(car, runtime.controls, input, dt, traction);
      runtime.controls = motion.controls;
      const forward = carForwardVector(motion.car.angle);
      const next = {
        ...motion.car,
        x: car.x + forward.x * motion.car.speed * dt,
        y: car.y + forward.y * motion.car.speed * dt,
      };
      const previousRoom = car.roomId;
      const resolved = resolveCarRoomPosition(car, next, this.game.config.grid);
      const attempted = resolved.car;
      const hull = getCarCollisionRooms(
        attempted,
        this.game.config.grid,
        resolved.occupiedCellsAfter,
      );
      if (!flying && [...hull].some(hitsObstacle)) {
        this.contact(car, attempted, runtime, now);
        const slides = [
          { ...car, x: next.x, angle: next.angle, speed: next.speed * 0.42 },
          { ...car, y: next.y, angle: next.angle, speed: next.speed * 0.42 },
        ];
        const slide = slides.find((pose) => {
          const slideRoom = resolveCarRoomPosition(car, pose, this.game.config.grid);
          return (
            !slideRoom.transitioned &&
            ![...getCarCollisionRooms(pose, this.game.config.grid)].some(hitsObstacle)
          );
        });
        if (slide) Object.assign(car, slide);
        else car.speed = 0;
      } else {
        // A collision can damage a car during a nested contact. Preserve its current condition.
        Object.assign(car, attempted, { health: car.health });
        onMove?.(previousRoom, hull.get(car.roomId) ?? [], forward);
        if (!flying && Math.abs(car.speed) >= 2.2) {
          for (const [roomId, cells] of hull) {
            const footprint = cells.map(vectorKey).join(';');
            if (lastImpactFootprint.get(roomId) === footprint) continue;
            lastImpactFootprint.set(roomId, footprint);
            this.game.damageCarImpactAt(roomId, cells, {
              nowMs: now,
              cooldowns: runtime.impacts,
              driverPlayerId: car.driver?.kind === 'player' ? car.driver.id : null,
            });
          }
        }
        if (
          !flying &&
          [...hull].every(([roomId, cells]) => {
            const layout = this.game.getRoom(roomId).layout;
            return cells.every((cell) => layout[cell.y]?.[cell.x] === '~');
          })
        )
          car.health = 0;
      }
      return car.health > 0;
    });
    for (const [id, last] of runtime.impacts) {
      if (now - last >= 650) runtime.impacts.delete(id);
    }
  }

  static center(car: Pick<DrivingCarState, 'x' | 'y'>): Vector2Like {
    return { x: car.x + CAR_WIDTH_TILES / 2, y: car.y + CAR_HEIGHT_TILES / 2 };
  }
}
