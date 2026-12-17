import type { LivingWorldEvent } from './achievementTypes.js';

export const LIVING_EVENTS = 'achievement.livingEvents';

// Player-scoped flags are drained by both the local scene and hosted sessions.
export function recordLivingEvent(
  game: {
    getFlag<T>(key: string): T | undefined;
    setFlag(key: string, value: unknown): void;
  },
  type: LivingWorldEvent['type'],
) {
  const events = game.getFlag<LivingWorldEvent[]>(LIVING_EVENTS) ?? [];
  if (!events.some((event) => event.type === type))
    game.setFlag(LIVING_EVENTS, [...events, { type }]);
}
