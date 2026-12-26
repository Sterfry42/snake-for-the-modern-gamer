/**
 * Wanderer Encounters
 */
import { getWandererStats } from './wandererStats.js';
import type { BiomeId } from '../world/biomes.js';
import { i18n } from '../i18n/i18nManager.js';
import type { CardId } from '../cards/cardGame.js';
import type { ActorRole, ActorPersonalityTag } from '../actors/actorTypes.js';
import type { NpcNameArchetype } from './npcNames.js';

export type WandererEncounterKind = 'duel' | 'quest' | 'flavor';
export type EncounterZoneTag = 'surface' | 'depths' | 'upper' | 'lower' | 'east' | 'west';

export interface EncounterHistoryEntry {
  seen: number;
  accepted: number;
  rejected: number;
}

export interface WandererEncounter {
  id: string;
  name: string;
  kind: WandererEncounterKind;
  weight: number;
  minRoomsVisited: number;
  oneShot?: boolean;
  zoneTags?: EncounterZoneTag[];
  biomeIds?: BiomeId[];
  portraitId?:
    | 'sage-1'
    | 'sage-2'
    | 'sage-3'
    | 'bandit-neutral'
    | 'bandit-hostile'
    | 'cardwright-neutral'
    | 'goblin-happy'
    | 'goblin-neutral'
    | 'goblin-hostile'
    | 'tanuki-neutral'
    | 'ocean-fisher-neutral'
    | 'ocean-fisher-happy';
  pages: string[];
  repeatPages?: string[];
  acceptLabel?: string;
  rejectLabel?: string;
  questId?: string;
  rewardScore?: number;
  rewardCardId?: CardId | 'random';
  startsCardGame?: boolean;
  departure?: 'leave' | 'stay';
  rewardItemId?: string;
  priceScore?: number;
  requestedItemId?: string;
  procedural?: {
    archetype: NpcNameArchetype;
    role: ActorRole;
    personality: ActorPersonalityTag[];
    wounded?: boolean;
  };
  personalActorId?: string;
  personalMotive?: 'concern' | 'reunion' | 'revenge-warning' | 'revenge';
}

export interface WandererEncounterSelectionContext {
  roomsVisited: number;
  zoneTags: ReadonlySet<EncounterZoneTag>;
  biomeId: BiomeId;
  excludedIds: ReadonlySet<string>;
  history: ReadonlyMap<string, EncounterHistoryEntry>;
  recentIds?: readonly string[];
}

export const WANDERER_ENCOUNTERS: readonly WandererEncounter[] = [
  {
    id: 'goblin-nackle-receipts',
    name: 'Nackle the Receipt-Biter',
    kind: 'flavor',
    weight: 0.85,
    minRoomsVisited: 4,
    oneShot: true,
    zoneTags: ['lower', 'east'],
    biomeIds: ['ember-waste', 'sable-depths', 'moonlit-parish'],
    portraitId: 'goblin-neutral',
    pages: [
      'A goblin squats on a ledger bigger than his torso, chewing the corner of one page with deep professional resentment.',
      '"Snake got no pockets. Snake got no shoes. Snake still wants fair dealing? Hah. Horrible shape for business."',
      '"Take receipt-card. It proves nothing, which makes it very flexible. Use it bad, use it mean."',
    ],
    repeatPages: [
      'Nackle waves a damp ledger page like a flag from a doomed little kingdom.',
      '"No more free paper, long belly. Paper costs blood or teeth now."',
    ],
    acceptLabel: 'Take card',
    rejectLabel: 'Hiss off',
    rewardCardId: 'goblin-receipt',
  },
  {
    id: 'goblin-mott-warning',
    name: 'Mott of the Split Nail',
    kind: 'flavor',
    weight: 0.7,
    minRoomsVisited: 5,
    zoneTags: ['west', 'lower'],
    biomeIds: ['gloam-garden', 'ember-waste', 'sable-depths'],
    portraitId: 'goblin-happy',
    pages: [
      'A goblin peers from behind a cracked cooking shield, smiling with the private joy of someone watching a trap almost become educational.',
      '"Snake goes fast, snake dies flat. Mott has seen it. Mott laughed respectful-like."',
      '"Take shiny score crumb. Buy ward later. Or don\'t. Dead snakes are quiet customers."',
    ],
    acceptLabel: 'Take crumb',
    rejectLabel: 'Ignore',
    rewardScore: 6,
  },
  {
    id: 'goblin-vellum-debt',
    name: 'Vellum-Fang',
    kind: 'quest',
    weight: 0.75,
    minRoomsVisited: 6,
    oneShot: true,
    zoneTags: ['depths', 'lower'],
    biomeIds: ['sable-depths', 'ember-waste'],
    portraitId: 'goblin-neutral',
    pages: [
      'A goblin clerk stands beside a sack of bones sorted by size, tapping a quill against his teeth.',
      '"Bad thing happened. Ledger-stamp ran off. Maybe walked. Maybe stolen. Maybe Vellum-Fang dropped it and will never admit."',
      '"Snake finds stamp, brings back. Goblins stop saying snake is useless tube. Maybe."',
    ],
    repeatPages: [
      'Vellum-Fang squints at you like a debt that learned locomotion.',
      '"Stamp first. Talking after. That is civilized order."',
    ],
    acceptLabel: 'Take errand',
    rejectLabel: 'Refuse',
    questId: 'goblin-ledger-debt',
  },
  {
    id: 'maribel-cardwright',
    name: 'Maribel Cardwright',
    kind: 'flavor',
    weight: 0.85,
    minRoomsVisited: 2,
    zoneTags: ['surface', 'upper'],
    biomeIds: ['verdigris-basin', 'moonlit-parish', 'gloam-garden'],
    portraitId: 'cardwright-neutral',
    pages: [
      'Maribel sits behind a cracked travel case full of painted pasteboard, each card sleeved in wax paper and old superstition.',
      '"Cards are honest in the way knives are honest. They only ruin you if you pretend they are not sharp."',
      '"Take one. Build a little deck. Lose beautifully, then learn with your remaining dignity."',
    ],
    repeatPages: [
      'Maribel taps the travel case twice and smiles like a dealer hearing thunder approach.',
      '"Another card for the road. Do not spend all your caution in one hand."',
    ],
    acceptLabel: 'Take card',
    rejectLabel: 'Pass',
    rewardCardId: 'random',
  },
  {
    id: 'osric-window',
    name: 'Osric Window',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 5,
    zoneTags: ['east', 'lower'],
    biomeIds: ['sable-depths', 'ember-waste', 'moonlit-parish'],
    portraitId: 'sage-2',
    pages: [
      'Osric lays five cards on a broken shield and measures the distance between them like a surgeon choosing where history should hurt.',
      '"Too little score is cowardice. Too much score is vanity. The correct number is the only number with manners."',
      '"Sit. One table. One lesson. If Freak Dennis is listening, let him learn fear through arithmetic."',
    ],
    repeatPages: [
      'Osric has already dealt the cards before you finish arriving.',
      '"Again. The window opens only for snakes willing to aim."',
    ],
    acceptLabel: 'Play',
    rejectLabel: 'Leave',
    startsCardGame: true,
  },
  {
    id: 'freak-joey',
    name: 'Freak Joey',
    kind: 'duel',
    weight: 0.85,
    minRoomsVisited: 2,
    oneShot: true,
    zoneTags: ['depths', 'lower'],
    biomeIds: ['sable-depths'],
    portraitId: 'sage-2',
    pages: [
      'He steps out of the lower dark wearing a grin too eager to belong to a living thing. The rooms around him go quiet in the way old chapels do when someone enters carrying murder like a sacrament.',
      '"They call me Freak Joey. Not because I was born wrong. Because I kept agreeing to become more wrong each time the tunnels asked."',
      '"Take the duel. Let the stone hear whether your courage is a living principle or just a noise your body makes before it is opened."',
    ],
    acceptLabel: 'Duel',
    rejectLabel: 'Refuse',
  },
  {
    id: 'lindsey-wanderer',
    name: 'Lindsey',
    kind: 'flavor',
    weight: 1.05,
    minRoomsVisited: 3,
    oneShot: true,
    zoneTags: ['surface', 'east'],
    biomeIds: ['verdigris-basin', 'moonlit-parish', 'gloam-garden'],
    portraitId: 'sage-1',
    pages: [
      'Lindsey waits in the mouth of a ruined threshold with the composure of someone who has already outlived the panic that would ruin lesser creatures.',
      '"These upper rooms used to answer to surveyors, lamp-bearers, and clerks with steady hands. Now they answer mostly to hunger and accidents."',
      '"Remember the chambers you travel through. If the dark means to keep swallowing memory, the least we can do is make it choke on record-keeping."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Dismiss',
  },
  {
    id: 'ryan-wanderer',
    name: 'Ryan',
    kind: 'flavor',
    weight: 0.75,
    minRoomsVisited: 1,
    oneShot: true,
    zoneTags: ['surface', 'west'],
    biomeIds: ['ember-waste', 'verdigris-basin'],
    portraitId: 'sage-3',
    pages: [
      'Ryan has the look of a pilgrim who made peace with failure early and has been faithfully honoring that peace ever since.',
      '"I once thought these tunnels were a proving ground. Then I watched three braver snakes get reduced to history and loose scales before I finished that thought."',
      '"If gunfire starts, do not defend your pride. Pride is plentiful down here. Blood is not. Leave first. Reflect later, if the world is unusually merciful."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Move on',
    rewardScore: 4,
  },
  {
    id: 'aurex-wanderer',
    name: 'Aurex',
    kind: 'flavor',
    weight: 0.95,
    minRoomsVisited: 4,
    zoneTags: ['upper', 'east'],
    biomeIds: ['moonlit-parish', 'gloam-garden'],
    portraitId: 'sage-1',
    pages: [
      'Aurex stands where a blade of pale light has managed, against all sense, to survive this far beneath the earth. It makes his stillness look ceremonial.',
      '"The upper passages remember order the way a corpse remembers heat. Not usefully. Only enough to be tragic."',
      '"I used to preach the old fast. Twenty seconds beside an empty mouth is not holiness, but it tells you rather a lot about a snake."',
    ],
    repeatPages: [
      'Aurex turns his head by a degree so slight it feels less like attention than judgment finally deciding to acknowledge a nuisance.',
      '"Discipline is rare, but speeches about discipline are plentiful."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Scoff',
  },
  {
    id: 'belisar-wanderer',
    name: 'Belisar',
    kind: 'duel',
    weight: 0.7,
    minRoomsVisited: 6,
    zoneTags: ['depths', 'west'],
    biomeIds: ['sable-depths', 'ember-waste'],
    portraitId: 'sage-2',
    pages: [
      'Belisar rises from the western dark so quietly that for a moment it seems the room itself has chosen to stand up and address you.',
      '"No prayer. No bargain. I have listened to both from the mouths of dying things, and neither improved the ending."',
      '"Fight me. If your nerve is true, let it ring. If it is false, let the stone hear that as well. These halls deserve honest music for once."',
    ],
    repeatPages: [
      'Belisar regards you with the reserved contempt of an executioner forced to reschedule on account of weather.',
      '"Good. I despise unfinished measures. A refused duel rots in the memory like a body left in shallow earth."',
    ],
    acceptLabel: 'Fight',
    rejectLabel: 'Decline',
    rewardScore: 10,
  },
  {
    id: 'cyrene-wanderer',
    name: 'Cyrene',
    kind: 'flavor',
    weight: 0.9,
    minRoomsVisited: 2,
    zoneTags: ['lower', 'east'],
    biomeIds: ['verdigris-basin', 'gloam-garden', 'moonlit-parish'],
    portraitId: 'sage-3',
    pages: [
      'Cyrene draws a circle in the dust and the dust hesitates, as if uncertain whether it still belongs more to gravity or to whatever old vow animates her hand.',
      '"Every chamber in this place teaches the same lesson in a different dialect: remain moving, remain doubtful, and never mistake survival for pardon."',
      '"Your gift is speed. Guard it carefully. Velocity becomes stupidity the moment it starts believing itself chosen."',
    ],
    repeatPages: [
      'Cyrene recognizes you with a look too measured to count as warmth and too gentle to be called indifference.',
      '"Still alive. That means you are either learning, or the grave has misplaced your name for another day. I advise you not to grow arrogant about either possibility."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Leave',
    rewardScore: 5,
  },
  {
    id: 'sterling-fisher',
    name: 'Sterling Fisher',
    kind: 'quest',
    weight: 1.0,
    minRoomsVisited: 3,
    oneShot: false,
    zoneTags: ['depths'],
    biomeIds: ['sunken-ocean', 'gloam-garden'],
    portraitId: 'ocean-fisher-neutral',
    pages: [
      'A weathered figure sits cross-legged beside a collapsible fishing pole, watching the water with the patient stillness of someone who has been told the ocean listens.',
      '"The deep water does not forgive speed. It eats fast things first. You want fish? You learn to wait."',
      '"I have a task for you. Five fish in the sunken ocean. Not for me — for the ones back home who have not tasted clean meat in too long."',
    ],
    repeatPages: [
      'Sterling adjusts his line without looking up. The water ripples with something that almost looks like patience.',
      '"Still hunting? Good. The water remembers who comes back. It respects that more than most things down there."',
    ],
    acceptLabel: 'Accept the hunt',
    rejectLabel: 'Not my kind of water',
    questId: 'fisherman',
  },
];

export function getRoomEncounterTags(roomId: string): ReadonlySet<EncounterZoneTag> {
  const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
  const tags = new Set<EncounterZoneTag>();
  tags.add(roomZ >= 0 ? 'surface' : 'depths');
  tags.add(roomY <= 0 ? 'upper' : 'lower');
  tags.add(roomX >= 0 ? 'east' : 'west');
  return tags;
}

export function chooseWandererEncounter(
  rng: () => number,
  context: WandererEncounterSelectionContext,
): WandererEncounter | null {
  const allEncounters = [
    ...WANDERER_ENCOUNTERS,
    ...JADE_PEAK_ENCOUNTERS,
    ...PROVENCE_ENCOUNTERS,
    ...EVERYDAY_ENCOUNTERS,
    ...PROCEDURAL_ENCOUNTERS,
    ...SEATTLE_ENCOUNTERS,
  ];
  const candidates = allEncounters
    .filter((encounter) => {
      if (context.roomsVisited < encounter.minRoomsVisited) {
        return false;
      }
      if (context.excludedIds.has(encounter.id)) {
        return false;
      }
      if (encounter.zoneTags && !encounter.zoneTags.some((tag) => context.zoneTags.has(tag))) {
        return false;
      }
      if (encounter.biomeIds && !encounter.biomeIds.includes(context.biomeId)) return false;
      return true;
    })
    .map((encounter) => {
      const history = context.history.get(encounter.id);
      const seen = history?.seen ?? 0;
      const rejected = history?.rejected ?? 0;
      const recentPenalty = context.recentIds?.includes(encounter.id) ? 0.04 : 1;
      const adjustedWeight = (encounter.weight * recentPenalty) / (1 + seen + rejected);
      return { encounter, adjustedWeight };
    });

  if (candidates.length === 0) {
    return null;
  }

  const totalWeight = candidates.reduce((sum, candidate) => sum + candidate.adjustedWeight, 0);
  let roll = rng() * totalWeight;
  for (const candidate of candidates) {
    roll -= candidate.adjustedWeight;
    if (roll <= 0) {
      return candidate.encounter;
    }
  }
  return candidates[candidates.length - 1]?.encounter ?? null;
}

export function getEncounterPages(
  encounter: WandererEncounter,
  history: EncounterHistoryEntry | undefined,
): string[] {
  const translation = i18n.getNpcEncounter(encounter.id);

  if ((history?.seen ?? 0) > 0) {
    const repeat = translation?.repeatPages ?? encounter.repeatPages;
    if (repeat?.length) return repeat;
  }
  return translation?.pages ?? encounter.pages;
}

export function getEncounterStatsNote(name: string): string {
  const stats = getWandererStats(name);
  return `STR ${stats.str} DEX ${stats.dex} CON ${stats.con} INT ${stats.int} WIS ${stats.wis} CHA ${stats.cha}`;
}

// Jade Peak Province encounters
export const JADE_PEAK_ENCOUNTERS: readonly WandererEncounter[] = [
  {
    id: 'shrine-maiden-miko',
    name: 'Shrine Maiden Miko',
    kind: 'flavor',
    weight: 1.2,
    minRoomsVisited: 2,
    zoneTags: ['upper', 'surface'],
    biomeIds: ['jade-peak-province'],
    portraitId: 'sage-1',
    pages: [
      'A young woman in white and crimson robes stands before a torii gate half-swallowed by bamboo, her expression as calm as the mountain mist curling around her ankles.',
      '"The kami watch over those who approach with respect. Will you leave an offering at the shrine?"',
      '"Even the smallest gift carries the weight of intention. Bring apples -- the shrine has grown hungry."',
    ],
    repeatPages: [
      'Miko bows gracefully. The paper lanterns flicker in a wind that does not touch her.',
    ],
    acceptLabel: 'Leave offering',
    rejectLabel: 'Bow and depart',
    rewardScore: 15,
  },
  {
    id: 'yokai-chef',
    name: 'The Ramen Master',
    kind: 'flavor',
    weight: 0.9,
    minRoomsVisited: 3,
    zoneTags: ['upper', 'east'],
    biomeIds: ['jade-peak-province'],
    portraitId: 'sage-2',
    pages: [
      'Behind a modest wooden stand, a chef with ink-dark hair stirs a steaming pot with fierce concentration. A faint smoke scent lingers -- or perhaps imagination.',
      '"Welcome, welcome! The best broth in all the provinces. Or the dimension. However many there are." *burps smoke*',
      '"Try the special. It does not eat you back. Usually."',
    ],
    repeatPages: [
      'The chef slides a steaming bowl across the counter without looking up, as if the broth has opinions about being served.',
      '"More broth? Or are you still building up the courage to ask how much it costs in souls?"',
    ],
    acceptLabel: 'Order ramen',
    rejectLabel: 'Just looking',
    rewardScore: 12,
  },
  {
    id: 'kappa-duel',
    name: 'Kappa of the Mountain Stream',
    kind: 'duel',
    weight: 0.7,
    minRoomsVisited: 4,
    zoneTags: ['upper', 'surface'],
    biomeIds: ['jade-peak-province'],
    portraitId: 'sage-3',
    pages: [
      'A small reptilian creature with a dish of water balanced perfectly on its head stands before a koi pond, arms crossed and scowl firmly in place.',
      '"Hmph. You want to pass? Fine. Duel me -- or bring me something I truly want. Cucumber. Not that I care. It is just... refreshing."',
    ],
    repeatPages: [
      'The kappa tips its water dish with a clawed finger, watching the ripple with thinly veiled disappointment.',
      '"You left, didn\'t you. Typical surface-dweller. No commitment to anything."',
    ],
    acceptLabel: 'Duel',
    rejectLabel: 'Bring cucumber',
    questId: 'kappas-challenge',
  },
  {
    id: 'tanuki-shenanigans',
    name: 'Tanuki the Trickster',
    kind: 'quest',
    weight: 0.6,
    minRoomsVisited: 3,
    zoneTags: ['upper', 'lower'],
    biomeIds: ['jade-peak-province'],
    portraitId: 'sage-1',
    pages: [
      'A plump raccoon dog wearing a tiny straw hat materializes from behind a bamboo stalk, grinning with the kind of confidence only a creature known for illusions possesses.',
      '"Oho! Fortune favors the curious! Help me with a little task, and the heavens shall reward you! Or I will. Whichever comes first."',
      '"The bamboo grove hides something precious. Find it. I shall take credit either way."',
    ],
    repeatPages: [
      'Tanuki tips its tiny hat and winks so hard both eyes seem to leave their sockets temporarily.',
      '"Have you found it yet? No? Well, keep looking. Your confusion is excellent comedy."',
    ],
    acceptLabel: 'Accept trickery',
    rejectLabel: 'Hesitate',
    questId: 'tanukis-shenanigans',
  },
  {
    id: 'ronin-wanderer',
    name: 'The Ronin',
    kind: 'duel',
    weight: 0.5,
    minRoomsVisited: 5,
    zoneTags: ['upper', 'east'],
    biomeIds: ['jade-peak-province'],
    portraitId: 'sage-2',
    pages: [
      'A wandering samurai stands motionless at a mountain pass, sword sheathed but presence sharp as a drawn blade.',
      '"I do not seek glory. I seek clarity. Prove your worth, and I shall share what I have learned."',
      '"Draw steel. Let the mountain decide who speaks first -- the victor or the wind."',
    ],
    repeatPages: [
      "The ronin's hand rests on his hilt. The bamboo bends around him as if apologizing to the mountain.",
      '"Still breathing. Still trying. How tedious. How admirable."',
    ],
    acceptLabel: 'Draw steel',
    rejectLabel: 'Pass quietly',
    rewardScore: 20,
  },
  {
    id: 'tengu-encounter',
    name: 'Tengu of the Mountain',
    kind: 'flavor',
    weight: 0.15,
    minRoomsVisited: 6,
    zoneTags: ['upper', 'surface'],
    biomeIds: ['jade-peak-province'],
    portraitId: 'sage-3',
    pages: [
      'A towering bird-like spirit perches on a cliff edge, wings folded, eyes piercing. The air grows still around it.',
      '"Mortals who bring offerings to the mountain are granted favors. Bring me a cherry blossom branch, and I shall let you soar."',
    ],
    repeatPages: [
      'The tengu tilts its head and studies you the way a storm studies a field -- with patient malice.',
      '"The mountain remembers. So do I. You will not be the last to stand here and falter."',
    ],
    acceptLabel: 'Offer branch',
    rejectLabel: 'Leave respectfully',
    rewardScore: 25,
  },
];

// Provence Valley encounters
export const PROVENCE_ENCOUNTERS: readonly WandererEncounter[] = [
  {
    id: 'lavender-farmer',
    name: 'The Lavender Keeper',
    kind: 'flavor',
    weight: 1.0,
    minRoomsVisited: 2,
    zoneTags: ['surface', 'upper'],
    biomeIds: ['provence-valley'],
    portraitId: 'sage-1',
    pages: [
      'A weathered figure in a sun-bleached linen shirt kneels among rows of purple blooms, humming a tune that sounds like a lullaby sung to bees.',
      '"The lavender remembers what the snake forgets. Every time you pass, the scent grows stronger -- or perhaps you are just learning to listen."',
      '"Bring me a gift of patience. A quiet apple, something that does not run or bite, and I will show you what the fields have to teach."',
    ],
    repeatPages: [
      'The farmer straightens slowly, brushing purple dust from their knees, and watches you with the calm of someone who has nothing to prove.',
      '"The fields do not rush. Neither should you. Though I suppose that is easier said when you are made of scales and hunger."',
    ],
    acceptLabel: 'Offer patience',
    rejectLabel: 'Listen quietly',
    rewardScore: 10,
  },
  {
    id: 'wine-merchant',
    name: 'The Vineyard Taster',
    kind: 'quest',
    weight: 0.7,
    minRoomsVisited: 3,
    zoneTags: ['surface', 'east'],
    biomeIds: ['provence-valley'],
    portraitId: 'sage-2',
    pages: [
      'A rotund figure with purple-stained lips and a velvet vest stands beside a cart of clay amphorae, swirling an invisible glass with theatrical gravity.',
      '"Ah! A connoisseur! Or at least someone with a neck long enough to reach the good vintages. Tell me -- have you ever tasted a grape that fought back?"',
      '"I need a sample from the deep vineyards. Below. Where the roots drink from old springs. Bring me a bottle of something that remembers the sun."',
    ],
    repeatPages: [
      'The merchant takes a theatrical sip from an empty glass and nods solemnly, as if the air itself had improved.',
      '"You return. Good. The amphorae are patient, but my curiosity is not. Have you found the deep vines yet?"',
    ],
    acceptLabel: 'Seek deep vines',
    rejectLabel: 'I prefer cider',
    rewardScore: 18,
  },
  {
    id: 'heron-spirit',
    name: 'The Heron of the Pond',
    kind: 'duel',
    weight: 0.5,
    minRoomsVisited: 4,
    zoneTags: ['surface', 'upper'],
    biomeIds: ['provence-valley'],
    portraitId: 'sage-3',
    pages: [
      'A tall grey heron stands motionless at the edge of a stone pond, its reflection perfectly still despite the lavender swaying around it.',
      '"You walk on two legs and call it progress. I stand on one and call it patience. Let us see which is truly superior."',
      '"Strike true, little serpent. The pond has swallowed many who mistook stillness for weakness."',
    ],
    repeatPages: [
      'The heron does not blink. It does not need to. It has been waiting longer than you have been alive.',
      '"You fight like a creature that has never known silence. How exhausting. How human."',
    ],
    acceptLabel: 'Accept the challenge',
    rejectLabel: 'Hesitate',
    rewardScore: 22,
  },
  {
    id: 'cheese-monger',
    name: 'The Aged Cheese Monger',
    kind: 'flavor',
    weight: 0.8,
    minRoomsVisited: 2,
    zoneTags: ['surface', 'lower'],
    biomeIds: ['provence-valley'],
    portraitId: 'sage-1',
    pages: [
      'A stout figure with a beard that could house a small family stands behind a wooden counter laden with wheels of cheese in various states of ripeness.',
      '"Ah, a snake! Finally, someone who appreciates the art of slow transformation. Your kind understands aging the way no other creature does."',
      '"This one has been aging since before your great-grandmother had opinions. Try a bite. It tastes like time and stubbornness."',
    ],
    repeatPages: [
      'The monger slices off a piece of cheese so old it makes a sound like a sigh when cut.',
      '"You look like a creature who appreciates complexity. This wheel has seen more seasons than your entire bloodline."',
    ],
    acceptLabel: 'Taste the aged wheel',
    rejectLabel: 'Pass respectfully',
    rewardScore: 8,
  },
  {
    id: 'provençal-poet',
    name: 'The Provençal Bard',
    kind: 'flavor',
    weight: 0.4,
    minRoomsVisited: 5,
    zoneTags: ['surface', 'west'],
    biomeIds: ['provence-valley'],
    portraitId: 'sage-2',
    pages: [
      'A lean figure in a faded blue shirt sits on a stone wall, strumming a small lute and composing verses to the lavender wind.',
      '"Snake, snake, coiled and bright, tell me, what does the sunlit valley do for you tonight?"',
      '"I am writing an epic. The Great Snake of Provence. It needs a verse about courage, or hunger, or both. Which will it be?"',
    ],
    repeatPages: [
      'The bard strums a melancholy chord and watches a butterfly land on the lute before it flies away.',
      '"Your story is already being written. The lavender records everything, you know. Even the things you forget."',
    ],
    acceptLabel: 'Share your tale',
    rejectLabel: 'I am not a muse',
    rewardScore: 14,
  },
];

// Small encounters are deliberately not all quests or rewards.
export const EVERYDAY_ENCOUNTERS: readonly WandererEncounter[] = [
  {
    id: 'road-survey',
    name: 'Colin Questionnaire',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Excuse me! On a scale of one to ten, how satisfied are you with being a snake?"',
      '"No, you don\'t have to explain. We\'re primarily interested in the number."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'wrong-maze',
    name: 'Dennis',
    kind: 'flavor',
    weight: 0.08,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: ['"Oh! Sorry. Wrong playthrough."'],
    acceptLabel: 'Goodbye',
    rejectLabel: 'Leave',
  },
  {
    id: 'lawnmower',
    name: 'Walter Mower',
    kind: 'flavor',
    weight: 0.08,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Have you seen the Wise Old Snake?"',
      '"He owes me a lawnmower. Allegedly. My wife thinks I lent it to somebody else."',
    ],
    acceptLabel: 'Wish him luck',
    rejectLabel: 'Leave',
  },
  {
    id: 'traveling-card-seller',
    name: 'Penny Pasteboard',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"I sell cards. Very portable. Especially useful if you haven\'t got pockets."',
      '"Here, have one. If you like it, find yourself a dealer in town."',
    ],
    acceptLabel: 'Take card',
    rejectLabel: 'No thanks',
    rewardCardId: 'random',
  },
  {
    id: 'apple-researcher',
    name: 'Dr. Pip',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Excuse me. Do you actually LIKE apples?"',
      '"Sorry, I\'m conducting research. Nobody ever asks the snakes."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'lost-tourist',
    name: 'Martin Wrongturn',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Is this the way to Provence?"',
      '"My husband said we should\'ve turned left about seventeen dimensions ago."',
    ],
    acceptLabel: 'Wish him luck',
    rejectLabel: 'Leave',
  },
  {
    id: 'roadside-pilgrim',
    name: 'Nora Bell',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Oh! A talking serpent. My mother always said I\'d meet one."',
      '"She also said I\'d marry a dentist. No luck there so far."',
    ],
    acceptLabel: 'Say hello',
    rejectLabel: 'Leave',
  },
  {
    id: 'royal-servant',
    name: 'Edith Buttons',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Oh! A serpent!"',
      '"Sorry. Haven\'t had to bow in years. Knees still remember, apparently."',
    ],
    acceptLabel: 'Talk',
    rejectLabel: 'Leave',
  },
  {
    id: 'ordinary-accountant',
    name: 'Clive Ledger',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: ['"Nothing strange about me, mate."', '"Just enjoying the maze."'],
    acceptLabel: 'Fair enough',
    rejectLabel: 'Leave',
  },
  {
    id: 'goblin-investor',
    name: 'Grubble Interest',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Have you heard about SnakeCoin?"',
      '"Completely decentralized. Nobody knows where the money goes."',
    ],
    acceptLabel: 'No, thank you',
    rejectLabel: 'Leave',
  },
  {
    id: 'retired-soldier',
    name: 'Frank Boots',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"Used to march through places like this with a dozen others."',
      '"These days I just like the walk. Much quieter."',
    ],
    acceptLabel: 'Wish him well',
    rejectLabel: 'Leave',
  },
  {
    id: 'hungry-traveler',
    name: 'Doris Crumb',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: [
      '"I\'ve been walking all morning. Is there a village nearby?"',
      '"No worries. I\'ll find one eventually."',
    ],
    acceptLabel: 'Wish her luck',
    rejectLabel: 'Leave',
  },
  {
    id: 'free-sample',
    name: 'Marnie Sample',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 3,
    oneShot: true,
    departure: 'leave',
    pages: ['"Hello! I\'m supposed to be handing out samples. Ran out about three rooms back."'],
    acceptLabel: 'Wish her luck',
    rejectLabel: 'No thanks',
  },
];

/** The scenario ID controls repetition; each occurrence gets its own Actor ID. */
export const PROCEDURAL_ENCOUNTERS: readonly WandererEncounter[] = [
  {
    id: 'procedural-injured-hunter',
    name: 'Injured hunter',
    kind: 'flavor',
    weight: 0.8,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: {
      archetype: 'resident',
      role: 'hunter',
      personality: ['practical', 'kind'],
      wounded: true,
    },
    pages: [
      '"Bloody bear. Thought it was asleep."',
      '"You haven\'t got a healing potion, have you? I could use one."',
    ],
    acceptLabel: 'Give healing potion',
    rejectLabel: 'Leave',
    requestedItemId: 'healing-potion',
  },
  {
    id: 'procedural-roadside-apothecary',
    name: 'Traveling apothecary',
    kind: 'flavor',
    weight: 0.8,
    minRoomsVisited: 4,
    departure: 'leave',
    procedural: {
      archetype: 'merchant',
      role: 'potionMaker',
      personality: ['practical', 'greedy'],
    },
    pages: [
      '"Hello! Fancy a healing potion? Fifteen score. It\'s properly labeled and everything."',
      '"Drink it when you\'re hurt. Not before. People keep doing that."',
    ],
    acceptLabel: 'Buy potion (15 score)',
    rejectLabel: 'No thanks',
    priceScore: 15,
    rewardItemId: 'healing-potion',
  },
  {
    id: 'procedural-spell-introduction',
    name: 'Traveling wizard',
    kind: 'flavor',
    weight: 0.7,
    minRoomsVisited: 4,
    oneShot: true,
    departure: 'leave',
    procedural: { archetype: 'mystic', role: 'wizard', personality: ['sharp', 'practical'] },
    pages: [
      '"Ever wanted to set something on fire without getting close to it?"',
      '"Here. Take this firebolt tome. Mind your mana, though. Learned that one the hard way."',
    ],
    acceptLabel: 'Take firebolt tome',
    rejectLabel: 'No thanks',
    rewardItemId: 'spell-tome-firebolt',
  },
  {
    id: 'procedural-card-traveler',
    name: 'Traveling card dealer',
    kind: 'flavor',
    weight: 0.6,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'merchant', role: 'cardDealer', personality: ['deadpan', 'greedy'] },
    pages: [
      '"I sell cards. Ten score for a random one. No peeking."',
      '"You might get something excellent. You might get something deeply upsetting. That\'s cards."',
    ],
    acceptLabel: 'Buy card (10 score)',
    rejectLabel: 'Pass',
    priceScore: 10,
    rewardCardId: 'random',
  },
  {
    id: 'procedural-retired-guard',
    name: 'Retired guard',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 4,
    departure: 'leave',
    procedural: { archetype: 'guard', role: 'resident', personality: ['lawful', 'cynical'] },
    pages: [
      '"No collar. Good. Haven\'t got the patience for royal business anymore."',
      '"Off for a walk. Nobody can tell me where to stand these days."',
    ],
    acceptLabel: 'Wish them well',
    rejectLabel: 'Leave',
  },
  {
    id: 'procedural-passing-fisher',
    name: 'Traveling fisher',
    kind: 'flavor',
    weight: 0.65,
    minRoomsVisited: 4,
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'fisher', personality: ['deadpan', 'practical'] },
    pages: [
      '"Know anywhere good to fish around here?"',
      '"Had three fish yesterday. Two of them got away and one turned out to be a shoe."',
    ],
    acceptLabel: 'Wish them luck',
    rejectLabel: 'Leave',
  },
  {
    id: 'procedural-road-companion',
    name: 'Traveling adventurer',
    kind: 'flavor',
    weight: 0.6,
    minRoomsVisited: 6,
    zoneTags: ['surface'],
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'resident', personality: ['brave', 'kind'] },
    pages: [
      '"Mind if I walk with you for a little while? Roads are quieter with company."',
      '"Until the next settlement, anyway. I have places to be."',
    ],
    acceptLabel: 'Travel together',
    rejectLabel: 'Travel alone',
  },
  {
    id: 'procedural-roadside-brewer',
    name: 'Traveling brewer',
    kind: 'flavor',
    weight: 0.45,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: {
      archetype: 'merchant',
      role: 'potionMaker',
      personality: ['deadpan', 'practical'],
    },
    pages: [
      '"I used to sell miracle cures. Turns out people just wanted the healing part."',
      '"Ten years of alchemy and all I do is put labels on bottles."',
    ],
    acceptLabel: 'Hear them out',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-retired-bandit',
    name: 'Retired bandit',
    kind: 'flavor',
    weight: 0.5,
    minRoomsVisited: 6,
    departure: 'leave',
    procedural: { archetype: 'thief', role: 'resident', personality: ['cynical', 'practical'] },
    pages: [
      '"Used to rob travelers. Had a very persuasive knife."',
      '"Now I have a very persuasive bad knee. Funny how that works."',
    ],
    acceptLabel: 'Wish them well',
    rejectLabel: 'Leave',
  },
  {
    id: 'procedural-lost-pilgrim',
    name: 'Traveling pilgrim',
    kind: 'flavor',
    weight: 0.5,
    minRoomsVisited: 4,
    zoneTags: ['surface'],
    departure: 'leave',
    procedural: { archetype: 'mystic', role: 'resident', personality: ['sentimental', 'kind'] },
    pages: [
      '"I promised the heavens I would walk until I found an answer."',
      '"So far the answer appears to be blisters."',
    ],
    acceptLabel: 'Wish them luck',
    rejectLabel: 'Leave',
  },
  {
    id: 'procedural-traveling-companion',
    name: 'Traveling companion',
    kind: 'flavor',
    weight: 0.42,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'resident', personality: ['kind', 'brave'] },
    pages: [
      '"Mind if I walk with you for a bit? It\'s a long way on your own."',
      '"No grand expedition. Just until the next town, or a few rooms."',
    ],
    acceptLabel: 'Walk together',
    rejectLabel: 'Travel alone',
  },
  {
    id: 'procedural-amateur-wizard',
    name: 'Amateur wizard',
    kind: 'flavor',
    weight: 0.48,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'mystic', role: 'wizard', personality: ['nosy', 'idealistic'] },
    pages: [
      '"I\'m studying magic. My teacher says I have a natural gift for generating smoke."',
      '"The fire is apparently supposed to go AWAY from you."',
    ],
    acceptLabel: 'Wish them luck',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-roadside-gambler',
    name: 'Traveling gambler',
    kind: 'flavor',
    weight: 0.48,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'merchant', role: 'cardDealer', personality: ['greedy', 'sharp'] },
    pages: [
      '"Fancy a game? I\'ve had an excellent morning, and my luck is statistically certain to continue."',
    ],
    acceptLabel: 'Play cards',
    rejectLabel: 'Keep moving',
    startsCardGame: true,
  },
  {
    id: 'procedural-former-bandit',
    name: 'Former bandit',
    kind: 'flavor',
    weight: 0.55,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'thief', role: 'resident', personality: ['cynical', 'sentimental'] },
    pages: [
      '"Used to rob travelers. Gave it up. Too much walking, too little robbing."',
      '"Turns out walking is rather nice when you\'re not carrying a stolen wardrobe."',
    ],
    acceptLabel: 'Talk',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-royal-theorist',
    name: 'Conspiracy theorist',
    kind: 'flavor',
    weight: 0.4,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'resident', personality: ['paranoid', 'nosy'] },
    pages: [
      '"Ever seen the King and the Wise Old Snake in the same room?"',
      '"No? Exactly. Now, I haven\'t either, but that\'s not the point."',
    ],
    acceptLabel: 'Nod politely',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-pilgrim-doubt',
    name: 'Wandering pilgrim',
    kind: 'flavor',
    weight: 0.5,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: {
      archetype: 'resident',
      role: 'resident',
      personality: ['religious', 'melancholy'],
    },
    pages: [
      '"I keep hearing stories of angels bringing people back. Wonder what they do with somebody who\'s already quite happy being dead."',
      '"Anyway, I\'m looking for a shrine. Good luck out there."',
    ],
    acceptLabel: 'Wish them well',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-roads-scholar',
    name: 'Road scholar',
    kind: 'flavor',
    weight: 0.5,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'mapper', personality: ['practical', 'nosy'] },
    pages: [
      '"I\'m mapping the roads. Every time I think I\'ve finished, somebody opens a new route."',
      '"Your kind must have a tremendous sense of direction. Or a very unfortunate memory."',
    ],
    acceptLabel: 'Chat',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-tome-reseller',
    name: 'Book reseller',
    kind: 'flavor',
    weight: 0.4,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'mystic', role: 'wizard', personality: ['practical', 'greedy'] },
    pages: [
      '"Firebolt tome, twenty-five score. Secondhand, but I checked the important pages."',
      '"The scorch marks were there when I bought it."',
    ],
    acceptLabel: 'Buy tome (25 score)',
    rejectLabel: 'Keep moving',
    priceScore: 25,
    rewardItemId: 'spell-tome-firebolt',
  },
  {
    id: 'procedural-secondhand-potioneer',
    name: 'Potion reseller',
    kind: 'flavor',
    weight: 0.45,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'merchant', role: 'potionMaker', personality: ['deadpan', 'greedy'] },
    pages: [
      "\"Healing potion, twelve score. I don't make them myself, if that's what you're asking.\"",
      '"No, I don\'t take the empty bottles back."',
    ],
    acceptLabel: 'Buy potion (12 score)',
    rejectLabel: 'Keep moving',
    priceScore: 12,
    rewardItemId: 'healing-potion',
  },
  {
    id: 'procedural-traveling-musician',
    name: 'Traveling musician',
    kind: 'flavor',
    weight: 0.55,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'resident', personality: ['poetic', 'lonely'] },
    pages: [
      "\"I'm writing a song about these roads. So far the chorus is just 'left, left, no, the other left.'\"",
      '"You look like somebody who\'s had a verse or two written about them."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-insurance-salesman',
    name: 'Insurance salesman',
    kind: 'flavor',
    weight: 0.28,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: {
      archetype: 'merchant',
      role: 'resident',
      personality: ['bureaucratic', 'greedy'],
    },
    pages: [
      '"Have you considered snake insurance? We cover sudden loss of tail, except in all the circumstances in which tails are usually lost."',
      '"Oh, absolutely. It\'s very popular in theory."',
    ],
    acceptLabel: 'Decline politely',
    rejectLabel: 'Keep moving',
  },
  {
    id: 'procedural-weary-traveler',
    name: 'Weary traveler',
    kind: 'flavor',
    weight: 0.58,
    minRoomsVisited: 5,
    departure: 'leave',
    procedural: { archetype: 'resident', role: 'resident', personality: ['deadpan', 'practical'] },
    pages: [
      '"Morning. Or evening. I\'ve lost track."',
      '"Nice day to go absolutely nowhere in particular."',
    ],
    acceptLabel: 'Say hello',
    rejectLabel: 'Keep moving',
  },
];

// Emerald Sound encounters
export const SEATTLE_ENCOUNTERS: readonly WandererEncounter[] = [
  {
    id: 'third-wave-barista',
    name: 'The Third-Wave Barista',
    kind: 'flavor',
    weight: 1.1,
    minRoomsVisited: 2,
    zoneTags: ['surface', 'east'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-1',
    pages: [
      'A figure in an apron heavier than their pride stands behind a cart of copper kettles, reading your approach the way they read a bean bag -- with concern.',
      '"You want the usual? That is a crime in this city. We do a proper cold brew here. Nineteen hours. On ice. In the rain. It is the only thing that keeps the drizzle honest."',
      '"Drink it slow. The city moves in a hurry so you do not have to. The rain has already decided how fast today goes."',
    ],
    repeatPages: [
      'The barista taps the kettle with two fingers and listens, nodding at a frequency you cannot hear.',
      '"Still here. The brew keeps improving out of spite. You should too."',
    ],
    acceptLabel: 'Take the brew',
    rejectLabel: 'Stay dry, stay gone',
    rewardScore: 12,
  },
  {
    id: 'flying-fishmonger',
    name: 'The Fishmonger',
    kind: 'duel',
    weight: 0.8,
    minRoomsVisited: 3,
    zoneTags: ['surface', 'east'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-2',
    pages: [
      'A broad-shouldered vendor stands at a wet counter, wind at his back, and lofts a silver fish in a perfect arc over your head. It lands, impossibly, in a crate.',
      '"Catch one, snake. No net, no hook. The fish out of the sound, the fish out of the air. You have four seconds and one set of eyes. Make them count."',
    ],
    repeatPages: [
      'The fishmonger grins with the wet confidence of someone who has never once missed.',
      '"Slow today. The rain makes everything slow. Come back when the sun remembers what it is for."',
    ],
    acceptLabel: 'Play catch',
    rejectLabel: 'Keep walking',
    rewardScore: 18,
  },
  {
    id: 'grunge-musician',
    name: 'The Grunge Musician',
    kind: 'flavor',
    weight: 0.9,
    minRoomsVisited: 3,
    zoneTags: ['surface', 'lower'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-3',
    pages: [
      'A slouch in a flannel shirt leans against a brick wall with a battered amplifier, looking like they have been waiting for the rain to apologize for something.',
      '"We had a band. Three chords. The name was a smell, not a word -- people still get it wrong at funerals. I left the band before it left me. The rain and I understood each other better."',
      '"Play loud, play quiet, play wrong. The city will still be drizzling. That is the point."',
    ],
    repeatPages: [
      'The musician strums three chords, stops, and stares at the puddle as if it owes them rent.',
      '"Same song. New rain. You would be surprised how much changes."',
    ],
    acceptLabel: 'Nod respectfully',
    rejectLabel: 'Do not look',
    rewardScore: 15,
  },
  {
    id: 'salmon-watcher',
    name: 'The Salmon Watcher',
    kind: 'flavor',
    weight: 0.9,
    minRoomsVisited: 3,
    zoneTags: ['surface', 'lower'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-1',
    pages: [
      'An older figure stands at the fish ladder with binoculars and the patience of a lighthouse, watching the silver line climb.',
      '"You ever see a million people watch a fish? We did. Every spring, all of them, standing in the drizzle, and the fish do not care. That is the most honest relationship I know."',
      '"Watch one climb. Then you will understand half of this city. The other half is the coffee."',
    ],
    repeatPages: [
      'The watcher taps the binoculars gently and lowers them, satisfied.',
      '"They are still going up. They always are. That is why we come back."',
    ],
    acceptLabel: 'Watch together',
    rejectLabel: 'Pass along',
    rewardScore: 12,
  },
  {
    id: 'orca-pod',
    name: 'The Pod',
    kind: 'flavor',
    weight: 0.25,
    minRoomsVisited: 6,
    zoneTags: ['surface', 'upper', 'east'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-3',
    pages: [
      'A shape black as a held breath moves past the seawall, vast and unhurried, and the rain seems to organize itself around the wake.',
      '"Do not wave. Do not cheer. They have seen your kind before and kept notes. Stand still, and you will be allowed to witness."',
      '"One of them surfaces. It looks at you the way a lighthouse looks at a ship. You are smaller than you think, and the water remembers everything."',
    ],
    repeatPages: [
      'The wake is still rippling. Gulls circle in a tight, nervous argument.',
      '"They went the long way. They always do. The sound is bigger than it looks, and so are they."',
    ],
    acceptLabel: 'Stand still',
    rejectLabel: 'Give the water room',
    rewardScore: 25,
  },
  {
    id: 'rain-poet',
    name: 'The Rain Poet',
    kind: 'flavor',
    weight: 0.7,
    minRoomsVisited: 4,
    zoneTags: ['surface', 'east'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-2',
    pages: [
      'A figure under a yellow umbrella sits on a bench that is somehow dry, writing in a small notebook with the seriousness of a tide table.',
      '"People say it always rains here. Incorrect. It drizzles. Rain is an event; drizzle is a resident. The city never dries, it just changes volume."',
      '"I write one line for every inch of gray sky. You are standing on my last stanza. Mind the puddles -- they are load-bearing."',
    ],
    repeatPages: [
      'The poet lifts the notebook without looking up, showing a page of careful small sentences.',
      '"You again. The rain has opinions about regulars. So do I."',
    ],
    acceptLabel: 'Leave a line',
    rejectLabel: 'Step around the stanza',
    rewardScore: 10,
  },
  {
    id: 'monorail-commuter',
    name: 'The Monorail Commuter',
    kind: 'flavor',
    weight: 0.5,
    minRoomsVisited: 4,
    zoneTags: ['surface', 'lower'],
    biomeIds: ['emerald-sound'],
    portraitId: 'sage-1',
    pages: [
      'A commuter with a paper coffee and a ticket from a world fair that ended sixty years ago watches the retro-cool monorail glide in from nowhere.',
      '"Rode it the day it opened. Rode it last Tuesday. Same car, same window, same rain. The future arrives on schedule here; the coffee is what is early."',
    ],
    repeatPages: [
      'The commuter sips, checks the window, sips again, as if the skyline might miss its stop.',
      '"You will get to your stop. Everything in this city does, eventually. Even the rain, eventually."',
    ],
    acceptLabel: 'Ride along',
    rejectLabel: 'Watch it go',
    rewardScore: 10,
  },
];
