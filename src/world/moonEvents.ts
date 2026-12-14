import type { Actor, ActorMemory } from '../actors/actorTypes.js';
import type { AtmosphereState } from './atmosphereTypes.js';

export function activeMoon(state: AtmosphereState): 'bloodMoon' | 'arcaneMoon' | undefined {
  if (state.dayPhase !== 'night') return undefined;
  const current = state.skyEvent?.current;
  return current === 'bloodMoon' || current === 'arcaneMoon' ? current : undefined;
}

export function spellMoonMultiplier(state: AtmosphereState): number {
  return activeMoon(state) === 'arcaneMoon' ? 2 : 1;
}

export function canFrenzy(actor: Actor): boolean {
  return (
    ['human', 'goblin', 'moleman', 'angel', 'goblinAngel'].includes(actor.species) &&
    actor.health?.state !== 'dead' &&
    actor.health?.state !== 'downed' &&
    actor.hostility !== 'dead' &&
    actor.hostility !== 'surrendering' &&
    !actor.flags.dead &&
    !actor.flags.eaten &&
    Boolean(actor.presence?.materialized)
  );
}

export function resistsFrenzyAgainstPlayer(actor: Actor, playerId: string): boolean {
  const opinion =
    actor.opinions[playerId] ?? (playerId === 'player' ? actor.opinions.player : undefined);
  return Boolean(
    opinion && opinion.trust >= 80 && opinion.affection >= 60 && opinion.resentment <= 20,
  );
}

export function moonAnnouncement(
  state: AtmosphereState,
): { title: string; subtitle: string; color: string } | undefined {
  switch (activeMoon(state)) {
    case 'bloodMoon':
      return {
        title: 'BLOOD MOON',
        subtitle: 'Something is terribly wrong. Survive until dawn.',
        color: '#ff555f',
      };
    case 'arcaneMoon':
      return {
        title: 'ARCANE MOON',
        subtitle: 'The night amplifies spell damage.',
        color: '#b694ff',
      };
    default:
      return undefined;
  }
}

/** One durable memory per moon, with facts upgraded only by real combat. */
export function rememberBloodMoon(
  actor: Actor,
  event: { seed: number; day: number; roomId: string },
  fact: 'survived' | 'hurt' | 'harmed' | 'killed',
  roomNumber: number,
  otherId?: string,
): Actor {
  const id = `blood-moon:${event.day}:${event.seed}`;
  const previous = actor.memory.find((memory) => memory.id === id);
  const tags = [
    ...new Set([...(previous?.tags ?? ['blood-moon', 'disaster']), `blood-moon-${fact}`]),
  ];
  const targets = [
    ...new Set([...(previous?.targetActorIds ?? []), ...(otherId ? [otherId] : [])]),
  ].slice(-8);
  if (
    previous &&
    tags.length === previous.tags.length &&
    targets.length === (previous.targetActorIds?.length ?? 0)
  )
    return actor;
  const memory: ActorMemory = {
    id,
    type: 'blood-moon',
    source: 'personal',
    roomId: event.roomId,
    summary: tags.includes('blood-moon-killed')
      ? 'I killed someone during the Blood Moon.'
      : tags.includes('blood-moon-harmed')
        ? 'I hurt someone during the Blood Moon.'
        : tags.includes('blood-moon-hurt')
          ? 'I was hurt during the Blood Moon.'
          : 'I lived through the Blood Moon.',
    intensity: tags.includes('blood-moon-killed')
      ? 90
      : tags.includes('blood-moon-hurt') || tags.includes('blood-moon-harmed')
        ? 75
        : 45,
    tags,
    targetActorIds: targets,
    createdAtRoomNumber: roomNumber,
  };
  return {
    ...actor,
    memory: [...actor.memory.filter((entry) => entry.id !== id), memory].slice(-40),
  };
}
