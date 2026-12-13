import type { Actor } from '../../actors/actorTypes.js';
import { actorIsHostileToPlayer } from '../../actors/actorSpeech.js';
import { AnimalRegistry } from '../../animals/animalRegistry.js';
import type { AnimalInstance } from '../../animals/types.js';
import type { EnemyInstance } from '../../systems/enemies.js';

export const CONTACT_THREAT_COLOR = '#f4c542';
export const PURSUIT_THREAT_COLOR = '#ee4945';

export function actorThreatColor(actor: Actor, playerId?: string): string | undefined {
  return actorIsHostileToPlayer(actor, playerId) ? PURSUIT_THREAT_COLOR : undefined;
}

export function animalThreatColor(animal: AnimalInstance): string | undefined {
  if (animal.isTamed) return undefined;
  const definition = AnimalRegistry.getDefinition(animal.type);
  if (definition.snakeEncounter !== 'dangerous') return undefined;
  return definition.behavior === 'chase' && !animal.avoidingPlayer
    ? PURSUIT_THREAT_COLOR
    : CONTACT_THREAT_COLOR;
}

export function isMaskedBanditEnemy(enemy: EnemyInstance): boolean {
  return (
    (enemy.encounterKind === 'enemy' && (!enemy.name || /bandit|raider/i.test(enemy.name))) ||
    (enemy.encounterKind === 'npc-hostile' && /bandit|raider/i.test(enemy.id + (enemy.name ?? '')))
  );
}

export function enemyThreatColor(enemy: EnemyInstance): string | undefined {
  if (enemy.hostileToPlayer === false) return undefined;
  if (enemy.encounterKind === 'roaming-snake' || enemy.encounterKind === 'baby') return undefined;
  if (enemy.id.toLowerCase().includes('bandit') && !enemy.lastKnownPlayerPosition) {
    return CONTACT_THREAT_COLOR;
  }
  return PURSUIT_THREAT_COLOR;
}
