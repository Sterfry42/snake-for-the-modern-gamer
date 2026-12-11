/**
 * Minecraft-mode key bindings, extracted so the mapping is unit-testable
 * without booting a scene. The wise old snake tests everything.
 *
 * These bindings exist because Minecraft mode owns keys that the rest of the
 * game claims elsewhere: Q is ability.primary (always consumed by the skill
 * tree), R is ability.context, and F is the fishing rod. The scene hands
 * Minecraft its keys before those handlers get a chance to swallow them.
 */

export type MinecraftArmorSlot = 'helmet' | 'chestplate' | 'leggings' | 'boots';

export type MinecraftKeyAction =
  | { kind: 'break' }
  | { kind: 'place' }
  | { kind: 'eat' }
  | { kind: 'craft' }
  | { kind: 'cycle-palette'; direction: -1 | 1 }
  | { kind: 'armor'; slot: MinecraftArmorSlot; unequip: boolean };

// F=helmet, G=chestplate, H=leggings, J=boots. Shift on the same key unequips
// the slot the bare key equips (the old inline chain rotated the unequip
// slots by one — Shift+F dropped the chestplate instead of the helmet).
const ARMOR_KEYS: Record<string, MinecraftArmorSlot> = {
  f: 'helmet',
  g: 'chestplate',
  h: 'leggings',
  j: 'boots',
};

export function getMinecraftKeyAction(key: string, shiftKey: boolean): MinecraftKeyAction | null {
  switch (key) {
    case 'q':
      return { kind: 'break' };
    case 'r':
      return { kind: 'place' };
    case 'e':
      return { kind: 'eat' };
    case 'x':
      return { kind: 'craft' };
    case '[':
      return { kind: 'cycle-palette', direction: -1 };
    case ']':
      return { kind: 'cycle-palette', direction: 1 };
    default: {
      const slot = ARMOR_KEYS[key];
      if (slot) return { kind: 'armor', slot, unequip: shiftKey };
      return null;
    }
  }
}

/**
 * Controller mapping for Minecraft mode: West (ability.primary) breaks and
 * North (ability.context) places. Right-click has no browser-safe equivalent,
 * so the controller and keyboard carry the full action set.
 */
export function getMinecraftControllerAction(actionId: string): 'break' | 'place' | null {
  if (actionId === 'ability.primary') return 'break';
  if (actionId === 'ability.context') return 'place';
  return null;
}
