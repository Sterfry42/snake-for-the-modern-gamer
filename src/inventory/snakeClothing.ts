import type { InventorySystem } from './inventory.js';

// Explicit opt-in: an unknown item must not borrow a different item's pixels.
const sprites: Record<string, readonly string[]> = {
  accessory: ['weapon-snakephone', 'weapon-gopro', 'weapon-binoculars'],
  boots: ['boots-quick', 'boots-heavy', 'boots-swim-fins', 'boots-lead-flippers', 'boots-geta'],
  helm: ['helm-seer', 'helm-daggerfell', 'helm-sunshade', 'helm-hazard-halo', 'helm-cave-echo'],
  ring: ['ring-seismic', 'ring-ledger', 'ring-back-alley-dividend'],
  gloves: [
    'gloves-mason',
    'wooden_pickaxe',
    'stone_pickaxe',
    'iron_pickaxe',
    'diamond_pickaxe',
    'fishing-rod',
    'fishing-rod-carpenter',
    'fishing-rod-master',
    'baseball-bat',
    'baseball-bat-alder',
    'baseball-bat-champion',
  ],
  cloak: ['cloak-veil', 'cloak-frostguard', 'cloak-firebreak', 'cloak-furoshiki', 'rain-umbrella'],
  belt: ['belt-regenerator', 'jeans-perfect-fit', 'belt-smuggler-cache', 'belt-radio'],
  amulet: [
    'amulet-phoenix',
    'amulet-baby-bottle',
    'amulet-time-splinter',
    'amulet-lantern',
    'amulet-scavenger',
  ],
};
type Slot = 'boots' | 'helm' | 'gloves' | 'cloak' | 'amulet' | 'ring' | 'belt' | 'accessory';
export type SnakeClothing = Partial<Record<Slot, string>> & { jeans?: boolean; back?: string };

export function snakeClothing(
  inventory?: Pick<InventorySystem, 'getEquipped'> | null,
): SnakeClothing | undefined {
  if (!inventory) return;
  const gear: SnakeClothing = {};
  let worn = false;
  for (const slot of Object.keys(sprites) as Slot[]) {
    const id = inventory.getEquipped(slot);
    if (!id || !sprites[slot].includes(id)) continue;
    if (id === 'jeans-perfect-fit') gear.jeans = true;
    else if (id === 'rain-umbrella' || id === 'cloak-furoshiki') gear.back = id;
    else gear[slot] = id;
    worn = true;
  }
  return worn ? gear : undefined;
}

export function footwearAt(gear: SnakeClothing, index: number) {
  return index === 0 ? (gear.gloves ?? gear.boots) : gear.boots;
}

export function clothingFit(length: number) {
  const body = Math.max(0, length - 1);
  // Reserve the neck and waist before letting the little guy show off his tail.
  const bare = length >= 7 ? 2 : length >= 4 ? 1 : 0;
  const span = Math.min(20, Math.ceil(body * 0.3), Math.floor((body - bare) / 2));
  return { span, waist: length - bare - span, end: length - bare };
}
