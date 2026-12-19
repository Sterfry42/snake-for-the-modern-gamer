import { describe, expect, it } from 'vitest';
import {
  DEATH_PREVENTION_ORDER,
  hasCollisionInvulnerability,
  nextAvailableDeathPrevention,
} from './protection.js';

describe('death prevention ordering', () => {
  it('pins the canonical order: ward, fellowship, growth, extra-life, arcane-veil', () => {
    expect(DEATH_PREVENTION_ORDER).toEqual([
      'ward',
      'fellowship',
      'growth',
      'extra-life',
      'arcane-veil',
    ]);
  });

  it('prefers the earliest available source regardless of set order', () => {
    expect(nextAvailableDeathPrevention(new Set(['arcane-veil', 'growth', 'ward']))).toBe('ward');
    expect(nextAvailableDeathPrevention(new Set(['arcane-veil', 'growth']))).toBe('growth');
    expect(nextAvailableDeathPrevention(new Set(['arcane-veil']))).toBe('arcane-veil');
  });

  it('returns undefined when nothing is available', () => {
    expect(nextAvailableDeathPrevention(new Set())).toBeUndefined();
  });
});

describe('collision invulnerability', () => {
  it('treats cheat immunity, invulnerability and phase ticks as protection', () => {
    expect(hasCollisionInvulnerability({ 'cheat.immortal': true })).toBe(true);
    expect(hasCollisionInvulnerability({ 'fortitude.invulnerabilityTicks': 3 })).toBe(true);
    expect(hasCollisionInvulnerability({ 'player.bulletInvulnTicks': 1 })).toBe(true);
    expect(hasCollisionInvulnerability({ 'traversal.phaseTicks': 2 })).toBe(true);
    expect(hasCollisionInvulnerability({})).toBe(false);
  });
});
