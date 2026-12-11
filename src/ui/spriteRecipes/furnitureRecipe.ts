import type { RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';
import { drawPixels } from './spriteGeometry.js';
import {
  drawStructureProp,
  isStructurePropVariant,
  STRUCTURE_PROP_VARIANTS,
  type StructurePropVariant,
} from './structurePropArt.js';

export type FurnitureSpriteVariant =
  | 'couch'
  | 'kitchen'
  | 'bed'
  | 'plant'
  | 'lamp'
  | 'garden'
  | 'gardenReady'
  | 'computer'
  | StructurePropVariant;

export interface FurnitureSpritePalette {
  couch: { fill: string; accent: string; outline: string };
  kitchen: { fill: string; accent: string; outline: string };
  bed: { fill: string; accent: string; outline: string };
  plant: { fill: string; accent: string; outline: string };
  lamp: { fill: string; accent: string; outline: string };
  garden: { fill: string; accent: string; outline: string };
  gardenReady: { fill: string; accent: string; outline: string };
}

/** Map a layout tile character to its furniture sprite variant. */
export function furnitureVariantForTile(tile: string): FurnitureSpriteVariant | null {
  switch (tile) {
    case 'C':
      return 'couch';
    case 'K':
      return 'kitchen';
    case 'B':
      return 'bed';
    case 'P':
      return 'plant';
    case 'L':
      return 'lamp';
    case 'D':
      return 'garden';
    case 'R':
      return 'gardenReady';
    default:
      return null;
  }
}

const VARIANTS: readonly FurnitureSpriteVariant[] = [
  'couch',
  'kitchen',
  'bed',
  'plant',
  'lamp',
  'garden',
  'gardenReady',
  'computer',
  ...STRUCTURE_PROP_VARIANTS,
];

function drawSprite(
  context: CanvasRenderingContext2D,
  size: number,
  draw: (pixelSize: number) => void,
): void {
  const pixelSize = Math.max(1, Math.floor(size / 8));
  const spriteSize = pixelSize * 8;
  const offset = Math.floor((size - spriteSize) / 2);
  context.save();
  context.translate(offset, offset);
  context.imageSmoothingEnabled = false;
  draw(pixelSize);
  context.restore();
}

export const furnitureSpriteRecipe: RuntimeSpriteRecipe<
  FurnitureSpriteVariant,
  FurnitureSpritePalette
> = {
  id: 'furniture',
  variants: VARIANTS,
  getPaletteKey(palette): string {
    return JSON.stringify(palette);
  },
  draw(context, variant, size, palette): void {
    if (isStructurePropVariant(variant)) {
      drawStructureProp(context, variant, size);
      return;
    }
    if (variant === 'computer') {
      drawSprite(context, size, (pixelSize) => {
        drawPixels(
          context,
          [
            [1, 1],
            [2, 1],
            [3, 1],
            [4, 1],
            [5, 1],
            [6, 1],
            [1, 2],
            [6, 2],
            [1, 3],
            [6, 3],
            [1, 4],
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
            [6, 4],
            [3, 5],
            [4, 5],
            [1, 6],
            [2, 6],
            [3, 6],
            [4, 6],
            [5, 6],
            [6, 6],
          ],
          pixelSize,
          '#403c35',
        );
        drawPixels(
          context,
          [
            [2, 2],
            [3, 2],
            [4, 2],
            [5, 2],
            [2, 3],
            [3, 3],
            [4, 3],
            [5, 3],
          ],
          pixelSize,
          '#133e2a',
        );
        drawPixels(
          context,
          [
            [2, 2],
            [3, 2],
            [2, 3],
          ],
          pixelSize,
          '#72e99c',
        );
        drawPixels(
          context,
          [
            [2, 1],
            [3, 1],
            [4, 1],
            [5, 1],
            [1, 4],
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
            [6, 4],
            [2, 6],
            [3, 6],
            [4, 6],
            [5, 6],
          ],
          pixelSize,
          '#d9caa4',
        );
      });
      return;
    }

    if (variant === 'couch') {
      drawSprite(context, size, (pixelSize) => {
        drawPixels(
          context,
          [
            [1, 4],
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
            [6, 4],
            [1, 5],
            [2, 5],
            [3, 5],
            [4, 5],
            [5, 5],
            [6, 5],
            [2, 2],
            [2, 3],
            [5, 2],
            [5, 3],
            [1, 6],
            [6, 6],
          ],
          pixelSize,
          palette.couch.outline,
        );
        drawPixels(
          context,
          [
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
            [2, 5],
            [3, 5],
            [4, 5],
            [5, 5],
            [2, 3],
            [5, 3],
          ],
          pixelSize,
          palette.couch.fill,
        );
        drawPixels(
          context,
          [
            [3, 4],
            [4, 4],
            [3, 5],
            [4, 5],
          ],
          pixelSize,
          palette.couch.accent,
        );
      });
      return;
    }

    if (variant === 'kitchen') {
      drawSprite(context, size, (pixelSize) => {
        drawPixels(
          context,
          [
            [1, 2],
            [2, 2],
            [3, 2],
            [4, 2],
            [5, 2],
            [6, 2],
            [1, 3],
            [6, 3],
            [1, 4],
            [6, 4],
            [1, 5],
            [2, 5],
            [3, 5],
            [4, 5],
            [5, 5],
            [6, 5],
          ],
          pixelSize,
          palette.kitchen.outline,
        );
        drawPixels(
          context,
          [
            [2, 3],
            [3, 3],
            [4, 3],
            [5, 3],
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
          ],
          pixelSize,
          palette.kitchen.fill,
        );
        drawPixels(
          context,
          [
            [2, 2],
            [5, 2],
            [3, 4],
            [4, 4],
          ],
          pixelSize,
          palette.kitchen.accent,
        );
      });
      return;
    }

    if (variant === 'bed') {
      drawSprite(context, size, (pixelSize) => {
        drawPixels(
          context,
          [
            [1, 2],
            [2, 2],
            [3, 2],
            [4, 2],
            [5, 2],
            [6, 2],
            [1, 3],
            [6, 3],
            [1, 4],
            [6, 4],
            [1, 5],
            [2, 5],
            [3, 5],
            [4, 5],
            [5, 5],
            [6, 5],
          ],
          pixelSize,
          palette.bed.outline,
        );
        drawPixels(
          context,
          [
            [2, 3],
            [3, 3],
            [4, 3],
            [5, 3],
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
          ],
          pixelSize,
          palette.bed.fill,
        );
        drawPixels(
          context,
          [
            [2, 3],
            [5, 3],
          ],
          pixelSize,
          palette.bed.accent,
        );
      });
      return;
    }

    if (variant === 'plant') {
      drawSprite(context, size, (pixelSize) => {
        drawPixels(
          context,
          [
            [3, 1],
            [4, 1],
            [2, 2],
            [5, 2],
            [3, 2],
            [4, 2],
            [2, 3],
            [5, 3],
            [3, 4],
            [4, 4],
          ],
          pixelSize,
          palette.plant.fill,
        );
        drawPixels(
          context,
          [
            [2, 5],
            [3, 5],
            [4, 5],
            [5, 5],
            [2, 6],
            [5, 6],
          ],
          pixelSize,
          palette.plant.outline,
        );
        drawPixels(
          context,
          [
            [3, 5],
            [4, 5],
          ],
          pixelSize,
          palette.plant.accent,
        );
      });
      return;
    }

    if (variant === 'garden' || variant === 'gardenReady') {
      const colors = variant === 'garden' ? palette.garden : palette.gardenReady;
      drawSprite(context, size, (pixelSize) => {
        drawPixels(
          context,
          [
            [1, 3],
            [2, 3],
            [3, 3],
            [4, 3],
            [5, 3],
            [6, 3],
            [1, 4],
            [6, 4],
            [1, 5],
            [2, 5],
            [3, 5],
            [4, 5],
            [5, 5],
            [6, 5],
          ],
          pixelSize,
          colors.outline,
        );
        drawPixels(
          context,
          [
            [2, 4],
            [3, 4],
            [4, 4],
            [5, 4],
          ],
          pixelSize,
          colors.fill,
        );
        drawPixels(
          context,
          variant === 'gardenReady'
            ? [
                [3, 1],
                [4, 1],
                [2, 2],
                [3, 2],
                [4, 2],
                [5, 2],
                [3, 3],
                [4, 3],
              ]
            : [
                [2, 3],
                [4, 3],
                [5, 3],
              ],
          pixelSize,
          colors.accent,
        );
      });
      return;
    }

    drawSprite(context, size, (pixelSize) => {
      drawPixels(
        context,
        [
          [3, 1],
          [4, 1],
          [2, 2],
          [3, 2],
          [4, 2],
          [5, 2],
          [3, 3],
          [4, 3],
          [3, 4],
          [4, 4],
          [3, 5],
          [4, 5],
        ],
        pixelSize,
        palette.lamp.outline,
      );
      drawPixels(
        context,
        [
          [3, 2],
          [4, 2],
          [3, 3],
          [4, 3],
        ],
        pixelSize,
        palette.lamp.fill,
      );
      drawPixels(
        context,
        [
          [3, 5],
          [4, 5],
        ],
        pixelSize,
        palette.lamp.accent,
      );
    });
  },
};
