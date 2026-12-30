import type Phaser from 'phaser';
import type { Vector2Like } from '../../core/math.js';
import { clothingFit, footwearAt, type SnakeClothing } from '../../inventory/snakeClothing.js';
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
  return undefined;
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

function gloves(c: Canvas, id: string) {
  const pick = id.endsWith('_pickaxe');
  const bat = id.startsWith('baseball-bat');
  const mason = id === 'gloves-mason';
  const accent =
    id === 'diamond_pickaxe'
      ? '#78cfc8'
      : id.startsWith('wooden')
        ? '#ad7958'
        : id.startsWith('stone')
          ? '#727379'
          : id.endsWith('master') || id.endsWith('champion')
            ? brass
            : steel;
  for (const x of [0, 12]) {
    c.fillStyle = '#503e32';
    c.fillRect(x, 10, 4, 5);
    c.fillStyle = mason ? '#c99962' : '#956644';
    c.fillRect(x, 10, 4, 3);
    c.fillRect(x === 0 ? 3 : 12, 11, 1, 3);
    c.fillStyle = brass;
    c.fillRect(x, 13, 4, 1);
  }
  if (mason) return;
  c.fillStyle = '#775439';
  c.fillRect(15, 4, 1, 8);
  if (pick) {
    c.fillStyle = accent;
    c.fillRect(12, 4, 4, 1);
    c.fillRect(12, 5, 1, 1);
  } else if (bat) {
    c.fillStyle = id.endsWith('alder') ? '#ac7256' : '#c8a279';
    c.fillRect(14, 2, 2, 6);
    c.fillStyle = accent;
    c.fillRect(14, 3, 2, 1);
  } else {
    c.fillStyle = id.endsWith('carpenter') ? '#be9369' : accent;
    c.fillRect(14, 2, 2, 2);
    c.fillRect(14, 4, 1, 4);
    c.fillStyle = '#bd5545';
    c.fillRect(13, 7, 2, 1);
  }
}

function ornaments(
  c: Canvas,
  amulet?: string,
  ring?: string,
  belt?: string,
  back?: string,
  device?: string,
) {
  const ink = '#303239';
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  if (back === 'rain-umbrella') {
    box('#805e46', 8, 7, 1, 8);
    box(ink, 1, 5, 14, 5);
    box(ink, 3, 3, 10, 3);
    box(ink, 5, 2, 6, 2);
    box('#545d70', 2, 6, 12, 3);
    box('#545d70', 4, 4, 8, 3);
    box('#828795', 7, 3, 2, 6);
  } else if (back === 'cloak-furoshiki') {
    box('#4c3c55', 3, 3, 10, 10);
    box('#916b93', 4, 4, 8, 8);
    box('#ceb9ae', 7, 3, 2, 10);
    box('#ceb9ae', 3, 7, 10, 2);
    box('#775078', 6, 6, 4, 4);
  }
  if (amulet) {
    for (let i = 0; i < 5; i++) {
      box(brass, 2 + i, 1 + i, 2, 1);
      box(brass, 12 - i, 1 + i, 2, 1);
    }
    box(ink, 6, 5, 5, 5);
    if (amulet === 'amulet-baby-bottle') {
      box('#ebdfc8', 7, 5, 3, 5);
      box('#d59395', 7, 4, 3, 2);
    } else if (amulet === 'amulet-lantern') {
      box('#f3ce79', 7, 6, 3, 3);
      box(brass, 6, 9, 5, 1);
    } else if (amulet === 'amulet-scavenger') {
      box('#dbc79d', 7, 6, 3, 2);
      box('#dbc79d', 8, 8, 1, 2);
    } else {
      const gem = amulet === 'amulet-phoenix' ? '#d36c40' : '#74cad0';
      box(gem, 7, 6, 3, 3);
      box(gem, 8, 5, 1, 5);
    }
  }
  if (belt) {
    box('#513d30', 2, 8, 12, 4);
    box('#906448', 2, 9, 12, 2);
    box(brass, 6, 8, 4, 4);
    if (belt === 'belt-regenerator') box('#629967', 7, 9, 2, 2);
    if (belt === 'belt-smuggler-cache')
      for (const x of [2, 10]) {
        box('#664735', x, 7, 4, 6);
        box(brass, x + 1, 9, 2, 1);
      }
    if (belt === 'belt-radio') {
      box(ink, 5, 7, 6, 6);
      box(ink, 10, 4, 1, 3);
      box(steel, 6, 8, 4, 1);
      box(steel, 6, 10, 3, 2);
    }
  }
  if (device) {
    const x = back || amulet ? 1 : 5;
    if (device === 'weapon-binoculars') {
      for (const dx of [0, 4]) {
        box(ink, x + dx, 5, 3, 6);
        box('#7daeb8', x + dx, 5, 3, 2);
      }
      box(ink, x + 3, 7, 1, 2);
    } else if (device === 'weapon-gopro') {
      box(ink, x, 5, 6, 5);
      box(steel, x + 1, 6, 4, 3);
      box('#366079', x + 3, 6, 2, 2);
    } else {
      box(ink, x, 4, 5, 8);
      box('#76a6ae', x + 1, 5, 3, 5);
      box(steel, x + 2, 10, 1, 1);
    }
  }
  if (ring) {
    box(ink, 4, 3, 8, 4);
    box(ring === 'ring-seismic' ? steel : brass, 4, 4, 8, 2);
    box(
      ring === 'ring-back-alley-dividend'
        ? '#529079'
        : ring === 'ring-ledger'
          ? '#efcd81'
          : '#ca7045',
      7,
      3,
      2,
      3,
    );
  }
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
    const feet = footwearAt(gear, i);
    const last = body.length - 1;
    const amulet = i === 1 ? gear.amulet : undefined;
    const ring = i === last && i > 0 ? gear.ring : undefined;
    const belt = i === fit.waist && i > 0 ? gear.belt : undefined;
    const back = i === Math.max(1, Math.min(2, last - 1)) ? gear.back : undefined;
    const device = i === Math.max(1, Math.min(3, last - 1)) ? gear.accessory : undefined;
    if (!piece && !helm && !feet && !amulet && !ring && !belt && !back && !device) return base;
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
    const key = [base, feet, helm, cloak, piece, reverse, amulet, ring, belt, back, device].join(
      '|',
    );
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
            if (feet) {
              if (!i && gear.gloves) gloves(c, feet);
              else footwear(c, feet, variant, reverse);
            }
            ornaments(c, amulet, ring, belt, back, device);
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
