import { npcGivenName } from '../../npcs/npcNames.js';
import {
  hasVoiceMemory,
  selectDiverseVoice,
  selectVoiceCandidate,
  voiceTextKey,
} from './voiceSelection.js';
import { applyActorVoiceStyle } from './actorVoiceStyle.js';
import { ASK_AROUND_VOICE } from './voicePacks/askAroundVoice.js';
import { ASK_PERSONAL_VOICE } from './voicePacks/askPersonalVoice.js';
import {
  CONSISTENCY_ASK_AROUND_VOICE,
  CONSISTENCY_ASK_PERSONAL_VOICE,
  CONSISTENCY_TALK_VOICE,
} from './voicePacks/consistencyDepthVoice.js';
import {
  DEEP_ASK_AROUND_VOICE,
  DEEP_ASK_PERSONAL_VOICE,
  DEEP_TALK_VOICE,
} from './voicePacks/deepVoice.js';
import {
  EXPANDED_ASK_AROUND_VOICE,
  EXPANDED_ASK_PERSONAL_VOICE,
  EXPANDED_TALK_VOICE,
} from './voicePacks/expandedVoice.js';
import {
  ROLE_CONTEXT_ASK_AROUND_VOICE,
  ROLE_CONTEXT_ASK_PERSONAL_VOICE,
  ROLE_CONTEXT_TALK_VOICE,
} from './voicePacks/roleContextVoice.js';
import { TALK_VOICE } from './voicePacks/talkVoice.js';
import { LIVING_WORLD_VOICE } from './voicePacks/livingWorldVoice.js';
import type {
  ActorConversationContext,
  ActorConversationResult,
  ActorVoiceEntry,
  ActorVoiceSource,
  PlayerHealthBand,
  SnakeLengthBand,
} from './voiceTypes.js';
import { i18n } from '../../i18n/i18nManager.js';

import { MOON_VOICE, translatedMoonVoice } from './voicePacks/moonVoice.js';

const ALL_VOICE_ENTRIES: readonly ActorVoiceEntry[] = [
  ...MOON_VOICE,
  ...TALK_VOICE,
  ...LIVING_WORLD_VOICE,
  ...EXPANDED_TALK_VOICE,
  ...DEEP_TALK_VOICE,
  ...ASK_AROUND_VOICE,
  ...EXPANDED_ASK_AROUND_VOICE,
  ...DEEP_ASK_AROUND_VOICE,
  ...CONSISTENCY_ASK_AROUND_VOICE,
  ...ROLE_CONTEXT_ASK_AROUND_VOICE,
  ...ASK_PERSONAL_VOICE,
  ...EXPANDED_ASK_PERSONAL_VOICE,
  ...DEEP_ASK_PERSONAL_VOICE,
  ...CONSISTENCY_ASK_PERSONAL_VOICE,
  ...ROLE_CONTEXT_ASK_PERSONAL_VOICE,
  ...CONSISTENCY_TALK_VOICE,
  ...ROLE_CONTEXT_TALK_VOICE,
];

const VOICE_BY_ID = new Map(ALL_VOICE_ENTRIES.map((entry) => [entry.id, entry]));

function recentTextKeys(ids: readonly string[]): string[] {
  return ids.flatMap((id) => {
    const entry = VOICE_BY_ID.get(id);
    return entry ? [voiceTextKey(entry.text)] : [];
  });
}

function conversationGroup(entry: ActorVoiceEntry): string {
  if (entry.tags.includes('folklore') || entry.source === 'lore') return 'lore';
  if (entry.topic === 'talk.generic') {
    if (entry.memoryTags || entry.worldEventTypes) return 'memory';
    if (entry.activityKinds) return 'activity';
    if (entry.roles || (entry.species && entry.species.length < 6)) return 'identity';
    return entry.personalityTags ? 'personality' : 'everyday';
  }
  return entry.topic;
}

export function getEligibleActorVoiceEntries(
  context: ActorConversationContext,
): readonly ActorVoiceEntry[] {
  return ALL_VOICE_ENTRIES.filter((entry) => isEntryValid(entry, context));
}

export function selectActorConversation(
  context: ActorConversationContext,
): ActorConversationResult {
  const valid = getEligibleActorVoiceEntries(context);
  const fallbackId =
    context.bucket === 'talk'
      ? 'talk-generic-fallback'
      : context.bucket === 'ask-around'
        ? 'around-town-fallback'
        : 'personal-fallback';
  const fallback = VOICE_BY_ID.get(fallbackId)!;
  const recentIds = recentConversationIds(context);
  const random = context.random ?? Math.random;
  const score = (entry: ActorVoiceEntry) =>
    entry.priority + priorityBonus(entry, context) - recencyPenalty(entry, recentIds, context);
  const repeatSafe = valid.filter((entry) => !entryUsesRecentlySelectedRumor(entry, context));
  const pool = repeatSafe.length > 0 ? repeatSafe : valid.length > 0 ? valid : [fallback];
  const total = Number(
    context.flags[`actor.conversation.total.${context.actor.id}.${context.bucket}`] ?? 0,
  );
  const recent = recentTextKeys(recentIds);
  const shared = context.flags['actor.voice.sharedRecentText'];
  const globalRecent = [
    ...(Array.isArray(shared) ? shared.filter((id): id is string => typeof id === 'string') : []),
    ...recentTextKeys(globalConversationIds(context)),
  ];
  const recentGroups = recentIds.flatMap((id) => {
    const entry = VOICE_BY_ID.get(id);
    return entry ? [conversationGroup(entry)] : [];
  });
  const ranked = (choices: readonly ActorVoiceEntry[], nearTop = 0) =>
    selectVoiceCandidate(choices, {
      key: (entry) => voiceTextKey(entry.text),
      score,
      recent,
      globalRecent,
      nearTop,
      expandFreshBy: Math.max(nearTop, 12),
      random,
    });
  const varied = (choices: readonly ActorVoiceEntry[]) =>
    selectDiverseVoice(choices, {
      group: conversationGroup,
      text: (entry) => entry.text,
      score,
      recent,
      globalRecent,
      recentGroups,
      random,
    });

  // Restrict danger to appropriate speech rather than competing with a greeting.
  const hostility = context.actor.hostility;
  if (hostility === 'hostile' || hostility === 'surrendering' || hostility === 'fleeing') {
    const line =
      hostility === 'surrendering'
        ? 'Please. Enough.'
        : hostility === 'fleeing'
          ? 'Stay away from me!'
          : 'Back up. I am done making this a conversation.';
    return {
      id: `actor-reaction-${hostility}`,
      bucket: context.bucket,
      topic: fallback.topic,
      source: 'fallback',
      line: i18n.getActorVoice(`actor-reaction-${hostility}`, 'line') ?? line,
      tags: ['combat', 'reaction'],
    };
  }

  const civic = pool.filter((entry) => entry.civicTags?.length);
  const health = pool.filter((entry) => entry.topic === 'talk.player.health');
  const introductions = pool.filter((entry) => entry.tags.includes('introduction'));
  const unseenCivicSituation =
    civic.length > 0 && civic.every((entry) => !wasEntryHeard(entry, context));
  const urgentHealth =
    context.bucket === 'talk' &&
    healthBand(context) === 'critical' &&
    health.length > 0 &&
    health.every((entry) => !wasEntryHeard(entry, context));
  const firstIntroduction =
    context.bucket === 'talk' && !hasActorTalked(context) && introductions.length > 0;
  const raids = pool.filter((entry) => entry.tags.includes('raid') && entry.memoryTags);
  const moonAftermath = pool.filter(
    (entry) => entry.tags.includes('aftermath') && entry.tags.includes('blood-moon'),
  );
  const firstMoonReaction =
    context.bucket === 'talk' &&
    moonAftermath.length > 0 &&
    moonAftermath.every((entry) => !wasEntryHeard(entry, context));
  const firstRaidReaction =
    context.bucket === 'talk' &&
    raids.length > 0 &&
    raids.every((entry) => !wasEntryHeard(entry, context));
  let selected: ActorVoiceEntry | undefined;
  if (urgentHealth) {
    selected = ranked(health, 10);
  } else if (firstMoonReaction) {
    selected = ranked(moonAftermath, 10);
  } else if (firstRaidReaction) {
    selected = ranked(raids, 10);
  } else if (unseenCivicSituation) {
    selected = ranked(civic);
  } else if (firstIntroduction) {
    selected = varied(introductions);
  } else if (
    context.bucket === 'talk' &&
    pool.some((entry) => entry.tags.includes('contextual') && !wasEntryHeard(entry, context)) &&
    random() < 0.65
  ) {
    selected = ranked(
      pool.filter((entry) => entry.tags.includes('contextual') && !wasEntryHeard(entry, context)),
      8,
    );
  } else if (total <= 1 && recentIds.length === 0) {
    // Preserve the first meaningful answer to a direct question.
    selected = ranked(pool);
  } else if (
    context.bucket === 'ask-around' &&
    context.rumors.length > 0 &&
    recentRumorIds(context).length === 0
  ) {
    const freshRumors = pool.filter((entry) => entry.source === 'rumor');
    selected = ranked(freshRumors, 10) ?? varied(pool);
  } else {
    selected = varied(pool);
  }
  return materialize(selected ?? fallback, context);
}

function globalConversationIds(context: ActorConversationContext): string[] {
  const ids = context.flags['actor.conversation.globalRecent'];
  const openings = context.flags['actor.voice.globalRecent'];
  return [ids, openings].flatMap((value) =>
    Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [],
  );
}

function recencyPenalty(
  entry: ActorVoiceEntry,
  recentIds: readonly string[],
  context: ActorConversationContext,
): number {
  const countKey = `actor.conversation.count.${context.actor.id}.${context.bucket}.${entry.id}`;
  const heardCount = Math.max(0, Number(context.flags[countKey] ?? 0));
  const heardPenalty = Math.min(
    context.bucket === 'ask-around' ? 70 : 56,
    heardCount * (context.bucket === 'ask-around' ? 14 : 10),
  );
  const index = recentIds.indexOf(entry.id);
  const directPenalty =
    index < 0
      ? 0
      : context.bucket === 'ask-around'
        ? ([24, 18, 12, 6][index] ?? 3)
        : ([42, 28, 18, 10][index] ?? 4);
  const recentTopicIndex = recentIds.findIndex((id) => {
    const recentEntry = VOICE_BY_ID.get(id);
    return recentEntry?.topic === entry.topic;
  });
  const topicPenalty =
    recentTopicIndex < 0
      ? 0
      : context.bucket === 'ask-around'
        ? ([20, 12, 6, 3][recentTopicIndex] ?? 2)
        : ([12, 8, 4, 2][recentTopicIndex] ?? 1);
  return directPenalty + topicPenalty + heardPenalty;
}

function recentConversationIds(context: ActorConversationContext): string[] {
  const recentKey = `actor.conversation.recent.${context.actor.id}.${context.bucket}`;
  const recent = context.flags[recentKey];
  const last = context.flags[`actor.conversation.last.${context.actor.id}.${context.bucket}`];
  const ids = Array.isArray(recent)
    ? recent.filter((item): item is string => typeof item === 'string')
    : [];
  if (typeof last === 'string' && !ids.includes(last)) {
    ids.unshift(last);
  }
  return ids;
}

function isEntryValid(entry: ActorVoiceEntry, context: ActorConversationContext): boolean {
  const { actor } = context;
  if (entry.bucket !== context.bucket) return false;
  if (entry.topic === 'talk.local.town' && !context.town) return false;
  if (
    entry.tags.includes('introduction') &&
    (healthBand(context) !== 'steady' || hasActorTalked(context))
  ) {
    return false;
  }
  if (!context.town && !context.civic && /\b(?:this|the|our) town\b/i.test(entry.text)) {
    return false;
  }
  if (
    entry.tags.includes('goblin') &&
    entry.tags.includes('introduction') &&
    actor.species !== 'goblin' &&
    actor.species !== 'goblinAngel'
  ) {
    return false;
  }
  if (entry.roles && !entry.roles.includes(actor.role)) return false;
  if (entry.kinds && !entry.kinds.includes(actor.kind)) return false;
  if (entry.species && !entry.species.includes(actor.species)) return false;
  if (entry.biomeIds && !entry.biomeIds.includes(context.biomeId)) return false;
  if (
    entry.villageArchetypes &&
    (!context.villageArchetype || !entry.villageArchetypes.includes(context.villageArchetype))
  )
    return false;
  if (entry.minDangerLevel !== undefined && context.dangerLevel < entry.minDangerLevel)
    return false;
  if (entry.maxDangerLevel !== undefined && context.dangerLevel > entry.maxDangerLevel)
    return false;
  if (entry.factions && (!actor.factionId || !entry.factions.includes(String(actor.factionId))))
    return false;
  if (
    entry.personalityTags &&
    !entry.personalityTags.some((tag) => actor.personality.includes(tag))
  )
    return false;
  if (entry.hostility && !entry.hostility.includes(actor.hostility ?? 'neutral')) return false;
  if (entry.attitudes && !entry.attitudes.includes(resolveAttitude(context))) return false;
  if (
    entry.relationshipStages &&
    (!context.relationship || !entry.relationshipStages.includes(context.relationship.stage))
  )
    return false;
  if (
    entry.snakeLengthBands &&
    !entry.snakeLengthBands.includes(snakeLengthBand(context.snakeLength))
  )
    return false;
  if (entry.healthBands && !entry.healthBands.includes(healthBand(context))) return false;
  if (!hasVoiceMemory(actor.memory, entry, context.roomsVisited)) return false;
  if (
    entry.activityKinds &&
    (!actor.activity || !entry.activityKinds.includes(actor.activity.kind))
  ) {
    return false;
  }
  if (
    entry.factionStates &&
    !context.factionEvents.some((event) => entry.factionStates?.includes(event.relation))
  )
    return false;
  if (
    entry.source === 'faction' &&
    context.factionEvents.length > 0 &&
    context.factionEvents.every(
      (event) =>
        event.severity <= 8 && event.tags.includes('ambient') && event.tags.includes('truce'),
    )
  )
    return false;
  if (entry.townMoodTags?.includes('wanted') && (context.town?.wantedLevel ?? 0) <= 0) return false;
  if (entry.civicTags && !entry.civicTags.every((tag) => context.civic?.tags.includes(tag)))
    return false;
  if (
    entry.civicTags?.includes('actor-mayor') &&
    entry.tags.includes('introduction') &&
    context.civic?.tags.some((tag) =>
      ['active-election', 'player-beat-actor', 'player-lost-to-actor', 'former-mayor'].includes(
        tag,
      ),
    )
  )
    return false;
  if (entry.minFocus !== undefined && (actor.focus ?? 0) < entry.minFocus) return false;
  if (entry.maxFocus !== undefined && (actor.focus ?? 0) > entry.maxFocus) return false;
  if (entry.requiresSoul && !hasSoulRequirement(entry.requiresSoul, context)) return false;
  if (entry.requiresLore && !hasLoreRequirement(entry.requiresLore, context)) return false;
  if (
    entry.socialLinkKinds &&
    (!context.socialLink || !entry.socialLinkKinds.includes(context.socialLink.relationship))
  )
    return false;
  if (entry.source === 'rumor' && context.rumors.length === 0 && !entry.memoryTags) return false;
  if (entry.oncePerActor && wasEntryHeard(entry, context)) return false;
  return true;
}

function priorityBonus(entry: ActorVoiceEntry, context: ActorConversationContext): number {
  let bonus = 0;
  if (entry.oncePerActor && entry.tags.includes('introduction') && context.bucket === 'talk') {
    bonus += 20;
  }
  if (entry.source === 'rumor' && context.rumors.length > 0) {
    const rumor = chooseRumorForEntry(entry, context);
    bonus += Math.min(18, rumor?.severity ?? 0);
    if (rumor && recentRumorIds(context).includes(rumor.id)) {
      bonus -= 160;
    }
  }
  if (entry.source === 'faction' && context.factionEvents.length > 0) {
    const faction = context.factionEvents[0];
    const isAmbientTruce =
      faction.severity <= 8 &&
      faction.tags.includes('truce') &&
      faction.factionIds.includes('hearthbound-remnant') &&
      faction.factionIds.includes('goblin-camps');
    bonus += isAmbientTruce ? -90 : Math.min(16, faction.severity);
  }
  if (entry.source === 'social' && context.socialLink && !context.socialLink.knownToPlayer)
    bonus += context.actor.lore ? 12 : 100;
  if (
    context.bucket === 'talk' &&
    entry.id.startsWith('deep-') &&
    entry.personalityTags?.some((tag) => context.actor.personality.includes(tag))
  ) {
    bonus +=
      Number(context.flags[`actor.conversation.total.${context.actor.id}.talk`] ?? 0) <= 1
        ? 100
        : 20;
  }
  if (entry.source === 'soul' && (context.actor.focus ?? 0) >= 8) bonus += 8;
  if (entry.tags.includes('health') && healthBand(context) === 'critical') bonus += 10;
  if (entry.tags.includes('danger') && context.dangerLevel >= 6) bonus += 8;
  if (entry.tags.includes('wanted') && (context.town?.wantedLevel ?? 0) >= 3) bonus += 10;
  if (entry.civicTags && entry.civicTags.length > 0 && !wasEntryHeard(entry, context)) bonus += 25;
  if (entry.tags.includes('goblin') && context.actor.personality.includes('goblin')) bonus += 4;
  return bonus;
}

function hasActorTalked(context: ActorConversationContext): boolean {
  return Number(context.flags[`actor.conversation.total.${context.actor.id}.talk`] ?? 0) > 0;
}

function wasEntryHeard(entry: ActorVoiceEntry, context: ActorConversationContext): boolean {
  return (
    Number(
      context.flags[`actor.conversation.count.${context.actor.id}.${entry.bucket}.${entry.id}`] ??
        0,
    ) > 0
  );
}

function materialize(
  entry: ActorVoiceEntry,
  context: ActorConversationContext,
): ActorConversationResult {
  const source = entry.source ?? inferSource(entry);
  const rumor = chooseRumorForEntry(entry, context);
  const translated =
    i18n.getActorVoice(entry.id, 'line') ??
    translatedMoonVoice(entry.id, i18n.getCurrentLanguage());
  const base = fillSlots(translated ?? entry.text, context, entry);
  const line =
    entry.bucket === 'talk' &&
    (entry.topic === 'talk.introduction' ||
      entry.topic === 'talk.generic' ||
      entry.topic === 'talk.local.village')
      ? applyActorVoiceStyle(context.actor, base, context.random ?? Math.random, {
          localized: translated !== undefined || i18n.getCurrentLanguage() === 'en',
        })
      : base;
  const translatedBeat = i18n.getActorVoice(entry.id, 'beat');
  const beat = translatedBeat
    ? fillSlots(translatedBeat, context, entry)
    : entry.beat
      ? fillSlots(entry.beat, context, entry)
      : undefined;
  return {
    id: entry.id,
    bucket: entry.bucket,
    topic: entry.topic,
    source,
    rumorId: source === 'rumor' ? rumor?.id : undefined,
    beat,
    line,
    knownFact: knownFactFor(entry, context),
    revealsSoul: entry.revealsSoul,
    socialLinkActorId: context.socialLink?.actorId,
    tags: entry.tags,
  };
}

function fillSlots(
  text: string,
  context: ActorConversationContext,
  entry?: ActorVoiceEntry,
): string {
  const rumor = chooseRumorForEntry(entry, context);
  const faction = context.factionEvents[0];
  return text
    .split('{{name}}')
    .join(npcGivenName(context.actor.displayName))
    .split('{{target}}')
    .join(context.socialTargetName ?? 'someone')
    .split('{{town}}')
    .join(context.town?.name ?? 'this place')
    .split('{{mayor}}')
    .join(context.civic?.currentMayorName ?? 'the Mayor')
    .split('{{platform}}')
    .join(context.civic?.platformLabel ?? 'the platform')
    .split('{{rumor}}')
    .join(rumor?.summary ?? 'the rumor')
    .split('{{factionEvent}}')
    .join(faction?.summary ?? 'the trouble');
}

function chooseRumorForEntry(
  entry: ActorVoiceEntry | undefined,
  context: ActorConversationContext,
): ActorConversationContext['rumors'][number] | undefined {
  if (context.rumors.length === 0) {
    return undefined;
  }
  const recent = recentRumorIds(context);
  const tagged = entry?.tags.includes('eaten')
    ? context.rumors.filter(
        (rumor) => rumor.tags.includes('eaten') || rumor.tags.includes('humanoid'),
      )
    : entry?.tags.includes('crime')
      ? context.rumors.filter(
          (rumor) => rumor.tags.includes('crime') || rumor.tags.includes('pickpocket'),
        )
      : entry?.tags.includes('goblin')
        ? context.rumors.filter((rumor) => rumor.tags.includes('goblin'))
        : context.rumors;
  const pool = tagged.length > 0 ? tagged : context.rumors;
  return pool.find((rumor) => !recent.includes(rumor.id)) ?? pool[0];
}

function recentRumorIds(context: ActorConversationContext): string[] {
  const recentKey = `actor.conversation.recentRumors.${context.actor.id}.${context.bucket}`;
  const recent = context.flags[recentKey];
  return Array.isArray(recent)
    ? recent.filter((item): item is string => typeof item === 'string')
    : [];
}

function entryUsesRecentlySelectedRumor(
  entry: ActorVoiceEntry,
  context: ActorConversationContext,
): boolean {
  if (entry.source !== 'rumor') {
    return false;
  }
  const rumor = chooseRumorForEntry(entry, context);
  return Boolean(rumor && recentRumorIds(context).includes(rumor.id));
}

function knownFactFor(
  entry: ActorVoiceEntry,
  context: ActorConversationContext,
): string | undefined {
  if (entry.source === 'social' && context.socialLink && context.socialTargetName) {
    return `${context.actor.displayName} has a ${context.socialLink.relationship} tie to ${context.socialTargetName}.`;
  }
  if (entry.revealsSoul === 'insecurity' && context.actor.soul?.insecurity) {
    return `${context.actor.displayName} hides an insecurity: ${context.actor.soul.insecurity}`;
  }
  if (entry.revealsSoul === 'wound' && context.actor.soul?.wound) {
    return `${context.actor.displayName} carries a wound: ${context.actor.soul.wound}`;
  }
  if (entry.revealsSoul === 'contradiction' && context.actor.soul?.contradiction) {
    return `${context.actor.displayName} lives with a contradiction: ${context.actor.soul.contradiction}`;
  }
  if (entry.revealsSoul === 'secret' && context.actor.soul?.secret) {
    return `${context.actor.displayName} revealed a secret: ${context.actor.soul.secret}`;
  }
  if (entry.topic === 'personal.king' && context.actor.lore?.knowsAboutKing) {
    return `${context.actor.displayName} has a personal opinion about the King.`;
  }
  return undefined;
}

function hasSoulRequirement(
  requirement: ActorVoiceEntry['requiresSoul'],
  context: ActorConversationContext,
): boolean {
  const soul = context.actor.soul;
  if (!soul || !requirement) return false;
  if (requirement === 'any')
    return Boolean(
      soul.wound || soul.insecurity || soul.longing || soul.contradiction || soul.secret,
    );
  if (requirement === 'socialLink') return context.actor.relationships.length > 0;
  if (
    requirement === 'opinionHint' ||
    requirement === 'personalityHint' ||
    requirement === 'loreBomb'
  )
    return true;
  return Boolean(soul[requirement]);
}

function hasLoreRequirement(
  requirement: ActorVoiceEntry['requiresLore'],
  context: ActorConversationContext,
): boolean {
  if (!requirement) return false;
  if (requirement === 'any') return Boolean(context.actor.lore);
  if (requirement === 'king') return Boolean(context.actor.lore?.knowsAboutKing);
  if (requirement === 'goblinReligion') return context.actor.personality.includes('goblin');
  if (requirement === 'faction') return context.factionEvents.length > 0;
  return false;
}

function resolveAttitude(
  context: ActorConversationContext,
): NonNullable<ActorVoiceEntry['attitudes']>[number] {
  const actor = context.actor;
  if (actor.hostility === 'hostile') return 'hostile';
  if (actor.mood.anger >= 60 || (actor.opinions.player?.resentment ?? 0) >= 45) return 'angry';
  if (context.relationship && context.relationship.resentment >= 35) return 'resentful';
  if (actor.mood.fear >= 60 || (actor.opinions.player?.fear ?? 0) >= 50) return 'afraid';
  if (actor.mood.affection >= 50 || (actor.opinions.player?.affection ?? 0) >= 35) return 'fond';
  if (actor.hostility === 'friendly' || actor.mood.trust >= 40) return 'friendly';
  return 'wary';
}

function inferSource(entry: ActorVoiceEntry): ActorVoiceSource {
  if (entry.memoryTags) return 'memory';
  if (entry.factionStates || entry.townMoodTags) return 'faction';
  if (entry.socialLinkKinds) return 'social';
  if (entry.requiresSoul || entry.revealsSoul) return 'soul';
  if (entry.requiresLore) return 'lore';
  return 'fallback';
}

function snakeLengthBand(length: number): SnakeLengthBand {
  if (length > 200) return 'legendary';
  if (length > 100) return 'absurd';
  if (length > 50) return 'veryLong';
  if (length > 25) return 'long';
  if (length < 10) return 'tiny';
  return 'normal';
}

function healthBand(context: ActorConversationContext): PlayerHealthBand {
  if (context.playerMaxHealth <= 0) return 'steady';
  const ratio = context.playerHealth / context.playerMaxHealth;
  if (ratio <= 0.25) return 'critical';
  if (ratio <= 0.5) return 'low';
  return 'steady';
}

/** Text-only intents share the canonical actor voice style without assuming physical proximity. */
export function selectPhoneVoice(
  actor: ActorConversationContext['actor'],
  intent:
    | 'Talk'
    | 'Ask Personally'
    | 'Flirt'
    | 'accept'
    | 'decline'
    | 'gift'
    | 'threat'
    | 'check-in',
  affection: number,
  random: () => number,
  recent: readonly string[] = [],
): string {
  const hostile = actor.hostility === 'hostile' || affection < -10;
  const kind = actor.personality.includes('kind');
  const shy = actor.personality.includes('cowardly') || actor.personality.includes('paranoid');
  const formal = actor.personality.includes('bureaucratic') || actor.personality.includes('lawful');
  const romantic = actor.personality.includes('romantic');
  let lines: string[];
  switch (intent) {
    case 'accept':
      lines = formal
        ? ['Very well. Please keep correspondence reasonable.']
        : shy
          ? ['Oh! Sure, if you want.']
          : ['Sure! Text me sometime.', 'Of course. Good to stay in touch.'];
      break;
    case 'decline':
      lines = hostile
        ? ['Absolutely not.']
        : formal
          ? ['I prefer to keep this professional.']
          : ['Not quite ready to give out my number.', 'Maybe when we know each other better.'];
      break;
    case 'gift':
      lines = kind
        ? ['Had a little extra today. Get yourself something nice.']
        : ['Sent you 20 score. Don’t spend it all at once.', 'A little pocket score for the road.'];
      break;
    case 'threat':
      lines = [
        'I have not forgotten what happened.',
        'Don’t think we are friends just because you have my number.',
      ];
      break;
    case 'Flirt':
      lines =
        hostile || affection < 12
          ? ['Please don’t.', 'That is not where we stand.']
          : romantic
            ? ['I was hoping you would text.', 'You make it very difficult to concentrate.']
            : shy
              ? ['Oh. Um. That made me smile.']
              : [
                  'You are trouble, you know that?',
                  'Careful. I might start looking forward to these.',
                ];
      break;
    case 'Ask Personally':
      lines = hostile
        ? ['My business is my business.']
        : affection >= 20 && actor.soul?.longing
          ? [actor.soul.longing]
          : shy
            ? ['I need a little time before talking about myself.']
            : [
                'Some days I just want a quiet place and a little peace.',
                'There is more to my life than what people see.',
              ];
      break;
    case 'check-in':
      lines =
        affection >= 40
          ? ['Hey, been thinking about you. How are you?', 'Hope the road is treating you well.']
          : ['Just checking in.', 'Anything interesting happening lately?'];
      break;
    case 'Talk':
      lines = hostile
        ? ['What do you want?', 'Make it quick.']
        : formal
          ? ['Good day. I hope your travels are uneventful.']
          : shy
            ? ['Hi. Sorry, I never know how to start these things.']
            : [
                'Hey! How are things?',
                'Nothing much to report. How about you?',
                'Good hearing from you again.',
              ];
      break;
  }
  const line = selectVoiceCandidate(lines, { key: (line) => line, recent, random }) ?? lines[0];
  return applyActorVoiceStyle(actor, line, random);
}

/** Existing personal dialogue packs are valid remotely only when they do not
 * depend on the player's physical surroundings. Narrative beats are not texts. */
export function selectPhonePersonalConversation(
  context: ActorConversationContext,
): ActorConversationResult | null {
  const safeTopics = new Set([
    'personal.insecurity',
    'personal.longing',
    'personal.wound',
    'personal.contradiction',
    'personal.secret',
    'personal.relationship',
  ]);
  const candidates = ALL_VOICE_ENTRIES.filter(
    (entry) =>
      safeTopics.has(entry.topic) &&
      !entry.biomeIds &&
      !entry.villageArchetypes &&
      !entry.townMoodTags &&
      !entry.civicTags &&
      !entry.healthBands &&
      !entry.snakeLengthBands &&
      !entry.worldEventTypes &&
      !entry.memoryTags &&
      !entry.memorySources &&
      !entry.activityKinds &&
      !entry.factionStates &&
      !/\b(here|look at you|in front of me|this room|your face)\b/i.test(entry.text) &&
      isEntryValid(entry, context),
  );
  const recent = recentConversationIds(context);
  const selected = selectVoiceCandidate(candidates, {
    key: (entry) => entry.id,
    recent,
    score: (entry) =>
      entry.priority + priorityBonus(entry, context) - recencyPenalty(entry, recent, context),
    nearTop: 10,
    expandFreshBy: 40,
    random: context.random ?? Math.random,
  });
  if (!selected) return null;
  const result = materialize(selected, context);
  return {
    ...result,
    beat: undefined,
    line: applyActorVoiceStyle(context.actor, result.line, context.random ?? Math.random),
  };
}
