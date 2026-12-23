import { CARD_DEFINITIONS } from '../cards/cardGame.js';
import { getItem } from './itemRegistry.js';
import { horseLicense } from '../dlc/store.js';

export type Acquisition = 'find' | 'purchase' | 'silent';
export const seenKey = 'discoveries.seen';
export const feedKey = 'discoveries.feed';
export const phone = 'weapon-snakephone';
export function interrupts(id: string) {
  return id === phone || id === horseLicense;
}

const treasures = new Set([
  'vault-34-canteen',
  'boots-lead-flippers',
  'amulet-phoenix',
  'weapon-grenade-launcher',
  'weapon-rocket-launcher',
  'weapon-laser-rifle',
  'weapon-gopro',
  'weapon-binoculars',
  'weapon-jade-katana',
  'fishing-rod-master',
  'baseball-bat-champion',
  'helm-daggerfell',
]);

export function discovery(id: string) {
  if (id === horseLicense)
    return {
      name: 'Horse Armor DLC',
      label: 'Downloadable content activated',
      description: 'You have unlocked the right to purchase horse armor. Horse sold separately.',
      gold: true,
    };
  if (id === phone)
    return {
      name: 'SnakePhone',
      label: 'Civilization unlocked',
      description:
        'You are now reachable. Equip it as an accessory to call, bank and shop from anywhere.',
      gold: true,
    };
  if (id.startsWith('card:')) {
    const card = CARD_DEFINITIONS.find((c) => c.id === id.slice(5));
    if (card?.rarity === 'rare')
      return { name: card.name, description: card.description, label: 'Rare card', gold: true };
    return;
  }
  const item = getItem(id);
  if (!item) return;
  const potion = id.startsWith('potion-') || id.endsWith('-potion');
  const tome = item.category === 'spell-tome';
  const gold = treasures.has(id) || tome || id.startsWith('potion-mythic-');
  if (!gold && item.kind !== 'equipment' && !potion) return;
  const label = tome
    ? 'Spell tome'
    : potion
      ? 'Potion'
      : item.kind === 'equipment'
        ? 'Equipment'
        : 'Discovery';
  return {
    name: item.name,
    description: item.description,
    label: gold ? '★  ' + label : 'New ' + label.toLowerCase(),
    gold,
  };
}

// Only the history is durable. The short feed lets a replica receive multiple finds
// from one action without replaying old announcements after a save is loaded.
interface Journal {
  getFlag<T>(key: string): T | undefined;
  setFlag(key: string, value: unknown): void;
}
export function recordDiscovery(game: Journal, id: string, source: Acquisition) {
  const seen = game.getFlag<string[]>(seenKey) ?? [];
  if (seen.includes(id) || !discovery(id)) return;
  game.setFlag(seenKey, [...seen, id]);
  if (source === 'silent' || (source === 'purchase' && !interrupts(id))) return;
  const feed = game.getFlag<string[]>(feedKey) ?? [];
  game.setFlag(feedKey, [...feed, id]);
}
