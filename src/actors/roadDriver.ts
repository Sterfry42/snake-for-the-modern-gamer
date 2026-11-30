import { HUMAN_RESIDENT_NAMES } from '../npcs/npcNames.js';
import type { ParkedCar } from '../vehicles/car.js';
import type { TownRoadSegment } from '../world/townRoads.js';
import type { TownCrimeKind } from '../world/town.js';
import { hashString } from '../world/generation/worldHash.js';
import { createActorFromTownResident, createBaseActor } from './actorFactory.js';
import type { Actor, ActorPersonalityTag } from './actorTypes.js';
import type { ActorConversationBucket, ActorConversationResult } from './voice/voiceTypes.js';

export const ROAD_RESTITUTION_SCORE = 250;

export function roadDriverId(carId: string): string {
  return `actor:road-driver:${carId}`;
}

export function roadDriverName(carId: string): string {
  return HUMAN_RESIDENT_NAMES[hashString(carId) % HUMAN_RESIDENT_NAMES.length]!;
}

/** Pending reports retain the driver ID; its stable car identity encodes the offense. */
export function roadTheftCrime(driverId: string): TownCrimeKind {
  return driverId.endsWith(':police:0') ? 'policeVehicleTheft' : 'theft';
}

export function createRoadDriver(car: ParkedCar, road: TownRoadSegment, roomNumber: number): Actor {
  const hash = hashString(car.id);
  const home = hash % 2;
  if (car.kind === 'police') {
    const officer = createActorFromTownResident({
      actorId: roadDriverId(car.id),
      residentId: roadDriverId(car.id),
      name: `Officer ${roadDriverName(car.id)}`,
      role: 'guard',
      townId: road.townIds[home],
      factionId: 'hearthbound-remnant',
      homeRoomId: road.gateRoomIds?.[home],
      workRoomId: road.gateRoomIds?.[home],
      createdAtRoomNumber: roomNumber,
    });
    return {
      ...officer,
      epithet: 'Road Patrol',
      flags: {
        ...officer.flags,
        source: 'road-driver',
        roadVehicleId: car.id,
        roadRouteId: road.id,
        roadDriverState: 'driving',
        roadTownIds: [...road.townIds],
        roadPolice: true,
      },
      goal: { kind: 'idle', priority: 1, reason: 'vehicle-controlled-travel' },
      activity: { kind: 'idle', source: 'system', label: 'Regional police patrol' },
    };
  }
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

/** Incident dialogue is personal to the actual victim; other players are strangers. */
export function roadDriverConversation(
  actor: Actor,
  bucket: ActorConversationBucket,
  playerId: string,
): ActorConversationResult | undefined {
  if (actor.flags.source !== 'road-driver' || bucket === 'ask-personal') return undefined;
  const state = actor.flags.roadDriverState;
  if (state === 'driving' || state === 'deployed') return undefined;
  const offender = actor.flags.roadIncidentPlayerId === playerId;
  const compensated = actor.flags.roadDriverCompensated === true;
  const injured = (actor.health?.current ?? 3) < (actor.health?.max ?? 3);
  const brave = actor.personality.includes('brave');
  let line: string;
  if (bucket === 'ask-around') {
    line =
      state === 'stranded'
        ? 'Keep an eye on the road. Cars have a habit of acquiring new owners out here.'
        : 'Watch the bends. A broken-down car can bring the whole road to a halt.';
  } else if (state === 'stranded') {
    line = offender
      ? compensated
        ? 'I remember the car, and I remember you making an effort to put it right.'
        : brave
          ? 'You stole my car. I have two perfectly good feet and a very long memory.'
          : 'Please. I only wanted to get home. Why did you take my car?'
      : 'Someone took my car. I am trying to get back to town.';
  } else {
    line = injured
      ? 'I survived the crash, but I could use some medicine before walking home.'
      : actor.flags.roadDriverAided
        ? 'That medicine helped. I will make it home on my own two feet.'
        : 'The car is a mess. At least I can still walk.';
  }
  return {
    id: `road-driver:${state}:${bucket}:${offender}:${compensated}:${injured}`,
    bucket,
    topic: bucket === 'ask-around' ? 'around.currentEvent' : 'talk.generic',
    source: 'memory',
    line,
    tags: ['road', 'driver', String(state)],
  };
}
