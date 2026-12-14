import { describe, expect, it } from 'vitest';
import type { AnimalInstance } from '../../animals/types.js';
import { createActorFromTownResident } from '../../actors/actorFactory.js';
import {
  actorThreatColor,
  animalThreatColor,
  CONTACT_THREAT_COLOR,
  PURSUIT_THREAT_COLOR,
} from './entityThreat.js';

describe('animal threat signs', () => {
  const animal: AnimalInstance = {
    id: 'animal',
    type: 'wolf',
    roomId: '0,0,0',
    position: { x: 1, y: 1 },
    direction: { x: 1, y: 0 },
    moveCooldown: 0,
    isTamed: false,
    flashTicks: 0,
  };

  it('distinguishes pursuers, dangerous grazers, retreating predators and safe animals', () => {
    expect(animalThreatColor(animal)).toBe(PURSUIT_THREAT_COLOR);
    expect(animalThreatColor({ ...animal, type: 'bison' })).toBe(CONTACT_THREAT_COLOR);
    expect(animalThreatColor({ ...animal, avoidingPlayer: true })).toBe(CONTACT_THREAT_COLOR);
    expect(animalThreatColor({ ...animal, isTamed: true })).toBeUndefined();
    expect(animalThreatColor({ ...animal, type: 'rabbit' })).toBeUndefined();
  });
});

describe('native Actor threat signs', () => {
  it('distinguishes player hostility from faction combat and surrender', () => {
    const guard = createActorFromTownResident({
      residentId: 'guard',
      name: 'Guard',
      role: 'guard',
      factionId: 'goblin-camps',
      townId: 'camp',
      currentRoomId: '0,0,0',
    });
    const fighting = {
      ...guard,
      goal: { kind: 'attackActor' as const, priority: 90, targetActorId: 'bandit' },
    };
    expect(actorThreatColor(fighting)).toBeUndefined();
    const hostile = {
      ...fighting,
      playerHostility: { state: 'hostile' as const, reason: 'witness' },
    };
    expect(actorThreatColor(hostile)).toBe(PURSUIT_THREAT_COLOR);
    expect(actorThreatColor({ ...hostile, hostility: 'surrendering' })).toBeUndefined();
  });
});
