import type { Actor } from './actorTypes.js';

export function actorCanSpeakNow(actor: Actor): boolean {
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
export function actorEmergencyLine(actor: Actor, danger: boolean, language: string): string | undefined {
  if (actor.hostility === 'hostile' || actor.hostility === 'surrendering' || actor.hostility === 'fleeing' ||
      actor.hostility === 'dead' || actor.health?.state === 'dead' || actor.health?.state === 'downed') return undefined;
  if (!danger && actor.goal?.kind !== 'flee' && actor.flags.raidShelter !== true && actor.flags.raidDefender !== true) return undefined;
  if (actor.role === 'guard' || actor.role === 'gateGuard' || actor.flags.raidDefender === true)
    return language === 'es' ? '¡Ponte a salvo! Nos ocuparemos de esto.' : language === 'fr' ? 'Mets-toi à l’abri ! On s’occupe de ça.' : 'Get to safety! We need to deal with this.';
  return language === 'es' ? '¡Cuidado! Tenemos que salir de aquí.' : language === 'fr' ? 'Attention ! Il faut sortir d’ici.' : 'Look out! We need to get out of here!';
}

/** Bandits can be attacked before the player has been detected, without waking
 * or converting every distant traveler merely to make target discovery work. */
export function isBanditAggressor(actor: Actor): boolean {
  return actor.role === 'bandit' && !actor.flags.playerInitiatedCombat &&
    actor.health?.state !== 'dead' && actor.health?.state !== 'downed' &&
    !actor.flags.dead && !actor.flags.eaten &&
    actor.hostility !== 'dead' && actor.hostility !== 'downed' &&
    actor.hostility !== 'fleeing' && actor.hostility !== 'surrendering' &&
    (actor.hostility === 'hostile' ||
      (actor.flags.ambientKind === 'robbery' && actor.flags.ambientIndex === 0 &&
        actor.goal?.kind === 'attackActor'));
}
