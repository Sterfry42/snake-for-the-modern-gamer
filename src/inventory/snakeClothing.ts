import type { InventorySystem } from './inventory.js';

export interface SnakeClothing {
  helm?: string;
  boots?: string;
  cloak?: string;
  jeans?: boolean;
}

// Only send items with sprite art. Never expose the rest of the player's inventory.
export function snakeClothing(
  inventory?: Pick<InventorySystem, 'getEquipped'> | null,
): SnakeClothing | undefined {
  if (!inventory) return;
  const helm = inventory.getEquipped('helm') ?? undefined;
  const boots = inventory.getEquipped('boots') ?? undefined;
  const id = inventory.getEquipped('cloak');
  const cloak =
    id === 'cloak-firebreak' || id === 'cloak-frostguard' || id === 'cloak-veil' ? id : undefined;
  const jeans = inventory.getEquipped('belt') === 'jeans-perfect-fit';
  if (!helm && !boots && !cloak && !jeans) return;
  return { helm, boots, cloak, jeans };
}

export function clothingFit(length: number) {
  const body = Math.max(0, length - 1);
  // Reserve the neck and waist before letting the little guy show off his tail.
  const bare = length >= 7 ? 2 : length >= 4 ? 1 : 0;
  const span = Math.min(20, Math.ceil(body * 0.3), Math.floor((body - bare) / 2));
  return { span, waist: length - bare - span, end: length - bare };
}
