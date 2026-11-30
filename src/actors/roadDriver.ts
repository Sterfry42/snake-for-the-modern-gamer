import { HUMAN_RESIDENT_NAMES } from '../npcs/npcNames.js';
import type { ParkedCar } from '../vehicles/car.js';
import type { TownRoadSegment } from '../world/townRoads.js';
import { hashString } from '../world/generation/worldHash.js';
import { createBaseActor } from './actorFactory.js';
import type { Actor, ActorPersonalityTag } from './actorTypes.js';

export function roadDriverId(carId: string): string {
  return `actor:road-driver:${carId}`;
}

export function roadDriverName(carId: string): string {
  return HUMAN_RESIDENT_NAMES[hashString(carId) % HUMAN_RESIDENT_NAMES.length]!;
}

export function createRoadDriver(car: ParkedCar, road: TownRoadSegment, roomNumber: number): Actor {
  const hash = hashString(car.id);
  const home = hash % 2;
  const personality: ActorPersonalityTag[] =
    hash % 3 === 0
      ? ['brave', 'practical']
      : hash % 3 === 1
        ? ['cowardly', 'kind']
        : ['lawful', 'petty'];
  const actor = createBaseActor({
    id: roadDriverId(car.id),
    kind: 'civilian',
    role: 'resident',
    species: 'human',
    thickness: 'medium',
    displayName: roadDriverName(car.id),
    townId: road.townIds[home],
    homeRoomId: road.gateRoomIds?.[home],
    personality,
    health: { current: 3, max: 3, state: 'healthy' },
    hostility: 'neutral',
    brainId: 'resident',
    factionId: 'hearthbound-remnant',
    flags: {
      source: 'road-driver',
      roadVehicleId: car.id,
      roadRouteId: road.id,
      roadDriverState: 'driving',
      roadTownIds: [...road.townIds],
    },
    createdAtRoomNumber: roomNumber,
  });
  return {
    ...actor,
    epithet: hash % 3 === 0 ? 'Courier' : hash % 3 === 1 ? 'Commuter' : 'Road Merchant',
    goal: { kind: 'idle', priority: 1, reason: 'vehicle-controlled-travel' },
    activity: { kind: 'idle', source: 'system', label: 'Driving between towns' },
  };
}
