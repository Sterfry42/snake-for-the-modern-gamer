/** Offer policy is separate from registration so old saves and rewards remain readable. */
export const RETIRED_QUEST_IDS = new Set([
  'eat-12-apples',
  'reach-length-10',
  'reach-length-15',
  'score-50',
  'survive-20s-no-eat',
  'speed-snacker',
  'room-sprint',
  'room-dasher',
  'loot-and-power',
  'powerup-fiend',
  'explore-6-rooms',
  'explore-10-rooms',
  'buy-4-upgrades',
  'treasure-hunter',
  'archaeology.first-dig',
  'archaeology.fossil-hunter',
  'archaeology.assembly-line',
  'archaeology.deep-diver',
  'archaeology.chain-reaction',
  'archaeology.legendary-explorer',
  'archaeology.museum-master',
]);

/** These need modern gameplay objectives or region-specific acquisition before re-release. */
export const SUSPENDED_QUEST_IDS = new Set([
  'garden-tutorial',
  'garden-expansion',
  'garden-companions',
  'garden-master',
  'seven-dragon-temples',
  'shrine-maidens-request',
  'ramen-recipe-hunt',
  'bird-watcher',
]);

export function isQuestInCirculation(id: string): boolean {
  return !RETIRED_QUEST_IDS.has(id) && !SUSPENDED_QUEST_IDS.has(id);
}

export const BOUNTY_QUEST_IDS = new Set([
  'eat-5-apples',
  'hide-collector',
  'egg-hunter',
  'honey-collector',
  'hunt-rabbit',
  'bear-hunter',
  'fisherman',
]);

/** Ordered candidates: earlier lessons must be completed before later ones. */
export const PROFESSION_QUESTS: Readonly<Record<string, readonly string[]>> = {
  potionMaker: ['alchemy-basics', 'alchemy-apprentice', 'alchemy-master'],
  wizard: ['magic-first-spell', 'alchemy-basics', 'alchemy-apprentice', 'alchemy-master'],
  shopkeeper: ['buy-2-upgrades'],
  hunter: ['tame-the-fox', 'wolf-tamer', 'herd-master', 'animal-ambassador'],
  trapper: ['tame-the-fox', 'wolf-tamer', 'herd-master', 'animal-ambassador'],
  fisher: ['big-catcher', 'rare-collector', 'biome-explorer', 'legendary-hunter'],
  mapper: ['mapped-treasure'],
};

export const PROFESSION_QUEST_IDS = new Set([
  ...Object.values(PROFESSION_QUESTS).flat(),
  'bird-watcher',
  'archaeology.museum-curator',
  'goblin-ledger-debt',
  'farm-helping-hand',
  'farm-first-harvest',
  'farm-harvest-order',
]);
export const CONTEXT_ONLY_QUEST_IDS = new Set([
  'kappas-challenge',
  'tanukis-shenanigans',
  'deep-lying-bouquet',
  'starforged-heliopause',
  'michaelmas-feast',
]);
/** Generic-adventure NPCs do not advertise repeatable board work or specialist questlines. */
export function isGenericQuestOffer(id: string): boolean {
  return (
    isQuestInCirculation(id) &&
    !BOUNTY_QUEST_IDS.has(id) &&
    !PROFESSION_QUEST_IDS.has(id) &&
    !CONTEXT_ONLY_QUEST_IDS.has(id)
  );
}

/** Stable availability, independent of UI visits, plus a relationship-based route to local work. */
export function hasAmbientVillageQuest(hash: number, trust: number): boolean {
  return hash % 100 < 35 || trust >= 25;
}

export function questCategory(id: string): string {
  if (id === 'michaelmas-feast') return 'Festival';
  if (BOUNTY_QUEST_IDS.has(id)) return 'Bounty';
  if (PROFESSION_QUEST_IDS.has(id)) return 'Profession';
  if (
    CONTEXT_ONLY_QUEST_IDS.has(id) &&
    id !== 'deep-lying-bouquet' &&
    id !== 'starforged-heliopause'
  )
    return 'Regional';
  if (['seven-dragon-temples', 'shrine-maidens-request', 'ramen-recipe-hunt'].includes(id))
    return 'Regional';
  return 'Adventure';
}
