import type { Actor, ActorMemory, ActorOpinion } from '../actors/actorTypes.js';

/** Apply a real social experience to the durable opinion, not only a transient mood. */
export function creditPersonalExperience(
  actor: Actor,
  playerId: string,
  trust: number,
  affection: number,
): Actor {
  const prior = actor.opinions[playerId] ??
    actor.opinions.player ?? {
      targetId: playerId,
      trust: actor.mood.trust,
      affection: actor.mood.affection,
      respect: 0,
      fear: actor.mood.fear,
      resentment: actor.mood.anger,
      attraction: 0,
      debt: 0,
    };
  const clamp = (value: number) => Math.max(-100, Math.min(100, value));
  return {
    ...actor,
    mood: {
      ...actor.mood,
      trust: clamp(actor.mood.trust + trust),
      affection: clamp(actor.mood.affection + affection),
    },
    opinions: {
      ...actor.opinions,
      [playerId]: {
        ...prior,
        targetId: playerId,
        trust: clamp(prior.trust + trust),
        affection: clamp(prior.affection + affection),
        respect: clamp(prior.respect + Math.round(trust / 2)),
      },
    },
  };
}

/** Remove only actual possessions. Invalid or insufficient requests do nothing. */
export function takeActorItem(actor: Actor, itemId: string, count = 1): Actor | undefined {
  if (!Number.isSafeInteger(count) || count <= 0 || (actor.inventory?.[itemId] ?? 0) < count)
    return undefined;
  const inventory = { ...actor.inventory };
  const remaining = (inventory[itemId] ?? 0) - count;
  if (remaining === 0) delete inventory[itemId];
  else inventory[itemId] = remaining;
  return { ...actor, inventory };
}

const personalTypes = ['player-aid', 'shared-travel'] as const;
type PersonalType = (typeof personalTypes)[number];

export interface PersonalReport {
  originId: string;
  originName: string;
  subjectId: string;
  kind: PersonalType;
  hops: number;
}

/** Only attributable firsthand events or our own bounded reports can become personal gossip. */
export function personalReport(actor: Actor, memory: ActorMemory): PersonalReport | undefined {
  if (memory.type === 'personal-gossip') {
    if (memory.source !== 'heard' || memory.targetActorIds?.length !== 1) return undefined;
    const tag = (prefix: string) =>
      memory.tags.find((value) => value.startsWith(prefix))?.slice(prefix.length);
    const originId = tag('origin:');
    const originName = tag('origin-name:');
    const subjectId = memory.targetActorIds?.[0];
    const kind = tag('personal-kind:');
    const hops = Number(tag('hops:'));
    if (
      !originId ||
      !originName ||
      !subjectId ||
      !personalTypes.includes(kind as PersonalType) ||
      !Number.isInteger(hops) ||
      hops < 1 ||
      hops >= 3
    )
      return undefined;
    return { originId, originName, subjectId, kind: kind as PersonalType, hops };
  }
  if (
    memory.source !== 'personal' ||
    !personalTypes.includes(memory.type as PersonalType) ||
    memory.targetActorIds?.length !== 1
  )
    return undefined;
  return {
    originId: actor.id,
    originName: actor.displayName,
    subjectId: memory.targetActorIds[0]!,
    kind: memory.type as PersonalType,
    hops: 0,
  };
}

export function reportKey(report: PersonalReport): string {
  return `personal-report:${report.originId}:${report.subjectId}:${report.kind}`;
}

export function canHearPersonalReport(
  source: Actor,
  target: Actor,
  report: PersonalReport,
): boolean {
  if (
    source.id === target.id ||
    target.id === report.originId ||
    target.id === report.subjectId ||
    source.health?.state === 'dead' ||
    source.health?.state === 'downed' ||
    source.flags.dead ||
    source.flags.eaten ||
    target.health?.state === 'dead' ||
    target.health?.state === 'downed' ||
    target.flags.dead ||
    target.flags.eaten ||
    target.hostility === 'hostile' ||
    target.playerHostility?.state === 'hostile'
  )
    return false;
  const key = reportKey(report);
  if (
    target.memory.some((entry) => entry.id === key) ||
    (Array.isArray(target.flags.personalReportsHeard) &&
      target.flags.personalReportsHeard.includes(key))
  )
    return false;
  // Firsthand experiences are shared with trusted contacts; secondhand stories
  // can travel through ordinary acquaintances as well, but lose intensity.
  const link = source.relationships.find((entry) => entry.actorId === target.id);
  return (
    Boolean(
      link &&
      ['family', 'spouse', 'friend', 'lover', 'factionAlly'].includes(link.relationship) &&
      link.strength >= 25,
    ) ||
    (report.hops > 0 && Boolean(link && link.strength >= 10)) ||
    // Sociable eyewitnesses can tell an ordinary nearby traveler. This still
    // requires a real conversation, not a broadcast to the registry.
    (!link &&
      report.hops === 0 &&
      source.personality.some((tag) => tag === 'kind' || tag === 'nosy' || tag === 'sentimental') &&
      target.species === source.species &&
      target.mood.fear < 35)
  );
}

export function makePersonalReportMemory(
  report: PersonalReport,
  roomId: string,
  roomNumber: number,
): ActorMemory {
  return {
    id: reportKey(report),
    type: 'personal-gossip',
    source: 'heard',
    summary:
      report.kind === 'player-aid'
        ? `${report.originName} said the snake helped them with a healing potion.`
        : `${report.originName} said they traveled with the snake.`,
    intensity: Math.max(20, 45 - report.hops * 10),
    roomId,
    targetActorIds: [report.subjectId],
    tags: [
      'rumor',
      'gossip',
      'personal-report',
      `origin:${report.originId}`,
      `origin-name:${report.originName}`,
      `personal-kind:${report.kind}`,
      `hops:${report.hops + 1}`,
    ],
    createdAtRoomNumber: roomNumber,
  };
}

export function opinionAfterReport(actor: Actor, report: PersonalReport): ActorOpinion {
  const existing =
    actor.opinions[report.subjectId] ??
    (report.subjectId === 'player' ? actor.opinions.player : undefined);
  const opinion = existing ?? {
    targetId: report.subjectId,
    trust: 0,
    fear: 0,
    respect: 0,
    affection: 0,
    resentment: 0,
    attraction: 0,
    debt: 0,
  };
  const bonus = Math.max(1, 6 - report.hops * 2);
  return {
    ...opinion,
    trust: Math.min(100, opinion.trust + bonus),
    respect: Math.min(100, opinion.respect + bonus),
  };
}

/** A camp consumes real inventory; no repeated healing or food creation on each tick. */
export function campMeal(actor: Actor): Actor {
  if (
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.flags.dead ||
    actor.flags.eaten ||
    (actor.inventory?.['raw-meat'] ?? 0) <= 0
  )
    return actor;
  return {
    ...actor,
    inventory: {
      ...actor.inventory,
      'raw-meat': actor.inventory!['raw-meat']! - 1,
      'cooked-meat': (actor.inventory?.['cooked-meat'] ?? 0) + 1,
    },
  };
}

export function campEat(actor: Actor): Actor {
  if (
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.flags.dead ||
    actor.flags.eaten ||
    (actor.inventory?.['cooked-meat'] ?? 0) <= 0
  )
    return actor;
  return {
    ...actor,
    inventory: { ...actor.inventory, 'cooked-meat': actor.inventory!['cooked-meat']! - 1 },
    needs: { ...actor.needs, food: Math.max(0, actor.needs.food - 45) },
  };
}

export function campRest(actor: Actor): Actor {
  if (
    !actor.health ||
    actor.health.state === 'dead' ||
    actor.health.state === 'downed' ||
    actor.health.current <= 0 ||
    actor.flags.dead ||
    actor.flags.eaten
  )
    return actor;
  const current = Math.min(actor.health.max, actor.health.current + 1);
  return {
    ...actor,
    health: {
      ...actor.health,
      current,
      state: current === actor.health.max ? 'healthy' : 'wounded',
    },
    needs: {
      ...actor.needs,
      rest: Math.max(0, actor.needs.rest - 40),
      social: Math.max(0, actor.needs.social - 15),
    },
    mood: { ...actor.mood, stress: Math.max(0, actor.mood.stress - 10) },
  };
}

/** A nightly camp action is counted once. Both ambient travelers and frontier
 * parties use the same inventory/recovery primitives. */
export function recoverAtFrontierCamp(actor: Actor, day: number, sentry: boolean): Actor {
  if (
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.flags.dead ||
    actor.flags.eaten ||
    actor.hostility === 'surrendering' ||
    actor.goal?.reason !== 'frontier-camp'
  )
    return actor;
  let next = actor;
  if (actor.flags.frontierMealDay !== day) {
    next = actor.needs.food >= 25 ? campEat(campMeal(actor)) : actor;
    next = { ...next, flags: { ...next.flags, frontierMealDay: day } };
  }
  if (!sentry && actor.flags.frontierRestDay !== day && actor.activity?.kind === 'sleeping') {
    next = campRest(next);
    next = { ...next, flags: { ...next.flags, frontierRestDay: day } };
  }
  return next;
}

/** A transient camp prop lives on its owning Actor, not on generated terrain. */
export function ambientCampfire(
  actor: Actor,
  roomId: string,
): { x: number; y: number } | undefined {
  const fire = actor.flags.ambientCampfire;
  if (
    actor.flags.ambientKind !== 'camp' ||
    !actor.flags.ambientEncounterId ||
    Number(actor.flags.ambientCampPhase ?? 0) < 1 ||
    actor.health?.state === 'dead' ||
    actor.health?.state === 'downed' ||
    actor.flags.dead ||
    actor.flags.eaten ||
    actor.presence?.roomId !== roomId ||
    !fire ||
    typeof fire !== 'object' ||
    !('x' in fire) ||
    !('y' in fire) ||
    typeof fire.x !== 'number' ||
    typeof fire.y !== 'number' ||
    !Number.isInteger(fire.x) ||
    !Number.isInteger(fire.y)
  )
    return undefined;
  return { x: fire.x, y: fire.y };
}
