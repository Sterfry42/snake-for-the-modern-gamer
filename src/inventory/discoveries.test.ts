import { it, expect } from 'vitest';
import { defaultGameConfig } from '../config/gameConfig.js';
import { SnakeGame } from '../game/snakeGame.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { horseLicense } from '../dlc/store.js';
import { phone, feedKey, seenKey, recordDiscovery, interrupts } from './discoveries.js';
const make = () => {
  const game = new SnakeGame(
    { ...defaultGameConfig, rng: { seed: 'discovery' } },
    new QuestRegistry(),
  );
  game.reset();
  return game;
};
it('queues first finds in order even after losing and finding the same pair of flippers', () => {
  const game = make();
  const boots = 'boots-lead-flippers';
  game.addItem('bomb');
  game.addItem('healing-potion');
  game.addItem('spell-tome-arcane-pulse');
  game.addItem(boots);
  game.getInventory().removeItem(boots);
  game.grantInventoryItem(boots);
  game.addCardToCollection('moss-two');
  game.addCardToCollection('market-ace');
  game.addCardToCollection('market-ace');
  expect(game.getFlag(feedKey)).toEqual([
    'healing-potion',
    'spell-tome-arcane-pulse',
    boots,
    'card:market-ace',
  ]);
});
it('keeps purchases quiet except for the two interruptions and saves history without replaying the feed', () => {
  const game = make();
  game.addItem('boots-lead-flippers', 1, 'purchase');
  game.addCardToCollection('market-ace', 1, 'purchase');
  game.addItem(phone, 1, 'purchase');
  game.setFlag(horseLicense, true);
  recordDiscovery(game, horseLicense, 'purchase');
  expect(game.getFlag(feedKey)).toEqual([phone, horseLicense]);
  expect(game.getFlag<string[]>(seenKey)?.filter(interrupts)).toEqual([phone, horseLicense]);
  expect(game.capturePlayerCheckpoint(game.getLocalPlayerId()).flags[feedKey]).toBeUndefined();
  const data = game.getSaveData();
  expect(game.loadFromSaveData(data)).toBe(true);
  expect(game.getFlag(horseLicense)).toBe(true);
  expect(game.getFlag<string[]>(seenKey)).toContain(phone);
  expect(game.getFlag(feedKey)).toBeUndefined();
});
