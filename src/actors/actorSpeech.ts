import type { Actor } from './actorTypes.js';
import { lawEnforcementMode } from '../world/regionalLaw.js';

/** Will this living Actor attack this player on sight? Awareness and activity
 * are irrelevant. Surrender is a ceasefire. */
export function actorIsHostileToPlayer(actor: Actor, playerId?: string): boolean {
  if (
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.flags.dead ||
    actor.flags.eaten ||
    actor.hostility === 'dead' ||
    actor.hostility === 'downed' ||
    actor.hostility === 'surrendering' ||
    actor.playerHostility?.state === 'surrendering'
  )
    return false;
  if (
    typeof actor.flags.bloodMoonTargetPlayer === 'string' &&
    (playerId === undefined || actor.flags.bloodMoonTargetPlayer === playerId)
  )
    return true;
  const lawTarget = actor.flags.regionalLawPlayerId;
  if (lawTarget) {
    if (playerId !== undefined && lawTarget !== playerId) return false;
    if (lawEnforcementMode(Number(actor.flags.regionalLawResponseLevel ?? 0)) === 'combat')
      return true;
  }
  return (
    actor.playerHostility?.state === 'hostile' ||
    (actor.playerHostility === undefined &&
      (actor.hostility === 'hostile' ||
        (actor.role === 'bandit' &&
          Boolean(actor.flags.frontierParty || actor.flags.frontierOutpost))))
  );
}

export function actorIsConsumable(actor: Actor): boolean {
  return (
    !actor.flags.dead &&
    !actor.flags.eaten &&
    actor.health?.state !== 'dead' &&
    actor.hostility !== 'dead' &&
    actor.combat?.canBeEatenWhenHostile !== false &&
    (actor.species === 'human' ||
      actor.species === 'goblin' ||
      actor.species === 'moleman' ||
      (actor.species === 'snake' && actor.flags.encounterKind === 'rival-snake'))
  );
}

export function actorCanBeEatenOnContact(actor: Actor, playerId?: string): boolean {
  return actorIsConsumable(actor) && actorIsHostileToPlayer(actor, playerId);
}

export function actorCanBeEatenByChoice(actor: Actor, playerId?: string): boolean {
  return (
    actorIsConsumable(actor) &&
    !actorIsHostileToPlayer(actor, playerId) &&
    actor.hostility === 'surrendering'
  );
}

export function actorCanSpeakNow(actor: Actor): boolean {
  if (actor.flags.bloodMoonFrenzy) return false;
  if (
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.hostility === 'dead' ||
    actor.flags.encounterKind === 'rival-snake' ||
    actor.flags.encounterKind === 'roaming-snake'
  ) {
    return false;
  }
  return actor.activity?.kind !== 'sleeping';
}

/** Immediate danger is not hostility toward the player. */
export function actorEmergencyLine(
  actor: Actor,
  danger: boolean,
  language: string,
): string | undefined {
  if (
    actorIsHostileToPlayer(actor) ||
    actor.hostility === 'surrendering' ||
    actor.hostility === 'fleeing' ||
    actor.hostility === 'dead' ||
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed'
  )
    return undefined;
  if (
    !danger &&
    actor.goal?.kind !== 'flee' &&
    actor.flags.raidShelter !== true &&
    actor.flags.raidDefender !== true
  )
    return undefined;
  if (actor.role === 'guard' || actor.role === 'gateGuard' || actor.flags.raidDefender === true)
    return language === 'es'
      ? '¡Ponte a salvo! Nos ocuparemos de esto.'
      : language === 'fr'
        ? 'Mets-toi à l’abri ! On s’occupe de ça.'
        : 'Get to safety! We need to deal with this.';
  return language === 'es'
    ? '¡Cuidado! Tenemos que salir de aquí.'
    : language === 'fr'
      ? 'Attention ! Il faut sortir d’ici.'
      : 'Look out! We need to get out of here!';
}

/** Attribution, not target eligibility: the snake did not start this fight. */
export function isBanditAggressor(actor: Actor): boolean {
  return (
    actor.role === 'bandit' && !actor.flags.playerInitiatedCombat && actorIsHostileToPlayer(actor)
  );
}
