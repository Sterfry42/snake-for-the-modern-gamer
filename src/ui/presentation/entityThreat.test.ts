import { describe, expect, it } from 'vitest';
import type { AnimalInstance } from '../../animals/types.js';
import { animalThreatColor, CONTACT_THREAT_COLOR, PURSUIT_THREAT_COLOR } from './entityThreat.js';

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
