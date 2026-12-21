import type { Vector2Like } from '../core/math.js';

export const GARAGE_CAR_PRICE_SCORE = 2000;
export const GARAGE_HELICOPTER_PRICE_SCORE = 3500;
export const GARAGE_BICYCLE_PRICE_SCORE = 500;
export const CAR_MAX_HEARTS = 5;
export const BICYCLE_MAX_HEARTS = 3;
export const CAR_COLLISION_DAMAGE_HEARTS = 1;
export const CAR_IMPACT_DAMAGE_HEARTS = 2;
export const CAR_WIDTH_TILES = 2;
export const CAR_HEIGHT_TILES = 3;
/** Bicycles are one tile wide and two tall: slim enough to slip past a car. */
export const BICYCLE_WIDTH_TILES = 1;
export const BICYCLE_HEIGHT_TILES = 2;

export type VehicleKind = 'police' | 'helicopter' | 'bicycle';

export const VEHICLE_DIMENSIONS: Record<VehicleKind | 'car', { width: number; height: number }> = {
  car: { width: CAR_WIDTH_TILES, height: CAR_HEIGHT_TILES },
  police: { width: CAR_WIDTH_TILES, height: CAR_HEIGHT_TILES },
  helicopter: { width: CAR_WIDTH_TILES, height: CAR_HEIGHT_TILES },
  bicycle: { width: BICYCLE_WIDTH_TILES, height: BICYCLE_HEIGHT_TILES },
};

export function vehicleDimensions(kind?: VehicleKind): { width: number; height: number } {
  return VEHICLE_DIMENSIONS[kind ?? 'car'];
}

export function vehicleWidth(kind?: VehicleKind): number {
  return vehicleDimensions(kind).width;
}

export function vehicleHeight(kind?: VehicleKind): number {
  return vehicleDimensions(kind).height;
}

export function vehicleMaxHearts(kind?: VehicleKind): number {
  return kind === 'bicycle' ? BICYCLE_MAX_HEARTS : CAR_MAX_HEARTS;
}

export function vehicleCenter(car: Pick<ParkedCar, 'x' | 'y' | 'kind'>): Vector2Like {
  return { x: car.x + vehicleWidth(car.kind) / 2, y: car.y + vehicleHeight(car.kind) / 2 };
}

export type VehicleParty = { kind: 'player' | 'actor' | 'town'; id: string };
export type VehicleDriver = { kind: 'player' | 'actor'; id: string };

export interface ParkedCar {
  id: string;
  x: number;
  y: number;
  angle: number;
  health: number;
  kind?: VehicleKind;
  owner?: VehicleParty;
  driver?: VehicleDriver;
  occupants?: readonly VehicleDriver[];
  fleet?: { routeId: string; slotId: string };
  activity?: 'parked' | 'driving' | 'patrol' | 'pursuit' | 'roadblock';
  /** Active emergency lighting belongs to the autonomous patrol, not its paint. */
  policeSiren?: true;
  policeAirborne?: true;
  /** Present only while an autonomous vehicle follows its regional route. */
  roadTraffic?: true;
  /** Occupant identity is present only for NPC-controlled traffic. */
  driverActorId?: string;
  roadTrafficSpeed?: number;
  roadDestinationTownId?: string;
  /** Circuit-owned opponent; never transferred to a player as a parked car. */
  raceRival?: { name: string; color: number };
}

export interface GarageMechanic {
  id: string;
  name: string;
  x: number;
  y: number;
}

export interface GarageStructure {
  id: string;
  name: string;
  bounds: { left: number; top: number; width: number; height: number };
  mechanic: GarageMechanic;
  carSpawn: Vector2Like;
}

export interface DrivingCarState extends ParkedCar {
  roomId: string;
  speed: number;
}

export function createParkedCar(
  id: string,
  position: Vector2Like,
  angle = 0,
  kind?: VehicleKind,
): ParkedCar {
  return {
    id,
    x: position.x,
    y: position.y,
    angle,
    health: vehicleMaxHearts(kind),
    ...(kind ? { kind } : {}),
  };
}

/** A car leaving the autonomous fleet uses the normal parked/driver state. */
export function detachedCar(car: ParkedCar): ParkedCar {
  return {
    id: car.id,
    x: car.x,
    y: car.y,
    angle: car.angle,
    health: car.health,
    ...(car.kind ? { kind: car.kind } : {}),
    ...(car.owner ? { owner: { ...car.owner } } : {}),
    ...(car.fleet ? { fleet: { ...car.fleet } } : {}),
    activity: 'parked',
  };
}

/** The replicated pose excludes navigation goals and other authority-only state. */
export function projectCar(car: ParkedCar): ParkedCar {
  return {
    ...detachedCar(car),
    activity: car.activity ?? 'parked',
    ...(car.driver ? { driver: { ...car.driver } } : {}),
    ...(car.occupants ? { occupants: car.occupants.map((occupant) => ({ ...occupant })) } : {}),
    ...(car.roadTraffic
      ? { roadTraffic: car.roadTraffic, roadTrafficSpeed: car.roadTrafficSpeed }
      : {}),
    ...(car.policeSiren ? { policeSiren: car.policeSiren } : {}),
    ...(car.policeAirborne ? { policeAirborne: car.policeAirborne } : {}),
    ...(car.driverActorId ? { driverActorId: car.driverActorId } : {}),
    ...(car.roadDestinationTownId ? { roadDestinationTownId: car.roadDestinationTownId } : {}),
    ...(car.raceRival ? { raceRival: { ...car.raceRival } } : {}),
  };
}
