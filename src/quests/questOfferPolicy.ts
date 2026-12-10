/** Offer policy is separate from registration so old saves and rewards remain readable. */
export const RETIRED_QUEST_IDS = new Set([
  'eat-12-apples', 'reach-length-10', 'reach-length-15', 'score-50',
  'survive-20s-no-eat', 'speed-snacker', 'room-sprint', 'room-dasher',
  'loot-and-power', 'powerup-fiend', 'explore-6-rooms', 'explore-10-rooms',
  'buy-4-upgrades', 'archaeology.first-dig', 'archaeology.fossil-hunter',
  'archaeology.assembly-line', 'archaeology.deep-diver', 'archaeology.chain-reaction',
  'archaeology.legendary-explorer', 'archaeology.museum-master',
]);

/** These need modern gameplay objectives or region-specific acquisition before re-release. */
export const SUSPENDED_QUEST_IDS = new Set([
  'garden-tutorial', 'garden-expansion', 'garden-companions', 'garden-master',
  'seven-dragon-temples', 'shrine-maidens-request', 'ramen-recipe-hunt',
]);

export function isQuestInCirculation(id: string): boolean {
  return !RETIRED_QUEST_IDS.has(id) && !SUSPENDED_QUEST_IDS.has(id);
}
