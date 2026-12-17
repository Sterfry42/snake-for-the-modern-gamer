import type { DatingSequenceEvent } from './datingScenarioDirector.js';
import type { RelationshipPersonality, RelationshipTag } from './relationshipTypes.js';
import { shuffleDatingBranchActions } from './datingActionOrder.js';

type Scores = readonly [number, number, number, number, number];
type Answer = readonly [label: string, scores: Scores, tags: RelationshipTag[], response: string];
type Question = { id: string; prompt: string; answers: readonly Answer[] };
const personalities: readonly RelationshipPersonality[] = [
  'poetic',
  'deadpan',
  'hungry',
  'regal',
  'sharp',
];

export const FLIRT_QUESTIONS: readonly Question[] = [
  {
    id: 'pizza',
    prompt: 'Important question. What is your favorite pizza topping?',
    answers: [
      [
        'Pineapple',
        [1, -1, 3, -3, 1],
        ['food'],
        'Pineapple? Now there is a controversial little confession.',
      ],
      ['Pepperoni', [0, 2, 2, 1, 0], ['food'], 'Pepperoni. A classic.'],
      ['Mushrooms', [0, -1, 0, -1, 3], ['food'], 'Mushrooms. A choice with character.'],
      ['Extra Cheese', [1, 1, 3, 0, 1], ['food'], 'Extra cheese. No shortage of enthusiasm.'],
    ],
  },
  {
    id: 'attraction',
    prompt: 'Tell me, snake. What is the most attractive thing about me?',
    answers: [
      ['Your Beauty', [3, 0, 1, 3, 0], ['dramatic'], 'My beauty? Oh, stop. Or do not.'],
      [
        'Your Intelligence',
        [1, 3, 1, 1, 3],
        ['clever'],
        'You actually noticed what is going on upstairs.',
      ],
      ['Your Muscles', [0, 1, 0, 3, 1], ['bravery'], 'I do put considerable effort into those.'],
      [
        'Your Money',
        [-2, 1, 0, -2, 3],
        ['transaction'],
        'You are certainly honest about your priorities.',
      ],
    ],
  },
  {
    id: 'affection',
    prompt: 'How would you show a lover that you care?',
    answers: [
      [
        'Write Love Letters',
        [3, -1, 0, 1, -1],
        ['dramatic', 'privateAffection'],
        'Letters? With actual ink and everything?',
      ],
      ['Cook for Them', [1, 2, 3, 0, 1], ['food', 'comfort'], 'A meal made just for me.'],
      ['Buy Lavish Gifts', [1, -1, 1, 3, 2], ['giftGiving'], 'Extravagance is its own language.'],
      [
        'Remember Little Things',
        [2, 3, 2, 1, 2],
        ['honesty', 'comfort'],
        'You would listen closely enough to remember?',
      ],
    ],
  },
  {
    id: 'rival',
    prompt: 'Another admirer asks me to dance. What do you do?',
    answers: [
      ['Ask Me First', [2, 3, 2, 1, 1], ['honesty', 'restraint'], 'You want to know what I want?'],
      ['Challenge Them', [3, -2, 0, 3, 1], ['bravery', 'dramatic'], 'A duel? For my hand?'],
      [
        'Dance With Someone Else',
        [-3, 1, -2, -3, 1],
        ['rivalAttention'],
        'So that is how we are playing this.',
      ],
      [
        'Charge Them Admission',
        [-2, 1, -1, -2, 3],
        ['transaction'],
        'You have turned my dance into a business.',
      ],
    ],
  },
  {
    id: 'marriage',
    prompt: 'Hypothetically, what would our marriage look like?',
    answers: [
      [
        'A Little Cottage',
        [3, 1, 3, 0, -1],
        ['family', 'comfort'],
        'A little home for the two of us.',
      ],
      ['Rule the World', [1, -1, 0, 3, 3], ['ambition'], 'An ambitious honeymoon.'],
      ['Equal Partnership', [2, 3, 2, 2, 2], ['loyalty'], 'Partners, in every sense.'],
      [
        'Separate Bank Accounts',
        [-1, 3, 0, -1, 3],
        ['pragmatic', 'ledger'],
        'I see you have thought through the paperwork.',
      ],
    ],
  },
  {
    id: 'duel',
    prompt: 'Suppose I challenge you to arm wrestling. How do you play?',
    answers: [
      [
        'Give It Everything',
        [1, 3, 1, 3, 2],
        ['competence', 'bravery'],
        'You would take me seriously.',
      ],
      ['Let Me Win', [3, -2, 2, -3, -1], ['protective'], 'You would throw the match for me?'],
      ['Cheat', [-2, 0, -1, -3, 3], ['clever'], 'A genuine scandal at the arm-wrestling table.'],
      [
        'Ask for a Kiss',
        [3, 0, 2, 1, 1],
        ['privateAffection'],
        'That is a very different contest.',
      ],
    ],
  },
  {
    id: 'worm',
    prompt: 'Would you still love me if I were a worm?',
    answers: [
      ['Absolutely', [3, 0, 2, 1, 0], ['commitment'], 'Even as a worm?'],
      [
        'Depends on the Worm',
        [-2, 3, 0, -1, 3],
        ['pragmatic'],
        'A conditional declaration of love.',
      ],
      [
        'We Would Match',
        [2, 2, 1, 0, 1],
        ['play', 'joy'],
        'Oh, snake. That is actually rather funny.',
      ],
      ['Let Us Be Friends', [-3, 1, -2, -2, 0], ['honesty'], 'A devastating but frank assessment.'],
    ],
  },
  {
    id: 'fries',
    prompt: 'Do you believe in stealing your partner’s fries?',
    answers: [
      ['Always', [1, -1, -3, -2, 3], ['play', 'food'], 'A bold position on French fries.'],
      ['Never', [0, 3, 3, 2, 0], ['restraint'], 'My fries are safe, then.'],
      ['Ask First', [2, 2, 2, 1, 1], ['honesty', 'food'], 'A civilized approach.'],
      [
        'There Are Our Fries',
        [3, 0, 1, 0, -1],
        ['commitment', 'food'],
        'Communal potatoes. Very romantic.',
      ],
    ],
  },
  {
    id: 'dream',
    prompt: 'If I left to pursue my lifelong dream, what would you do?',
    answers: [
      ['Come With You', [3, 0, 2, 1, 0], ['commitment'], 'You would come along?'],
      ['Wait for You', [2, 1, 3, 1, 0], ['loyalty'], 'You would wait for me.'],
      [
        'Beg You to Stay',
        [1, -3, 0, -3, -2],
        ['neediness'],
        'That is a lot to put on my shoulders.',
      ],
      [
        'Pursue My Own Dream',
        [0, 3, 0, 3, 3],
        ['ambition'],
        'Two people with dreams of their own.',
      ],
    ],
  },
  {
    id: 'insult',
    prompt: 'Someone insults me in front of you. What happens next?',
    answers: [
      ['Challenge Them', [3, -1, 0, 3, 1], ['bravery'], 'A dramatic defense of my honor.'],
      ['Comfort You', [2, 1, 3, 0, 0], ['comfort'], 'You would worry about how I felt.'],
      [
        'Insult Back Better',
        [0, 2, 0, 2, 3],
        ['clever'],
        'An excellent counterattack, potentially.',
      ],
      [
        'Let You Handle It',
        [-1, 3, -1, 3, 2],
        ['restraint'],
        'You trust my ability to defend myself.',
      ],
    ],
  },
  {
    id: 'kiss',
    prompt: 'What makes a perfect first kiss?',
    answers: [
      [
        'Under the Stars',
        [3, 0, 1, 2, 0],
        ['dramatic', 'privateAffection'],
        'A very theatrical sky.',
      ],
      ['When Nobody Expects It', [2, -1, 1, 1, 2], ['play'], 'Spontaneity, then.'],
      ['After a Good Meal', [1, 1, 3, 0, 0], ['food'], 'Dinner first. Romance second.'],
      ['When We Both Ask', [2, 3, 2, 1, 2], ['honesty'], 'Clear communication. I appreciate that.'],
    ],
  },
  {
    id: 'wealth',
    prompt: 'We find a thousand gold coins on the road. What shall we do with them?',
    answers: [
      ['Go on Vacation', [3, 0, 2, 1, 0], ['joy'], 'A trip for two.'],
      [
        'Invest Them',
        [-1, 3, 0, 1, 3],
        ['pragmatic', 'ledger'],
        'Romance with a return on investment.',
      ],
      ['Donate Them', [2, 0, 1, 2, -2], ['selfless'], 'A generous gesture.'],
      ['Buy Magnificent Hats', [1, -2, 0, 3, 1], ['dramatic'], 'We shall be magnificent.'],
    ],
  },
  {
    id: 'bad-day',
    prompt: 'I had the worst day. How would you cheer me up?',
    answers: [
      ['Hold Me Close', [3, 0, 2, 0, 0], ['privateAffection'], 'Some quiet company.'],
      ['Fix the Problem', [0, 3, 1, 2, 3], ['competence'], 'You would actually help solve it.'],
      ['Make My Favorite Meal', [1, 1, 3, 0, 1], ['food'], 'My favorite meal?'],
      [
        'Tell a Horrible Joke',
        [1, 2, 0, -1, 2],
        ['play'],
        'A questionable medical treatment for misery.',
      ],
    ],
  },
  {
    id: 'weekend',
    prompt: 'A whole weekend together, no obligations. What are we doing?',
    answers: [
      ['A Quiet Getaway', [3, 2, 1, 0, 0], ['privateAffection'], 'Just the two of us.'],
      ['Cook and Nap', [1, 1, 3, -1, 0], ['comfort', 'food'], 'I can picture it.'],
      ['An Epic Adventure', [2, 0, 0, 3, 2], ['bravery'], 'A weekend worthy of legend.'],
      [
        'Start a Business',
        [-1, 2, 0, 1, 3],
        ['ambition', 'transaction'],
        'You are pitching me a startup on our weekend?',
      ],
    ],
  },
  {
    id: 'jealousy',
    prompt: 'Do you get jealous when your sweetheart flirts with someone else?',
    answers: [
      [
        'Only a Little',
        [2, 1, 3, 2, 0],
        ['rivalAttention'],
        'A little jealousy can be rather flattering.',
      ],
      ['Never', [-1, 3, 0, -1, 2], ['restraint'], 'Confident of your position, are you?'],
      [
        'I Flirt Back',
        [-3, 1, -2, -3, 2],
        ['rivalAttention'],
        'A competitive approach to romance.',
      ],
      [
        'They Belong to Me',
        [1, -3, 0, 2, -2],
        ['neediness'],
        'Goodness. A very possessive declaration.',
      ],
    ],
  },
  {
    id: 'wedding',
    prompt: 'If we got married, what would our wedding be like?',
    answers: [
      [
        'Just the Two of Us',
        [3, 3, 1, -2, 1],
        ['privateAffection'],
        'A secret wedding. Intriguing.',
      ],
      [
        'A Royal Celebration',
        [2, -2, 2, 3, 0],
        ['ritual', 'dramatic'],
        'The kingdom would hear about it.',
      ],
      ['An Open Buffet', [1, 0, 3, 1, 1], ['food'], 'The invitations can double as menus.'],
      [
        'At the Tax Office',
        [-2, 2, 0, -3, 3],
        ['contract', 'transaction'],
        'A legally efficient declaration of love.',
      ],
    ],
  },
  {
    id: 'pet-names',
    prompt: 'What pet name would you give me?',
    answers: [
      ['My Darling', [3, 0, 2, 1, 0], ['privateAffection'], 'Darling. Say it again.'],
      ['Your Majesty', [1, -1, 0, 3, 1], ['ritual'], 'I could get used to that.'],
      ['Snuggle Muffin', [2, -2, 3, -3, 0], ['comfort', 'play'], 'Snuggle muffin? In public?'],
      [
        'Business Partner',
        [-2, 2, 0, -1, 3],
        ['contract'],
        'A pet name with contractual implications.',
      ],
    ],
  },
  {
    id: 'hero',
    prompt: 'A dragon kidnapped me and put me in a tower. How would you get me out?',
    answers: [
      ['Slay the Dragon', [3, 0, 1, 3, 0], ['bravery', 'protective'], 'A heroic rescue.'],
      [
        'Negotiate Release',
        [0, 3, 1, 1, 3],
        ['clever', 'transaction'],
        'Perhaps the dragon has a price.',
      ],
      [
        'Bring a Ladder',
        [1, 3, 0, 0, 2],
        ['competence'],
        'Finally someone remembers ladders exist.',
      ],
      [
        'Wait for You Outside',
        [-2, 1, -2, 3, 1],
        ['selfPreserving'],
        'Am I supposed to rescue myself?',
      ],
    ],
  },
  {
    id: 'music',
    prompt: 'What song should play when we first enter a room together?',
    answers: [
      ['A Romantic Ballad', [3, -1, 1, 1, 0], ['dramatic'], 'A ballad announcing our arrival.'],
      ['A Triumphant March', [1, 0, 0, 3, 2], ['ambition'], 'The assembled guests will rise.'],
      ['Elevator Music', [-2, 3, 0, -2, 1], ['play'], 'A truly understated entrance.'],
      ['A Song About Soup', [0, 1, 3, -2, 0], ['food', 'play'], 'Finally, music with a purpose.'],
    ],
  },
  {
    id: 'duvet',
    prompt: 'There is one blanket. Which of us gets it?',
    answers: [
      [
        'You Get It',
        [3, 0, 3, 1, 1],
        ['protective', 'comfort'],
        'You would give up your warmth for me.',
      ],
      ['We Share', [3, 2, 2, 1, 1], ['privateAffection'], 'We might have to get very close.'],
      ['I Get It', [-3, -1, -2, -1, 2], ['selfPreserving'], 'A bold claim to all the warmth.'],
      [
        'Buy Another Blanket',
        [0, 3, 1, 2, 3],
        ['pragmatic'],
        'That is an extremely practical romance.',
      ],
    ],
  },
  {
    id: 'villain',
    prompt: 'If we became a notorious villainous couple, what would our specialty be?',
    answers: [
      ['Stealing Hearts', [3, 0, 1, 0, 1], ['dramatic'], 'Predictably romantic.'],
      [
        'Robbing Banks',
        [-1, 1, -1, 0, 3],
        ['ambition', 'transaction'],
        'We would need matching masks.',
      ],
      ['Conquering Kingdoms', [1, -1, 0, 3, 2], ['ambition'], 'A throne for each of us.'],
      ['Stealing Desserts', [0, 1, 3, -1, 1], ['food', 'play'], 'The pastry shops will tremble.'],
    ],
  },
  {
    id: 'pride',
    prompt: 'I have won a rather important award. How do you celebrate?',
    answers: [
      ['Throw a Party', [2, -1, 2, 3, 1], ['publicAffection'], 'Everyone will know of my triumph.'],
      ['A Private Kiss', [3, 2, 1, 1, 0], ['privateAffection'], 'A private celebration for two.'],
      ['Take Me to Dinner', [1, 1, 3, 1, 1], ['food'], 'Now we are celebrating properly.'],
      [
        'Ask About Prize Money',
        [-2, 1, 0, -1, 3],
        ['transaction'],
        'At least someone is asking the important questions.',
      ],
    ],
  },
];

export function quickFlirtEvent(
  question: Question,
  personality: RelationshipPersonality,
  rng: () => number,
): DatingSequenceEvent {
  const branchResults: DatingSequenceEvent['branchResults'] = {};
  const actions = question.answers.map(([label, scores, tags, response], index) => {
    const id = `branch-${question.id}-${index}` as const;
    const score = scores[personalities.indexOf(personality)] ?? 0;
    const tier =
      score >= 3
        ? 'loved'
        : score > 0
          ? 'liked'
          : score <= -3
            ? 'hated'
            : score < 0
              ? 'disliked'
              : 'neutral';
    const reaction = `${response} ${score >= 3 ? 'I absolutely love that answer.' : score > 0 ? 'I like that.' : score < -2 ? 'Absolutely unacceptable.' : score < 0 ? 'Not quite what I wanted to hear.' : 'I suppose that is fine.'}`;
    branchResults[id] = {
      label,
      tags,
      targetTier: tier,
      text: reaction,
      followUpPages: [{ line: reaction, juiceTier: tier }],
    };
    return { id, label };
  });
  return {
    pages: [
      {
        line: question.prompt,
        actions: [
          ...shuffleDatingBranchActions(actions, rng),
          { id: 'leave', label: 'Back', tone: 'quiet' },
        ],
      },
    ],
    branchResults,
  };
}
