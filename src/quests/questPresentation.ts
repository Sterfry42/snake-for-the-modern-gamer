import type { QuestRuntime } from './quest.js';
import { questCategory } from './questOfferPolicy.js';
import { getStoryQuestDefinition } from './storyQuestCatalog.js';

type Counter = readonly [flag: string, target: number, label: string, historical?: boolean];
const COUNTERS: Readonly<Record<string, readonly Counter[]>> = {
  'eat-5-apples': [['applesEaten', 5, 'Eat apples']],
  'michaelmas-feast': [['applesEaten', 5, 'Eat apples for the feast']],
  'hide-collector': [['hideCollected', 5, 'Collect hides']],
  'honey-collector': [['honeyCollected', 3, 'Collect honey']],
  'hunt-rabbit': [['rawMeatCollected', 3, 'Collect raw meat']],
  'egg-hunter': [['eggsCollected', 3, 'Collect eggs']],
  'bear-hunter': [['bearsHunted', 1, 'Hunt a bear']],
  fisherman: [['fishHunted', 5, 'Hunt fish']],
  'bird-watcher': [['animalsDiscovered', 3, 'Discover animal types']],
  'buy-2-upgrades': [['house.itemsPurchased', 1, 'Install a home upgrade', true]],
  'farm-first-harvest': [['farm.quest.ownHarvests', 3, 'Harvest your own crops']],
  'treasure-hunter': [['treasurePicked', 2, 'Find treasure']],
  'alchemy-basics': [['potionsCrafted', 1, 'Brew a potion', true]],
  'alchemy-apprentice': [
    ['potionsCrafted', 5, 'Brew potions'],
    ['potionsUsed', 2, 'Use potions'],
  ],
  'alchemy-master': [
    ['potionsCrafted', 12, 'Brew potions'],
    ['potionsUsed', 6, 'Use potions'],
  ],
  'archaeology.museum-curator': [['archaeology:artifactsRecovered', 2, 'Recover artifacts', true]],
};

export function counterQuestSubtasks(id: string, runtime: QuestRuntime): string[] {
  const baseline = runtime.getFlag<Record<string, number>>('quest.baseline.' + id) ?? {};
  const line = (current: number, target: number, label: string) =>
    `${current >= target ? '[x]' : '[ ]'} ${label} (${Math.min(target, Math.max(0, current))}/${target})`;
  const counters = COUNTERS[id];
  if (counters)
    return counters.map(([flag, target, label, historical]) =>
      line(
        Number(runtime.getFlag<number>(flag) ?? 0) - (historical ? 0 : (baseline[flag] ?? 0)),
        target,
        label,
      ),
    );
  if (id === 'magic-first-spell')
    return [
      line((runtime.getFlag<string[]>('arcane.spellbook.known') ?? []).length, 1, 'Learn a spell'),
    ];
  const catches = runtime.getCatchJournal?.()?.getEntries() ?? [];
  if (id === 'big-catcher')
    return [line(Number(catches.some((e) => e.weight >= 5)), 1, 'Catch a 5 kg fish')];
  if (id === 'rare-collector')
    return [
      line(
        new Set(
          catches
            .filter((e) => e.rarity === 'rare' || e.rarity === 'legendary')
            .map((e) => e.typeId),
        ).size,
        3,
        'Rare fish types',
      ),
    ];
  if (id === 'biome-explorer')
    return [line(new Set(catches.map((e) => e.biomeId)).size, 5, 'Fishing biomes')];
  if (id === 'legendary-hunter')
    return [line(catches.filter((e) => e.rarity === 'legendary').length, 2, 'Legendary fish')];
  return [];
}

const REWARDS: Readonly<Record<string, string>> = {
  'eat-5-apples': '10 score',
  'michaelmas-feast': '75 score, 3 compost',
  'hunt-rabbit': '15 score, rope',
  'bear-hunter': '40 score, 3 hides',
  'hide-collector': '25 score, 3 cooked meat',
  'honey-collector': '35 score, Phase Potion',
  'egg-hunter': '20 score, egg',
  'bird-watcher': '15 score, 3 feathers',
  fisherman: '20 score, 3 cooked fish',
  'tame-the-fox': '30 score, Goblin Hide style',
  'wolf-tamer': '45 score, lead',
  'herd-master': '50 score, 2 rope, lead',
  'animal-ambassador': '100 score',
  'big-catcher': '30 score',
  'rare-collector': '35 score',
  'biome-explorer': '25 score',
  'legendary-hunter': '50 score',
  'fishing-derby': '250 score',
  'buy-2-upgrades': '20 score',
  'treasure-hunter': '25 score, Firebreak Cloak',
  'mapped-treasure': '25 score, Firebreak Cloak',
  'farm-first-harvest': '50 score, 3 compost',
  'farm-harvest-order': '45 score, 2 compost',
  'magic-first-spell': '30 score, Mana Crystal',
  'alchemy-basics': '25 score, dew and mint',
  'alchemy-apprentice': '50 score, gold apple essence and quartz',
  'alchemy-master': '200 score, advanced recipe scrolls and dew',
  'farm-helping-hand': '30 score, hoe and 3 additional seeds',
  'archaeology.museum-curator': '500 score, Regenerator Belt',
  'find-my-baby': 'Baby Bottle Amulet',
  'freak-you': 'Time Splinter Amulet',
  'tax-collector-future-body': 'Ledger Ring',
  'green-purchase': 'Hazard Halo Helmet',
  'goblin-ledger-debt': '18 score, Goblin Receipt card',
  'deep-lying-bouquet': 'Wedding progression',
  'starforged-heliopause': 'A mysterious transformation',
  'kappas-challenge': 'Kappa Card, Katana Blueprint',
  'tanukis-shenanigans': '30 score, Furoshiki Cloak',
};
export function questRewardPreview(id: string): string | undefined {
  return REWARDS[id] ?? (getStoryQuestDefinition(id) ? 'Depends on your decisions' : undefined);
}
export function questJournalCategory(id: string): string {
  return getStoryQuestDefinition(id) ? 'Story' : questCategory(id);
}
