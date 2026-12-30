import type Phaser from 'phaser';
import type { Vector2Like } from '../../core/math.js';
import { clothingFit, type SnakeClothing } from '../../inventory/snakeClothing.js';
import type { RuntimeSpriteFactory } from '../runtimeSpriteFactory.js';
import {
  snakeSpriteRecipe,
  type SnakeSpritePalette,
  type SnakeSpriteVariant,
} from './snakeRecipe.js';

type Canvas = CanvasRenderingContext2D;
type Fit = ReturnType<typeof clothingFit>;
type Piece = 'collar' | 'cape' | 'hem' | 'short' | 'waist' | 'denim' | 'cuff' | 'shorts';
const directions = ['up', 'right', 'down', 'left'];
const bends = ['turn-left-up', 'turn-up-right', 'turn-right-down', 'turn-down-left'];

export function clothingPiece(fit: Fit, gear: SnakeClothing, i: number): Piece | undefined {
  if (!i) return;
  if (gear.cloak && i <= fit.span) {
    if (fit.span === 1) return 'short';
    if (i === 1) return 'collar';
    return i === fit.span ? 'hem' : 'cape';
  }
  if (gear.jeans && i >= fit.waist && i < fit.end) {
    if (fit.span === 1) return 'shorts';
    if (i === fit.waist) return 'waist';
    return i === fit.end - 1 ? 'cuff' : 'denim';
  }
}

const steel = '#909ca5';
const brass = '#cfab68';
const helmets: Record<string, string[]> = {
  'helm-daggerfell': [steel, '#485663', brass],
  'helm-seer': ['#9681af', '#584a6d', '#78c1b7'],
  'helm-sunshade': ['#d3b579', '#88643e', '#ba5b45'],
  'helm-hazard-halo': ['#9fbb75', '#45624b', '#c5dd89'],
  'helm-cave-echo': ['#c59655', '#71553b', '#ffedb1'],
};

// Local coordinates face up. Leave the eye pixels at (2,3) and (5,3) clear.
function helmet(c: Canvas, id: string) {
  const colors = helmets[id];
  if (!colors) return;
  const [metal, shade, gem] = colors;
  c.fillStyle = shade;
  c.fillRect(4, 0, 8, 2);
  c.fillRect(2, 2, 12, 4);
  c.fillRect(2, 6, 2, 5);
  c.fillRect(12, 6, 2, 5);
  c.fillStyle = metal;
  c.fillRect(4, 1, 8, 3);
  c.fillRect(3, 3, 10, 2);
  c.fillRect(2, 5, 1, 5);
  c.fillRect(13, 5, 1, 5);
  c.fillStyle = gem;
  c.fillRect(7, 3, 2, 3);
  c.fillRect(3, 9, 1, 1);
  c.fillRect(12, 9, 1, 1);
}

function footwear(c: Canvas, id: string, variant: SnakeSpriteVariant, reverse: boolean) {
  const turn = variant.startsWith('turn');
  const head = variant.startsWith('head');
  const tail = variant.startsWith('tail');
  const fins = id === 'boots-swim-fins' || id === 'boots-lead-flippers';
  const geta = id === 'boots-geta';
  const quick = id === 'boots-quick';
  const fill = quick ? '#ad5545' : geta ? '#ae794f' : id === 'boots-swim-fins' ? brass : steel;
  for (let side = 0; side < 2; side++) {
    const y = head ? 12 : tail ? 4 : turn ? (side ? 12 : 3) : side ? 6 : 10;
    c.save();
    c.translate(side ? 14 : 2, y);
    if (turn && side) c.rotate(Math.PI / 2);
    if (reverse) c.rotate(Math.PI);
    c.fillStyle = geta ? '#60452e' : '#414048';
    c.fillRect(-2, -3, 4, 6);
    c.fillStyle = fill;
    c.fillRect(-1, -3, 2, 5);
    if (fins) {
      c.fillRect(-2, 1, 4, 2);
      c.fillRect(-1, 3, 2, 1);
    } else {
      c.fillStyle = quick ? '#e0d8be' : geta ? '#843f34' : '#c1c5be';
      c.fillRect(-1, geta ? 0 : -3, 2, 1);
    }
    c.restore();
  }
}

const fabrics: Record<string, string[]> = {
  'cloak-veil': ['#836596', '#563f65', '#bb9cc1'],
  'cloak-firebreak': ['#ae5548', '#733b38', '#d7a366'],
  'cloak-frostguard': ['#62839d', '#40566c', '#d6dfd6'],
};

// Draw from the headward edge to the tailward edge, including around corners.
// The seam remains fixed. Only the free end moves, in integer pixel steps.
function garment(
  c: Canvas,
  piece: Piece,
  cloak: string | undefined,
  bend: boolean,
  reverse: boolean,
  wave: number,
) {
  const denim = piece === 'waist' || piece === 'denim' || piece === 'cuff' || piece === 'shorts';
  const [fill, shade, trim] = denim
    ? ['#506f96', '#324761', '#c8a26d']
    : (fabrics[cloak ?? ''] ?? fabrics['cloak-firebreak']);
  const hem = piece === 'short' || piece === 'hem';
  const collar = piece === 'short' || piece === 'collar';
  const waist = piece === 'waist' || piece === 'shorts';
  const cuff = piece === 'shorts' || piece === 'cuff';
  for (let row = 0; row < 16; row++) {
    const y = reverse ? 15 - row : row;
    const width = hem ? 5 - Math.floor(row / 4) : cuff && row >= 12 ? 4 : 5;
    const offset = hem && row >= 9 ? wave : 0;
    for (let x = -width; x <= width; x++) {
      const a = Math.abs(x);
      if (hem && row >= 14 && a < 1) continue;
      let color = a === width ? shade : fill;
      if (denim) {
        if (!x) color = shade;
        if (a === 4 && row % 4 < 2) color = trim;
        if (waist && row < 4) color = a < 2 ? brass : '#714a38';
        if (waist && row >= 6 && row < 11 && a >= 2 && a <= 4) color = row === 6 ? trim : shade;
        if (cuff && row >= 14) color = '#8298af';
      } else {
        if (x === 2 && a < width) color = shade;
        if ((collar && row < 3) || (hem && row >= 12)) color = trim;
        if (collar && row >= 1 && row <= 4 && a < 2) color = a ? shade : brass;
      }
      c.fillStyle = color;
      const column = 8 + x + offset;
      if (!bend) c.fillRect(column, y, 1, 1);
      else {
        // Fold the strip at the diagonal of the left/up corner.
        const start = Math.floor((Math.min(y, 15 - y) * (column + 1)) / 8);
        const stop = Math.ceil(((Math.min(y, 15 - y) + 1) * (column + 1)) / 8);
        if (y < 8) c.fillRect(column, start, 1, stop - start);
        else c.fillRect(start, column, stop - start, 1);
      }
    }
  }
}

export class SnakeClothingTextures {
  private readonly cache = new Map<string, string>();
  private readonly hems: { sprite: Phaser.GameObjects.Image; frames: string[] }[] = [];
  private phase = 0;

  beginFrame() {
    this.hems.length = 0;
  }

  animate(now: number) {
    const phase = [0, 1, 0, 2][Math.floor(now / 240) % 4];
    if (phase === this.phase) return;
    this.phase = phase;
    for (const { sprite, frames } of this.hems) sprite.setTexture(frames[phase]);
  }

  texture(
    factory: RuntimeSpriteFactory,
    sprite: Phaser.GameObjects.Image,
    base: string,
    size: number,
    palette: SnakeSpritePalette,
    variant: SnakeSpriteVariant,
    gear: SnakeClothing,
    fit: Fit,
    body: readonly Vector2Like[],
    i: number,
  ): string {
    const piece = clothingPiece(fit, gear, i);
    const helm = i === 0 ? gear.helm : undefined;
    if (!piece && !helm && !gear.boots) return base;
    const cloak = i > 0 && i <= fit.span ? gear.cloak : undefined;
    const bend = bends.indexOf(variant);
    const turns =
      bend >= 0
        ? bend
        : variant === 'body-horizontal'
          ? 1
          : variant === 'body-vertical'
            ? 0
            : directions.indexOf(variant.split('-')[1]);
    const prev = body[i - 1];
    const current = body[i];
    const forward = [
      prev?.y < current.y,
      prev?.x > current.x,
      prev?.y > current.y,
      prev?.x < current.x,
    ][turns];
    const reverse = i > 0 && (variant.startsWith('tail') || !forward);
    const key = [base, gear.boots, helm, cloak, piece, reverse].join('|');
    const frame = (wave: number) => {
      const id = key + ':' + wave;
      const cached = this.cache.get(id);
      if (cached) return cached;
      const texture = factory.ensureRecipe<SnakeSpriteVariant, null>(
        {
          id: 'snake-clothed',
          variants: [variant],
          getPaletteKey: () => id,
          draw(c, shape, pixels) {
            snakeSpriteRecipe.draw(c, shape, pixels, palette);
            c.save();
            c.translate(pixels / 2, pixels / 2);
            c.rotate((turns * Math.PI) / 2);
            const unit = Math.max(1, Math.floor(pixels / 8)) / 2;
            c.scale(unit, unit);
            c.translate(-8, -8);
            if (piece) garment(c, piece, cloak, bend >= 0, reverse, wave);
            if (helm) helmet(c, helm);
            if (gear.boots) footwear(c, gear.boots, variant, reverse);
            c.restore();
          },
        },
        size,
        null,
      )[variant];
      this.cache.set(id, texture);
      return texture;
    };
    if (piece !== 'hem' && piece !== 'short') return frame(0);
    const frames = [frame(0), frame(1), frame(-1)];
    this.hems.push({ sprite, frames });
    return frames[this.phase];
  }
}
