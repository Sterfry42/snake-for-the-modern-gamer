import { createEveningBeats } from './dateEveningContent.js';
import type { RelationshipPersonality, RelationshipTag } from './relationshipTypes.js';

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
  | 'furniture'
  | 'aquarium'
  | 'karaoke'
  | 'nightwalk';
export type Venue =
  | 'fair'
  | 'restaurant'
  | 'picnic'
  | 'cinema'
  | 'museum'
  | 'beach'
  | 'casino'
  | 'furniture'
  | 'aquarium'
  | 'karaoke';
export type Node =
  | 'start'
  | 'enemy'
  | 'bear'
  | 'bill'
  | 'rain'
  | 'private'
  | 'cops'
  | 'refusal'
  | 'final'
  | 'prize'
  | 'heights'
  | 'dessert'
  | 'toast'
  | 'ants'
  | 'blanket'
  | 'credits'
  | 'armrest'
  | 'portrait'
  | 'prophecy'
  | 'sandcastle'
  | 'message'
  | 'jackpot'
  | 'luck'
  | 'showroom'
  | 'assembly'
  | 'photograph'
  | 'penguin'
  | 'jellyfish'
  | 'tunnel'
  | 'duet'
  | 'solo'
  | 'dedication'
  | 'tide'
  | 'domestic'
  | 'fireworks'
  | 'fairgames'
  | 'fairvendor'
  | 'restaurantmusic'
  | 'restaurantorder'
  | 'restaurantmanners'
  | 'picnicclouds'
  | 'picnicwind'
  | 'picnicdog'
  | 'cinemaposter'
  | 'cinemareview'
  | 'cinemaqueue'
  | 'museumstatue'
  | 'museumguide'
  | 'museumgift'
  | 'beachshells'
  | 'beachvolleyball'
  | 'beachsunset'
  | 'casinodice'
  | 'casinowinner'
  | 'casinobar'
  | 'furnituremaze'
  | 'furniturelamp'
  | 'furnituresofa'
  | 'aquariumray'
  | 'aquariumgift'
  | 'aquariumtank'
  | 'karaokecrowd'
  | 'karaokefinale'
  | 'karaokewater'
  | 'handhold'
  | 'sharedstory'
  | 'silence'
  | 'strangerhelp'
  | 'mistaken'
  | 'challenge'
  | 'lostitem'
  | 'apology'
  | 'resetplan'
  | 'awkwardpause'
  | 'callback'
  | 'future'
  | 'afterhours'
  | 'nightwalk'
  | 'latecafe'
  | 'lasttrain'
  | 'moonlight'
  | 'nightmarket';
export type Complication = Exclude<Node, 'start' | 'final' | 'cops' | 'refusal' | 'afterhours'>;
export type ChooseComplication = (candidates: readonly Complication[]) => Complication;
type Scores = readonly [number, number, number, number, number];
export const personalities: readonly RelationshipPersonality[] = [
  'poetic',
  'deadpan',
  'hungry',
  'regal',
  'sharp',
];
const pleasant: Scores = [1, 1, 1, 1, 1];

export interface Option {
  label: string;
  scores: Scores;
  tags: RelationshipTag[];
  reaction: string | readonly [string, string, string, string, string];
  next: Node | 'end';
  backdrop?: DateBackdrop;
  crime?: boolean;
}
export interface Beat {
  line: string;
  options: readonly Option[];
}
interface VenueDefinition extends Beat {
  title: string;
}
export const option = (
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
  aquarium: {
    title: 'Date at the Aquarium',
    line: 'There are fish the size of houses behind the glass. Where do we go first?',
    options: [
      option(
        'Visit the Penguins',
        [2, 1, 0, 1, 1],
        ['joy'],
        'They look like tiny formal dinner guests.',
        'penguin',
      ),
      option(
        'Watch the Jellyfish',
        [3, 2, 0, 1, 0],
        ['comfort'],
        'They are rather hypnotic.',
        'jellyfish',
      ),
      option(
        'Ask About the Seafood Menu',
        [-2, 1, 4, -1, 2],
        ['food'],
        'This is the aquarium, not a restaurant!',
        'tunnel',
      ),
    ],
  },
  karaoke: {
    title: 'Date at the Karaoke Bar',
    line: 'Your date holds two microphones. Someone has already queued a song about a divorce.',
    options: [
      option(
        'Sing a Love Duet',
        [3, 0, 1, 2, 0],
        ['dramatic', 'commitment'],
        'I hope our voices are compatible.',
        'duet',
      ),
      option(
        'Let Your Date Pick a Song',
        [1, 2, 1, 3, 2],
        ['restraint', 'publicAffection'],
        'My moment has arrived.',
        'solo',
      ),
      option(
        'Order Snacks and Watch',
        [0, 3, 4, -1, 1],
        ['food', 'comfort'],
        'A spectator sport, then.',
        'dedication',
      ),
    ],
  },
};

export const beats: Record<Exclude<Node, 'start'>, Beat> = {
  ...createEveningBeats(option),
  penguin: {
    line: 'The keeper explains that penguins give special pebbles to their partners. Your date looks at you expectantly.',
    options: [
      option(
        'Find Them the Prettiest Pebble',
        [4, 1, 0, 2, 0],
        ['giftGiving'],
        'Oh, a tiny token. I will keep it.',
        'final',
      ),
      option(
        'Ask Which Pebble They Like',
        [2, 3, 0, 3, 2],
        ['restraint'],
        'You have good manners, for a penguin.',
        'final',
      ),
      option(
        'Give Them an Entire Brick',
        [1, 0, 0, 3, 2],
        ['dramatic', 'play'],
        'An unusually substantial declaration.',
        'final',
      ),
      option(
        'Insist the Penguins Owe You Royalties',
        [-1, 1, 0, -1, 4],
        ['transaction'],
        'Copyright law comes to the aquarium.',
        'final',
      ),
    ],
  },
  jellyfish: {
    line: 'Blue light fills the room. Your date whispers, "Would you like to sit here a while?"',
    options: [
      option(
        'Sit in Comfortable Silence',
        [3, 4, 1, 1, 2],
        ['comfort', 'privateAffection'],
        'There is something nice about not having to speak.',
        'final',
      ),
      option(
        'Tell Them Why They Make You Happy',
        [4, 0, 1, 2, 0],
        ['honesty', 'privateAffection'],
        'I am glad you told me.',
        'final',
      ),
      option(
        'Explain Jellyfish Facts for Twenty Minutes',
        [0, 3, -1, 0, 2],
        ['clever'],
        'I have learned far more than anticipated.',
        'final',
      ),
      option(
        'Look for a Snack Machine',
        [-1, 1, 4, -1, 0],
        ['food'],
        'The spell is broken. Onward to snacks.',
        'final',
      ),
    ],
  },
  tunnel: {
    line: 'The underwater tunnel offers a couples photo with a shark. The shark is looking directly at you.',
    options: [
      option(
        'Pose Like a Fearless Power Couple',
        [1, 1, 0, 4, 3],
        ['bravery', 'publicAffection'],
        'A magnificent portrait.',
        'final',
      ),
      option(
        'Make Tiny Heart Shapes',
        [4, 0, 1, 1, 0],
        ['publicAffection', 'dramatic'],
        'Even the shark looks embarrassed.',
        'final',
      ),
      option(
        'Ask If the Shark Is Single',
        [-3, 1, 0, -2, 3],
        ['rivalAttention', 'play'],
        'I am standing right here.',
        'final',
      ),
      option(
        'Take a Candid Picture of Your Date',
        [3, 2, 0, 1, 1],
        ['privateAffection'],
        'You wanted a picture of just me?',
        'final',
      ),
    ],
  },
  duet: {
    line: 'The chorus arrives. The lyrics are in a language neither of you can read.',
    options: [
      option(
        'Invent Romantic Lyrics About Them',
        [4, -1, 1, 2, 1],
        ['dramatic'],
        'What a terrible and beautiful song.',
        'final',
      ),
      option(
        'Follow Their Lead',
        [1, 3, 1, 3, 2],
        ['loyalty', 'restraint'],
        'Trust me, I have a plan.',
        'final',
      ),
      option(
        'Commit to the Gibberish',
        [2, 1, 1, -1, 4],
        ['play'],
        'This is a musical crime.',
        'final',
      ),
      option(
        'Turn It into an Ode to Mozzarella Sticks',
        [0, 0, 4, -2, 1],
        ['food'],
        'A new standard of romantic songwriting.',
        'final',
      ),
    ],
  },
  solo: {
    line: 'Your date finishes a song. The room is quiet for a second before everyone looks at you.',
    options: [
      option(
        'Give a Standing Ovation',
        [3, -1, 1, 4, 0],
        ['publicAffection'],
        'Well, now everyone knows who I came with.',
        'final',
      ),
      option(
        'Whisper That They Sang Beautifully',
        [4, 3, 1, 1, 1],
        ['privateAffection'],
        'I was hoping you liked it.',
        'final',
      ),
      option(
        'Offer Constructive Criticism',
        [-2, 4, 0, -2, 3],
        ['honesty'],
        'A performance review. On a date.',
        'final',
      ),
      option(
        'Request an Encore for Free Snacks',
        [0, 1, 4, 0, 3],
        ['food', 'transaction'],
        'An inspired use of my talents.',
        'final',
      ),
    ],
  },
  dedication: {
    line: 'The host asks you to dedicate a song to your date, while they sit across the room.',
    options: [
      option(
        'Dedicate a Love Song',
        [4, -1, 1, 2, 0],
        ['dramatic', 'publicAffection'],
        'I cannot believe you did that in front of everyone.',
        'final',
      ),
      option(
        'Dedicate the Song They Actually Like',
        [2, 4, 1, 2, 2],
        ['honesty', 'comfort'],
        'You remembered!',
        'final',
      ),
      option(
        'Dedicate a Victory Anthem',
        [1, 0, 0, 4, 2],
        ['ambition'],
        'A well-deserved anthem.',
        'final',
      ),
      option(
        'Dedicate the Worst Song in the Catalog',
        [0, 1, 0, -2, 4],
        ['play'],
        'I will get you back for this.',
        'final',
      ),
    ],
  },
  tide: {
    line: 'A wave reaches the newly founded kingdom. Your date screams, "OUR DOMAIN!"',
    options: [
      option(
        'Carry Them to Safety',
        [3, 0, 1, -2, 1],
        ['protective'],
        'I was rather invested in that kingdom.',
        'final',
      ),
      option(
        'Hold Hands and Watch It Fall',
        [4, 2, 1, 1, 0],
        ['privateAffection'],
        'All things pass. Even sandy empires.',
        'final',
      ),
      option(
        'Rebuild Together on Higher Ground',
        [2, 3, 0, 4, 2],
        ['loyalty', 'competence'],
        'Our second dynasty shall endure!',
        'final',
      ),
      option(
        'Collect Shells as Reconstruction Taxes',
        [-1, 1, 0, 1, 4],
        ['transaction', 'clever'],
        'The economic recovery begins.',
        'final',
      ),
    ],
  },
  domestic: {
    line: 'A second shopper mistakes you both for staff and asks what kind of couch suits a new marriage.',
    options: [
      option(
        'A Loveseat, Naturally',
        [4, 0, 1, 1, 0],
        ['commitment'],
        'I think we are getting carried away.',
        'final',
      ),
      option(
        'One with Separate Recliners',
        [0, 4, 1, 1, 2],
        ['pragmatic'],
        'A thriving marriage starts with legroom.',
        'final',
      ),
      option(
        'A Royal Chaise Longue',
        [1, 0, 0, 4, 1],
        ['ambition'],
        'With embroidered initials.',
        'final',
      ),
      option(
        'One with a Built-in Snack Drawer',
        [0, 1, 4, 0, 3],
        ['food', 'clever'],
        'We really ought to manufacture that.',
        'final',
      ),
    ],
  },
  prize: {
    line: 'The carnival attendant offers one enormous stuffed horse. Your date stares at it with alarming intensity.',
    options: [
      option(
        'Win It for Them',
        [3, 0, 1, 3, 1],
        ['giftGiving', 'bravery'],
        'You intend to carry that entire horse home for me?',
        'photograph',
      ),
      option(
        'Challenge Them to Win It',
        [0, 3, 0, 3, 2],
        ['play', 'competence'],
        'Oh, it is ON.',
        'photograph',
      ),
      option(
        'Spend the Money on Food',
        [0, 1, 4, -1, 2],
        ['food', 'pragmatic'],
        'A very different sort of prize.',
        'final',
      ),
      option(
        'Declare the Horse Our Child',
        [3, -1, 1, -2, 0],
        ['family', 'dramatic'],
        'We have known each other HOW long?',
        'photograph',
      ),
    ],
  },
  heights: {
    line: 'The Ferris wheel stops at the top. Your date grips the railing a little harder than necessary.',
    options: [
      option(
        'Take Their Hand',
        [3, 2, 1, 0, 0],
        ['comfort', 'privateAffection'],
        'Thank you. Just stay here a moment.',
        'final',
      ),
      option(
        'Ask If They Want Help',
        [2, 3, 1, 3, 2],
        ['restraint', 'protective'],
        'I appreciate being asked.',
        'final',
      ),
      option(
        'Admire the View',
        [1, 1, 0, -1, 2],
        ['selfPreserving'],
        'A rather spectacular time to be sightseeing.',
        'final',
      ),
      option(
        'Profess Your Love to the Entire Fair',
        [4, -2, 0, 2, -1],
        ['publicAffection', 'dramatic'],
        'EVERYONE can hear you!',
        'final',
      ),
    ],
  },
  dessert: {
    line: 'There is one chocolate-covered strawberry left between you. The waiter is watching.',
    options: [
      option(
        'Feed It to Your Date',
        [3, -1, 4, 1, 0],
        ['food', 'privateAffection'],
        'Well, that is an intimate little maneuver.',
        'final',
      ),
      option(
        'Split It Exactly in Half',
        [1, 3, 1, 1, 3],
        ['pragmatic'],
        'An admirably fair settlement.',
        'final',
      ),
      option(
        'Eat It Before They Can',
        [-2, 1, -4, -2, 3],
        ['food', 'selfPreserving'],
        'You absolute menace.',
        'final',
      ),
      option(
        'Order Another Plate',
        [1, 1, 3, 3, -1],
        ['giftGiving', 'food'],
        'So much for restraint.',
        'final',
      ),
    ],
  },
  toast: {
    line: 'A string quartet approaches the table. Apparently you are expected to make a toast.',
    options: [
      option(
        'To the Best Thing That Happened to Me',
        [4, -1, 1, 2, 0],
        ['dramatic', 'publicAffection'],
        'You are making me blush in public.',
        'final',
      ),
      option(
        'To Good Company and Better Wine',
        [1, 3, 2, 1, 2],
        ['honesty', 'joy'],
        'Hear, hear.',
        'final',
      ),
      option(
        'To Your Glorious Future Empire',
        [1, 0, 0, 4, 2],
        ['ambition'],
        'Now that is a toast!',
        'final',
      ),
      option(
        'To the Complimentary Bread',
        [-1, 1, 4, -2, 1],
        ['food', 'play'],
        'The bread is getting more attention than me.',
        'final',
      ),
    ],
  },
  ants: {
    line: 'A procession of tiny ants has begun transporting your entire dessert across the blanket.',
    options: [
      option(
        'Make Them a Tiny Picnic Too',
        [3, -1, -2, 0, 0],
        ['mercy', 'play'],
        'Are we hosting the entire insect kingdom?',
        'final',
      ),
      option(
        'Move the Blanket Together',
        [1, 3, 2, 2, 2],
        ['competence', 'loyalty'],
        'A successful tactical relocation.',
        'final',
      ),
      option(
        'Eat the Dessert Before They Do',
        [0, 1, 4, -2, 2],
        ['food'],
        'A race against nature itself.',
        'final',
      ),
      option(
        'Negotiate a Treaty with the Ant Queen',
        [2, -1, 0, 4, 3],
        ['clever', 'ambition'],
        'Fine. I will attend the diplomatic summit.',
        'final',
      ),
    ],
  },
  blanket: {
    line: 'Your date lies back on the blanket. "Tell me something you have never told anyone."',
    options: [
      option(
        'Admit You Are Afraid of Losing Them',
        [4, 1, 1, 0, -1],
        ['honesty', 'privateAffection'],
        'That was a little more honest than I expected.',
        'final',
      ),
      option(
        'Confess Your Most Embarrassing Moment',
        [2, 3, 2, 0, 1],
        ['honesty', 'humility'],
        'I promise to only laugh a little.',
        'final',
      ),
      option(
        'Reveal Your Secret Ambition',
        [1, 1, 0, 4, 3],
        ['ambition'],
        'Now we are getting somewhere.',
        'final',
      ),
      option(
        'Admit You Cannot Read',
        [0, 2, 1, -1, 1],
        ['honesty', 'play'],
        'Then who has been reading our menus?',
        'final',
      ),
    ],
  },
  credits: {
    line: 'The credits roll. The leads got married after knowing each other for about six minutes.',
    options: [
      option(
        'That Is True Love',
        [4, -2, 0, 1, -1],
        ['dramatic', 'commitment'],
        'You really believe in that kind of thing?',
        'final',
      ),
      option(
        'They Need to Date for a Year First',
        [0, 3, 1, 1, 2],
        ['restraint', 'pragmatic'],
        'A refreshingly reasonable screenplay.',
        'final',
      ),
      option(
        'I Would Marry You Faster',
        [3, -3, 1, 2, -2],
        ['premature', 'dramatic'],
        'Is this a hypothetical or should I be worried?',
        'final',
      ),
      option(
        'The Wedding Cake Looked Good',
        [-1, 1, 4, 0, 1],
        ['food'],
        'Naturally, that was your takeaway.',
        'final',
      ),
    ],
  },
  armrest: {
    line: 'Your date reaches for the popcorn and accidentally brushes your hand.',
    options: [
      option('Hold Their Hand', [3, 1, 1, 1, 0], ['privateAffection'], 'Oh. Hello there.', 'final'),
      option(
        'Quietly Offer More Popcorn',
        [1, 2, 4, 0, 1],
        ['food', 'comfort'],
        'You understand my needs.',
        'final',
      ),
      option(
        'Whisper Something Terribly Romantic',
        [4, -2, 0, 2, -1],
        ['dramatic'],
        'Shhh! The film!',
        'final',
      ),
      option(
        'Claim the Entire Armrest',
        [-2, 2, -1, 0, 3],
        ['selfPreserving'],
        'The territorial dispute begins.',
        'final',
      ),
    ],
  },
  portrait: {
    line: 'An old painting shows two lovers. One has been scratched out. Your date asks which of you would be immortalized.',
    options: [
      option(
        'Both of Us, Obviously',
        [3, 1, 1, 2, 0],
        ['commitment'],
        'A double portrait, then.',
        'final',
      ),
      option(
        'You Deserve Your Own Painting',
        [2, 1, 0, 4, 0],
        ['publicAffection'],
        'Finally, a proper commission.',
        'final',
      ),
      option(
        'Neither; We Should Enjoy Being Alive',
        [1, 4, 2, -1, 2],
        ['pragmatic'],
        'I like that better than being dusty.',
        'final',
      ),
      option(
        'Sell the Painting and Retire',
        [0, 1, 0, -1, 4],
        ['transaction'],
        'A profitable love story.',
        'final',
      ),
    ],
  },
  prophecy: {
    line: 'A museum fortune machine predicts that one of you will betray the other for an apple.',
    options: [
      option(
        'Destiny Cannot Separate Us',
        [4, -1, 1, 2, 0],
        ['loyalty', 'dramatic'],
        'A dramatic rejection of fate.',
        'final',
      ),
      option('Demand a Refund', [0, 3, 0, 1, 4], ['pragmatic'], 'It did take our coin.', 'final'),
      option(
        'Buy Two Apples',
        [1, 2, 4, 0, 2],
        ['food', 'clever'],
        'You just solved destiny with groceries.',
        'final',
      ),
      option(
        'Ask Which One of Us Gets the Apple',
        [-2, 1, 2, -1, 3],
        ['selfPreserving'],
        'An ominous follow-up question.',
        'final',
      ),
    ],
  },
  sandcastle: {
    line: 'A child declares your sandcastle an independent kingdom and demands a ruler.',
    options: [
      option(
        'Crown Your Date',
        [2, 0, 1, 4, 1],
        ['giftGiving', 'ambition'],
        'At last, recognition.',
        'tide',
      ),
      option(
        'Rule as Equals',
        [3, 2, 1, 3, 2],
        ['commitment', 'loyalty'],
        'Our very sandy realm.',
        'tide',
      ),
      option(
        'Establish a Democracy',
        [0, 4, 1, -2, 1],
        ['pragmatic'],
        'The election campaign starts now.',
        'final',
      ),
      option(
        'Sell the Kingdom for Ice Cream',
        [-1, 1, 4, -2, 3],
        ['food', 'transaction'],
        'An empire sacrificed for dairy.',
        'final',
      ),
    ],
  },
  message: {
    line: 'A message in a bottle washes ashore. The note is blank. Your date offers you a pencil.',
    options: [
      option(
        'Write a Love Poem',
        [4, -1, 0, 1, 0],
        ['dramatic'],
        'Someone will find us in a hundred years.',
        'final',
      ),
      option(
        'Write a Joint Bucket List',
        [2, 3, 1, 2, 1],
        ['commitment'],
        'We could actually do these things.',
        'final',
      ),
      option(
        'Write a Recipe',
        [0, 1, 4, 0, 1],
        ['food'],
        'A contribution to maritime cuisine.',
        'final',
      ),
      option(
        'Write a Fake Treasure Map',
        [0, 1, 0, 1, 4],
        ['clever', 'play'],
        'Somebody is going to be very confused.',
        'final',
      ),
    ],
  },
  jackpot: {
    line: 'An elderly stranger hands you a lucky token. Your date asks how you would spend a sudden fortune.',
    options: [
      option(
        'Build Us a Quiet Little Home',
        [4, 2, 1, 0, 1],
        ['commitment'],
        'Somewhere of our own.',
        'final',
      ),
      option(
        'Buy a Palace',
        [1, -1, 1, 4, 2],
        ['ambition'],
        'With a throne room, obviously.',
        'final',
      ),
      option(
        'Open an All-You-Can-Eat Restaurant',
        [0, 0, 4, 0, 2],
        ['food'],
        'We would go bankrupt eating there.',
        'final',
      ),
      option(
        'Invest It and Never Work Again',
        [0, 3, 0, 1, 4],
        ['pragmatic'],
        'The romance of compound interest.',
        'final',
      ),
    ],
  },
  luck: {
    line: 'Your date loses at a game, then looks at you. "Perhaps I used up all my luck meeting you."',
    options: [
      option(
        'You Are My Good Luck Charm',
        [4, -1, 1, 2, 0],
        ['dramatic'],
        'That was disgustingly sweet.',
        'final',
      ),
      option(
        'Statistics Do Not Work That Way',
        [-2, 4, 0, -1, 2],
        ['honesty', 'clever'],
        'You are correct, infuriatingly.',
        'final',
      ),
      option(
        'Let’s Get Some Dinner Instead',
        [1, 2, 4, 0, 1],
        ['food', 'comfort'],
        'A guaranteed return on investment.',
        'final',
      ),
      option(
        'Offer a Dramatic Rematch',
        [1, 1, 0, 4, 3],
        ['play', 'bravery'],
        'Prepare yourself.',
        'final',
      ),
    ],
  },
  showroom: {
    line: 'You have accidentally wandered into a display apartment. Your date picks up a pretend set of keys.',
    options: [
      option(
        'Pretend You Just Came Home from Work',
        [3, 2, 1, 0, 0],
        ['commitment', 'play'],
        'Darling, dinner is imaginary!',
        'domestic',
      ),
      option(
        'Negotiate Who Gets Which Room',
        [1, 3, 0, 2, 3],
        ['pragmatic'],
        'I appreciate a domestic agreement.',
        'final',
      ),
      option(
        'Demand a Throne in the Living Room',
        [0, -1, 0, 4, 1],
        ['ambition', 'dramatic'],
        'Only if there are two.',
        'final',
      ),
      option(
        'Check Whether the Fridge Is Real',
        [0, 1, 4, 0, 1],
        ['food'],
        'It is cardboard. Tragic.',
        'final',
      ),
    ],
  },
  assembly: {
    line: 'A salesperson asks you to assemble a chair together. There are no instructions, only a drawing of a sad snake.',
    options: [
      option(
        'Let Your Date Lead',
        [1, 2, 0, 4, 2],
        ['competence', 'restraint'],
        'Finally, someone recognizes my expertise.',
        'final',
      ),
      option(
        'Figure It Out Together',
        [3, 4, 1, 1, 2],
        ['loyalty', 'competence'],
        'This is unexpectedly satisfying.',
        'final',
      ),
      option(
        'Make It a Competitive Sport',
        [0, 1, 0, 3, 3],
        ['play', 'bravery'],
        'May the best carpenter win.',
        'final',
      ),
      option(
        'Declare the Box a Chair',
        [1, 2, 1, -2, 4],
        ['clever', 'pragmatic'],
        'An innovation in furniture design.',
        'final',
      ),
    ],
  },
  photograph: {
    line: 'Someone offers to take a picture of you together. "A pose, please!"',
    options: [
      option(
        'Pull Your Date Close',
        [3, 0, 1, 1, 0],
        ['publicAffection'],
        'Oh! We are doing that pose.',
        'final',
      ),
      option(
        'Ask Them to Pick the Pose',
        [1, 3, 1, 3, 2],
        ['restraint', 'play'],
        'I have exactly the thing.',
        'final',
      ),
      option(
        'Make a Ridiculous Face Together',
        [2, 1, 2, -2, 3],
        ['play'],
        'This will never see the light of day.',
        'final',
      ),
      option(
        'Keep It a Private Memory',
        [2, 4, 1, 0, 1],
        ['privateAffection'],
        'Just ours, then.',
        'final',
      ),
    ],
  },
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

// Shared incidents are eligible only where they make narrative sense. Each activity also
// has its own scenes, so a second trip to the fair does not reenact the first one.
const complications: Record<Venue, readonly Complication[]> = {
  fair: ['enemy', 'prize'],
  restaurant: ['restaurantorder', 'toast', 'restaurantmusic'],
  picnic: ['bear', 'ants', 'blanket'],
  cinema: ['private', 'credits', 'armrest'],
  museum: ['enemy', 'portrait', 'prophecy'],
  beach: ['rain', 'message', 'sandcastle'],
  casino: ['private', 'jackpot', 'luck'],
  furniture: ['showroom', 'assembly'],
  aquarium: ['penguin', 'jellyfish', 'tunnel'],
  karaoke: ['duet', 'solo', 'dedication'],
};

export function eligibleComplications(venue: Venue, label: string): readonly Complication[] {
  if (venue === 'aquarium') {
    if (label === 'Visit the Penguins') return ['penguin', 'tunnel'];
    if (label === 'Watch the Jellyfish') return ['jellyfish', 'tunnel'];
    return ['tunnel', 'jellyfish'];
  }
  if (venue === 'karaoke') {
    if (label === 'Sing a Love Duet') return ['duet', 'dedication'];
    if (label === 'Let Your Date Pick a Song') return ['solo', 'duet'];
    return ['dedication', 'solo'];
  }
  if (venue === 'fair' && label === 'Ferris Wheel') return ['enemy', 'heights', 'prize'];
  if (venue === 'beach' && label !== 'Build a Sandcastle') return ['rain', 'message'];
  if (venue === 'furniture' && label === 'The Meatballs') return ['enemy', 'dessert'];
  return complications[venue];
}

export const farewells: Record<Venue, string> = {
  fair: 'The fairground lights begin to go out. Your date lingers beside the exit.',
  restaurant:
    'The waiter sets the chairs on the neighboring tables. Your date has not stood up yet.',
  picnic: 'The grass is getting damp. You fold the blanket together.',
  cinema: 'The marquee flickers outside the theater. The last bus has not arrived yet.',
  museum: 'A recorded announcement asks all remaining visitors to leave the museum.',
  beach: 'The tide has nearly reached your belongings. The sky is turning pink.',
  casino: 'The casino doors slide shut behind you. It is remarkably quiet out here.',
  furniture: 'You have finally found the exit. Your date is clutching a complimentary tiny pencil.',
  aquarium: 'The aquarium lights dim for closing. A little penguin watches you leave.',
  karaoke: 'The last song fades out. Your date returns the microphone and catches your eye.',
};

export const kissLines: Record<RelationshipPersonality, string> = {
  poetic: '“I was hoping you would ask. Come closer, my darling.” They kiss you softly.',
  deadpan: '“Finally. I thought we were going to stand here all night.” They lean in and kiss you.',
  hungry: '“A little something sweet before we go?” They grin and kiss you.',
  regal: '“You may. In fact, I insist.” They take your hand and kiss you.',
  sharp: '“Bold move. It paid off.” They pull you close and kiss you.',
};

export const refusals: Record<RelationshipPersonality, string> = {
  poetic: 'Not tonight. I would rather wait until it feels right.',
  deadpan: 'No, thanks. I am not there yet.',
  hungry: 'Maybe next time? I think I need to go home.',
  regal: 'I appreciate the invitation, but you will have to wait.',
  sharp: 'Nice try. I am not ready for that.',
};

export const anotherDate: Record<RelationshipPersonality, string> = {
  poetic: 'Yes. Let us make another evening just ours.',
  deadpan: 'Sure. I would actually enjoy doing this again.',
  hungry: 'Absolutely! Next time, we must get extra dessert.',
  regal: 'You may request another evening with me. I look forward to it.',
  sharp: 'Deal. Surprise me next time.',
};

export const warmGoodnight: Record<RelationshipPersonality, string> = {
  poetic: 'Wait. I do not quite want this evening to end.',
  deadpan: 'I had a better time than I expected. Goodnight.',
  hungry: 'That was lovely. Get home safe, you wonderful snake.',
  regal: 'You have been excellent company. Until next time.',
  sharp: 'Well, that was worth coming out for. See you soon.',
};
