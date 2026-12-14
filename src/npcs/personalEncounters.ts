import type { Actor } from '../actors/actorTypes.js';

export interface PersonalHistory {
  lastDay: number;
  lastRoomId: string;
  meetings: number;
  disposition: number;
  worstDisposition: number;
  bestDisposition: number;
  lastVisitDay?: number;
  departed?: boolean;
}

export interface PendingNemesis {
  actorId: string;
  dueDay: number;
  phase: 'resurrection' | 'revenge' | 'escape' | 'grudge';
  victimName?: string;
}

export function personalDisposition(actor: Actor, playerId: string): number {
  const opinion = actor.opinions[playerId] ?? actor.opinions.player;
  return opinion
    ? Math.round((opinion.trust + opinion.affection + opinion.respect) / 3 - opinion.resentment)
    : Math.round((actor.mood.trust + actor.mood.affection) / 2 - actor.mood.anger);
}

export function recordPersonalMeeting(
  previous: PersonalHistory | undefined,
  day: number,
  roomId: string,
  disposition: number,
): PersonalHistory {
  return {
    lastDay: day,
    lastRoomId: roomId,
    meetings:
      (previous?.meetings ?? 0) +
      (!previous || previous.lastDay !== day || previous.lastRoomId !== roomId ? 1 : 0),
    disposition,
    worstDisposition: Math.min(previous?.worstDisposition ?? disposition, disposition),
    bestDisposition: Math.max(previous?.bestDisposition ?? disposition, disposition),
    lastVisitDay: previous?.lastVisitDay,
    departed: false,
  };
}

/** Events tied to a particular player can drive later visits without farming Talk. */
function hasPersonalExperience(
  actor: Actor,
  playerId: string,
  type: 'player-aid' | 'shared-travel',
): boolean {
  return actor.memory.some(
    (entry) =>
      entry.type === type &&
      (entry.targetActorIds?.includes(playerId) ||
        (type === 'player-aid' && playerId === 'player' && !entry.targetActorIds?.length)),
  );
}

export function reunionLine(
  previous: PersonalHistory | undefined,
  actor: Actor,
  playerId: string,
  day: number,
): string | undefined {
  if (!previous?.departed || day - previous.lastDay < 1) return undefined;
  const disposition = personalDisposition(actor, playerId);
  if (previous.worstDisposition <= -12 && disposition >= 12 && previous.disposition < 12) {
    return actor.relationships.some((link) => link.relationship === 'spouse')
      ? "I told my spouse you were trouble. They've been insufferable about how wrong I was."
      : "I'll admit it. I had you pegged wrong. Been telling people that, too.";
  }
  if (previous.bestDisposition >= 12 && disposition <= -12 && previous.disposition > -12) {
    return "I defended you when people said you were dangerous. Made me look like an idiot, didn't you?";
  }
  if (disposition <= -12 && day - previous.lastDay >= 2)
    return 'Oh, absolutely not. I remember you.';
  if (day - previous.lastDay >= 3 && disposition >= 12) {
    if (hasPersonalExperience(actor, playerId, 'player-aid')) {
      return actor.personality.includes('deadpan')
        ? 'You again. Still alive, thanks to that potion of yours.'
        : 'There you are! I never forgot that potion you gave me.';
    }
    if (hasPersonalExperience(actor, playerId, 'shared-travel')) {
      return 'Well, look who it is! Remember when we traveled together?';
    }
    return actor.personality.includes('kind') || actor.personality.includes('sentimental')
      ? 'THERE you are! I thought something had happened to you.'
      : "Well, look who's still alive. Good to see you.";
  }
  return undefined;
}

export function canPersonalVisit(
  actor: Actor,
  history: PersonalHistory | undefined,
  playerId: string,
  day: number,
  roomId: string,
): boolean {
  return Boolean(
    history &&
    (history.meetings >= 2 ||
      hasPersonalExperience(actor, playerId, 'player-aid') ||
      hasPersonalExperience(actor, playerId, 'shared-travel')) &&
    day - history.lastDay >= 2 &&
    (history.lastVisitDay === undefined || day - history.lastVisitDay >= 5) &&
    actor.knownToPlayer &&
    actor.currentRoomId !== roomId &&
    actor.homeRoomId !== roomId &&
    actor.health?.state !== 'dead' &&
    actor.health?.state !== 'downed' &&
    !actor.flags.dead &&
    !actor.flags.eaten &&
    !actor.flags.regionalLawPlayerId &&
    !actor.flags.companionPlayerId &&
    !actor.flags.ambientEncounterId &&
    actor.goal?.kind !== 'attackActor' &&
    actor.goal?.kind !== 'seekPlayer' &&
    (actor.goal?.priority ?? 0) < 55 &&
    actor.hostility !== 'surrendering' &&
    actor.hostility !== 'hostile' &&
    actor.hostility !== 'fleeing' &&
    actor.playerHostility?.state !== 'hostile' &&
    ['human', 'goblin', 'moleman'].includes(actor.species) &&
    personalDisposition(actor, playerId) >= 12,
  );
}

export function snapshotPersonalDisposition(
  history: PersonalHistory,
  disposition: number,
): PersonalHistory {
  return {
    ...history,
    departed: true,
    disposition,
    worstDisposition: Math.min(history.worstDisposition, disposition),
    bestDisposition: Math.max(history.bestDisposition, disposition),
  };
}

export function dueNemesis(
  pending: readonly PendingNemesis[],
  day: number,
): PendingNemesis | undefined {
  let earliest: PendingNemesis | undefined;
  for (const entry of pending) {
    if (entry.dueDay <= day && (!earliest || entry.dueDay < earliest.dueDay)) earliest = entry;
  }
  return earliest;
}
