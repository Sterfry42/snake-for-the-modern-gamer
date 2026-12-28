import { describe, expect, it } from 'vitest';
import {
  canPhaseThroughBody,
  canPhaseThroughWalls,
  canSwimWithoutBreath,
  consumePhoenixCharge,
  getPhoenixCharges,
  getPositiveChargeCount,
  getUnifiedInvulnerabilityTicks,
  hasCheatImmortality,
  hasCollisionInvulnerability,
  type GameplayFlags,
} from '../protection.js';

describe('collision protection helpers', () => {
  it('reports cheat immortality separately from timed invulnerability', () => {
    expect(hasCheatImmortality({ 'cheat.immortal': true })).toBe(true);
    expect(hasCheatImmortality({ 'fortitude.invulnerabilityTicks': 5 })).toBe(false);
    expect(hasCheatImmortality({})).toBe(false);
  });
  it('unifies legacy bullet and fortitude invulnerability timers', () => {
    const flags: GameplayFlags = {
      'fortitude.invulnerabilityTicks': 4,
      'player.bulletInvulnTicks': 9,
    };

    expect(getUnifiedInvulnerabilityTicks(flags)).toBe(9);
    expect(hasCollisionInvulnerability(flags)).toBe(true);
  });

  it('treats phase as body, wall, swim, and damage protection', () => {
    const flags: GameplayFlags = { 'traversal.phaseTicks': 2 };

    expect(canPhaseThroughBody(flags)).toBe(true);
    expect(canPhaseThroughWalls(flags)).toBe(true);
    expect(canSwimWithoutBreath(flags)).toBe(true);
  });

  it('keeps safe-zone wall phasing local to walls', () => {
    const flags: GameplayFlags = {};

    expect(canPhaseThroughWalls(flags, true)).toBe(true);
    expect(canPhaseThroughBody(flags)).toBe(false);
    expect(hasCollisionInvulnerability(flags)).toBe(false);
  });

  it('splits Phoenix charges by source and clamps them to non-negative integers', () => {
    expect(getPhoenixCharges({})).toEqual({ skill: 0, equipment: 0, total: 0 });
    expect(
      getPhoenixCharges({
        'fortitude.phoenix': { charges: 2.7 },
        'equipment.phoenixCharges': -1,
      }),
    ).toEqual({ skill: 2, equipment: 0, total: 2 });
    expect(
      getPhoenixCharges({ 'equipment.phoenixCharges': 'nope', 'fortitude.phoenix': {} }),
    ).toEqual({ skill: 0, equipment: 0, total: 0 });
  });

  it('consumes Phoenix charges skill-first and reports the source', () => {
    const flags: GameplayFlags = {
      'fortitude.phoenix': { charges: 1 },
      'equipment.phoenixCharges': 2,
    };
    expect(consumePhoenixCharge(flags)).toEqual({
      skill: 0,
      equipment: 2,
      total: 2,
      consumedType: 'skill-phoenix',
    });
    expect(
      consumePhoenixCharge({ 'equipment.phoenixCharges': 1 }).consumedType,
    ).toBe('equipment-phoenix');
    expect(consumePhoenixCharge({}).consumedType).toBeNull();
  });

  it('normalizes shield charges before collision predictors use them', () => {
    expect(
      getPositiveChargeCount({ 'geometry.terraShield': { charges: 3 } }, 'geometry.terraShield'),
    ).toBe(3);
    expect(
      getPositiveChargeCount({ 'geometry.terraShield': { charges: -1 } }, 'geometry.terraShield'),
    ).toBe(0);
    expect(
      getPositiveChargeCount(
        { 'geometry.terraShield': { charges: 'nope' } },
        'geometry.terraShield',
      ),
    ).toBe(0);
  });
});
