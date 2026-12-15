import { describe, expect, it } from 'vitest';
import { advanceActorFirearmWindup, beginActorFirearmWindup } from './actorFirearmCombat.js';
import type { ActorWeaponEntry } from './actorTypes.js';

const shotgun: ActorWeaponEntry = {
  id: 'weapon-shotgun',
  kind: 'firearm',
  label: 'Scattergun',
  damage: 1,
  range: 6,
  cooldownRooms: 1,
};

describe('Actor firearm windup', () => {
  it('commits aim and target across the windup without mutating a saved action', () => {
    const weapon = { ...shotgun };
    const direction = { x: 4, y: 0 };
    const action = beginActorFirearmWindup('room', weapon, direction, 'target');
    if (!action) throw new Error('Expected a valid Scattergun windup');
    weapon.damage = 99;
    direction.x = -4;
    let current = action;
    for (let tick = 0; tick < 3; tick++) {
      const result = advanceActorFirearmWindup(current, 'room');
      expect(result.kind).toBe('wait');
      if (result.kind !== 'wait') throw new Error('Expected the windup to continue');
      current = result.action;
    }
    expect(action.ticks).toBe(4);
    expect(advanceActorFirearmWindup(current, 'room')).toMatchObject({
      kind: 'fire',
      action: { direction: { x: 1, y: 0 }, targetActorId: 'target', weapon: shotgun },
    });
  });

  it('cancels across rooms and refuses explosive or invalid aim', () => {
    const action = beginActorFirearmWindup('room', shotgun, { x: 1, y: 0 });
    if (!action) throw new Error('Expected a valid windup');
    expect(advanceActorFirearmWindup(action, 'other-room')).toEqual({ kind: 'cancel' });
    expect(beginActorFirearmWindup('room', shotgun, { x: 0, y: 0 })).toBeUndefined();
    expect(
      beginActorFirearmWindup('room', { ...shotgun, id: 'weapon-rocket-launcher' }, { x: 1, y: 0 }),
    ).toBeUndefined();
  });
});
