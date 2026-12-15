import { npcGivenName } from '../npcs/npcNames.js';
import type { Actor, ActorHostilityState, ActorPersonalityTag, ActorRole } from './actorTypes.js';
import type { BiomeId } from '../world/biomes.js';
import type { VillageArchetype } from '../world/village.js';
import { i18n } from '../i18n/i18nManager.js';
import { LIVING_WORLD_VOICE } from './voice/voicePacks/livingWorldVoice.js';
import {
  hasVoiceMemory,
  selectDiverseVoice,
  selectVoiceCandidate,
  voiceTextKey,
} from './voice/voiceSelection.js';
import { applyActorVoiceStyle } from './voice/actorVoiceStyle.js';
import type { ActorCivicContextTag, ActorCivicConversationContext } from './voice/voiceTypes.js';

interface ActorVoiceLineResult {
  id: string;
  text: string;
  priority: number;
  tags?: string[];
  portraitId?: string;
}

export interface ActorVoiceContext {
  actor: Actor;
  biomeId: BiomeId;
  dangerLevel: number;
  playerHealth: number;
  playerMaxHealth: number;
  snakeLength: number;
  flags: Record<string, unknown>;
  recentEvents: string[];
  civic?: ActorCivicConversationContext;
  villageArchetype?: VillageArchetype;
  inTown?: boolean;
  roomsVisited?: number;
  random?(): number;
}

interface ActorVoiceLine extends ActorVoiceLineResult {
  actorRoles?: ActorRole[];
  species?: readonly Actor['species'][];
  biomeIds?: readonly BiomeId[];
  memorySources?: readonly Actor['memory'][number]['source'][];
  worldEventTypes?: readonly string[];
  activityKinds?: readonly NonNullable<Actor['activity']>['kind'][];
  villageArchetypes?: VillageArchetype[];
  personalityTags?: ActorPersonalityTag[];
  hostility?: ActorHostilityState[];
  memoryTags?: string[];
  excludedMemoryTags?: string[];
  minimumFocus?: number;
  requiresSoul?: 'wound' | 'secret' | 'insecurity';
  requiresKingLore?: boolean;
  civicTags?: ActorCivicContextTag[];
}

const ACTOR_VOICE_LINES: readonly ActorVoiceLine[] = [
  {
    id: 'actor-village-theft-witness',
    text: 'Those crops were not yours to take. We worked for them.',
    priority: 89,
    memoryTags: ['village-crop-theft'],
    memorySources: ['witnessed', 'personal'],
    tags: ['memory', 'farm'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-village-theft-witness-alt',
    text: 'I saw what happened in the fields. I hope you needed it more than we did.',
    priority: 89,
    memoryTags: ['village-crop-theft'],
    memorySources: ['witnessed', 'personal'],
    tags: ['memory', 'farm'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-civic-mayor-introduction',
    text: 'Welcome to town hall. I am {{name}}, Mayor of {{town}}, and paperwork has already survived worse than a talking snake.',
    priority: 160,
    actorRoles: ['civicOfficial'],
    civicTags: ['actor-mayor'],
    tags: ['civic', 'mayor', 'introduction'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-civic-mayor-campaign-bureaucratic',
    text: 'Your campaign is noted. My office will continue operating despite the theatrical reptiles.',
    priority: 176,
    actorRoles: ['civicOfficial'],
    personalityTags: ['bureaucratic', 'lawful'],
    civicTags: ['running-against-actor'],
    tags: ['civic', 'mayor', 'campaign'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-civic-mayor-campaign-petty',
    text: 'A campaign button does not make you civic-minded. It makes you shiny.',
    priority: 174,
    actorRoles: ['civicOfficial'],
    personalityTags: ['petty', 'cynical', 'statusHungry'],
    civicTags: ['running-against-actor'],
    tags: ['civic', 'mayor', 'campaign'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-civic-mayor-campaign-friendly',
    text: 'Campaign hard, snake. If you win clean, I will call that civic health instead of personal inconvenience.',
    priority: 172,
    actorRoles: ['civicOfficial'],
    personalityTags: ['kind', 'idealistic', 'practical'],
    civicTags: ['running-against-actor'],
    tags: ['civic', 'mayor', 'campaign'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-civic-former-mayor',
    text: 'Former Mayor. Current citizen. Trying to enjoy the downgrade with dignity.',
    priority: 180,
    actorRoles: ['civicOfficial'],
    civicTags: ['former-mayor'],
    tags: ['civic', 'mayor', 'former'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-civic-mayor-won',
    text: 'The election is settled. {{town}} kept its Mayor and I kept the better desk.',
    priority: 178,
    actorRoles: ['civicOfficial'],
    civicTags: ['player-lost-to-actor'],
    tags: ['civic', 'mayor', 'winner'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-civic-resident-campaign-button',
    text: 'Those buttons are everywhere. Small metal circles, big municipal feelings.',
    priority: 150,
    civicTags: ['active-election'],
    memoryTags: ['button'],
    tags: ['civic', 'campaign', 'button'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-civic-resident-campaign',
    text: 'This town has an election now. Even gossip is wearing a tie.',
    priority: 146,
    civicTags: ['active-election'],
    tags: ['civic', 'campaign'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-civic-resident-player-mayor-kind',
    text: 'Morning, Mayor. I mean that kindly, even if it still sounds impossible.',
    priority: 152,
    personalityTags: ['kind', 'softhearted', 'idealistic'],
    civicTags: ['player-mayor'],
    tags: ['civic', 'mayor'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-civic-resident-player-mayor-petty',
    text: 'Did not vote for you, but congratulations. See? Democracy made me polite.',
    priority: 151,
    personalityTags: ['petty', 'cynical', 'deadpan'],
    civicTags: ['player-mayor'],
    tags: ['civic', 'mayor'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-civic-resident-player-mayor',
    text: 'Morning, Mayor.',
    priority: 148,
    civicTags: ['player-mayor'],
    tags: ['civic', 'mayor'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-hostile-warning',
    text: 'Back up. I am done making this a conversation.',
    priority: 120,
    hostility: ['hostile'],
    tags: ['combat', 'hostile'],
  },
  {
    id: 'actor-reaction-surrendering',
    text: 'Please. Enough.',
    priority: 120,
    hostility: ['surrendering'],
    tags: ['combat', 'reaction'],
  },
  {
    id: 'actor-reaction-fleeing',
    text: 'Stay away from me!',
    priority: 120,
    hostility: ['fleeing', 'afraid'],
    tags: ['combat', 'reaction'],
  },
  {
    id: 'actor-remembers-hunt-shopkeeper',
    text: 'I heard about the hunting. Bad day for rabbits, useful day for soup.',
    priority: 96,
    actorRoles: ['shopkeeper', 'bartender'],
    memoryTags: ['hunting'],
    tags: ['memory', 'shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-remembers-hunt-guard',
    text: 'People are saying you solved a wildlife matter with your face. Efficient, if unsettling.',
    priority: 94,
    actorRoles: ['guard', 'gateGuard'],
    memoryTags: ['hunting'],
    tags: ['memory', 'law'],
    portraitId: 'guard-neutral',
  },
  {
    id: 'actor-remembers-hunt-resident',
    text: 'The woods are quieter after you pass through. That is not entirely praise.',
    priority: 88,
    memoryTags: ['hunting'],
    tags: ['memory', 'town'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-low-health-kind',
    text: 'You look like you are being held together by rumor. Please buy medicine.',
    priority: 92,
    actorRoles: ['shopkeeper', 'bartender', 'resident', 'romanceCandidate'],
    personalityTags: ['kind', 'softhearted', 'romantic'],
    tags: ['health', 'concern'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-low-health-greedy',
    text: 'Your emergency has excellent margins.',
    priority: 91,
    actorRoles: ['shopkeeper', 'goblinMerchant'],
    personalityTags: ['greedy', 'goblin'],
    tags: ['health', 'shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-goblin-ledger',
    text: 'The Ledger Below does not judge. It itemizes.',
    priority: 66,
    actorRoles: ['goblinMerchant', 'goblinClerk', 'goblinPriest'],
    personalityTags: ['goblin'],
    tags: ['goblin', 'lore'],
    portraitId: 'goblin-clerk-suspicious',
  },
  {
    id: 'actor-soul-wound',
    text: 'Do not ask where I learned to stand near exits. Ask why I still stay.',
    priority: 104,
    minimumFocus: 10,
    requiresSoul: 'wound',
    tags: ['soul', 'wound'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-secret-royal',
    text: 'The King is not a {{kingNot}} here. He is {{kingIs}} with a {{kingWith}}.',
    priority: 82,
    requiresKingLore: true,
    tags: ['king', 'lore'],
    portraitId: 'guard-neutral',
  },
  {
    id: 'actor-rumor-memory',
    text: 'Rumors get fat when people feed them. This one has been eating well.',
    priority: 78,
    memoryTags: ['rumor'],
    tags: ['rumor', 'memory'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-heard-nearby',
    text: 'I did not see it. I heard enough to know everyone will claim they saw it by supper.',
    priority: 76,
    memoryTags: ['heard'],
    memorySources: ['heard'],
    tags: ['heard', 'memory'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-witness-crime-guard',
    text: 'There is a difference between confusion and evidence. I am paid to pretend there is not.',
    priority: 98,
    actorRoles: ['guard', 'gateGuard'],
    memoryTags: ['crime'],
    tags: ['crime', 'law', 'memory'],
    portraitId: 'guard-neutral',
  },
  {
    id: 'actor-raid-gratitude-eaten',
    text: 'You saved us. Thank you. I think I need a minute to process how you did it.',
    priority: 125,
    memoryTags: ['raid-player-ate-attackers'],
    tags: ['memory', 'raid'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-raid-gratitude-eaten-alt',
    text: 'The bandits are gone, and we owe you. Please tell me you are full.',
    priority: 124,
    memoryTags: ['raid-player-ate-attackers'],
    tags: ['memory', 'raid'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-raid-gratitude-defended',
    text: 'You stood with us when those bandits came. We will not forget it.',
    priority: 125,
    memoryTags: ['raid-player-defended'],
    tags: ['memory', 'raid'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-remembers-defensive-eating',
    text: 'You stopped that attacker. Thank you.',
    priority: 112,
    memoryTags: ['defensive-violence', 'eaten'],
    memorySources: ['witnessed'],
    tags: ['memory', 'raid'],
  },
  {
    id: 'actor-remembers-humanoid-eaten',
    text: 'People are not food. The fact that I had to say that has changed the room.',
    priority: 110,
    memoryTags: ['eaten'],
    excludedMemoryTags: ['defensive-violence', 'raid', 'hostile-kill'],
    tags: ['memory', 'fear'],
    portraitId: 'villager-old-neutral',
  },
  {
    id: 'actor-guard-king',
    text: 'Roads, gates, taxes, guns. Civilization is just fear with receipts.',
    priority: 48,
    actorRoles: ['guard', 'gateGuard'],
    tags: ['guard', 'king'],
    portraitId: 'guard-neutral',
  },
  {
    id: 'actor-shop-greeting-1',
    text: 'Take a look. Might have something you need.',
    priority: 10,
    actorRoles: ['shopkeeper', 'bartender'],
    tags: ['shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-shop-greeting-2',
    text: 'Welcome! Looking for anything particular?',
    priority: 10,
    actorRoles: ['shopkeeper', 'bartender'],
    tags: ['shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-shop-greeting-3',
    text: 'Come on in. Plenty to browse.',
    priority: 10,
    actorRoles: ['shopkeeper', 'bartender'],
    tags: ['shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-shop-greeting-4',
    text: 'What can I get for you today?',
    priority: 10,
    actorRoles: ['shopkeeper', 'bartender'],
    tags: ['shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-shopkeeper-default',
    text: 'Local danger, local prices. That is what makes it culture.',
    priority: 10,
    actorRoles: ['shopkeeper', 'bartender'],
    tags: ['shop'],
    portraitId: 'shopkeeper-neutral',
  },
  {
    id: 'actor-resident-greeting-1',
    text: 'Hey, traveler. How are things?',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-resident-greeting-2',
    text: 'Hello there. What brings you this way?',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-resident-greeting-3',
    text: 'Oh, hello! Did not see you coming.',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-resident-greeting-4',
    text: 'Good to meet you, snake.',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-resident-greeting-5',
    text: 'Fancy seeing you here.',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-resident-greeting-6',
    text: 'Well, what is on your mind?',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  {
    id: 'actor-resident-default',
    text: 'Roads are safer after someone else tests them.',
    priority: 1,
    tags: ['generic'],
    portraitId: 'villager-neutral',
  },
  ...LIVING_WORLD_VOICE.filter((entry) => entry.tags.includes('opening')).map(
    (entry): ActorVoiceLine => ({
      id: entry.id,
      text: entry.text,
      priority:
        entry.worldEventTypes || entry.memoryTags
          ? entry.priority
          : entry.tags.includes('contextual')
            ? 48
            : entry.tags.includes('guard')
              ? 48
              : entry.roles || entry.villageArchetypes || entry.activityKinds
                ? 10
                : 1,
      tags: entry.tags,
      actorRoles: entry.roles,
      species: entry.species,
      biomeIds: entry.biomeIds,
      activityKinds: entry.activityKinds,
      memoryTags: entry.memoryTags,
      memorySources: entry.memorySources,
      worldEventTypes: entry.worldEventTypes,
      personalityTags: entry.personalityTags,
      villageArchetypes: entry.villageArchetypes,
      portraitId: entry.tags.includes('guard')
        ? 'guard-neutral'
        : entry.tags.includes('shop')
          ? 'shopkeeper-neutral'
          : 'villager-neutral',
    }),
  ),
];

const ACTOR_VOICE_BY_ID = new Map(ACTOR_VOICE_LINES.map((line) => [line.id, line]));

function actorVoiceGroup(line: ActorVoiceLine): string {
  if (line.tags?.includes('memory')) return 'memory';
  if (line.activityKinds) return 'activity';
  if (line.tags?.includes('folklore') || line.tags?.includes('king')) return 'lore';
  if (line.tags?.includes('civic')) return 'civic';
  if (line.villageArchetypes || line.biomeIds) return 'location';
  if (line.actorRoles) return 'identity';
  return line.personalityTags ? 'personality' : 'everyday';
}

export function selectActorVoiceLine(context: ActorVoiceContext): ActorVoiceLineResult {
  const valid = ACTOR_VOICE_LINES.filter((line) => isActorLineValid(line, context));
  const fallback =
    ACTOR_VOICE_LINES.find((line) => line.id === 'actor-resident-default') ?? ACTOR_VOICE_LINES[0];
  if (valid.length === 0) {
    return fallback;
  }
  const lastId = context.flags[`actor.voice.last.${context.actor.id}`];
  const random = context.random ?? Math.random;
  const history = (key: string): string[] => {
    const ids = context.flags[key];
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  };
  const actorHistory = history(`actor.voice.recent.${context.actor.id}`);
  const recent = [...actorHistory, ...(typeof lastId === 'string' ? [lastId] : [])];
  const global = [
    ...history('actor.voice.globalRecent'),
    ...history('actor.conversation.globalRecent'),
  ];
  const textKeys = (ids: readonly string[]): string[] =>
    ids.flatMap((id) => {
      const line = ACTOR_VOICE_BY_ID.get(id);
      return line ? [voiceTextKey(line.text)] : [];
    });
  const sharedText = [...history('actor.voice.sharedRecentText'), ...textKeys(global)];
  const key = (line: ActorVoiceLine) =>
    voiceTextKey(i18n.getActorVoice(line.id, 'line') ?? line.text);
  const score = (line: ActorVoiceLine) => line.priority + moodPriorityBonus(line, context);
  const hostile = valid.filter((line) =>
    line.hostility?.includes(context.actor.hostility ?? 'neutral'),
  );
  const urgent = valid.filter((line) => line.priority >= 85 && !recent.includes(line.id));
  const ranked = (choices: readonly ActorVoiceLine[]) =>
    selectVoiceCandidate(choices, {
      key,
      score,
      recent: textKeys(recent),
      globalRecent: sharedText,
      nearTop: 6,
      expandFreshBy: 12,
      random,
    });
  const royal = valid.find((line) => line.id === 'actor-secret-royal');
  const guardLore = valid.find((line) => line.id === 'actor-guard-king');
  let selected: ActorVoiceLine | undefined;
  if (hostile.length > 0) {
    selected = ranked(hostile);
  } else if (urgent.length > 0) {
    selected = ranked(urgent);
  } else if (royal && actorHistory.length === 0 && !global.includes(royal.id)) {
    // The first telling is deliberately variable within one authored line.
    selected = royal;
  } else if (guardLore && recent.length === 0 && !global.includes(guardLore.id)) {
    selected = guardLore;
  } else {
    const contextual = valid.filter(
      (line) =>
        (line.activityKinds || line.biomeIds || line.villageArchetypes || line.personalityTags) &&
        !recent.includes(line.id) &&
        !sharedText.includes(key(line)),
    );
    selected = contextual.length && random() < 0.65 ? ranked(contextual) : undefined;
    selected ??= selectDiverseVoice(valid, {
      group: actorVoiceGroup,
      text: (line) => i18n.getActorVoice(line.id, 'line') ?? line.text,
      score,
      recent: textKeys(recent),
      globalRecent: sharedText,
      recentGroups: recent.flatMap((id) => {
        const line = ACTOR_VOICE_BY_ID.get(id);
        return line ? [actorVoiceGroup(line)] : [];
      }),
      random,
    });
  }
  selected ??= fallback;
  const translated = i18n.getActorVoice(selected.id, 'line');
  const text = fillActorVoiceSlots(translated ?? selected.text, context);
  return {
    ...selected,
    text:
      selected.priority <= 10 || selected.tags?.includes('opening')
        ? applyActorVoiceStyle(context.actor, text, random, {
            localized: translated !== undefined || i18n.getCurrentLanguage() === 'en',
          })
        : text,
  };
}

function isActorLineValid(line: ActorVoiceLine, context: ActorVoiceContext): boolean {
  const { actor } = context;
  if (!context.inTown && !context.civic && /\b(?:this|our|the) town\b/i.test(line.text))
    return false;
  if (line.species && !line.species.includes(actor.species)) return false;
  if (line.biomeIds && !line.biomeIds.includes(context.biomeId)) return false;
  if (
    line.villageArchetypes &&
    (!context.villageArchetype || !line.villageArchetypes.includes(context.villageArchetype))
  )
    return false;
  if (line.actorRoles && !line.actorRoles.includes(actor.role)) {
    return false;
  }
  if (line.hostility && (!actor.hostility || !line.hostility.includes(actor.hostility))) {
    return false;
  }
  if (
    line.personalityTags &&
    !line.personalityTags.some((tag) => actor.personality.includes(tag))
  ) {
    return false;
  }
  if (!hasVoiceMemory(actor.memory, line, context.roomsVisited)) return false;
  if (
    line.activityKinds &&
    (!actor.activity || !line.activityKinds.includes(actor.activity.kind))
  ) {
    return false;
  }
  if (line.minimumFocus && (actor.focus ?? 0) < line.minimumFocus) {
    return false;
  }
  if (line.requiresSoul && !actor.soul?.[line.requiresSoul]) {
    return false;
  }
  if (line.requiresKingLore && !actor.lore?.knowsAboutKing) {
    return false;
  }
  if (line.civicTags && !line.civicTags.every((tag) => context.civic?.tags.includes(tag))) {
    return false;
  }
  if (line.tags?.includes('health') && !isLowHealth(context)) {
    return false;
  }
  return true;
}

/**
 * Nouns the royal secret may wear in each of its three slots.
 *
 * The wise old snake keeps 999 better lists, in a secret room, out of the rain.
 * Every entry must still read correctly after the article "a".
 */
export const KING_LORE_NOUNS: readonly string[] = [
  'storm',
  'rumor',
  'season',
  'tax',
  'debt',
  'habit',
  'legend',
  'verdict',
  'procession',
  'shadow',
  'bell',
  'coin',
  'ledger',
  'decree',
  'harvest',
  'drought',
  'frost',
  'flood',
  'fever',
  'hunger',
  'winter',
  'spring',
  'thicket',
  'dawn',
  'dusk',
  'thunder',
  'lightning',
  'hail',
  'sleet',
  'fog',
  'mist',
  'rain',
  'snow',
  'wind',
  'dust',
  'smoke',
  'coal',
  'cinder',
  'spark',
  'flame',
  'candle',
  'lantern',
  'mirror',
  'window',
  'door',
  'gate',
  'key',
  'lock',
  'hinge',
  'latch',
  'rope',
  'chain',
  'ring',
  'crown',
  'scepter',
  'throne',
  'castle',
  'tower',
  'wall',
  'moat',
  'bridge',
  'road',
  'path',
  'step',
  'stair',
  'plank',
  'beam',
  'nail',
  'bolt',
  'blade',
  'steel',
  'copper',
  'bronze',
  'silver',
  'gold',
  'marble',
  'stone',
  'brick',
  'timber',
  'wood',
  'bark',
  'root',
  'branch',
  'leaf',
  'thorn',
  'rose',
  'poppy',
  'fern',
  'moss',
  'lichen',
  'seed',
  'grain',
  'wheat',
  'barley',
  'prune',
  'honey',
  'butter',
  'cheese',
  'bread',
  'salt',
  'pepper',
  'vinegar',
  'wine',
  'broth',
  'soup',
  'stew',
  'meat',
  'fish',
  'fowl',
  'loaf',
  'crumb',
  'feast',
  'famine',
  'plague',
  'sleep',
  'dream',
  'memory',
  'story',
  'song',
  'hymn',
];

export interface KingLoreRoll {
  kingNot: string;
  kingIs: string;
  kingWith: string;
}

/** Rolls three distinct nouns for the royal secret line. */
export function rollKingLoreNouns(random: () => number): KingLoreRoll {
  const kingNot = pickKingLoreNoun(random);
  const kingIs = pickKingLoreNoun(random, [kingNot]);
  const kingWith = pickKingLoreNoun(random, [kingNot, kingIs]);
  return { kingNot, kingIs, kingWith };
}

function pickKingLoreNoun(random: () => number, exclude: readonly string[] = []): string {
  const pool = KING_LORE_NOUNS.filter((noun) => !exclude.includes(noun));
  const index = Math.floor(random() * pool.length) % pool.length;
  return pool[index] ?? KING_LORE_NOUNS[0];
}

function fillActorVoiceSlots(text: string, context: ActorVoiceContext): string {
  const random = context.random ?? Math.random;
  const kingLore = rollKingLoreNouns(random);
  return text
    .split('{{name}}')
    .join(npcGivenName(context.actor.displayName))
    .split('{{town}}')
    .join(context.civic?.townName ?? 'town')
    .split('{{mayor}}')
    .join(context.civic?.currentMayorName ?? 'the Mayor')
    .split('{{platform}}')
    .join(context.civic?.platformLabel ?? 'the platform')
    .split('{{kingNot}}')
    .join(kingLore.kingNot)
    .split('{{kingIs}}')
    .join(kingLore.kingIs)
    .split('{{kingWith}}')
    .join(kingLore.kingWith);
}

function moodPriorityBonus(line: ActorVoiceLine, context: ActorVoiceContext): number {
  if (line.tags?.includes('concern') && context.actor.mood.affection >= 40) {
    return 8;
  }
  if (line.tags?.includes('shop') && context.actor.mood.greed >= 50) {
    return 6;
  }
  if (line.tags?.includes('hostile') && context.actor.mood.anger >= 50) {
    return 8;
  }
  return 0;
}

function isLowHealth(context: ActorVoiceContext): boolean {
  return context.playerMaxHealth > 0 && context.playerHealth / context.playerMaxHealth <= 0.5;
}
