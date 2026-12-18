import type { DatingSequenceEvent } from './datingScenarioDirector.js';
import type { RelationshipPersonality, RelationshipTag } from './relationshipTypes.js';
import { shuffleDatingBranchActions } from './datingActionOrder.js';

type Scores = readonly [number, number, number, number, number];
type Response = string | readonly [string, string, string, string, string];
type Answer = readonly [label: string, scores: Scores, tags: RelationshipTag[], response: Response];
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
        [
          'Sweet and savory? A rather charming contradiction.',
          'It is a fruit salad with delusions of grandeur.',
          'YES! Finally, another snake of culture!',
          'Pineapple? On a PIZZA? I cannot be seen with you.',
          'You enjoy starting arguments. I respect that.',
        ],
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
  {
    id: 'sleep',
    prompt: 'When we fall asleep together, what is your preferred arrangement?',
    answers: [
      [
        'Wrapped Around Each Other',
        [4, -1, 1, 1, 0],
        ['privateAffection'],
        'That is a lot of snake in one place.',
      ],
      [
        'Separate Blankets',
        [0, 3, 1, 1, 2],
        ['pragmatic'],
        'A sensible treaty against blanket theft.',
      ],
      ['My Head on Your Chest', [3, 1, 0, 3, 0], ['privateAffection'], 'A rather intimate pillow.'],
      [
        'Whichever One Is Closest to the Kitchen',
        [-1, 1, 4, -2, 1],
        ['food'],
        'Strategic bedroom placement.',
      ],
    ],
  },
  {
    id: 'reunion',
    prompt: 'Imagine I have been away for a month. How do you greet me?',
    answers: [
      ['Sweep Me into Your Arms', [4, -1, 1, 2, 0], ['publicAffection'], 'Quite the homecoming.'],
      ['Ask About My Trip', [1, 3, 1, 1, 2], ['honesty'], 'You would want all the details.'],
      ['Make Me My Favorite Dinner', [2, 1, 4, 1, 1], ['food', 'comfort'], 'A homecoming feast.'],
      ['Ask What I Brought You', [-2, 1, 0, 1, 4], ['transaction'], 'Starting with the souvenirs.'],
    ],
  },
  {
    id: 'dance',
    prompt: 'A musician offers to play just for us. What dance are we doing?',
    answers: [
      ['Slow Dance', [4, 0, 1, 2, 0], ['privateAffection'], 'Just the two of us, then.'],
      [
        'Competitive Ballroom',
        [1, 1, 0, 4, 2],
        ['ambition', 'play'],
        'There will be judges, I hope.',
      ],
      [
        'The Worst Dance Imaginable',
        [2, 2, 1, -3, 3],
        ['play'],
        'We will certainly be remembered.',
      ],
      ['Sit Down with Snacks', [0, 2, 4, -1, 1], ['food'], 'A perfectly respectable audience.'],
    ],
  },
  {
    id: 'apology',
    prompt: 'We have a ridiculous argument about a spoon. How do you make up?',
    answers: [
      [
        'A Long, Sincere Apology',
        [3, 2, 1, 1, 0],
        ['humility', 'honesty'],
        'An actual apology, without excuses.',
      ],
      [
        'Agree on a Spoon Schedule',
        [0, 4, 1, 0, 3],
        ['pragmatic'],
        'A treaty in writing. How professional.',
      ],
      [
        'Bake Apology Cookies',
        [2, 1, 4, 0, 1],
        ['food', 'humility'],
        'The cookie-based justice system.',
      ],
      [
        'Challenge Me to a Rematch',
        [0, -1, -2, 4, 2],
        ['bravery', 'play'],
        'The spoon wars continue.',
      ],
    ],
  },
  {
    id: 'bad-habit',
    prompt: 'I have an incredibly annoying habit: I narrate everything I do. How do you respond?',
    answers: [
      [
        'Join In and Narrate Our Love Story',
        [4, -2, 1, 1, 1],
        ['dramatic', 'play'],
        'And then they fell hopelessly in love.',
      ],
      [
        'Kindly Ask Me to Stop',
        [1, 4, 1, 2, 2],
        ['honesty', 'restraint'],
        'An honest request, fair enough.',
      ],
      ['Narrate Back Even Louder', [0, 1, 0, -2, 4], ['play'], 'The narrators are now at war.'],
      [
        'Give Me Something to Eat',
        [0, 1, 4, -1, 2],
        ['food', 'clever'],
        'Mmmph. A temporary solution.',
      ],
    ],
  },
  {
    id: 'portrait',
    prompt: 'If you commissioned a portrait of me, how would I be posed?',
    answers: [
      [
        'As You Look First Thing in the Morning',
        [4, 1, 0, -2, 0],
        ['privateAffection'],
        'You would paint THAT face?',
      ],
      ['On a Throne', [1, -1, 0, 4, 1], ['ambition'], 'The artist had better use gold leaf.'],
      [
        'At a Massive Banquet',
        [0, 0, 4, 1, 0],
        ['food'],
        'A still life with considerably more life.',
      ],
      [
        'Looking Like a Wanted Poster',
        [-1, 2, 0, -1, 4],
        ['play'],
        'A striking likeness, no doubt.',
      ],
    ],
  },
  {
    id: 'secret-date',
    prompt: 'We have to keep our romance a secret for one week. How do you cope?',
    answers: [
      [
        'Pass Secret Love Notes',
        [4, 1, 0, 1, 2],
        ['secrecy', 'dramatic'],
        'A clandestine correspondence.',
      ],
      [
        'Enjoy the Privacy',
        [1, 4, 1, 0, 3],
        ['privateAffection', 'restraint'],
        'No nosy neighbors for once.',
      ],
      [
        'Announce It from the Rooftops',
        [2, -3, 0, 4, -2],
        ['publicAffection', 'recklessness'],
        'So much for the secret part.',
      ],
      [
        'Meet in the Pantry Every Night',
        [1, 0, 4, -1, 1],
        ['food', 'secrecy'],
        'A convenient little rendezvous.',
      ],
    ],
  },
  {
    id: 'haunted',
    prompt: 'A ghost is haunting our honeymoon suite. What is our plan?',
    answers: [
      [
        'Hold Each Other Until Morning',
        [4, 0, 1, -1, 0],
        ['privateAffection'],
        'A very cozy haunting.',
      ],
      [
        'Interview the Ghost',
        [1, 4, 0, 0, 3],
        ['clever'],
        'Perhaps it knows why the room was so cheap.',
      ],
      [
        'Challenge It to a Duel',
        [1, -1, 0, 4, 1],
        ['bravery'],
        'A duel with no corporeal opponent.',
      ],
      [
        'Get the Room Service Refunded',
        [0, 2, 3, -1, 4],
        ['transaction', 'food'],
        'The concierge will hear of this.',
      ],
    ],
  },
  {
    id: 'flowers',
    prompt: 'Which bouquet would you bring me for no particular reason?',
    answers: [
      [
        'One Flower Picked on Your Walk',
        [4, 2, 0, -1, 1],
        ['giftGiving'],
        'An unassuming little flower.',
      ],
      [
        'A Hundred Imported Roses',
        [2, -2, 0, 4, -1],
        ['dramatic', 'giftGiving'],
        'Where are we keeping all of them?',
      ],
      [
        'A Bouquet of Garlic Bread',
        [0, 1, 4, -2, 1],
        ['food', 'giftGiving'],
        'An edible declaration.',
      ],
      [
        'A Plant That Cleans the Air',
        [0, 4, 0, 0, 3],
        ['pragmatic'],
        'A strangely practical romance.',
      ],
    ],
  },
  {
    id: 'roommate',
    prompt: 'We are moving in together. Which household duty do you claim?',
    answers: [
      [
        'Decorating Our Shared Space',
        [3, 1, 0, 2, 0],
        ['commitment'],
        'We would certainly have opinions.',
      ],
      ['Cooking Every Night', [1, 2, 4, 0, 1], ['food', 'comfort'], 'That is quite a promise.'],
      ['Handling the Bills', [0, 4, 0, 1, 3], ['competence'], 'The paperwork of love.'],
      ['Being the Beautiful One', [-1, -2, 0, 3, 2], ['play'], 'A full-time position, evidently.'],
    ],
  },
  {
    id: 'mistaken',
    prompt: 'A stranger mistakes us for a famous celebrity couple. How do you respond?',
    answers: [
      [
        'Lean Into It and Pose Together',
        [3, -1, 1, 4, 2],
        ['publicAffection', 'play'],
        'The paparazzi are going to be busy.',
      ],
      ['Politely Correct Them', [1, 4, 1, 0, 0], ['honesty'], 'The responsible approach.'],
      [
        'Ask If Famous Couples Get Free Dessert',
        [0, 1, 4, 0, 3],
        ['food', 'transaction'],
        'A useful experiment.',
      ],
      [
        'Give Them a Completely Fake Love Story',
        [2, 0, 0, 1, 4],
        ['dramatic', 'clever'],
        'We have an exciting fictional past.',
      ],
    ],
  },
  {
    id: 'wrong-number',
    prompt: 'A fortune teller mistakenly declares that I am your arch-nemesis. What do we do?',
    answers: [
      [
        'Prove Love Can Defy the Prophecy',
        [4, 0, 1, 2, 0],
        ['dramatic', 'loyalty'],
        'The stuff of legends.',
      ],
      [
        'Point Out That Prophecies Are Nonsense',
        [0, 4, 0, -1, 2],
        ['pragmatic'],
        'The fortune teller looks offended.',
      ],
      [
        'Organize a Public Rivalry',
        [1, 0, 0, 4, 3],
        ['play', 'ambition'],
        'We would need matching dramatic outfits.',
      ],
      [
        'Ask If the Curse Includes Dinner',
        [-1, 1, 4, 0, 1],
        ['food'],
        'The important question remains unanswered.',
      ],
    ],
  },
];

type MoodLines = readonly [
  readonly string[],
  readonly string[],
  readonly string[],
  readonly string[],
  readonly string[],
];
const reactions: Record<RelationshipPersonality, MoodLines> = {
  poetic: [
    ['Please tell me you are joking.', 'You wound me!', 'That is the opposite of romance.'],
    [
      'I had hoped for something sweeter.',
      'Not quite the answer I dreamed of.',
      'Oh. That dampens the mood.',
    ],
    ['An interesting picture, at least.', 'I am not quite sure how I feel.', 'A curious answer.'],
    [
      'There is something rather lovely in that.',
      'That warms my heart a little.',
      'How sweet of you.',
    ],
    [
      'Oh. You really do understand my heart.',
      'My goodness, how romantic!',
      'I could fall for someone like you.',
    ],
  ],
  deadpan: [
    ['That is an objectively terrible answer.', 'I regret asking.', 'Good grief. No.'],
    ['I have several objections.', 'I cannot say I agree.', 'Questionable judgment there.'],
    ['Noted.', 'Fair enough.', 'I have no strong feelings.'],
    ['I can get behind that.', 'A respectable answer.', 'Agreed.'],
    [
      'Finally. Someone who makes sense.',
      'Exactly what I was thinking.',
      'Could not have said it better.',
    ],
  ],
  hungry: [
    ['You have ruined my appetite.', 'NOPE. Absolutely not.', 'That is a hard pass.'],
    ['Hmm. Not my favorite idea.', 'I am not thrilled.', 'Can I pick again for you?'],
    ['I could go either way.', 'Sure, why not.', 'I guess that works.'],
    ['That sounds pretty good to me.', 'Ooh, I like that!', 'Not bad at all.'],
    ['YES. You and I are going to get along.', 'That is PERFECT!', 'Stop, I love it!'],
  ],
  regal: [
    ['Absolutely beneath my standards.', 'How dare you!', 'An outrage.'],
    ['I expected rather more.', 'A disappointing suggestion.', 'I am unimpressed.'],
    ['Acceptable, I suppose.', 'I shall consider it.', 'Neither wonderful nor appalling.'],
    ['You have excellent instincts.', 'A rather fine answer.', 'You have my approval.'],
    [
      'Magnificent! That is exactly what I wanted to hear.',
      'Splendid! You know me well.',
      'Finally, a worthy answer.',
    ],
  ],
  sharp: [
    [
      'I thought you were smarter than that.',
      'That was a spectacularly bad call.',
      'You are kidding, right?',
    ],
    ['Not particularly impressive.', 'Really? That is your plan?', 'I would rethink that.'],
    ['Interesting, but unremarkable.', 'I can see the logic.', 'I will reserve judgment.'],
    ['Clever. I like it.', 'Good instincts.', 'Now we are talking.'],
    [
      'Now THAT is a partner worth keeping.',
      'You read my mind!',
      'Brilliant. Absolutely brilliant.',
    ],
  ],
};

export function quickFlirtEvent(
  question: Question,
  personality: RelationshipPersonality,
  rng: () => number,
  sequenceId?: number,
): DatingSequenceEvent {
  const branchResults: DatingSequenceEvent['branchResults'] = {};
  const actions = question.answers.map(([label, scores, tags, response], index) => {
    const id =
      `branch-${question.id}-${sequenceId === undefined ? '' : sequenceId + '-'}${index}` as const;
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
    // Let the authored response carry the joke; the character's verdict supplies the clue.
    const mood = score >= 3 ? 4 : score > 0 ? 3 : score <= -3 ? 0 : score < 0 ? 1 : 2;
    const variants = reactions[personality][mood];
    const variation = (sequenceId ?? question.id.length) + index;
    const reaction =
      typeof response === 'string'
        ? `${response} ${variants[variation % variants.length]}`
        : response[personalities.indexOf(personality)]!;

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
