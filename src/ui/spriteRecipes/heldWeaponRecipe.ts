import type { RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';

const VARIANTS = [
  'revolver',
  'scattergun',
  'longshot',
  'machine-gun',
  'starbeam',
  'grenade-launcher',
  'rocket-launcher',
  'sabre',
  'jade',
  'wooden',
  'stone',
  'iron',
  'slingshot',
] as const;

export type HeldWeaponVariant = (typeof VARIANTS)[number];

/** Only actual combat equipment gets a held weapon silhouette. */
export function heldWeaponVariant(id: string | null | undefined): HeldWeaponVariant | undefined {
  switch (id) {
    case 'weapon-revolver':
    case 'weapon-market-revolver':
      return 'revolver';
    case 'weapon-shotgun':
      return 'scattergun';
    case 'weapon-sniper':
      return 'longshot';
    case 'weapon-machine-gun':
      return 'machine-gun';
    case 'weapon-laser-rifle':
      return 'starbeam';
    case 'weapon-grenade-launcher':
      return 'grenade-launcher';
    case 'weapon-rocket-launcher':
      return 'rocket-launcher';
    case 'weapon-iron-sabre':
      return 'sabre';
    case 'weapon-jade-katana':
      return 'jade';
    case 'wooden_sword':
      return 'wooden';
    case 'stone_sword':
      return 'stone';
    case 'iron_sword':
      return 'iron';
    case 'weapon-bomb-slingshot':
      return 'slingshot';
    default:
      return undefined;
  }
}

/** Right-facing pixel silhouettes, rotated by the retained player renderer. */
export const heldWeaponRecipe: RuntimeSpriteRecipe<HeldWeaponVariant, null> = {
  id: 'held-weapon',
  variants: VARIANTS,
  getPaletteKey: () => 'default',
  draw(context, variant, size) {
    context.save();
    context.scale(size / 16, size / 16);
    const rect = (color: string, x: number, y: number, w: number, h: number): void => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    const outline = '#20222a';
    const metal = '#b8c7d1';
    const steel = '#627380';
    const wood = '#92603c';
    if (variant === 'slingshot') {
      rect(outline, 3, 6, 6, 4);
      rect(wood, 4, 7, 5, 2);
      for (const y of [4, 9]) {
        rect(outline, 8, y, 3, 3);
        rect(wood, 9, y, 1, 3);
        rect('#d4b68c', 6, y + 1, 3, 1);
      }
      rect(outline, 5, 6, 4, 4);
      rect(steel, 6, 7, 2, 2);
    } else if (
      variant === 'jade' ||
      variant === 'wooden' ||
      variant === 'stone' ||
      variant === 'iron'
    ) {
      const blade =
        variant === 'jade'
          ? '#78b997'
          : variant === 'wooden'
            ? '#c89561'
            : variant === 'stone'
              ? steel
              : metal;
      rect(outline, 2, 7, 12, 3);
      rect(wood, 2, 8, 4, 1);
      rect(blade, 6, 7, 8, 2);
      rect(blade, 14, variant === 'jade' ? 6 : 7, 1, 2);
      rect('#cdab69', 5, 5, 1, 7);
    } else if (variant === 'sabre') {
      rect(outline, 2, 6, 13, 4);
      rect(metal, 6, 7, 8, 2);
      rect('#f4e6ac', 5, 5, 1, 6);
      rect(wood, 2, 7, 3, 2);
    } else if (variant === 'revolver') {
      rect(outline, 3, 5, 9, 4);
      rect(steel, 4, 6, 7, 2);
      rect(metal, 7, 5, 5, 1);
      rect(outline, 3, 9, 4, 3);
      rect(wood, 4, 9, 2, 2);
    } else if (variant === 'rocket-launcher' || variant === 'grenade-launcher') {
      const rocket = variant === 'rocket-launcher';
      rect(outline, 1, 5, rocket ? 15 : 11, 5);
      rect(rocket ? '#71834c' : '#96794e', 2, 6, rocket ? 13 : 9, 3);
      rect(steel, rocket ? 12 : 9, 5, 2, 5);
      rect(outline, 5, 10, 3, 3);
      rect(steel, 6, 10, 1, 2);
    } else {
      const longshot = variant === 'longshot';
      const beam = variant === 'starbeam';
      const automatic = variant === 'machine-gun';
      rect(outline, 1, 6, longshot ? 15 : 13, 4);
      rect(beam ? '#5265ad' : steel, 2, 7, longshot ? 13 : 11, 2);
      rect(beam ? '#55e7ed' : metal, 7, 6, longshot ? 8 : 6, 1);
      rect(wood, 1, 7, 3, 2);
      rect(outline, 5, 10, 3, automatic ? 4 : 2);
      if (automatic) rect(steel, 6, 10, 1, 3);
      if (longshot) {
        rect(outline, 5, 3, 6, 3);
        rect(metal, 6, 4, 4, 1);
      }
      if (variant === 'scattergun') rect(metal, 9, 8, 4, 1);
      if (beam) rect('#55e7ed', 8, 7, 4, 2);
    }
    context.restore();
  },
};
