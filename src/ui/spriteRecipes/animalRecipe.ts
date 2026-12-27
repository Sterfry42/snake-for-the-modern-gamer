import { drawThreatRing } from './threatRingRecipe.js';
import type { RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';
import { createSpriteRotator, drawPixels, turnsForVariant } from './spriteGeometry.js';
import type { Vector2Like } from '../../core/math.js';
import type { AnimalType } from '../../animals/types.js';

const { rotatePoints } = createSpriteRotator(8);

export type AnimalSpriteDirection = 'up' | 'down' | 'left' | 'right';
export type AnimalSpriteVariant =
  | `${AnimalType}-${AnimalSpriteDirection}`
  | `${AnimalType}-flash-${AnimalSpriteDirection}`;

export interface AnimalSpritePalette {
  bodyColor: string;
  accentColor: string;
  outlineColor: string;
  eyeColor: string;
  flashColor?: string;
  threatColor?: string;
  /** Lighter under-part / muzzle / inner-ear tone. Falls back to accent. */
  bellyColor?: string;
  /** Nose / mouth / tongue tone. Falls back to outline. */
  noseColor?: string;
}

const ANIMAL_TYPES: readonly AnimalType[] = [
  'rabbit',
  'fox',
  'wolf',
  'fish',
  'bird',
  'deer',
  'bear',
  'snake',
  'eagle',
  'jackalope',
  'raccoon',
  'coyote',
  'bison',
  'bass',
  'possum',
  'armadillo',
  'frog',
];
const ANIMAL_DIRECTIONS: readonly AnimalSpriteDirection[] = ['up', 'down', 'left', 'right'];
const ALL_VARIANTS: readonly AnimalSpriteVariant[] = ANIMAL_TYPES.flatMap((type) =>
  ANIMAL_DIRECTIONS.flatMap((direction) => [
    `${type}-${direction}` as AnimalSpriteVariant,
    `${type}-flash-${direction}` as AnimalSpriteVariant,
  ]),
);

type Point = readonly [number, number];
type DetailColor = 'accent' | 'belly' | 'nose' | 'outline';

interface SpeciesDetail {
  points: readonly Point[];
  color: DetailColor;
}

interface SpeciesArt {
  /** 8x8 silhouette facing up: `#` is drawn, `.` is transparent. */
  rows: readonly string[];
  eyes: readonly Point[];
  details: readonly SpeciesDetail[];
  nose?: readonly Point[];
}

const detail = (color: DetailColor, points: readonly Point[]): SpeciesDetail => ({ color, points });

/**
 * One silhouette per species, drawn facing up and quarter-turned by variant.
 * Every silhouette is mirror-symmetric so left/right turns stay sane, and
 * outlines are derived from silhouette edges (never painted over the fill),
 * so eyes and markings drawn last always stay visible.
 */
const SPECIES_ART: Record<AnimalType, SpeciesArt> = {
  rabbit: {
    rows: [
      '..#..#..',
      '..#..#..',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [2, 1],
        [5, 1],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  fox: {
    rows: [
      '.#....#.',
      '.#....#.',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [2, 3],
        [5, 3],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  wolf: {
    rows: [
      '.##...##',
      '.#....#.',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [2, 3],
        [5, 3],
        [3, 4],
        [4, 4],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  fish: {
    rows: [
      '..####..',
      '.######.',
      '.######.',
      '########',
      '.######.',
      '..####..',
      '.#....#.',
      '.##..##.',
    ],
    eyes: [[2, 1]],
    details: [
      detail('accent', [
        [0, 3],
        [1, 3],
        [6, 3],
        [7, 3],
      ]),
      detail('accent', [
        [2, 4],
        [3, 4],
        [4, 4],
        [5, 4],
      ]),
      detail('accent', [
        [1, 6],
        [6, 6],
        [2, 7],
        [5, 7],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
  },
  bird: {
    rows: [
      '...##...',
      '..####..',
      '.######.',
      '.######.',
      '########',
      '.######.',
      '..####..',
      '...##...',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [3, 0],
        [4, 0],
      ]),
      detail('outline', [
        [0, 4],
        [1, 4],
        [6, 4],
        [7, 4],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
      detail('accent', [
        [3, 7],
        [4, 7],
      ]),
    ],
  },
  deer: {
    rows: [
      '.#....#.',
      '.##..##.',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [1, 0],
        [6, 0],
        [1, 1],
        [2, 1],
        [5, 1],
        [6, 1],
      ]),
      detail('accent', [
        [6, 4],
        [6, 5],
      ]),
      detail('outline', [
        [2, 6],
        [3, 6],
        [4, 6],
        [5, 6],
        [2, 7],
        [3, 7],
        [4, 7],
        [5, 7],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  bear: {
    rows: [
      '.##..##.',
      '.######.',
      '########',
      '########',
      '########',
      '########',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('belly', [
        [2, 3],
        [3, 3],
        [4, 3],
        [5, 3],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  snake: {
    rows: [
      '..####..',
      '.######.',
      '.######.',
      '..####..',
      '..####..',
      '..####..',
      '..####..',
      '..####..',
    ],
    eyes: [
      [2, 1],
      [5, 1],
    ],
    details: [
      detail('accent', [
        [2, 3],
        [3, 3],
        [4, 3],
        [5, 3],
        [2, 5],
        [3, 5],
        [4, 5],
        [5, 5],
      ]),
      detail('belly', [
        [3, 6],
        [4, 6],
        [3, 7],
        [4, 7],
      ]),
    ],
    nose: [
      [3, 0],
      [4, 0],
    ],
  },
  eagle: {
    rows: [
      '...##...',
      '..####..',
      '.######.',
      '.######.',
      '########',
      '########',
      '.######.',
      '...##...',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [3, 0],
        [4, 0],
      ]),
      detail('outline', [
        [0, 4],
        [1, 4],
        [6, 4],
        [7, 4],
        [0, 5],
        [1, 5],
        [6, 5],
        [7, 5],
      ]),
      detail('belly', [
        [3, 6],
        [4, 6],
      ]),
    ],
  },
  jackalope: {
    rows: [
      '.##..##.',
      '..#..#..',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [1, 0],
        [6, 0],
      ]),
      detail('belly', [
        [2, 1],
        [5, 1],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  raccoon: {
    rows: [
      '.#....#.',
      '.#....#.',
      '.######.',
      '.######.',
      '########',
      '########',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [1, 2],
        [2, 2],
        [3, 2],
        [4, 2],
        [5, 2],
        [6, 2],
      ]),
      detail('accent', [
        [0, 4],
        [7, 4],
        [0, 5],
        [7, 5],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  coyote: {
    rows: [
      '.#....#.',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [2, 3],
        [5, 3],
        [3, 4],
        [4, 4],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  bison: {
    rows: [
      '#......#',
      '.######.',
      '########',
      '########',
      '########',
      '########',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [0, 0],
        [7, 0],
      ]),
      detail('outline', [
        [2, 3],
        [3, 3],
        [4, 3],
        [5, 3],
      ]),
      detail('outline', [
        [1, 4],
        [2, 4],
        [5, 4],
        [6, 4],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
  bass: {
    rows: [
      '..####..',
      '.######.',
      '.######.',
      '########',
      '.######.',
      '..####..',
      '##....##',
      '##....##',
    ],
    eyes: [[2, 1]],
    details: [
      detail('accent', [
        [3, 0],
        [4, 0],
      ]),
      detail('accent', [
        [0, 3],
        [1, 3],
        [6, 3],
        [7, 3],
      ]),
      detail('accent', [
        [2, 4],
        [3, 4],
        [4, 4],
        [5, 4],
      ]),
      detail('accent', [
        [0, 6],
        [7, 6],
        [0, 7],
        [7, 7],
      ]),
      detail('belly', [
        [3, 5],
        [4, 5],
      ]),
    ],
  },
  possum: {
    rows: [
      '.#....#.',
      '.######.',
      '.######.',
      '.######.',
      '########',
      '########',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [3, 3],
        [4, 3],
      ]),
      detail('belly', [
        [3, 4],
        [4, 4],
        [3, 5],
        [4, 5],
      ]),
      detail('belly', [
        [0, 4],
        [7, 4],
        [0, 5],
        [7, 5],
      ]),
    ],
  },
  armadillo: {
    rows: [
      '...##...',
      '..####..',
      '.######.',
      '.######.',
      '########',
      '########',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [2, 2],
      [5, 2],
    ],
    details: [
      detail('accent', [
        [2, 4],
        [2, 5],
        [4, 4],
        [4, 5],
      ]),
      detail('belly', [
        [3, 4],
        [3, 5],
      ]),
    ],
    nose: [
      [3, 0],
      [4, 0],
    ],
  },
  frog: {
    rows: [
      '.#....#.',
      '.##..##.',
      '########',
      '########',
      '.######.',
      '.######.',
      '.##..##.',
      '.##..##.',
    ],
    eyes: [
      [1, 1],
      [2, 1],
      [5, 1],
      [6, 1],
    ],
    details: [
      detail('accent', [
        [1, 3],
        [6, 3],
      ]),
      detail('belly', [
        [3, 4],
        [4, 4],
        [3, 5],
        [4, 5],
      ]),
    ],
    nose: [
      [3, 3],
      [4, 3],
    ],
  },
};

/** Distinct, species-specific palettes — no more one-tan-fits-all. */
export const ANIMAL_PALETTES: Record<AnimalType, AnimalSpritePalette> = {
  rabbit: {
    bodyColor: '#f0d0a0',
    accentColor: '#e88aa0',
    outlineColor: '#5a3a20',
    eyeColor: '#202020',
    flashColor: '#ffffff',
    bellyColor: '#fff6e8',
    noseColor: '#5a3a20',
  },
  fox: {
    bodyColor: '#e08030',
    accentColor: '#fff3e0',
    outlineColor: '#4a2010',
    eyeColor: '#201005',
    flashColor: '#ffffff',
    bellyColor: '#ffd9b0',
    noseColor: '#3a1a08',
  },
  wolf: {
    bodyColor: '#a8b0b8',
    accentColor: '#dfe5ea',
    outlineColor: '#2e3438',
    eyeColor: '#f0a030',
    flashColor: '#ffffff',
    bellyColor: '#eef2f4',
    noseColor: '#20262a',
  },
  fish: {
    bodyColor: '#60b0e0',
    accentColor: '#2e6ea6',
    outlineColor: '#204060',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#cfeef5',
    noseColor: '#204060',
  },
  bird: {
    bodyColor: '#4080c0',
    accentColor: '#f2a007',
    outlineColor: '#102040',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#cfe4f5',
    noseColor: '#102040',
  },
  deer: {
    bodyColor: '#b07040',
    accentColor: '#e8d7b8',
    outlineColor: '#3a2010',
    eyeColor: '#202020',
    flashColor: '#ffffff',
    bellyColor: '#d9b98a',
    noseColor: '#2a1608',
  },
  bear: {
    bodyColor: '#604020',
    accentColor: '#806040',
    outlineColor: '#201008',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#d9b98a',
    noseColor: '#141008',
  },
  snake: {
    bodyColor: '#60a040',
    accentColor: '#2e6b2e',
    outlineColor: '#203010',
    eyeColor: '#ffff00',
    flashColor: '#ffffff',
    bellyColor: '#c8e8b0',
    noseColor: '#d93838',
  },
  eagle: {
    bodyColor: '#e8e0d0',
    accentColor: '#f2a007',
    outlineColor: '#2e2620',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#c8bca0',
    noseColor: '#2e2620',
  },
  jackalope: {
    bodyColor: '#c49a6c',
    accentColor: '#c8873a',
    outlineColor: '#4b2d17',
    eyeColor: '#201008',
    flashColor: '#ffffff',
    bellyColor: '#fff6e8',
    noseColor: '#2e1a0c',
  },
  raccoon: {
    bodyColor: '#8a9298',
    accentColor: '#25292e',
    outlineColor: '#1c1f22',
    eyeColor: '#fff0c8',
    flashColor: '#ffffff',
    bellyColor: '#c8ccd0',
    noseColor: '#101010',
  },
  coyote: {
    bodyColor: '#b9864c',
    accentColor: '#efd0a2',
    outlineColor: '#3c2414',
    eyeColor: '#ffe08a',
    flashColor: '#ffffff',
    bellyColor: '#e6d2ae',
    noseColor: '#241408',
  },
  bison: {
    bodyColor: '#5a351f',
    accentColor: '#d0c2a0',
    outlineColor: '#1f1008',
    eyeColor: '#fff0c8',
    flashColor: '#ffffff',
    bellyColor: '#8a6a48',
    noseColor: '#141008',
  },
  bass: {
    bodyColor: '#5f8f67',
    accentColor: '#2e6b3a',
    outlineColor: '#1f3f2a',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#c8e6a0',
    noseColor: '#1f3f2a',
  },
  possum: {
    bodyColor: '#b9b5ad',
    accentColor: '#d98a94',
    outlineColor: '#4d4a46',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#e8e4da',
    noseColor: '#b85c6a',
  },
  armadillo: {
    bodyColor: '#9a816d',
    accentColor: '#5a4630',
    outlineColor: '#3d3028',
    eyeColor: '#101010',
    flashColor: '#ffffff',
    bellyColor: '#d2bea6',
    noseColor: '#241a12',
  },
  frog: {
    bodyColor: '#4fbf4f',
    accentColor: '#e88ab0',
    outlineColor: '#1e4d1e',
    eyeColor: '#101820',
    flashColor: '#ffffff',
    bellyColor: '#c8f0b0',
    noseColor: '#1e4d1e',
  },
};

/** Resolve the sprite variant for an animal's facing and hit-flash state. */
export function animalSpriteVariantFor(animal: {
  type: AnimalType;
  direction: Vector2Like;
  flashTicks: number;
}): AnimalSpriteVariant {
  const direction: AnimalSpriteDirection =
    animal.direction.x > 0
      ? 'right'
      : animal.direction.x < 0
        ? 'left'
        : animal.direction.y < 0
          ? 'up'
          : 'down';
  return (
    animal.flashTicks > 0 ? `${animal.type}-flash-${direction}` : `${animal.type}-${direction}`
  ) as AnimalSpriteVariant;
}

function isSilhouetteCell(art: SpeciesArt, x: number, y: number): boolean {
  return art.rows[y]?.[x] === '#';
}

/** Silhouette cells touching empty space form the outline; the rest fill. */
function edgeCells(art: SpeciesArt): Point[] {
  const edges: Point[] = [];
  for (let y = 0; y < art.rows.length; y += 1) {
    for (let x = 0; x < (art.rows[y]?.length ?? 0); x += 1) {
      if (!isSilhouetteCell(art, x, y)) continue;
      if (
        !isSilhouetteCell(art, x - 1, y) ||
        !isSilhouetteCell(art, x + 1, y) ||
        !isSilhouetteCell(art, x, y - 1) ||
        !isSilhouetteCell(art, x, y + 1)
      ) {
        edges.push([x, y]);
      }
    }
  }
  return edges;
}

function fillCells(art: SpeciesArt, edges: readonly Point[]): Point[] {
  const edgeKeys = new Set(edges.map(([x, y]) => `${x},${y}`));
  const fill: Point[] = [];
  for (let y = 0; y < art.rows.length; y += 1) {
    for (let x = 0; x < (art.rows[y]?.length ?? 0); x += 1) {
      if (isSilhouetteCell(art, x, y) && !edgeKeys.has(`${x},${y}`)) fill.push([x, y]);
    }
  }
  return fill;
}

function colorFor(detailColor: DetailColor, palette: AnimalSpritePalette): string {
  switch (detailColor) {
    case 'accent':
      return palette.accentColor;
    case 'belly':
      return palette.bellyColor ?? palette.accentColor;
    case 'nose':
      return palette.noseColor ?? palette.outlineColor;
    case 'outline':
      return palette.outlineColor;
  }
}

export const animalSpriteRecipe: RuntimeSpriteRecipe<AnimalSpriteVariant, AnimalSpritePalette> = {
  id: 'animal',
  variants: ALL_VARIANTS,
  getPaletteKey(palette): string {
    return [
      palette.bodyColor,
      palette.accentColor,
      palette.outlineColor,
      palette.eyeColor,
      palette.flashColor ?? '',
      palette.threatColor ?? '',
      palette.bellyColor ?? '',
      palette.noseColor ?? '',
    ].join('-');
  },
  draw(context, variant, size, palette): void {
    const pixelSize = Math.max(1, Math.floor(size / 8));
    const spriteSize = pixelSize * 8;
    const offset = Math.floor((size - spriteSize) / 2);

    context.save();
    context.translate(offset, offset);
    context.imageSmoothingEnabled = false;

    const animalType = variant.split('-')[0] as AnimalType;
    const art = SPECIES_ART[animalType];
    const turns = turnsForVariant(variant);
    const isFlash = variant.includes('flash');

    const edges = edgeCells(art);
    drawPixels(context, rotatePoints(edges, turns), pixelSize, palette.outlineColor);
    drawPixels(context, rotatePoints(fillCells(art, edges), turns), pixelSize, palette.bodyColor);

    for (const detailEntry of art.details) {
      drawPixels(
        context,
        rotatePoints(detailEntry.points, turns),
        pixelSize,
        colorFor(detailEntry.color, palette),
      );
    }

    // Eyes and nose go last: nothing may paint over the face.
    drawPixels(
      context,
      rotatePoints(art.eyes, turns),
      pixelSize,
      isFlash ? (palette.flashColor ?? palette.eyeColor) : palette.eyeColor,
    );
    if (art.nose) {
      drawPixels(context, rotatePoints(art.nose, turns), pixelSize, colorFor('nose', palette));
    }

    if (palette.threatColor) drawThreatRing(context, spriteSize, palette.threatColor);
    context.restore();
  },
};
