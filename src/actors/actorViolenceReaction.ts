import type { WorldEvent } from '../events/worldEventTypes.js';
import { actorPrimaryFaction, relationBetweenFactions } from '../factions/factionRelations.js';
import type { Actor } from './actorTypes.js';

export type ActorViolenceReaction = 'retaliate' | 'flee' | 'surrender';

export function isPlayerViolenceEvent(event: WorldEvent): boolean {
  if (event.sourceActorId && event.sourceActorId !== 'player') return false;
  return (
    event.type === 'humanoid-eaten' ||
    (event.type === 'town-crime' && event.tags.includes('assault')) ||
    (event.type === 'enemy-defeated' &&
      event.tags.includes('humanoid') &&
      (event.tags.includes('defensive-violence') || event.tags.includes('unjustified-violence')))
  );
}

/** Called after the witness has received the ordinary event mood and memory effects. */
export function actorViolenceReaction(
  actor: Actor,
  victims: readonly Actor[],
): ActorViolenceReaction | undefined {
  if (
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.flags.dead ||
    actor.flags.eaten ||
    actor.hostility === 'dead' ||
    actor.hostility === 'downed' ||
    actor.hostility === 'surrendering' ||
    actor.playerHostility?.state === 'surrendering' ||
    actor.flags.bloodMoonFrenzy ||
    actor.flags.regionalLawPlayerId ||
    !['human', 'goblin', 'moleman'].includes(actor.species)
  )
    return undefined;

  const faction = actorPrimaryFaction(actor);
  const allied = victims.some((victim) => {
    const relation = relationBetweenFactions(faction, actorPrimaryFaction(victim));
    return (
      relation === 'allied' ||
      relation === 'friendly' ||
      actor.relationships.some(
        (link) =>
          link.actorId === victim.id && ['family', 'friend', 'spouse'].includes(link.relationship),
      )
    );
  });
  if (!allied) return undefined;

  const fighter =
    actor.combat?.armed &&
    (actor.role === 'guard' ||
      actor.role === 'gateGuard' ||
      actor.role === 'bandit' ||
      actor.flags.raidDefender === true ||
      actor.flags.source === 'enemy');
  if (!fighter) return 'flee';
  const cowardly = actor.personality.includes('cowardly');
  const wounded = actor.health?.state === 'wounded';
  if (actor.mood.fear >= 85 && (cowardly || wounded || actor.mood.fear >= 98)) {
    return 'surrender';
  }
  if (actor.mood.fear >= 60 && cowardly) return 'flee';
  return 'retaliate';
}
