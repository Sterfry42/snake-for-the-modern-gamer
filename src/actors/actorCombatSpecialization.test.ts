import { describe, expect, it } from 'vitest';
import {
  adoptBanditCombatProfile,
  advanceActorCombatSpecialization,
} from './actorCombatSpecialization.js';
import type { ActorCombatProfile } from './actorTypes.js';
import type { EnemyInstance } from '../systems/enemies.js';

const combat: ActorCombatProfile = {
  armed: true,
  ranged: true,
  melee: false,
  canBeEatenWhenHostile: true,
  weapons: [],
};
const legacy: EnemyInstance = {
  id: 'npc-hostile:raidBandit-test',
  actorId: 'bandit',
  roomId: 'room',
  position: { x: 3, y: 3 },
  encounterKind: 'npc-hostile',
  fireCooldown: 0,
  moveCooldown: 0,
  aimDirection: { x: 1, y: 0 },
  flashTicks: 0,
  arcaneRole: 'wizard',
  carriedPotion: null,
  arcaneTome: true,
  arcaneAction: {
    kind: 'firebolt',
    ticks: 2,
    direction: { x: 1, y: 0 },
    actorShot: { sourceActorId: 'bandit', targetActorId: 'guard' },
  },
};

describe('Actor combat specialization', () => {
  it('imports spent potions and a committed spell without rerolling', () => {
    const kit = adoptBanditCombatProfile(combat, legacy).specialization!;
    expect(kit).toMatchObject({ spell: 'firebolt', spellTome: true, carriedPotion: null });
    expect(advanceActorCombatSpecialization(kit, 'room', false, true).kit.arcaneWindup?.ticks).toBe(
      2,
    );
    const first = advanceActorCombatSpecialization(kit, 'room', false, false);
    expect(first.kit.arcaneWindup?.ticks).toBe(1);
    const second = advanceActorCombatSpecialization(first.kit, 'room', false, false);
    expect(second.firebolt).toMatchObject({ direction: { x: 1, y: 0 }, targetActorId: 'guard' });
    expect(second.kit.arcaneWindup).toBeUndefined();
    expect(kit.arcaneWindup?.ticks).toBe(2);
  });
  it('consumes a potion once and cancels committed actions across rooms', () => {
    const kit = adoptBanditCombatProfile(combat, {
      ...legacy,
      carriedPotion: 'potion-shield',
      arcaneAction: { kind: 'drink', ticks: 1 },
    }).specialization!;
    const cancelled = advanceActorCombatSpecialization(kit, 'other', false, false);
    expect(cancelled.kit.carriedPotion).toBe('potion-shield');
    expect(cancelled.kit.arcaneWindup).toBeUndefined();
    const finished = advanceActorCombatSpecialization(kit, 'room', false, false);
    expect(finished.kit).toMatchObject({
      carriedPotion: null,
      potionTicks: 70,
      potionEffect: 'shield',
    });
    expect(
      advanceActorCombatSpecialization(finished.kit, 'room', false, false).kit.potionTicks,
    ).toBe(69);
  });
  it('imports advanced firearms and pending aim', () => {
    const profile = adoptBanditCombatProfile(combat, {
      ...legacy,
      arcaneRole: 'ordinary',
      arcaneAction: undefined,
      firearmId: 'weapon-shotgun',
      firearmAction: { direction: { x: 0, y: 1 }, ticks: 2, duration: 4 },
    });
    expect(profile.specialization?.lootWeaponId).toBe('weapon-shotgun');
    expect(profile.weapons?.[0]?.id).toBe('weapon-shotgun');
    expect(profile.firearmWindup).toMatchObject({
      ticks: 2,
      duration: 4,
      direction: { x: 0, y: 1 },
    });
  });
});
