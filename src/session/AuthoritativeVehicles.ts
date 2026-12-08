import type { SnakeGame } from '../game/snakeGame.js';
import type { Vector2Like } from '../core/math.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import {
  carForwardVector,
  distanceToCarHull,
  findNearestValidCarPose,
  type CarControlInput,
} from '../vehicles/carPhysics.js';
import { detachedCar, type DrivingCarState } from '../vehicles/car.js';
import {
  createVehicleMotionRuntime,
  VehicleSimulation,
  type VehicleMotionRuntime,
} from '../vehicles/vehicleSimulation.js';
import type { CommandResult } from './ClientCommand.js';

export type VehicleAppleListener = (
  apple: ReturnType<SnakeGame['consumeAppleAtForVehicle']>,
) => void;

interface DriverRuntime extends VehicleMotionRuntime {
  input: CarControlInput;
}

/** All car movement, collisions, pickups, and exit placement use server clocks. */
export class AuthoritativeVehicles {
  private readonly drivers = new Map<string, DriverRuntime>();
  constructor(private readonly game: SnakeGame) {}
  reset(playerId?: string): void {
    if (playerId) this.drivers.delete(playerId);
    else this.drivers.clear();
  }
  abandon(): void {
    const car = this.active;
    if (car) {
      this.game.parkCar(car.roomId, car);
      this.game.setFlag('vehicle.active', undefined);
      this.game.setFlag('vehicle.driving', undefined);
    }
    this.reset(this.game.getLocalPlayerId());
  }
  private get active() {
    return this.game.getFlag<DrivingCarState>('vehicle.active');
  }
  private get driver(): DriverRuntime {
    const id = this.game.getLocalPlayerId();
    let driver = this.drivers.get(id);
    if (!driver) {
      driver = {
        input: { throttle: 0, steering: 0 },
        ...createVehicleMotionRuntime(),
      };
      this.drivers.set(id, driver);
    }
    return driver;
  }

  enter(carId: string): CommandResult {
    if (this.active) return { ok: false, reason: 'Already driving.' };
    const room = this.game.getCurrentRoom();
    const car = this.game.getCars(room.id).find((entry) => entry.id === carId);
    const head = this.game.getSnakeBody()[0];
    const coordinate = parseCoordinateRoomId(room.id);
    if (!car || car.health <= 0 || !head) return { ok: false, reason: 'That car is unavailable.' };
    const local = {
      x: head.x - (coordinate?.x ?? 0) * this.game.config.grid.cols,
      y: head.y - (coordinate?.y ?? 0) * this.game.config.grid.rows,
    };
    if (distanceToCarHull(local, car) > 1.35) {
      return { ok: false, reason: 'Move closer to the car.' };
    }
    const pose = findNearestValidCarPose(
      { ...detachedCar(car), roomId: room.id, speed: 0 },
      this.game.config.grid,
      this.game.vehicleSimulation.blocker(room.id, car.id),
    );
    if (!pose) return { ok: false, reason: 'The car is blocked in.' };
    if (!this.game.takeCar(room.id, car.id)) {
      return { ok: false, reason: 'That car is unavailable.' };
    }
    const driver = { id: this.game.getLocalPlayerId(), kind: 'player' } as const;
    this.game.setFlag('vehicle.active', {
      ...pose,
      fleet: undefined,
      driver,
      occupants: [driver],
      activity: 'driving',
    });
    this.game.setFlag('vehicle.driving', true);
    this.drivers.delete(this.game.getLocalPlayerId());
    this.anchor(pose);
    return { ok: true };
  }

  input(throttle: number, steering: number): CommandResult {
    if (!this.active) return { ok: false, reason: 'You are not driving.' };
    this.driver.input = { throttle, steering };
    return { ok: true };
  }

  exit(): CommandResult {
    const car = this.active;
    if (!car) return { ok: false, reason: 'You are not driving.' };
    const blocked = this.game.vehicleSimulation.blocker(car.roomId, car.id);
    const pose = findNearestValidCarPose(car, this.game.config.grid, blocked);
    if (!pose) return { ok: false, reason: 'No room to exit.' };
    const exit = this.game.findVehicleExit(pose);
    if (!exit) return { ok: false, reason: 'No room to exit.' };
    this.game.parkCar(pose.roomId, pose);
    this.game.placeSnakeBodyAtLocal(pose.roomId, exit, this.direction(pose));
    this.game.setFlag('vehicle.active', undefined);
    this.game.setFlag('vehicle.driving', undefined);
    this.drivers.delete(this.game.getLocalPlayerId());
    return { ok: true };
  }

  step(deltaMs: number, held: boolean, onApple?: VehicleAppleListener): void {
    const car = this.active;
    if (!car) return;
    const runtime = this.driver;
    const now = Number(this.game.getFlag<number>('timeMs') ?? 0);
    if (held) {
      this.game.vehicleSimulation.contact(car, { ...car, speed: 0 }, runtime, now);
    } else if (car.health > 0) {
      car.driver ??= { kind: 'player', id: this.game.getLocalPlayerId() };
      car.occupants ??= [car.driver];
      car.activity = 'driving';
      this.game.vehicleSimulation.move(
        car,
        runtime,
        runtime.input,
        deltaMs,
        now,
        (previousRoom, cells, forward) => {
          if (previousRoom !== car.roomId) {
            this.game.handlePlayerRoomTransition(previousRoom, car.roomId, {
              mode: 'vehicle',
              direction: forward,
              localPosition: VehicleSimulation.center(car),
            });
          }
          this.anchor(car);
          const apple = this.game.consumeAppleAtForVehicle(car.roomId, cells, forward);
          if (apple.eaten) onApple?.(apple);
        },
      );
    }
    if (car.health <= 0) this.destroy(car);
  }

  private destroy(car: DrivingCarState): void {
    this.game.rememberDestroyedOwnedCar(car);
    this.game.setFlag('vehicle.active', undefined);
    this.game.setFlag('vehicle.driving', undefined);
    this.game.explodeCar(car.roomId, VehicleSimulation.center(car));
    this.drivers.delete(this.game.getLocalPlayerId());
  }

  private direction(car: DrivingCarState): Vector2Like {
    const forward = carForwardVector(car.angle);
    return Math.abs(forward.x) > Math.abs(forward.y)
      ? { x: forward.x >= 0 ? 1 : -1, y: 0 }
      : { x: 0, y: forward.y >= 0 ? 1 : -1 };
  }
  private anchor(car: DrivingCarState) {
    this.game.syncVehicleDriverToLocal(
      car.roomId,
      VehicleSimulation.center(car),
      this.direction(car),
    );
  }
}
