import type { Beat, Node, Option } from './dateCatalog.js';
import type { RelationshipTag } from './relationshipTypes.js';

type Answer = readonly [
  string,
  Option['scores'],
  RelationshipTag[],
  Option['reaction'],
  (Node | 'end')?,
  Option['backdrop']?,
];
type Scene = readonly [string, readonly Answer[]];

/** Later-evening scenes. Each choice expresses a romantic preference rather than moral alignment. */
const scenes = {
  fireworks: [
    'Fireworks start above the fair. A crowd blocks your view, but your date is smiling at you instead of the sky.',
    [
      [
        'Find a Quiet Spot Together',
        [4, 2, 1, 0, 1],
        ['privateAffection'],
        'Much better. Just us and the sky.',
      ],
      ['Make Your Way to the Front', [0, 1, 0, 4, 3], ['ambition'], 'Now THAT is a view.'],
      [
        'Watch Their Face Instead',
        [4, -1, 0, 2, 0],
        ['dramatic'],
        'Oh, stop looking at me like that!',
      ],
      ['Buy One Last Funnel Cake', [0, 1, 4, -1, 1], ['food'], 'The perfect finale to the fair.'],
    ],
  ],
  fairgames: [
    'A booth advertises a couples-only contest. It involves answering embarrassing questions about each other.',
    [
      [
        'Enter and Be Ridiculously Honest',
        [3, 3, 1, -1, 0],
        ['honesty'],
        'Our entire romantic history is apparently public now.',
      ],
      [
        'Make Up a Legendary Love Story',
        [4, -2, 0, 1, 3],
        ['dramatic', 'play'],
        'Apparently we met on the moon.',
      ],
      ['Try to Win at All Costs', [0, 1, 0, 4, 3], ['ambition'], 'We make a formidable team.'],
      [
        'Skip It for Another Snack',
        [0, 2, 4, 0, 1],
        ['food', 'restraint'],
        'A highly sensible refusal.',
      ],
    ],
  ],
  fairvendor: [
    'A vendor offers to carve your initials onto a souvenir that is inexplicably a tiny gravestone.',
    [
      [
        'Have Both Initials Carved',
        [4, 0, 1, 2, 0],
        ['commitment', 'play'],
        'A little macabre, but admittedly adorable.',
      ],
      [
        'Buy Separate Souvenirs',
        [0, 3, 0, 1, 2],
        ['restraint'],
        'We each get our own ominous rock.',
      ],
      [
        'Commission a Monument to Your Date',
        [2, -1, 0, 4, 0],
        ['dramatic', 'giftGiving'],
        'Finally, a suitable tribute.',
      ],
      [
        'Haggle for a Fake Curse',
        [0, 1, 0, 1, 4],
        ['clever'],
        'We have negotiated a supernatural discount.',
      ],
    ],
  ],
  restaurantmusic: [
    'The pianist asks if you have a song. Your date raises an eyebrow.',
    [
      [
        'Request a Sweeping Love Song',
        [4, -1, 0, 2, 0],
        ['dramatic'],
        'Our own soundtrack. How sweet.',
      ],
      [
        'Request Something Instrumental',
        [1, 3, 1, 1, 2],
        ['restraint'],
        'Conversation without competition. Excellent.',
      ],
      [
        'Request a Triumphant March',
        [0, 0, 0, 4, 1],
        ['ambition'],
        'At last, appropriate entrance music.',
      ],
      [
        'Request the Menu in Song Form',
        [0, 1, 4, -2, 3],
        ['food', 'play'],
        'The pianist is reconsidering their career.',
      ],
    ],
  ],
  restaurantorder: [
    'The chef offers a surprise course and asks whether you want to share.',
    [
      ['Choose a Dish Together', [2, 3, 2, 1, 2], ['loyalty'], 'A joint culinary decision.'],
      [
        'Let Your Date Choose',
        [1, 0, 4, 3, 0],
        ['restraint'],
        'I accept this important responsibility.',
      ],
      [
        'Order Two Different Things to Taste Both',
        [1, 2, 4, 0, 3],
        ['food', 'play'],
        'Twice the possibilities!',
      ],
      [
        'Challenge the Chef to Impress You',
        [0, -1, 1, 4, 2],
        ['ambition'],
        'A bold demand. I like your confidence.',
      ],
    ],
  ],
  restaurantmanners: [
    'A nearby couple is furiously arguing over whether the little fork is for dessert. Your date asks what you think.',
    [
      [
        'Keep It Between the Two of You',
        [2, 3, 1, 1, 2],
        ['privateAffection'],
        'We have much better things to discuss.',
      ],
      [
        'Settle Their Debate Politely',
        [0, 2, 0, 4, 1],
        ['competence'],
        'The restaurant has a diplomatic envoy now.',
      ],
      [
        'Announce That Forks Are a Conspiracy',
        [1, 0, 1, -2, 4],
        ['play'],
        'The entire dining room is listening.',
      ],
      [
        'Test Every Fork on the Same Dessert',
        [0, 1, 4, -1, 1],
        ['food'],
        'A rigorous scientific experiment.',
      ],
    ],
  ],
  picnicclouds: [
    'You lie in the grass and watch clouds drift overhead. Your date points at one shaped vaguely like a heart.',
    [
      [
        'Say It Looks Like the Two of You',
        [4, -1, 1, 1, 0],
        ['dramatic'],
        'Now I cannot unsee it.',
      ],
      [
        'Identify the Actual Cloud Type',
        [0, 4, 0, 1, 2],
        ['clever'],
        'A surprisingly educational afternoon.',
      ],
      ['See a Giant Sandwich', [0, 0, 4, -1, 1], ['food'], 'That is unmistakably a sandwich.'],
      [
        'Invent a Cloud Kingdom Together',
        [2, 0, 0, 4, 2],
        ['play', 'ambition'],
        'We should name its capital.',
      ],
    ],
  ],
  picnicwind: [
    'A gust sends the napkins and an important-looking receipt flying.',
    [
      [
        'Chase Everything Together',
        [2, 2, 1, 1, 1],
        ['loyalty'],
        'A remarkably ungraceful team effort.',
      ],
      [
        'Keep the Food from Flying Away',
        [0, 2, 4, 0, 3],
        ['food', 'pragmatic'],
        'The priorities are correct.',
      ],
      [
        'Let Your Date Command the Rescue',
        [0, 1, 0, 4, 1],
        ['competence'],
        'Excellent. I have a plan.',
      ],
      [
        'Declare the Receipt Free at Last',
        [2, 0, -1, -2, 4],
        ['play'],
        'Farewell, tiny bureaucratic document.',
      ],
    ],
  ],
  picnicdog: [
    'A friendly dog parks itself beside your blanket and looks at you with enormous eyes.',
    [
      [
        'Make Room for the Third Guest',
        [3, 1, 1, 0, 0],
        ['mercy'],
        'I suppose we are a party of three.',
      ],
      ['Ask Your Date What They Prefer', [1, 3, 0, 3, 2], ['restraint'], 'Considerate. Thank you.'],
      [
        'Guard the Lunch',
        [0, 1, 4, 0, 3],
        ['food', 'protective'],
        'Our sandwiches are not charity.',
      ],
      [
        'Pretend It Is Your New Bodyguard',
        [1, -1, 0, 4, 2],
        ['play'],
        'A very loyal-looking employee.',
      ],
    ],
  ],
  cinemaposter: [
    'In the lobby, a cardboard cutout of the film’s hero is awkwardly between you.',
    [
      [
        'Recreate the Romantic Movie Poster',
        [4, -1, 1, 1, 1],
        ['publicAffection'],
        'We look absolutely ridiculous.',
      ],
      ['Pose as the Villains Instead', [0, 1, 0, 4, 3], ['play'], 'A considerably better film.'],
      [
        'Take a Candid Picture of Your Date',
        [3, 2, 0, 1, 0],
        ['privateAffection'],
        'Oh, you actually wanted a picture of me.',
      ],
      [
        'Ignore It and Locate the Snacks',
        [0, 2, 4, -1, 1],
        ['food'],
        'The concession stand awaits.',
      ],
    ],
  ],
  cinemareview: [
    'Your date wants your honest review of the movie, even if you disagree with them.',
    [
      [
        'Describe the Most Moving Scene',
        [4, 0, 1, 0, 0],
        ['dramatic'],
        'That scene did get to me.',
      ],
      [
        'Give a Detailed Critical Analysis',
        [0, 4, 0, 1, 3],
        ['honesty', 'clever'],
        'Now THAT is a review.',
      ],
      [
        'Discuss Which Character You Would Be',
        [1, 1, 0, 4, 1],
        ['ambition'],
        'Clearly I would be the lead.',
      ],
      [
        'Rate the Popcorn Instead',
        [0, 1, 4, -1, 1],
        ['food'],
        'Five stars for butter distribution.',
      ],
    ],
  ],
  cinemaqueue: [
    'Outside the theater, someone asks whether the movie is a good one to take a date to.',
    [
      [
        'Tell Them You Loved the Company',
        [4, 0, 1, 1, 0],
        ['publicAffection'],
        'You are going to make me blush.',
      ],
      [
        'Give a Straightforward Recommendation',
        [0, 4, 0, 1, 1],
        ['honesty'],
        'An honest public service.',
      ],
      [
        'Pretend You Are Professional Critics',
        [1, 0, 0, 3, 4],
        ['play'],
        'Our imaginary magazine is very prestigious.',
      ],
      ['Recommend the Nachos', [0, 1, 4, -1, 1], ['food'], 'A strong recommendation.'],
    ],
  ],
  museumstatue: [
    'A marble statue depicts an ancient ruler and their lover. The plaque claims the lover was actually a tax accountant.',
    [
      [
        'Admire Their Love Story Anyway',
        [4, -1, 0, 1, 0],
        ['dramatic'],
        'Love survives even bad documentation.',
      ],
      [
        'Read the Historical Footnote',
        [0, 4, 0, 1, 3],
        ['clever'],
        'The accountant was apparently quite influential.',
      ],
      [
        'Pose Like the Ruler and Consort',
        [1, 0, 0, 4, 2],
        ['ambition', 'play'],
        'A very flattering likeness.',
      ],
      ['Find the Museum Cafe', [0, 1, 4, 0, 1], ['food'], 'History has made me hungry.'],
    ],
  ],
  museumguide: [
    'A guide confidently misidentifies a sculpture your date recognizes.',
    [
      [
        'Let Your Date Correct Them',
        [1, 2, 0, 4, 2],
        ['competence'],
        'Thank you for letting me handle that.',
      ],
      [
        'Back Up Your Date Politely',
        [3, 2, 1, 1, 1],
        ['loyalty'],
        'Nice to have someone in my corner.',
      ],
      [
        'Invent an Even Wilder Explanation',
        [2, -1, 0, -2, 4],
        ['play'],
        'The guide is taking notes. Oh dear.',
      ],
      [
        'Avoid the Debate Entirely',
        [0, 3, 1, -1, 1],
        ['restraint'],
        'An excellent time to look elsewhere.',
      ],
    ],
  ],
  museumgift: [
    'The gift shop has a miniature replica of the museum’s most impressive exhibit.',
    [
      ['Choose One for Your Date', [3, 0, 1, 2, 0], ['giftGiving'], 'A little memory of today.'],
      ['Pick a Souvenir Together', [2, 3, 1, 1, 2], ['loyalty'], 'Something for both of us.'],
      [
        'Buy the Largest Replica',
        [0, -1, 0, 4, 1],
        ['ambition'],
        'Now we just need an enormous mantlepiece.',
      ],
      [
        'Seek the Clearance Section',
        [0, 2, 1, -1, 4],
        ['pragmatic'],
        'The greatest art is a bargain.',
      ],
    ],
  ],
  beachshells: [
    'Your date finds a shell and asks whether you would keep something small like this from today.',
    [
      ['Keep It Forever', [4, 1, 0, 1, 0], ['commitment'], 'Then it belongs somewhere safe.'],
      [
        'Take a Picture Instead',
        [1, 4, 1, 0, 2],
        ['pragmatic'],
        'A memory without a collection of sand.',
      ],
      [
        'Find Them an Even Better Shell',
        [2, 0, 0, 4, 1],
        ['giftGiving', 'play'],
        'A competition in courtship.',
      ],
      [
        'Ask Whether It Contains a Snack',
        [0, 0, 4, -1, 2],
        ['food'],
        'A hungry examination of marine life.',
      ],
    ],
  ],
  beachvolleyball: [
    'A group invites you both to a game of beach volleyball. Your date looks ready for battle.',
    [
      ['Play on the Same Team', [3, 2, 1, 2, 2], ['loyalty'], 'Partners on and off the court.'],
      ['Play Against Your Date', [0, 1, 0, 4, 3], ['bravery', 'play'], 'I will show no mercy.'],
      [
        'Cheer Them from the Sidelines',
        [2, 0, 1, 3, 0],
        ['publicAffection'],
        'A very loyal fan club.',
      ],
      ['Offer to Guard the Snacks', [0, 2, 4, -1, 1], ['food'], 'Somebody has to do it.'],
    ],
  ],
  beachsunset: [
    'The sun starts sinking over the water. Your date asks what you want to remember about today.',
    [
      [
        'This Moment Together',
        [4, 1, 1, 1, 0],
        ['privateAffection'],
        'I think I will remember it too.',
      ],
      [
        'The Funniest Thing That Happened',
        [2, 3, 1, 0, 3],
        ['play'],
        'We are never going to stop laughing about it.',
      ],
      ['How Magnificent They Look', [3, -1, 0, 4, 0], ['dramatic'], 'An excellent observation.'],
      [
        'Where the Ice Cream Stand Was',
        [0, 1, 4, -1, 1],
        ['food'],
        'A landmark of great personal importance.',
      ],
    ],
  ],
  casinodice: [
    'A casino attendant offers a bizarre no-money game: guess which of two dice your date will choose.',
    [
      ['Ask Them to Choose Together', [3, 1, 1, 2, 0], ['loyalty'], 'We are an excellent team.'],
      [
        'Guess Based on What You Know About Them',
        [3, 3, 1, 1, 2],
        ['honesty'],
        'You noticed that about me?',
      ],
      ['Accept a Dramatic Rivalry', [0, 1, 0, 4, 3], ['play'], 'A duel of destiny!'],
      [
        'Claim the Dice Are in Love',
        [4, -2, 0, -1, 1],
        ['dramatic'],
        'A touching tale of two cubes.',
      ],
    ],
  ],
  casinowinner: [
    'A stranger wins a spectacularly tacky trophy and offers it to the two of you.',
    [
      [
        'Dedicate It to Your Date',
        [3, 0, 0, 4, 1],
        ['publicAffection'],
        'A trophy worthy of my achievements.',
      ],
      ['Give It a Ridiculous Joint Name', [2, 1, 1, -1, 3], ['play'], 'The trophy is now family.'],
      ['Decline Politely', [0, 4, 0, 1, 1], ['restraint'], 'We do not need more clutter.'],
      ['Ask If It Can Be Exchanged for Dinner', [0, 1, 4, -1, 2], ['food'], 'Worth asking.'],
    ],
  ],
  casinobar: [
    'The lounge offers two drinks with names so romantic that ordering them is embarrassing.',
    [
      [
        'Order the Matching Pair',
        [4, 0, 1, 2, 0],
        ['publicAffection'],
        'We are officially THAT couple.',
      ],
      [
        'Ask for Whatever They Actually Like',
        [1, 4, 2, 1, 2],
        ['comfort'],
        'You know me better than this menu does.',
      ],
      [
        'Invent an Even More Dramatic Drink Name',
        [3, -1, 0, 3, 2],
        ['play'],
        'The bartender is impressed or terrified.',
      ],
      ['Order Fries Instead', [0, 2, 4, -1, 1], ['food'], 'Romance, with extra salt.'],
    ],
  ],
  furnituremaze: [
    'You pass the same lamp display for the third time. Your date says they know the way out.',
    [
      [
        'Trust Their Sense of Direction',
        [2, 1, 0, 4, 1],
        ['loyalty'],
        'Follow me. This time I am certain.',
      ],
      [
        'Find a Map Together',
        [1, 4, 1, 1, 2],
        ['pragmatic'],
        'Civilization has provided a solution.',
      ],
      ['Accept That You Live Here Now', [3, 0, 1, -1, 3], ['play'], 'We should start paying rent.'],
      [
        'Follow the Smell of Meatballs',
        [0, 1, 4, 0, 2],
        ['food'],
        'An excellent navigation system.',
      ],
    ],
  ],
  furniturelamp: [
    'Your date turns on a lamp with an aggressively romantic pink shade.',
    [
      [
        'Pretend This Is Your Shared Bedroom',
        [4, -1, 1, 1, 0],
        ['commitment'],
        'That is quite the daydream.',
      ],
      ['Discuss the Ideal Lighting', [0, 4, 0, 1, 2], ['pragmatic'], 'Warm white, obviously.'],
      [
        'Declare It Beneath Your Future Palace',
        [0, -1, 0, 4, 2],
        ['ambition'],
        'Our palace needs chandeliers.',
      ],
      ['Try Every Lamp at Once', [1, 0, 1, -1, 4], ['play'], 'We have become a light show.'],
    ],
  ],
  furnituresofa: [
    'You test a sofa together. It is so comfortable that your date suggests you never leave.',
    [
      [
        'Snuggle In Beside Them',
        [4, 0, 1, 1, 0],
        ['privateAffection'],
        'A rather convincing sales pitch.',
      ],
      [
        'Assess Its Practical Qualities',
        [0, 4, 0, 1, 3],
        ['competence'],
        'Real lumbar support is romantic.',
      ],
      ['Claim It as Your Throne', [0, -1, 0, 4, 1], ['ambition'], 'A throne for two, I hope.'],
      [
        'Test Its Snack-Holding Capacity',
        [0, 1, 4, 0, 2],
        ['food'],
        'The armrest must support a plate.',
      ],
    ],
  ],
  aquariumray: [
    'A ray glides past like a very elegant flying carpet. Your date asks where you would go if you could fly together.',
    [
      [
        'Somewhere Nobody Knows Us',
        [4, 2, 0, 0, 1],
        ['privateAffection'],
        'A private little adventure.',
      ],
      ['Visit Every Great Library', [0, 4, 0, 1, 3], ['clever'], 'An excellent educational tour.'],
      ['To the Most Luxurious Palace', [1, -1, 0, 4, 2], ['ambition'], 'Now we are talking.'],
      ['To a Floating Buffet', [0, 0, 4, -1, 1], ['food'], 'A meal above the clouds!'],
    ],
  ],
  aquariumgift: [
    'The souvenir stand sells matching plush jellyfish, complete with absurd tiny hats.',
    [
      ['Buy a Matching Pair', [4, 0, 0, 1, 0], ['giftGiving'], 'They look like us. In hats.'],
      ['Let Them Pick Their Own', [1, 3, 0, 3, 2], ['restraint'], 'I am taking the dignified one.'],
      [
        'Give the Toys Dramatic Rival Backstories',
        [2, 0, 0, 1, 4],
        ['play'],
        'A tragic tale of jellyfish betrayal.',
      ],
      [
        'Buy an Edible Souvenir Instead',
        [0, 1, 4, -1, 1],
        ['food'],
        'A souvenir with a limited lifespan.',
      ],
    ],
  ],
  aquariumtank: [
    'Two fish swim in synchronized circles. A child loudly asks if they are married.',
    [
      ['Say They Look in Love', [4, -1, 0, 1, 0], ['dramatic'], 'An adorable little fish romance.'],
      [
        'Explain They Might Just Be Swimming',
        [0, 4, 0, 0, 2],
        ['honesty'],
        'The facts must come first.',
      ],
      ['Declare Them Royal Co-Rulers', [1, 0, 0, 4, 2], ['ambition'], 'Their subjects seem loyal.'],
      [
        'Tell the Child About Fish Weddings',
        [2, -1, 1, 0, 4],
        ['play'],
        'We have created an entire mythology.',
      ],
    ],
  ],
  karaokecrowd: [
    'A crowd requests an encore, chanting your date’s name.',
    [
      ['Cheer Them On', [3, 0, 1, 4, 0], ['publicAffection'], 'My very own cheering section.'],
      [
        'Ask Whether They Want Another Song',
        [2, 3, 1, 1, 2],
        ['restraint'],
        'Thanks for asking first.',
      ],
      [
        'Join Them for a Surprise Performance',
        [3, -1, 0, 2, 3],
        ['play'],
        'We are doing this, apparently!',
      ],
      ['Offer a Break and Snacks', [0, 2, 4, 0, 1], ['food', 'comfort'], 'A singer needs fuel.'],
    ],
  ],
  karaokefinale: [
    'The machine assigns your duet a score of 12 out of 100. Your date stares at it.',
    [
      ['Say It Was Perfect to You', [4, -1, 1, 1, 0], ['dramatic'], 'That is terribly sweet.'],
      [
        'Laugh at the Score Together',
        [2, 3, 1, -1, 3],
        ['play'],
        'Twelve points more than we deserved.',
      ],
      [
        'Demand a Rematch with the Machine',
        [0, 1, 0, 4, 2],
        ['bravery'],
        'It has insulted our honor.',
      ],
      [
        'Celebrate with Fries Anyway',
        [0, 1, 4, 0, 1],
        ['food'],
        'A victory dinner for the defeated.',
      ],
    ],
  ],
  karaokewater: [
    'Your date loses their voice halfway through the evening and makes a very dramatic silent gesture.',
    [
      ['Bring Them Water', [2, 3, 2, 1, 1], ['comfort'], 'They mouth a grateful thank-you.'],
      [
        'Communicate with Exaggerated Gestures',
        [3, 1, 1, -1, 3],
        ['play'],
        'The two of you invent a ridiculous language.',
      ],
      [
        'Announce Their Retirement as a Legend',
        [2, 0, 0, 4, 1],
        ['publicAffection'],
        'They give an elaborate bow.',
      ],
      [
        'Suggest a Quiet Break Together',
        [3, 4, 1, 0, 1],
        ['privateAffection'],
        'They lean closer and nod.',
      ],
    ],
  ],
  handhold: [
    'Your date brushes against your hand, then glances over to see what you do.',
    [
      ['Offer Your Hand', [4, 2, 1, 1, 0], ['privateAffection'], 'Oh. Yes, please.'],
      [
        'Ask If They Would Like to Hold Hands',
        [2, 3, 1, 3, 2],
        ['restraint'],
        'I would, actually.',
      ],
      [
        'Make a Grand Public Gesture',
        [3, -2, 0, 4, -1],
        ['publicAffection'],
        'Everyone is looking!',
      ],
      ['Keep Walking Normally', [-1, 2, 0, 0, 2], ['restraint'], 'A little space. Fair enough.'],
    ],
  ],
  sharedstory: [
    'Your date admits that they secretly love terrible romantic stories. They ask you to tell one.',
    [
      [
        'Tell a Tender Story about Two Strangers',
        [4, 0, 0, 1, 0],
        ['dramatic'],
        'I think I like the ending.',
      ],
      [
        'Invent a Dryly Funny Romance',
        [1, 4, 1, 0, 3],
        ['play'],
        'That is a genuinely good story.',
      ],
      [
        'Make Them the Hero of an Epic',
        [2, -1, 0, 4, 1],
        ['ambition'],
        'An accurate portrayal of my greatness.',
      ],
      [
        'Tell a Story about a Sentient Pie',
        [1, 0, 4, -2, 2],
        ['food'],
        'A tragic dessert romance.',
      ],
    ],
  ],
  silence: [
    'For a little while, neither of you has anything to say. It is not necessarily uncomfortable.',
    [
      ['Enjoy the Silence Together', [3, 4, 1, 0, 2], ['comfort'], 'This is nice. No pressure.'],
      ['Tell Them What You Are Feeling', [4, 0, 1, 1, 0], ['honesty'], 'I am glad you told me.'],
      [
        'Ask What They Are Thinking About',
        [2, 2, 1, 3, 1],
        ['honesty'],
        'I was actually thinking about you.',
      ],
      ['Declare a Silent Competition', [1, 1, 0, 3, 4], ['play'], 'I am absolutely going to win.'],
    ],
  ],
  strangerhelp: [
    'A stranger asks for a tiny favor: take a picture of them and their partner. Your date watches.',
    [
      ['Happily Help Them', [3, 1, 1, 0, -1], ['selfless'], 'That was sweet of you.'],
      [
        'Ask Them to Take One of You in Return',
        [2, 3, 1, 2, 3],
        ['pragmatic'],
        'A fair little exchange.',
      ],
      [
        'Direct a Full Romantic Photoshoot',
        [3, -1, 0, 4, 1],
        ['dramatic'],
        'You are very invested in this.',
      ],
      [
        'Politely Decline and Keep Walking',
        [-1, 2, 0, 1, 3],
        ['selfPreserving'],
        'We do have our own evening.',
      ],
    ],
  ],
  mistaken: [
    'Someone asks whether you two are newlyweds. Your date looks at you, waiting to see how you answer.',
    [
      [
        'Say You Are Just Enjoying Tonight',
        [2, 3, 1, 1, 2],
        ['honesty'],
        'A perfectly good answer.',
      ],
      [
        'Play Along with the Romantic Story',
        [4, -2, 0, 2, 1],
        ['dramatic', 'play'],
        'Oh, our imaginary wedding was beautiful.',
      ],
      ['Let Your Date Answer', [1, 3, 0, 4, 2], ['restraint'], 'How considerate of you.'],
      [
        'Pretend You Are Married to the Food',
        [-1, 1, 4, -1, 3],
        ['food', 'play'],
        'A scandalous love triangle.',
      ],
    ],
  ],
  challenge: [
    'Your date asks you to guess something about them without looking at their face.',
    [
      [
        'Guess What Makes Them Happy',
        [4, 1, 1, 0, 0],
        ['honesty'],
        'You have been paying attention.',
      ],
      ['Ask for Three Clues', [0, 4, 1, 0, 3], ['clever'], 'A very sensible strategy.'],
      [
        'Guess Their Secret Ambition',
        [1, 1, 0, 4, 2],
        ['ambition'],
        'You have a remarkably high opinion of me.',
      ],
      [
        'Guess Their Favorite Snack',
        [0, 1, 4, -1, 1],
        ['food'],
        'An important piece of information.',
      ],
    ],
  ],
  lostitem: [
    'Your date suddenly notices a small keepsake is missing and looks disappointed.',
    [
      ['Help Them Look', [3, 2, 1, 1, 1], ['protective'], 'Thank you. It meant a lot to me.'],
      [
        'Ask Where They Last Had It',
        [1, 4, 0, 2, 3],
        ['competence'],
        'Right. Let us think this through.',
      ],
      ['Offer a Replacement', [2, 0, 1, 3, 0], ['giftGiving'], 'That is a generous offer.'],
      [
        'Suggest Moving On with the Evening',
        [-2, 1, 0, -1, 3],
        ['pragmatic'],
        'I suppose it is only a thing.',
      ],
    ],
  ],
  apology: [
    'Your date slows down. “Can we reset a little? I feel like we got off on the wrong foot.”',
    [
      [
        'Ask What They Need',
        [3, 3, 1, 2, 1],
        ['honesty', 'humility'],
        'Thank you for taking me seriously.',
      ],
      ['Offer a Silly Distraction', [1, 0, 2, -1, 3], ['play'], 'Fine. That did make me laugh.'],
      [
        'Suggest Some Space Before Continuing',
        [0, 3, 1, 3, 2],
        ['restraint'],
        'That seems reasonable.',
      ],
      [
        'Insist Nothing Was Wrong',
        [-4, -3, -2, -3, -1],
        ['avoidance'],
        'I am telling you that something was wrong.',
      ],
    ],
  ],
  resetplan: [
    'Your date sighs. “This evening is not quite what I imagined. Can we try a different approach?”',
    [
      [
        'Let Them Decide What Comes Next',
        [2, 2, 1, 4, 2],
        ['restraint'],
        'I appreciate having a say.',
      ],
      [
        'Admit You Were Trying Too Hard',
        [4, 3, 1, 0, 1],
        ['honesty', 'humility'],
        'You do not have to impress me every second.',
      ],
      [
        'Suggest a Snack Break',
        [0, 2, 4, 0, 1],
        ['food', 'comfort'],
        'Perhaps we are just hungry.',
      ],
      [
        'Insist Your Plan Is Perfect',
        [-4, -3, -2, -2, -1],
        ['neediness'],
        'That is not what I just told you.',
      ],
    ],
  ],
  awkwardpause: [
    'The conversation stalls. Your date starts to say something, then changes their mind.',
    [
      ['Ask What Is on Their Mind', [3, 3, 1, 2, 1], ['honesty'], 'I was hoping you would ask.'],
      [
        'Say It Is Fine to Be Quiet',
        [2, 4, 1, 0, 2],
        ['restraint'],
        'That takes some pressure off.',
      ],
      [
        'Tell a Ridiculous Story',
        [1, -1, 2, 0, 4],
        ['play'],
        'That was a very strange way to break the silence.',
      ],
      ['Accuse Them of Being Boring', [-4, -3, -3, -5, -2], ['dramatic'], 'Excuse me?'],
    ],
  ],
  callback: [
    'Your date laughs, remembering something the two of you did earlier this evening.',
    [
      [
        'Turn It into an Inside Joke',
        [3, 2, 1, 0, 4],
        ['play'],
        'Nobody else would understand that.',
      ],
      ['Say You Will Remember Today', [4, 1, 1, 2, 0], ['commitment'], 'So will I.'],
      [
        'Ask What Their Favorite Part Was',
        [2, 3, 1, 3, 1],
        ['honesty'],
        'That is a difficult choice. A good kind of difficult.',
      ],
      [
        'Propose Topping It Next Time',
        [1, 0, 1, 4, 3],
        ['ambition'],
        'A challenge for our next adventure.',
      ],
    ],
  ],
  future: [
    'Your date asks what a perfect ordinary evening together would look like, without any elaborate plans.',
    [
      [
        'Just Being Close Together',
        [4, 1, 0, 1, 0],
        ['privateAffection'],
        'A wonderfully simple answer.',
      ],
      [
        'Each Doing Your Own Thing Nearby',
        [1, 4, 0, 0, 3],
        ['restraint'],
        'Comfortable independence. I like it.',
      ],
      ['An Enormous Home-Cooked Meal', [1, 1, 4, 0, 1], ['food'], 'That sounds like home.'],
      [
        'Planning Your Next Great Adventure',
        [0, 1, 0, 4, 3],
        ['ambition'],
        'The next chapter awaits.',
      ],
    ],
  ],
  afterhours: [
    'The evening should be ending. Your date looks reluctant to leave. “What if we stayed out just a little longer?”',
    [
      [
        'Find a Late-Night Cafe',
        [0, 0, 0, 0, 0],
        ['comfort'],
        'I know a little place.',
        'latecafe',
        'restaurant',
      ],
      [
        'Take a Walk Under the Stars',
        [0, 0, 0, 0, 0],
        ['privateAffection'],
        'Just a little longer, then.',
        'nightwalk',
        'nightwalk',
      ],
      [
        'Call It a Lovely Evening',
        [0, 0, 0, 0, 0],
        ['restraint'],
        'Of course. I am glad we came out.',
        'final',
      ],
    ],
  ],
  nightwalk: [
    'The streets are almost empty. A shop window reflects the two of you side by side.',
    [
      ['Walk Close Together', [4, 2, 1, 1, 0], ['privateAffection'], 'Stay right here with me.'],
      [
        'Make Up Stories About the Closed Shops',
        [2, 2, 1, 0, 4],
        ['play'],
        'We should write a very strange book.',
      ],
      [
        'Let Your Date Choose the Route',
        [1, 2, 0, 4, 2],
        ['restraint'],
        'Follow me; I know somewhere lovely.',
      ],
      [
        'Find Somewhere Still Serving Food',
        [0, 1, 4, 0, 2],
        ['food'],
        'Even romance requires refreshments.',
      ],
    ],
  ],
  latecafe: [
    'A sleepy waiter brings two mugs. Your date wraps their hands around the warm cup and looks content.',
    [
      [
        'Share a Secret You Have Never Told',
        [4, 1, 1, 0, 1],
        ['honesty'],
        'I will keep that just for us.',
      ],
      [
        'Discuss the Absurdity of the Evening',
        [2, 4, 1, 0, 3],
        ['play'],
        'Nobody would believe our story.',
      ],
      ['Order a Dessert to Share', [2, 1, 4, 1, 0], ['food'], 'One last delicious decision.'],
      [
        'Raise a Toast to Your Date',
        [3, -1, 0, 4, 0],
        ['dramatic'],
        'A private toast. I like that.',
      ],
    ],
  ],
  lasttrain: [
    'The last train is due any minute. Your date seems almost disappointed that time exists.',
    [
      [
        'Promise Another Evening Like This',
        [4, 1, 1, 2, 0],
        ['commitment'],
        'I will hold you to that.',
      ],
      ['Make Sure They Get Home Safely', [2, 3, 1, 1, 2], ['protective'], 'Thank you. Truly.'],
      [
        'Make Coming Back a Competitive Challenge',
        [0, 1, 0, 4, 3],
        ['play'],
        'Next time will be even better.',
      ],
      [
        'Share One Last Snack on the Platform',
        [1, 1, 4, 0, 1],
        ['food'],
        'The perfect final course.',
      ],
    ],
  ],
  moonlight: [
    'You stop beneath a streetlamp. It is one of those suspiciously cinematic moments.',
    [
      ['Tell Them Why Tonight Mattered', [4, 1, 1, 1, 0], ['honesty'], 'I needed to hear that.'],
      [
        'Lean Together in Silence',
        [3, 4, 1, 1, 0],
        ['privateAffection'],
        'A quiet kind of happiness.',
      ],
      [
        'Make Them Promise a Greater Adventure',
        [1, 0, 0, 4, 3],
        ['ambition'],
        'An adventure worthy of us.',
      ],
      [
        'Ask Whether This Counts as Two Dates',
        [1, 2, 0, 0, 4],
        ['play'],
        'Please do not invoice me.',
      ],
    ],
  ],
  nightmarket: [
    'A tiny night market is still open, despite every clock insisting it should be closed.',
    [
      [
        'Choose a Small Keepsake Together',
        [3, 2, 1, 1, 1],
        ['giftGiving'],
        'A tiny reminder of tonight.',
      ],
      [
        'Find the Most Unusual Stall',
        [1, 2, 0, 1, 4],
        ['clever', 'play'],
        'A fine last adventure.',
      ],
      [
        'Let Them Pick Something Extravagant',
        [1, -1, 0, 4, 0],
        ['giftGiving'],
        'Your generosity is noted.',
      ],
      ['Try the Mystery Pastry', [0, 1, 4, 0, 2], ['food'], 'A brave culinary decision.'],
    ],
  ],
} satisfies Partial<Record<Node, Scene>>;

export type EveningNode = keyof typeof scenes;

export function createEveningBeats(
  option: (
    label: string,
    scores: Option['scores'],
    tags: RelationshipTag[],
    reaction: Option['reaction'],
    next: Option['next'],
    backdrop?: Option['backdrop'],
  ) => Option,
): Record<EveningNode, Beat> {
  // The catalog supplies the existing option constructor so all content uses the same shape.
  const make = ([line, answers]: Scene): Beat => ({
    line,
    options: answers.map(([label, scores, tags, reaction, next, backdrop]) =>
      option(label, scores, tags, reaction, next ?? 'final', backdrop),
    ),
  });
  // Explicit keyed entries keep the catalog exhaustive and preserve its compile-time checks.
  return {
    fireworks: make(scenes.fireworks),
    fairgames: make(scenes.fairgames),
    fairvendor: make(scenes.fairvendor),
    restaurantmusic: make(scenes.restaurantmusic),
    restaurantorder: make(scenes.restaurantorder),
    restaurantmanners: make(scenes.restaurantmanners),
    picnicclouds: make(scenes.picnicclouds),
    picnicwind: make(scenes.picnicwind),
    picnicdog: make(scenes.picnicdog),
    cinemaposter: make(scenes.cinemaposter),
    cinemareview: make(scenes.cinemareview),
    cinemaqueue: make(scenes.cinemaqueue),
    museumstatue: make(scenes.museumstatue),
    museumguide: make(scenes.museumguide),
    museumgift: make(scenes.museumgift),
    beachshells: make(scenes.beachshells),
    beachvolleyball: make(scenes.beachvolleyball),
    beachsunset: make(scenes.beachsunset),
    casinodice: make(scenes.casinodice),
    casinowinner: make(scenes.casinowinner),
    casinobar: make(scenes.casinobar),
    furnituremaze: make(scenes.furnituremaze),
    furniturelamp: make(scenes.furniturelamp),
    furnituresofa: make(scenes.furnituresofa),
    aquariumray: make(scenes.aquariumray),
    aquariumgift: make(scenes.aquariumgift),
    aquariumtank: make(scenes.aquariumtank),
    karaokecrowd: make(scenes.karaokecrowd),
    karaokefinale: make(scenes.karaokefinale),
    karaokewater: make(scenes.karaokewater),
    handhold: make(scenes.handhold),
    sharedstory: make(scenes.sharedstory),
    silence: make(scenes.silence),
    strangerhelp: make(scenes.strangerhelp),
    mistaken: make(scenes.mistaken),
    challenge: make(scenes.challenge),
    lostitem: make(scenes.lostitem),
    apology: make(scenes.apology),
    resetplan: make(scenes.resetplan),
    awkwardpause: make(scenes.awkwardpause),
    callback: make(scenes.callback),
    future: make(scenes.future),
    afterhours: make(scenes.afterhours),
    nightwalk: make(scenes.nightwalk),
    latecafe: make(scenes.latecafe),
    lasttrain: make(scenes.lasttrain),
    moonlight: make(scenes.moonlight),
    nightmarket: make(scenes.nightmarket),
  };
}
