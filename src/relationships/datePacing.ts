import type { Complication, Node, Venue } from './dateCatalog.js';
import type { DateSession } from './dateSession.js';

type Kind = 'activity' | 'social' | 'conflict' | 'romantic' | 'quiet' | 'absurd';
type EventRule = {
  id: Complication;
  kind: Kind;
  minChemistry?: number;
  maxChemistry?: number;
  established?: boolean;
};
const event = (
  id: Complication,
  kind: Kind,
  extra: Omit<EventRule, 'id' | 'kind'> = {},
): EventRule => ({ id, kind, ...extra });

/** Later scenes are deliberately separate from opening-only incidents (e.g. a stuck wheel). */
const venueEvents: Record<Venue, readonly EventRule[]> = {
  fair: [
    event('fairgames', 'activity'),
    event('fairvendor', 'absurd'),
    event('enemy', 'social'),
    event('prize', 'activity'),
    event('fireworks', 'romantic', { minChemistry: 1 }),
  ],
  restaurant: [
    event('restaurantmusic', 'romantic'),
    event('restaurantmanners', 'social'),
    event('restaurantorder', 'activity'),
    event('dessert', 'activity'),
    event('toast', 'social'),
  ],
  picnic: [
    event('picnicclouds', 'quiet'),
    event('picnicwind', 'conflict'),
    event('picnicdog', 'social'),
    event('blanket', 'romantic', { minChemistry: 1 }),
    event('ants', 'absurd'),
  ],
  cinema: [
    event('cinemaposter', 'activity'),
    event('cinemareview', 'quiet'),
    event('cinemaqueue', 'social'),
  ],
  museum: [
    event('museumstatue', 'quiet'),
    event('museumguide', 'social'),
    event('museumgift', 'activity'),
    event('enemy', 'conflict'),
  ],
  beach: [
    event('beachshells', 'romantic'),
    event('beachvolleyball', 'activity'),
    event('beachsunset', 'quiet', { minChemistry: 1 }),
    event('message', 'absurd'),
    event('rain', 'conflict'),
  ],
  casino: [
    event('casinodice', 'activity'),
    event('casinowinner', 'social'),
    event('casinobar', 'quiet'),
    event('luck', 'romantic', { minChemistry: 1 }),
  ],
  furniture: [
    event('furnituremaze', 'conflict'),
    event('furniturelamp', 'absurd'),
    event('furnituresofa', 'quiet'),
    event('assembly', 'activity'),
    event('showroom', 'romantic', { minChemistry: 1 }),
  ],
  aquarium: [
    event('aquariumray', 'quiet'),
    event('aquariumgift', 'activity'),
    event('aquariumtank', 'social'),
    event('tunnel', 'absurd'),
  ],
  karaoke: [
    event('karaokecrowd', 'social'),
    event('karaokefinale', 'absurd'),
    event('karaokewater', 'quiet'),
    event('dedication', 'romantic', { minChemistry: 1 }),
  ],
};

const shared: readonly EventRule[] = [
  event('handhold', 'romantic', { minChemistry: 1 }),
  event('sharedstory', 'quiet'),
  event('silence', 'quiet'),
  event('strangerhelp', 'social'),
  event('mistaken', 'social'),
  event('challenge', 'activity'),
  event('lostitem', 'conflict'),
  event('apology', 'conflict', { maxChemistry: 0 }),
  event('resetplan', 'conflict', { maxChemistry: 0 }),
  event('awkwardpause', 'quiet', { maxChemistry: 0 }),
  event('callback', 'romantic', { minChemistry: 2 }),
  event('future', 'quiet', { established: true, minChemistry: 0 }),
];

// Classify opening and explicit follow-up nodes so consecutive scenes need not be the same kind.
const kinds: Partial<Record<Node, Kind>> = {
  enemy: 'conflict',
  bear: 'conflict',
  bill: 'conflict',
  rain: 'conflict',
  private: 'romantic',
  prize: 'activity',
  heights: 'conflict',
  dessert: 'activity',
  toast: 'social',
  ants: 'absurd',
  blanket: 'romantic',
  credits: 'quiet',
  armrest: 'romantic',
  portrait: 'quiet',
  prophecy: 'absurd',
  sandcastle: 'activity',
  message: 'quiet',
  jackpot: 'activity',
  luck: 'romantic',
  showroom: 'romantic',
  assembly: 'activity',
  photograph: 'social',
  penguin: 'romantic',
  jellyfish: 'quiet',
  tunnel: 'absurd',
  duet: 'activity',
  solo: 'social',
  dedication: 'romantic',
  tide: 'conflict',
  domestic: 'social',
};
for (const rule of [...Object.values(venueEvents).flat(), ...shared]) kinds[rule.id] ??= rule.kind;

export const MAX_DATE_DECISIONS = 12;
const endingOnly = new Set<Node>(['start', 'final', 'afterhours']);
export function dateEventCount(session: DateSession): number {
  return session.completedEvents.filter((id) => !endingOnly.has(id)).length;
}

function eligible(session: DateSession, rule: EventRule): boolean {
  return (
    !session.completedEvents.includes(rule.id) &&
    (rule.minChemistry === undefined || session.chemistry >= rule.minChemistry) &&
    (rule.maxChemistry === undefined || session.chemistry <= rule.maxChemistry) &&
    (!rule.established || session.stage === 'lover' || session.stage === 'married') &&
    // Keep ordering and performance-dependent scenes consistent with earlier choices.
    (rule.id !== 'restaurantorder' || !session.completedEvents.includes('dessert')) &&
    (rule.id !== 'karaokefinale' || session.completedEvents.includes('duet')) &&
    // This event promises a callback to an actual choice, not a hypothetical memory.
    (rule.id !== 'callback' ||
      (dateEventCount(session) >= 2 &&
        session.tags.some((tag) => tag === 'play' || tag === 'joy' || tag === 'dramatic')))
  );
}

export function pickDateEvent(
  session: DateSession,
  candidates: readonly Complication[],
): Complication {
  return session.chooseComplication?.(candidates) ?? candidates[0]!;
}

/** An authored terminal-to-finale transition returns control here; hard exits never do. */
export function nextEveningScene(session: DateSession): Node {
  const count = dateEventCount(session);
  if (session.turn >= MAX_DATE_DECISIONS - 1 || session.node === 'afterhours') return 'final';
  // The chase is a contained comic route. No inexplicable return to the restaurant afterward.
  if (session.node === 'cops' || session.backdrop === 'road') return 'final';
  if (session.extended) {
    const prior = session.completedEvents.filter((node) =>
      ['latecafe', 'nightwalk', 'lasttrain', 'moonlight', 'nightmarket'].includes(node),
    );
    if (prior.length >= 2 || session.chemistry < 1) return 'final';
    const remaining: Complication[] = ['lasttrain', 'moonlight', 'nightmarket'];
    return pickDateEvent(
      session,
      remaining.filter((id) => !session.completedEvents.includes(id)),
    );
  }

  // Some choices end the venue physically (e.g. paying the bill); they do not return to earlier scenes.
  if (session.node === 'bill') return session.chemistry >= 5 ? 'afterhours' : 'final';
  const target =
    session.chemistry < -1 ? 2 : session.chemistry < 1 ? 3 : session.chemistry < 4 ? 4 : 5;
  // The restaurant bill is a late event rather than an opening activity.
  if (
    session.venue === 'restaurant' &&
    count >= target - 1 &&
    !session.completedEvents.includes('bill')
  ) {
    return pickDateEvent(session, ['bill']);
  }
  if (count >= target) return session.chemistry >= 5 ? 'afterhours' : 'final';

  const local = venueEvents[session.venue].filter((rule) => eligible(session, rule));
  const repairIds: readonly Node[] = ['apology', 'resetplan', 'awkwardpause'];
  const alreadyRepaired = session.completedEvents.some((node) => repairIds.includes(node));
  const common = shared.filter(
    (rule) => eligible(session, rule) && (!alreadyRepaired || !repairIds.includes(rule.id)),
  );
  // Alternate between local scenes and portable relationship moments; prioritize a reset after friction.
  const repairs = common.filter((rule) => repairIds.includes(rule.id));
  if (session.chemistry < 0 && repairs.length) {
    return pickDateEvent(
      session,
      repairs.map((rule) => rule.id),
    );
  }
  const previous = kinds[session.node];
  const preferred = count % 2 === 1 ? local : [...common, ...local];
  const pool = preferred.length ? preferred : [...local, ...common];
  if (!pool.length) return 'final';
  const different = pool.filter((rule) => rule.kind !== previous);
  const varied = different.length ? different : pool;
  // Ensure a warm evening gets a real romantic/quiet moment before the closing scene.
  const intimacy = varied.filter((rule) => rule.kind === 'romantic' || rule.kind === 'quiet');
  const candidates =
    count >= 2 &&
    session.chemistry >= 2 &&
    intimacy.length &&
    !session.completedEvents.some((node) => kinds[node] === 'romantic' || kinds[node] === 'quiet')
      ? intimacy
      : varied;
  return pickDateEvent(
    session,
    candidates.map((rule) => rule.id),
  );
}
