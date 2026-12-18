import { describe, expect, it } from 'vitest';
import { InventorySystem } from '../inventory.js';
import { EQUIPMENT_SLOTS } from '../item.js';
import { getItem } from '../itemRegistry.js';

describe('accessory equipment', () => {
  it('keeps legacy gadget IDs and equips them separately from combat weapons', () => {
    const inventory = new InventorySystem();
    for (const id of [
      'weapon-revolver',
      'weapon-snakephone',
      'weapon-gopro',
      'weapon-binoculars',
    ]) {
      inventory.addItem(id);
    }
    expect(EQUIPMENT_SLOTS).toContain('accessory');
    expect(inventory.equip('weapon-revolver')).toBe(true);
    for (const [id, action] of [
      ['weapon-snakephone', 'snakephone'],
      ['weapon-gopro', 'gopro'],
      ['weapon-binoculars', 'binoculars'],
    ]) {
      expect(getItem(id)).toMatchObject({
        slot: 'accessory',
        modifiers: { accessoryAction: action },
      });
      expect(inventory.equip(id)).toBe(true);
      expect(inventory.getEquipped('accessory')).toBe(id);
      expect(inventory.getEquipped('weapon')).toBe('weapon-revolver');
    }
    expect(inventory.removeItem('weapon-binoculars')).toBe(true);
    expect(inventory.getEquipped('accessory')).toBeUndefined();
    expect(inventory.getEquipped('weapon')).toBe('weapon-revolver');
  });
});
