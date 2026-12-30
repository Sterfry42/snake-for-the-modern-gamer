import { describe, expect, it } from 'vitest';
import { ADVANCED_FIREARMS } from '../../../systems/firearmCatalog.js';
import { PLAYER_SABRE } from '../../../systems/meleeCatalog.js';
import { heldWeaponRecipe, heldWeaponVariant } from '../heldWeaponRecipe.js';

describe('held weapon presentation', () => {
  it('gives every advanced firearm a distinct retained sprite variant', () => {
    const variants = ADVANCED_FIREARMS.map((weapon) => heldWeaponVariant(weapon.id));
    expect(variants).not.toContain(undefined);
    expect(new Set(variants).size).toBe(ADVANCED_FIREARMS.length);
    expect(heldWeaponRecipe.variants).toEqual(expect.arrayContaining(variants));
  });

  it('renders the slingshot and other swords and ignores unknown gear', () => {
    for (const id of [
      'weapon-bomb-slingshot',
      'weapon-jade-katana',
      'wooden_sword',
      'stone_sword',
      'iron_sword',
    ])
      expect(heldWeaponRecipe.variants).toContain(heldWeaponVariant(id));
    expect(heldWeaponVariant('future-weapon')).toBeUndefined();
  });
  it('includes the classic revolvers and sabre but excludes utility tools', () => {
    expect(heldWeaponVariant('weapon-revolver')).toBe('revolver');
    expect(heldWeaponVariant('weapon-market-revolver')).toBe('revolver');
    expect(heldWeaponVariant(PLAYER_SABRE.id)).toBe('sabre');
    expect(heldWeaponVariant('weapon-snakephone')).toBeUndefined();
    expect(heldWeaponVariant('weapon-binoculars')).toBeUndefined();
    expect(heldWeaponVariant(null)).toBeUndefined();
  });
});
