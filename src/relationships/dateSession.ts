import type { DatingSequencePage, DatingSequenceEvent } from './datingScenarioDirector.js';
import type {
  DatingBranchChoice,
  RelationshipOutcomeTier,
  RelationshipPersonality,
  RelationshipStage,
  RelationshipTag,
} from './relationshipTypes.js';

export type DateBackdrop =
  | 'fair'
  | 'wheel'
  | 'cake'
  | 'road'
  | 'restaurant'
  | 'picnic'
  | 'cinema'
  | 'museum'
  | 'beach'
  | 'casino'
  | 'furniture';
type Venue =
  | 'fair'
  | 'restaurant'
  | 'picnic'
  | 'cinema'
  | 'museum'
  | 'beach'
  | 'casino'
  | 'furniture';
type Node = 'start' | 'enemy' | 'bear' | 'bill' | 'rain' | 'private' | 'cops' | 'refusal' | 'final';
type Scores = readonly [number, number, number, number, number];
const personalities: readonly RelationshipPersonality[] = [
  'poetic',
  'deadpan',
  'hungry',
  'regal',
  'sharp',
];
const pleasant: Scores = [1, 1, 1, 1, 1];

interface Option {
  label: string;
  scores: Scores;
  tags: RelationshipTag[];
  reaction: string | readonly [string, string, string, string, string];
  next: Node | 'end';
  backdrop?: DateBackdrop;
  crime?: boolean;
}
interface Beat {
  line: string;
  options: readonly Option[];
}
interface VenueDefinition extends Beat {
  title: string;
}
const option = (
  label: string,
  scores: Scores,
  tags: RelationshipTag[],
  reaction: Option['reaction'],
  next: Option['next'],
  backdrop?: DateBackdrop,
  crime = false,
): Option => ({ label, scores, tags, reaction, next, backdrop, crime });

export const DATE_VENUES: Record<Venue, VenueDefinition> = {
  fair: {
    title: 'Date at the State Fair',
    line: 'So, what do you want to do first?',
    options: [
      option(
        'Ferris Wheel',
        pleasant,
        ['joy'],
        'Oh! Look how tiny everybody is from up here!',
        'enemy',
        'wheel',
      ),
      option(
        'Funnel Cake',
        [1, 1, 3, 1, 1],
        ['food', 'comfort'],
        [
          'Sugar falling like snow. Lovely.',
          'Competently fried.',
          'THIS IS INCREDIBLE.',
          'A surprisingly dignified pastry.',
          'Worth every coin.',
        ],
        'enemy',
        'cake',
      ),
      option(
        'Steal Someone’s Car',
        [-3, 1, -3, -4, 3],
        ['recklessness', 'danger'],
        'I call shotgun!',
        'cops',
        'road',
        true,
      ),
    ],
  },
  restaurant: {
    title: 'Date at a Fancy Restaurant',
    line: 'The waiter has brought a menu with no prices. What do we order?',
    options: [
      option(
        'Something Romantic',
        [3, 0, 1, 2, 0],
        ['dramatic'],
        'Well, this is rather lovely.',
        'bill',
      ),
      option('Everything', [0, -1, 3, 1, -1], ['food'], 'A feast! May the table survive.', 'bill'),
      option(
        'The Cheapest Thing',
        [0, 2, -1, -1, 3],
        ['pragmatic'],
        'An economical evening, apparently.',
        'bill',
      ),
    ],
  },
  picnic: {
    title: 'Date at a Picnic',
    line: 'I packed a blanket. Where shall we sit?',
    options: [
      option(
        'Under the Trees',
        [2, 1, 1, 0, 0],
        ['privateAffection'],
        'This is peaceful. Suspiciously peaceful.',
        'bear',
      ),
      option('By the River', [2, 1, 1, 1, 0], ['comfort'], 'Listen to that water. Lovely.', 'bear'),
      option('Near the Food', [0, 1, 3, 0, 1], ['food'], 'A strategic position.', 'bear'),
    ],
  },
  cinema: {
    title: 'Date at the Movies',
    line: 'Which film are we seeing? I refuse to watch three hours of snake exposition.',
    options: [
      option(
        'Romantic Comedy',
        [3, -1, 1, 1, 0],
        ['dramatic', 'play'],
        'I promise not to critique the kissing scenes.',
        'private',
      ),
      option(
        'Action Movie',
        [0, 2, 0, 3, 1],
        ['danger'],
        'Excellent. That explosion felt personal.',
        'private',
      ),
      option(
        'Popcorn Documentary',
        [0, 1, 3, -1, 0],
        ['food'],
        'Finally, cinema with substance.',
        'private',
      ),
    ],
  },
  museum: {
    title: 'Date at the Museum',
    line: 'The curator says the crown is priceless. What catches your eye?',
    options: [
      option(
        'The Love Letters',
        [3, 1, 0, 1, 0],
        ['privateAffection'],
        'Imagine being loved for centuries.',
        'enemy',
      ),
      option(
        'The Royal Crown',
        [1, 0, 0, 3, 1],
        ['ambition'],
        'It would look excellent on me.',
        'enemy',
      ),
      option(
        'Steal the Crown',
        [-3, 1, -2, -4, 3],
        ['recklessness'],
        'We are going to need an exit.',
        'cops',
        'road',
        true,
      ),
    ],
  },
  beach: {
    title: 'Date at the Beach',
    line: 'I brought sunscreen. What are we doing?',
    options: [
      option('Build a Sandcastle', [2, 2, 1, 2, 0], ['play'], 'A palace fit for two.', 'rain'),
      option(
        'Lie in the Sun',
        [1, 1, 2, 1, 0],
        ['comfort'],
        'Doing absolutely nothing is underrated.',
        'rain',
      ),
      option(
        'Race into the Sea',
        [1, 0, 0, 2, 1],
        ['bravery'],
        'Last one in has to buy dinner!',
        'rain',
      ),
    ],
  },
  casino: {
    title: 'Date at the Casino',
    line: 'We have imaginary chips and very real romantic stakes. Play what?',
    options: [
      option('Blackjack', [0, 2, 0, 1, 3], ['clever'], 'A respectable choice.', 'private'),
      option('Slot Machines', [1, -1, 1, 0, 1], ['play'], 'Look at the lights!', 'private'),
      option(
        'Cheat at Cards',
        [-2, 0, -2, -4, 3],
        ['clever', 'recklessness'],
        'That guard is looking right at us.',
        'cops',
        'road',
        true,
      ),
    ],
  },
  furniture: {
    title: 'Date at the Furniture Megastore',
    line: 'This place has its own river of people. Which department first?',
    options: [
      option(
        'Look at Beds',
        [2, 0, 1, 1, 0],
        ['privateAffection'],
        'A rather forward suggestion, snake.',
        'private',
      ),
      option('The Meatballs', [1, 1, 3, 0, 1], ['food'], 'This is why we came.', 'enemy'),
      option(
        'Design Our Home',
        [2, 2, 1, 2, 1],
        ['commitment'],
        'You really see us living together?',
        'private',
      ),
    ],
  },
};

const beats: Record<Exclude<Node, 'start'>, Beat> = {
  enemy: {
    line: 'Oh no. That is someone I absolutely cannot stand. Please do not make me talk to them.',
    options: [
      option(
        'Excuse Your Date',
        [3, 2, 3, 1, 1],
        ['protective', 'comfort'],
        'Thank you. I really wanted to get away.',
        'final',
      ),
      option(
        'Leave Them There',
        [-4, -2, -3, -1, 1],
        ['avoidance', 'selfPreserving'],
        [
          'You left me alone with them?',
          'Efficient, if a little rude.',
          'You did not even take me with you.',
          'I can handle myself, but really?',
          'Smart. That conversation was a trap.',
        ],
        'final',
      ),
      option(
        'Provoke Them',
        [-1, 0, -2, 3, 3],
        ['bravery', 'dramatic'],
        [
          'Was that truly necessary?',
          'Interesting approach.',
          'Now nobody can enjoy dinner.',
          'HA! I have wanted to say that for years.',
          'Beautiful. Absolutely vicious.',
        ],
        'final',
      ),
      option(
        'Eat the Person',
        [-5, -3, 3, -4, 1],
        ['violence', 'food'],
        [
          'I cannot believe what I just witnessed.',
          'That was not a solution I had considered.',
          'Well. That solves dinner.',
          'You are a public disgrace.',
          'A surprisingly decisive negotiation.',
        ],
        'final',
      ),
    ],
  },
  bear: {
    line: 'A bear emerges from the bushes, snarling. Your date calmly sets down their drink.',
    options: [
      option(
        'Protect Your Date',
        [4, 0, 3, -2, 1],
        ['protective', 'bravery'],
        [
          'My magnificent idiot!',
          'I can fight too, you know.',
          'You would do that for me?',
          'Get out of my way. I have killed larger bears.',
          'Bold. Expensive, but bold.',
        ],
        'final',
      ),
      option(
        'Flee',
        [-4, 1, -3, -4, 3],
        ['selfPreserving', 'avoidance'],
        [
          'You left me!',
          'At least one of us is being practical.',
          'You left the picnic AND me?',
          'Coward.',
          'Finally, survival instincts!',
        ],
        'final',
      ),
      option(
        'Hand Them a Knife',
        [2, 4, 2, 4, 2],
        ['loyalty', 'bravery'],
        [
          'Together, then!',
          'You brought a second knife. Unexpectedly romantic.',
          'Partners in lunch and combat.',
          'Now THAT is respect.',
          'Excellent. Equal shares.',
        ],
        'final',
      ),
      option(
        'Let Them Handle It',
        [-2, 1, -2, 3, 2],
        ['restraint', 'selfPreserving'],
        [
          'I wanted us to face it together.',
          'Fair enough.',
          'I was eating!',
          'Stand back and admire me.',
          'Correct assessment of my capabilities.',
        ],
        'final',
      ),
    ],
  },
  bill: {
    line: 'The bill arrives. It appears to have its own mortgage.',
    options: [
      option('Pay for Both', [3, 1, 3, 2, 0], ['giftGiving'], 'How generous of you.', 'final'),
      option(
        'Split the Bill',
        [0, 3, 1, 0, 3],
        ['pragmatic', 'transaction'],
        'Fair is fair.',
        'final',
      ),
      option(
        'Dine and Dash',
        [-3, 1, -2, -4, 3],
        ['recklessness'],
        'The waiter is following us!',
        'cops',
        'road',
        true,
      ),
    ],
  },
  rain: {
    line: 'Rain begins to fall. We have exactly one umbrella and no waterproof clothing.',
    options: [
      option(
        'Share the Umbrella',
        [3, 2, 2, 1, 1],
        ['privateAffection', 'comfort'],
        'Come closer, then.',
        'final',
      ),
      option(
        'Dance in the Rain',
        [4, -1, 0, 2, 0],
        ['dramatic', 'joy'],
        'You are ridiculous.',
        'final',
      ),
      option(
        'Find Shelter',
        [0, 3, 2, 1, 3],
        ['pragmatic'],
        'Dryness is an underrated romantic quality.',
        'final',
      ),
    ],
  },
  private: {
    line: 'For a moment, the noise falls away. What do you find most attractive about me?',
    options: [
      option('Your Beauty', [3, 0, 1, 3, 0], ['dramatic'], 'Oh. Well. Go on.', 'final'),
      option(
        'Your Intelligence',
        [1, 4, 1, 1, 4],
        ['honesty', 'clever'],
        'You noticed that?',
        'final',
      ),
      option('Your Strength', [1, 1, 0, 4, 2], ['bravery'], 'I do work hard on that.', 'final'),
      option(
        'Your Huge Bank Account',
        [-2, 0, 0, -1, 4],
        ['transaction'],
        'At least you are honest.',
        'final',
      ),
    ],
  },
  cops: {
    line: 'Flashing lights! Your date looks at you as the romantic evening becomes a chase scene.',
    options: [
      option(
        'We Are In This Together',
        [3, 2, 2, 3, 2],
        ['loyalty', 'commitment'],
        'Together. Even in this disaster.',
        'final',
      ),
      option(
        'Declare Your Love',
        [4, -1, 1, 2, -1],
        ['dramatic'],
        'NOW?! You chose NOW?!',
        'final',
      ),
      option(
        'Surrender Together',
        [1, 3, 2, 2, 0],
        ['honesty', 'restraint'],
        'At least the evening will end with paperwork.',
        'final',
      ),
      option(
        'Abandon Your Date',
        [-5, -3, -4, -4, -2],
        ['betrayal', 'avoidance'],
        'You have GOT to be kidding me.',
        'end',
      ),
    ],
  },
  refusal: {
    line: 'No. Absolutely not. Can we please have a normal date?',
    options: [
      option(
        'Apologize',
        [2, 2, 2, 2, 1],
        ['humility'],
        'Thank you. Let us put that behind us.',
        'final',
      ),
      option(
        'Do It Anyway',
        [-5, -5, -5, -5, -5],
        ['betrayal'],
        'I am leaving. Do not follow me.',
        'end',
      ),
    ],
  },
  final: {
    line: 'The evening is drawing to a close. Your date looks at you.',
    options: [
      option('Ask for a Kiss', [1, 1, 1, 1, 1], ['privateAffection'], 'Come here, then.', 'end'),
      option('Suggest Another Date', [1, 1, 1, 1, 1], ['commitment'], 'I would like that.', 'end'),
      option('Say Goodnight', [0, 0, 0, 0, 0], ['restraint'], 'Goodnight, snake.', 'end'),
    ],
  },
};

export interface DateSession {
  id: number;
  venue: Venue;
  node: Node;
  turn: number;
  personality: RelationshipPersonality;
  stage: RelationshipStage;
  chemistry: number;
  backdrop: DateBackdrop;
  tags: RelationshipTag[];
  history: string[];
  ended: boolean;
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
): DateSession {
  return {
    id,
    venue,
    personality,
    stage,
    node: 'start',
    turn: 0,
    chemistry: 0,
    backdrop: venue,
    tags: [],
    history: [],
    ended: false,
  };
}

function currentBeat(session: DateSession): Beat {
  return session.node === 'start' ? DATE_VENUES[session.venue] : beats[session.node];
}

function choiceId(session: DateSession, index: number | 'leave'): `branch-${string}` {
  return `branch-date-${session.id}-${session.turn}-${index}`;
}

export function datePage(session: DateSession): DatingSequencePage {
  const beat = currentBeat(session);
  return {
    line: beat.line,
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
  if (session.ended) return undefined;
  const beat = currentBeat(session);
  const leaving = id === choiceId(session, 'leave');
  const index = beat.options.findIndex((_, i) => choiceId(session, i) === id);
  const choice = beat.options[index];
  if (!leaving && !choice) return undefined;
  const personality = personalities.indexOf(session.personality);
  const delta = leaving ? -2 : (choice?.scores[personality] ?? 0);
  const node = session.node;
  const label = leaving ? 'Leave' : choice!.label;
  const previousChemistry = session.chemistry;
  session.chemistry += delta;
  session.history.push(label);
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
  if (node === 'refusal' && next === 'final') session.backdrop = session.venue;
  if ((session.chemistry <= -5 || delta <= -5) && next !== 'refusal' && !leaving) {
    next = 'end';
    line += ' I am going home. This date is over.';
  } else if (node === 'final' && !leaving) {
    const kiss = index === 0;
    if (kiss) {
      const threshold = session.stage === 'lover' || session.stage === 'married' ? 1 : 4;
      line =
        previousChemistry >= threshold
          ? 'Oh, come here, you ridiculous snake. They lean in and kiss you.'
          : 'Not tonight, darling. Perhaps another time.';
    } else if (index === 1)
      line = previousChemistry >= 2 ? 'I would love another date. Soon?' : 'Perhaps. Let us see.';
    else
      line =
        previousChemistry >= 5
          ? 'Wait! Before you go… I had a wonderful time. Please come back soon.'
          : previousChemistry < 0
            ? 'Goodnight. I think we both need some space.'
            : 'Goodnight, snake. Get home safely.';
  }
  const reaction: DatingSequencePage = {
    line,
    backdrop: session.backdrop,
    dateTitle: DATE_VENUES[session.venue].title,
    chemistry: session.chemistry,
    juiceTier: dateTier(delta * 2),
  };
  if (next !== 'end') {
    session.node = next;
    return { reaction };
  }
  session.ended = true;
  const tier = dateTier(leaving ? Math.min(0, session.chemistry) : session.chemistry);
  const summary = `${DATE_VENUES[session.venue].title} — ${session.history.join(' → ')}. ${line}`;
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
