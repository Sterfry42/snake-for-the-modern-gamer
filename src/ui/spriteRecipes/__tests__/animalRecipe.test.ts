import { describe, expect, it } from 'vitest';
import {
  ANIMAL_PALETTES,
  animalSpriteRecipe,
  animalSpriteVariantFor,
  type AnimalSpritePalette,
} from '../animalRecipe.js';
import type { AnimalType } from '../../../animals/types.js';

interface Paint {
  x: number;
  y: number;
  color: string;
}

function render(
  variant: Parameters<typeof animalSpriteRecipe.draw>[1],
  palette: AnimalSpritePalette,
) {
  const paints: Paint[] = [];
  let currentFill = '';
  const context = {
    get fillStyle() {
      return currentFill;
    },
    set fillStyle(value: string) {
      currentFill = value;
    },
    strokeStyle: '',
    lineWidth: 1,
    imageSmoothingEnabled: true,
    save() {},
    restore() {},
    translate() {},
    beginPath() {},
    ellipse() {},
    stroke() {},
    fillRect(x: number, y: number) {
      paints.push({ x: x / 8, y: y / 8, color: currentFill });
    },
  } as unknown as CanvasRenderingContext2D;
  animalSpriteRecipe.draw(context, variant, 64, palette);
  return paints;
}

function lastPaint(paints: readonly Paint[], x: number, y: number): Paint | undefined {
  const matches = paints.filter((paint) => paint.x === x && paint.y === y);
  return matches[matches.length - 1];
}

const paletteFor = (type: AnimalType): AnimalSpritePalette => ANIMAL_PALETTES[type];

describe('animal sprite recipe', () => {
  it('has a normal and flash variant in every direction for every animal type', () => {
    const types = Object.keys(ANIMAL_PALETTES) as AnimalType[];
    expect(types).toHaveLength(17);
    expect(animalSpriteRecipe.variants).toHaveLength(types.length * 4 * 2);
    expect(new Set(animalSpriteRecipe.variants).size).toBe(animalSpriteRecipe.variants.length);
    for (const type of types) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) {
        expect(animalSpriteRecipe.variants).toContain(`${type}-${direction}`);
        expect(animalSpriteRecipe.variants).toContain(`${type}-flash-${direction}`);
      }
    }
  });

  it('gives every species a distinct silhouette and body color', () => {
    const silhouettes = new Map<string, string>();
    for (const type of Object.keys(ANIMAL_PALETTES) as AnimalType[]) {
      const cells = render(`${type}-up`, paletteFor(type))
        .map(({ x, y }) => `${x},${y}`)
        .sort()
        .join(' ');
      expect(silhouettes.get(cells)).toBeUndefined();
      silhouettes.set(cells, type);
    }
    expect(new Set(Object.values(ANIMAL_PALETTES).map((p) => p.bodyColor)).size).toBe(
      Object.keys(ANIMAL_PALETTES).length,
    );
  });

  it('keeps every painted cell inside the 8x8 grid', () => {
    for (const type of Object.keys(ANIMAL_PALETTES) as AnimalType[]) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) {
        const paints = render(`${type}-${direction}`, paletteFor(type));
        expect(paints.length).toBeGreaterThan(0);
        expect(paints.every(({ x, y }) => x >= 0 && x < 8 && y >= 0 && y < 8)).toBe(true);
      }
    }
  });

  it('draws eyes last so the outline and details never paint over the face', () => {
    for (const type of Object.keys(ANIMAL_PALETTES) as AnimalType[]) {
      const palette = paletteFor(type);
      const paints = render(`${type}-up`, palette);
      const eyeCells = new Set(
        paints.filter(({ color }) => color === palette.eyeColor).map(({ x, y }) => `${x},${y}`),
      );
      expect(eyeCells.size).toBeGreaterThanOrEqual(1);
      for (const cell of eyeCells) {
        const [x, y] = cell.split(',').map(Number);
        expect(lastPaint(paints, x, y)?.color).toBe(palette.eyeColor);
      }
    }
  });

  it('flashes the eyes with the flash color on flash variants', () => {
    for (const type of Object.keys(ANIMAL_PALETTES) as AnimalType[]) {
      const palette = paletteFor(type);
      const normal = render(`${type}-down`, palette);
      const eyeCells = new Set(
        normal.filter(({ color }) => color === palette.eyeColor).map(({ x, y }) => `${x},${y}`),
      );
      const flash = render(`${type}-flash-down`, palette);
      for (const cell of eyeCells) {
        const [x, y] = cell.split(',').map(Number);
        expect(lastPaint(flash, x, y)?.color).toBe(palette.flashColor);
      }
    }
  });

  it('resolves direction and flash from animal state', () => {
    const base = { type: 'frog' as const, direction: { x: 0, y: 0 }, flashTicks: 0 };
    expect(animalSpriteVariantFor(base)).toBe('frog-down');
    expect(animalSpriteVariantFor({ ...base, direction: { x: 0, y: -1 } })).toBe('frog-up');
    expect(animalSpriteVariantFor({ ...base, direction: { x: -1, y: 0 } })).toBe('frog-left');
    expect(animalSpriteVariantFor({ ...base, direction: { x: 1, y: 1 } })).toBe('frog-right');
    expect(animalSpriteVariantFor({ ...base, flashTicks: 2 })).toBe('frog-flash-down');
  });
});
