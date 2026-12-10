import { stableStringHashPositive } from '../core/math.js';
import type { RoomSnapshot } from './types.js';

/** A rare variant of existing surface treasure, sharing its persistence and pickup rules. */
export function arcaneShrineReward(room: RoomSnapshot): string | undefined {
  if (!room.treasure || room.cave || room.layer || room.village || room.town ||
      room.goblinCamp || room.wildernessCamp || room.questGiver) return undefined;
  const key = `${room.id}:${room.treasure.x}:${room.treasure.y}:arcane-shrine`;
  if (stableStringHashPositive(key) % 100 >= 8) return undefined;
  const rewards = ['spell-tome-firebolt', 'spell-tome-arcane-pulse', 'spell-tome-magic-missile',
    'recipe-scroll-shield', 'recipe-scroll-speed', 'mana-crystal'] as const;
  return rewards[stableStringHashPositive(key + ':reward') % rewards.length];
}
