import type {
  ActorCombatProfile,
  ActorCombatSpecialization,
  ActorWeaponEntry,
} from './actorTypes.js';
import { getBanditFirearm, withBanditArcana, type EnemyInstance } from '../systems/enemies.js';
import { beginActorFirearmWindup } from './actorFirearmCombat.js';

/** Import actual equipment, spent consumables and committed actions without rerolling. */
export function adoptBanditCombatProfile(
  combat: ActorCombatProfile,
  receipt: EnemyInstance,
): ActorCombatProfile {
  const kit = withBanditArcana(receipt);
  const firearm = getBanditFirearm(kit);
  const spell = kit.arcaneRole === 'wizard' ? 'firebolt' : undefined;
  const weapon: ActorWeaponEntry | undefined = firearm
    ? {
        id: firearm.id,
        kind: 'firearm',
        label: firearm.name,
        damage: firearm.damage,
        range: firearm.range,
        cooldownRooms: Math.max(1, Math.ceil(firearm.cooldownMs / 1000)),
      }
    : undefined;
  const arcane = kit.arcaneAction;
  const specialization: ActorCombatSpecialization = {
    spell,
    spellTome: kit.arcaneTome,
    carriedPotion: kit.carriedPotion ?? null,
    potionEffect: kit.potionEffect,
    potionTicks: kit.potionTicks,
    lootWeaponId: firearm?.id,
    arcaneWindup:
      arcane?.kind === 'drink'
        ? { kind: 'drink', roomId: kit.roomId, ticks: arcane.ticks }
        : arcane?.kind === 'firebolt' && arcane.direction
          ? {
              kind: 'firebolt',
              roomId: kit.roomId,
              ticks: arcane.ticks,
              direction: { ...arcane.direction },
              targetActorId: arcane.actorShot?.targetActorId,
            }
          : undefined,
  };
  const pending =
    weapon && kit.firearmAction
      ? beginActorFirearmWindup(
          kit.roomId,
          weapon,
          kit.firearmAction.direction,
          kit.firearmAction.actorShot?.targetActorId,
        )
      : undefined;
  return {
    ...combat,
    ranged: combat.ranged || Boolean(spell || weapon),
    weapons:
      spell || weapon
        ? [
            ...(weapon ? [weapon] : []),
            ...(combat.weapons ?? []).filter((entry) => entry.kind !== 'firearm'),
          ]
        : combat.weapons,
    activeWeaponId: pending ? weapon?.id : combat.activeWeaponId,
    firearmWindup:
      pending && kit.firearmAction
        ? { ...pending, ticks: kit.firearmAction.ticks, duration: kit.firearmAction.duration }
        : undefined,
    specialization,
    chillTicks: kit.chillTicks,
  };
}

/** One loaded tick of the persistent potion and spell action state. */
export function advanceActorCombatSpecialization(
  kit: ActorCombatSpecialization,
  roomId: string,
  cancelled: boolean,
  chilled: boolean,
): {
  kit: ActorCombatSpecialization;
  hold: boolean;
  firebolt?: Extract<NonNullable<ActorCombatSpecialization['arcaneWindup']>, { kind: 'firebolt' }>;
} {
  let next = kit;
  if ((kit.potionTicks ?? 0) > 0) {
    const potionTicks = (kit.potionTicks ?? 0) - 1;
    next = { ...next, potionTicks, potionEffect: potionTicks > 0 ? kit.potionEffect : undefined };
  }
  const action = next.arcaneWindup;
  if (!action) return { kit: next, hold: chilled };
  if (cancelled || action.roomId !== roomId)
    return { kit: { ...next, arcaneWindup: undefined }, hold: false };
  if (chilled) return { kit: next, hold: true };
  if (action.ticks > 1)
    return { kit: { ...next, arcaneWindup: { ...action, ticks: action.ticks - 1 } }, hold: true };
  next = { ...next, arcaneWindup: undefined };
  if (action.kind === 'firebolt') return { kit: next, hold: true, firebolt: action };
  if (next.carriedPotion)
    next = {
      ...next,
      carriedPotion: null,
      potionEffect: next.carriedPotion === 'potion-shield' ? 'shield' : 'speed',
      potionTicks: next.carriedPotion === 'potion-shield' ? 70 : 90,
    };
  return { kit: next, hold: true };
}
