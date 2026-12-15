import type { Vector2Like } from '../core/math.js';

/** Identity, not a tile, owns damage. Body footprints are for discovery only. */
export interface CombatTarget {
  kind: 'enemy' | 'boss' | 'animal' | 'vehicle';
  id: string;
  /** Persistent actor for an attackable humanoid whose combat body is not yet materialized. */
  actorId?: string;
  roomId: string;
  position: Vector2Like;
}

export type CombatDamageSource = 'gun' | 'bomb' | 'car' | 'spell' | 'melee';

export interface CombatDamageRequest {
  target: CombatTarget;
  hearts: number;
  source: CombatDamageSource;
  /** World impacts must not grant player loot, crimes, or kill credit. */
  attribution?: 'player' | 'world';
  deferExplosion?: boolean;
}

export interface CombatDamageResult {
  hit: boolean;
  defeated: boolean;
}

export const BOSS_HEALTH_PER_HEART = 10;
