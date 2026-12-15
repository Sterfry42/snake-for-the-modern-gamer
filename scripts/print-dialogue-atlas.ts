import { createBaseActor } from '../src/actors/actorFactory.js';
import { conversationHistoryPatch, voiceTextKey } from '../src/actors/voice/voiceSelection.js';
import {
  getEligibleActorVoiceEntries,
  selectActorConversation,
} from '../src/actors/voice/voiceSelector.js';
import type { ActorConversationContext } from '../src/actors/voice/voiceTypes.js';
import { i18n } from '../src/i18n/i18nManager.js';

i18n.setLanguage('en');
let seed = 415;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const scenarios: Array<{
  label: string;
  actor: Parameters<typeof createBaseActor>[0];
  overrides: Partial<ActorConversationContext>;
}> = [
  {
    label: 'farm resident',
    actor: {
      id: 'atlas:farmer',
      kind: 'civilian',
      role: 'resident',
      species: 'human',
      thickness: 'medium',
      displayName: 'Harold Turnip',
      personality: ['practical', 'kind'],
    },
    overrides: { villageArchetype: 'farming' },
  },
  {
    label: 'wild hunter',
    actor: {
      id: 'atlas:hunter',
      kind: 'wanderer',
      role: 'hunter',
      species: 'human',
      thickness: 'medium',
      displayName: 'Vera the Hunter',
      personality: ['practical', 'sharp'],
    },
    overrides: {},
  },
  {
    label: 'goblin merchant',
    actor: {
      id: 'atlas:goblin',
      kind: 'shopkeeper',
      role: 'goblinMerchant',
      species: 'goblin',
      thickness: 'medium',
      displayName: 'Ledgerbelly',
      personality: ['goblin', 'greedy'],
    },
    overrides: {},
  },
  {
    label: 'moleman',
    actor: {
      id: 'atlas:moleman',
      kind: 'civilian',
      role: 'questGiver',
      species: 'moleman',
      thickness: 'medium',
      displayName: 'Foreman Dugg',
      personality: ['practical', 'sentimental'],
    },
    overrides: {},
  },
  {
    label: 'mayor town resident',
    actor: {
      id: 'atlas:mayor-resident',
      kind: 'civilian',
      role: 'resident',
      species: 'human',
      thickness: 'medium',
      displayName: 'Marnie Receipt',
      personality: ['cynical', 'practical'],
    },
    overrides: {
      town: { id: 'eastmere', name: 'Eastmere' },
      civic: {
        townId: 'eastmere',
        townName: 'Eastmere',
        currentMayorName: 'Snake',
        tags: ['player-mayor'],
      },
    },
  },
];

for (const scenario of scenarios) {
  const flags: Record<string, unknown> = {};
  const context: ActorConversationContext = {
    actor: createBaseActor(scenario.actor),
    bucket: 'talk',
    biomeId: 'verdigris-basin',
    dangerLevel: 3,
    playerHealth: 3,
    playerMaxHealth: 3,
    snakeLength: 12,
    roomsVisited: 10,
    flags,
    recentEvents: [],
    rumors: [],
    factionEvents: [],
    random,
    ...scenario.overrides,
  };
  const eligible = new Map<string, string>();
  const selected = new Set<string>();
  const frequencies = new Map<string, number>();
  const topics = new Map<string, number>();
  let immediateRepeats = 0;
  let previous = '';
  const count = 100;
  for (let i = 0; i < count; i++) {
    for (const entry of getEligibleActorVoiceEntries(context)) {
      eligible.set(entry.id, voiceTextKey(entry.text));
    }
    const result = selectActorConversation(context);
    const text = eligible.get(result.id) ?? voiceTextKey(result.line);
    if (text === previous) immediateRepeats += 1;
    previous = text;
    selected.add(result.id);
    frequencies.set(text, (frequencies.get(text) ?? 0) + 1);
    topics.set(result.topic, (topics.get(result.topic) ?? 0) + 1);
    Object.assign(flags, conversationHistoryPatch(flags, context.actor.id, result));
  }
  const top = [...frequencies.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log(JSON.stringify({
    scenario: scenario.label,
    conversations: count,
    eligibleIds: eligible.size,
    eligibleUniqueText: new Set(eligible.values()).size,
    selectedIds: selected.size,
    selectedUniqueText: frequencies.size,
    immediateRepeats,
    topFiveShare: top.reduce((total, entry) => total + entry[1], 0) / count,
    topics: Object.fromEntries(topics),
    mostRepeated: top,
  }, null, 2));
}
