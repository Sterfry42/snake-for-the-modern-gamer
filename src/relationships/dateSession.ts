import type { DatingSequencePage, DatingSequenceEvent } from './datingScenarioDirector.js';
import type {
  DatingBranchChoice,
  RelationshipOutcomeTier,
  RelationshipPersonality,
  RelationshipStage,
  RelationshipTag,
} from './relationshipTypes.js';

import {
  DATE_VENUES,
  beats,
  option,
  eligibleComplications,
  farewells,
  kissLines,
  refusals,
  anotherDate,
  warmGoodnight,
  personalities,
  type DateBackdrop,
  type Venue,
  type Node,
  type ChooseComplication,
  type Beat,
} from './dateCatalog.js';

import { MAX_DATE_DECISIONS, nextEveningScene, pickDateEvent } from './datePacing.js';

export { DATE_VENUES } from './dateCatalog.js';
export type { DateBackdrop } from './dateCatalog.js';

export interface DateSession {
  id: number;
  venue: Venue;
  node: Node;
  turn: number;
  personality: RelationshipPersonality;
  stage: RelationshipStage;
  chemistry: number;
  rawChemistry: number;
  scoredTurns: number;
  completedEvents: Node[];
  extended: boolean;
  lastDecision?: string;
  memorableChoice?: { label: string; impact: number };
  backdrop: DateBackdrop;
  tags: RelationshipTag[];
  history: string[];
  ended: boolean;
  chooseComplication?: ChooseComplication;
}

export function dateTier(score: number): RelationshipOutcomeTier {
  return score >= 6
    ? 'loved'
    : score >= 2
      ? 'liked'
      : score <= -5
        ? 'hated'
        : score <= -2
          ? 'disliked'
          : 'neutral';
}

export function startDateSession(
  id: number,
  venue: Venue,
  personality: RelationshipPersonality,
  stage: RelationshipStage,
  chooseComplication?: ChooseComplication,
): DateSession {
  return {
    id,
    venue,
    personality,
    stage,
    node: 'start',
    turn: 0,
    chemistry: 0,
    rawChemistry: 0,
    scoredTurns: 0,
    completedEvents: [],
    extended: false,
    backdrop: venue,
    tags: [],
    history: [],
    ended: false,
    chooseComplication,
  };
}

export function currentDateBeat(session: DateSession): Beat {
  if (session.node === 'start') return DATE_VENUES[session.venue];
  if (session.node === 'final') {
    const established = session.stage === 'lover' || session.stage === 'married';
    return {
      ...beats.final,
      options: established
        ? [
            ...beats.final.options,
            option(
              'Plan Breakfast Together',
              [1, 2, 3, 0, 1],
              ['comfort', 'food'],
              'Tomorrow morning, then.',
              'end',
            ),
          ]
        : beats.final.options,
      line:
        (session.backdrop === 'road'
          ? 'The romantic chase has ended. You sit together on the curb, contemplating the evening’s choices.'
          : session.extended
            ? 'The night has finally grown quiet. Your date pauses before saying goodbye.'
            : farewells[session.venue]) + (established ? ' "Ready to head home, love?"' : ''),
    };
  }
  if (session.node === 'afterhours') {
    const invitations: Record<RelationshipPersonality, string> = {
      poetic:
        '“I am not ready for tonight to become a memory yet. Shall we stay out a little longer?”',
      deadpan: '“I have no particular desire to go home yet. Want to continue?”',
      hungry: '“We could go home. OR we could get one more thing to eat.”',
      regal: '“I find myself rather enjoying your company. The evening may continue, if you wish.”',
      sharp: '“That was fun. How about we make an unplanned second stop?”',
    };
    return { ...beats.afterhours, line: invitations[session.personality] };
  }
  if (session.node === 'callback' && session.lastDecision) {
    return {
      ...beats.callback,
      line: `Your date laughs about your earlier decision: “${session.lastDecision}.” They are still smiling.`,
    };
  }
  return beats[session.node];
}

function choiceId(session: DateSession, index: number | 'leave'): `branch-${string}` {
  return `branch-date-${session.id}-${session.turn}-${index}`;
}

export function datePage(session: DateSession): DatingSequencePage {
  const beat = currentDateBeat(session);
  return {
    line: beat.line,
    lineIsNarration: session.node !== 'start' && session.node !== 'refusal',
    backdrop: session.backdrop,
    dateTitle: DATE_VENUES[session.venue].title,
    chemistry: session.chemistry,
    actions: [
      ...beat.options.map((choice, index) => ({
        id: choiceId(session, index),
        label: choice.label,
      })),
      { id: choiceId(session, 'leave'), label: 'Leave', tone: 'quiet' },
    ],
  };
}

export function dateEvent(
  session: DateSession,
  reaction?: DatingSequencePage,
): DatingSequenceEvent {
  return {
    pages: [...(reaction ? [reaction] : []), datePage(session)],
    branchResults: {},
  };
}

export type DateAdvance = { reaction: DatingSequencePage; result?: DatingBranchChoice };

export function advanceDateSession(session: DateSession, id: string): DateAdvance | undefined {
  if (session.ended || session.turn >= MAX_DATE_DECISIONS) return undefined;
  const beat = currentDateBeat(session);
  const leaving = id === choiceId(session, 'leave');
  const index = beat.options.findIndex((_, i) => choiceId(session, i) === id);
  const choice = beat.options[index];
  if (!leaving && !choice) return undefined;
  const personality = personalities.indexOf(session.personality);
  const threshold = session.stage === 'lover' || session.stage === 'married' ? 1 : 4;
  const unwantedKiss = session.node === 'final' && index === 0 && session.chemistry < threshold;
  const delta = leaving ? -2 : unwantedKiss ? 0 : (choice?.scores[personality] ?? 0);
  const node = session.node;
  const label = leaving ? 'Leave' : choice!.label;
  const previousChemistry = session.chemistry;
  // Preserve the old three-decision score scale across longer dates rather than handing
  // out automatic loved outcomes simply because there were more opportunities to score.
  if (node !== 'afterhours' && !(node === 'final' && delta === 0)) {
    session.rawChemistry += delta;
    session.scoredTurns += 1;
    session.chemistry = Math.round((session.rawChemistry * 3) / Math.max(3, session.scoredTurns));
  }
  session.completedEvents = [...session.completedEvents, node];
  session.history = [...session.history, label];
  session.lastDecision = label;
  if (
    node !== 'start' &&
    node !== 'final' &&
    node !== 'afterhours' &&
    !leaving &&
    Math.abs(delta) > (session.memorableChoice?.impact ?? -1)
  ) {
    session.memorableChoice = { label, impact: Math.abs(delta) };
  }
  session.tags = [
    ...new Set([...session.tags, ...(leaving ? ['avoidance' as const] : choice!.tags)]),
  ];
  session.turn += 1;
  let line = leaving
    ? 'Oh. I suppose that is the end of the evening.'
    : typeof choice!.reaction === 'string'
      ? choice!.reaction
      : choice!.reaction[personality]!;
  let next = leaving ? 'end' : choice!.next;
  if (choice?.crime && delta < 0) {
    next = 'refusal';
    line = 'You want to do WHAT? Absolutely not.';
  } else if (choice?.backdrop) session.backdrop = choice.backdrop;
  if (node === 'afterhours' && !leaving && next !== 'final') session.extended = true;
  if (node === 'start' && !leaving && !choice?.crime) {
    next = pickDateEvent(session, eligibleComplications(session.venue, label));
  }
  if (node === 'refusal' && next === 'final') session.backdrop = session.venue;
  if ((session.chemistry <= -5 || delta <= -5) && next !== 'refusal' && !leaving) {
    next = 'end';
    line += ' I am going home. This date is over.';
  } else if (node === 'final' && !leaving) {
    const kiss = index === 0;
    if (kiss) {
      line =
        previousChemistry >= threshold
          ? kissLines[session.personality]
          : refusals[session.personality];
    } else if (index === 1)
      line = previousChemistry >= 2 ? anotherDate[session.personality] : 'Perhaps. Let us see.';
    else if (index === 3) {
      line =
        previousChemistry >= 0
          ? 'Breakfast it is. I am looking forward to it.'
          : 'Maybe we should have some time apart first.';
    } else
      line =
        previousChemistry >= 5
          ? warmGoodnight[session.personality]
          : previousChemistry < 0
            ? 'Goodnight. I think we both need some space.'
            : 'Goodnight, snake. Get home safely.';
  }
  if (next === 'final' && node !== 'final') {
    next = nextEveningScene(session);
  } else if (
    next !== 'end' &&
    next !== 'start' &&
    next !== 'final' &&
    next !== 'afterhours' &&
    next !== 'refusal' &&
    next !== 'cops' &&
    node !== 'start'
  ) {
    // Explicit authored edges take precedence over automatic pacing. Record their appearance
    // in the same player-wide rotation, but never re-offer a completed scene.
    if (session.completedEvents.includes(next)) next = nextEveningScene(session);
    else next = pickDateEvent(session, [next]);
  }
  if (next !== 'end' && session.turn >= MAX_DATE_DECISIONS - 1) next = 'final';
  const reaction: DatingSequencePage = {
    line,
    lineIsNarration: node === 'final' && index === 0 && previousChemistry >= threshold,
    backdrop: session.backdrop,
    dateTitle: DATE_VENUES[session.venue].title,
    chemistry: session.chemistry,
    juiceTier: dateTier(delta * 2),
  };
  if (next !== 'end') {
    session.node = next;
    if (
      session.extended &&
      (next === 'lasttrain' || next === 'moonlight' || next === 'nightmarket')
    ) {
      session.backdrop = 'nightwalk';
    }
    if (
      session.venue === 'fair' &&
      next !== 'heights' &&
      (session.backdrop === 'wheel' || session.backdrop === 'cake')
    ) {
      session.backdrop = 'fair';
    }
    return { reaction };
  }
  session.ended = true;
  const score =
    delta <= -5
      ? Math.min(-5, session.chemistry)
      : !leaving && node !== 'final' && choice?.next === 'end'
        ? Math.min(-2, session.chemistry)
        : leaving
          ? Math.min(0, session.chemistry)
          : session.chemistry;
  const tier = dateTier(score);
  // The relationship popup and persistent memory need a readable recap, not ten
  // arrows of button labels. Preserve the activity and most consequential decision.
  const highlights = [session.history[0], session.memorableChoice?.label].filter(
    (value): value is string => Boolean(value),
  );
  const summary = `${DATE_VENUES[session.venue].title} — ${[...new Set(highlights)].join(' / ')}. ${line}`;
  return {
    reaction,
    result: {
      id: `date-${session.venue}`,
      label: DATE_VENUES[session.venue].title,
      line: summary,
      tags: session.tags,
      targetTier: tier,
      outcomeLines: { [tier]: summary },
    },
  };
}
