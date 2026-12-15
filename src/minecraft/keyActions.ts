/**
 * Minecraft-mode key bindings, extracted so the mapping is unit-testable
 * without booting a scene. The wise old snake tests everything.
 *
 * These bindings exist because Minecraft mode owns keys that the rest of the
 * game claims elsewhere: Q is ability.primary (always consumed by the skill
 * tree), R is ability.context, and F is the fishing rod. The scene hands
 * Minecraft its keys before those handlers get a chance to swallow them.
 *
 * Block editing is facing-tile-only and mouse-free: Q places on the tile
 * directly in front of the snake and R breaks it. E eats, falling through to
 * the special block in front (furnace, chest, bed, crafting table) when
 * nothing is edible. The wise old snake never mines behind itself, and it
 * never trusts a mouse.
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
      return { kind: 'place' };
    case 'r':
      return { kind: 'break' };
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
 * Controller mapping for Minecraft mode: mirrors the keyboard core — West
 * (ability.primary, the Q binding) places and North (ability.context, the R
 * binding) breaks. The same two bindings ride the touch deck in Minecraft
 * mode (X breaks, Y places; see getMobileActionButtons in ui/mobileControls),
 * so controller and touch carry the core block-editing set. Craft, palette,
 * and armor stay keyboard-only; eating is reachable on touch through the A
 * button's Interact chain, which uses the facing special block or eats.
 */
export function getMinecraftControllerAction(actionId: string): 'break' | 'place' | null {
  if (actionId === 'ability.primary') return 'place';
  if (actionId === 'ability.context') return 'break';
  return null;
}
