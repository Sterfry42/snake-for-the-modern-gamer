import type { Actor } from '../actors/actorTypes.js';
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
  return ['human', 'goblin', 'moleman', 'angel', 'goblinAngel'].includes(actor.species) &&
    actor.health?.state !== 'dead' && actor.health?.state !== 'downed' &&
    actor.hostility !== 'dead' && actor.hostility !== 'surrendering' &&
    !actor.flags.dead && !actor.flags.eaten && Boolean(actor.presence?.materialized);
}

export function resistsFrenzyAgainstPlayer(actor: Actor, playerId: string): boolean {
  const opinion = actor.opinions[playerId] ?? (playerId === 'player' ? actor.opinions.player : undefined);
  return Boolean(opinion && opinion.trust >= 80 && opinion.affection >= 60 && opinion.resentment <= 20);
}

export function moonAnnouncement(state: AtmosphereState): { title: string; subtitle: string; color: string } | undefined {
  switch (activeMoon(state)) {
    case 'bloodMoon': return { title: 'BLOOD MOON', subtitle: 'Something is terribly wrong. Survive until dawn.', color: '#ff555f' };
    case 'arcaneMoon': return { title: 'ARCANE MOON', subtitle: 'The night amplifies spell damage.', color: '#b694ff' };
    default: return undefined;
  }
}
