import type { Vector2Like } from '../core/math.js';

/** Identity, not a tile, owns damage. Body footprints are for discovery only. */
export interface CombatTarget {
  kind: 'enemy' | 'boss';
  id: string;
  roomId: string;
  position: Vector2Like;
}

export type CombatDamageSource = 'gun' | 'bomb' | 'car' | 'spell' | 'melee';

export interface CombatDamageRequest {
  target: CombatTarget;
  hearts: number;
  source: CombatDamageSource;
}

export interface CombatDamageResult {
  hit: boolean;
  defeated: boolean;
}

export const BOSS_HEALTH_PER_HEART = 10;
