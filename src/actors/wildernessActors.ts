import type { RoomSnapshot } from '../world/types.js';
import { createBaseActor } from './actorFactory.js';
import { createActorPresence } from './actorPresence.js';
import type { Actor, ActorSchedule } from './actorTypes.js';

export function createWildernessActors(room: RoomSnapshot, roomNumber?: number): Actor[] {
  const camp = room.wildernessCamp;
  if (!camp) return [];
  const hunting = camp.kind === 'hunting';
  return camp.residents.map((resident) => {
    const schedule: ActorSchedule = {
      policyId: `wilderness-${camp.kind}`,
      homeRoomId: room.id,
      workRoomId: room.id,
      sleepRoomId: room.id,
      homePosition: resident.home,
      sleepPosition: resident.home,
      workPosition: resident.work,
      routines: {
        dawn: { behavior: 'work', goalKind: 'work', priority: 18, roomTarget: 'work' },
        day: hunting
          ? { behavior: 'hunt', goalKind: 'wander', priority: 18, roomTarget: 'current' }
          : { behavior: 'work', goalKind: 'work', priority: 18, roomTarget: 'work' },
        dusk: { behavior: 'goHome', goalKind: 'goHome', priority: 18, roomTarget: 'home' },
        night: { behavior: 'sleep', goalKind: 'sleep', priority: 20, roomTarget: 'sleep' },
      },
    };
    const actor = createBaseActor({
      id: resident.id,
      kind: 'civilian',
      role: hunting ? 'hunter' : 'fisher',
      species: resident.species,
      thickness: 'medium',
      displayName: resident.name,
      factionId: resident.species === 'goblin' ? 'goblin-camps' : 'hearthbound-remnant',
      currentRoomId: room.id,
      homeRoomId: room.id,
      workRoomId: room.id,
      health: { current: 3, max: 3, state: 'healthy' },
      hostility: 'neutral',
      brainId: 'resident',
      schedule,
      flags: { source: 'wilderness-camp', wildernessKind: camp.kind },
      createdAtRoomNumber: roomNumber,
    });
    return {
      ...actor,
      presence: createActorPresence({
        roomId: room.id,
        position: resident.home,
        anchor: resident.home,
        wanderRadius: hunting ? 12 : 2,
        materialized: false,
      }),
    };
  });
}
