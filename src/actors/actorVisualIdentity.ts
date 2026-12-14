import type { Actor, ActorRole, ActorSpecies } from './actorTypes.js';

/** Small replicated identity descriptor; never serialize a complete actor into an enemy shell. */
export interface ActorVisualIdentity {
  id: string;
  species: ActorSpecies;
  factionId?: string;
  role?: ActorRole;
  wizard?: boolean;
}

export function actorVisualIdentity(actor: Actor): ActorVisualIdentity | undefined {
  if (actor.species !== 'human' && actor.species !== 'goblin' && actor.species !== 'moleman') {
    return undefined;
  }
  return {
    id: actor.id,
    species: actor.species,
    factionId: actor.factionId,
    role: actor.role,
    ...(actor.combat?.specialization?.spell ? { wizard: true } : {}),
  };
}
