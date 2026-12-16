import { drawThreatRing } from './threatRingRecipe.js';
import { stableStringHashPositive } from '../../core/math.js';
import type { RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';
import type { QuestGiverSpritePalette, QuestGiverSpriteVariant } from './questGiverRecipe.js';
import { fillPixel } from './spriteGeometry.js';

interface ActorFacePalette extends QuestGiverSpritePalette {
  hat: number;
  ears: number;
  hatColor: string;
  shroud?: boolean;
  corporate?: boolean;
  royalArmor?: boolean;
  threatColor?: string;
}

const CANVAS = 14;
const OFFSET = 3;
const HATS = [
  [],
  [
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [5, 1],
    [6, 1],
  ],
  [
    [3, -2],
    [3, -1],
    [4, -1],
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [5, 1],
    [6, 1],
  ],
  [
    [2, -1],
    [3, -1],
    [4, -1],
    [5, -1],
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [5, 1],
    [6, 1],
  ],
] as const;
const EARS = [
  [],
  [
    [-1, 2],
    [0, 2],
    [1, 2],
    [0, 3],
    [1, 3],
    [6, 2],
    [7, 2],
    [8, 2],
    [6, 3],
    [7, 3],
  ],
  [
    [-1, 0],
    [-1, 1],
    [0, 1],
    [0, 2],
    [1, 2],
    [1, 3],
    [8, 0],
    [7, 1],
    [8, 1],
    [6, 2],
    [7, 2],
    [6, 3],
  ],
  [
    [0, 2],
    [1, 2],
    [-1, 3],
    [0, 3],
    [1, 3],
    [-1, 4],
    [6, 2],
    [7, 2],
    [6, 3],
    [7, 3],
    [8, 4],
  ],
  [
    [-1, 0],
    [-1, 1],
    [0, 1],
    [0, 2],
    [1, 2],
    [1, 3],
    [6, 2],
    [7, 2],
    [6, 3],
  ],
] as const;

export function actorFacePalette(
  id: string,
  base: QuestGiverSpritePalette,
  goblin: boolean,
  shroud = false,
): ActorFacePalette {
  const seed = stableStringHashPositive(id + ':face');
  const colors = ['#3d7a2f', '#73964c', '#487d57', '#879a46'];
  const hats = ['#ac874f', '#8461a1', '#a85b4d', '#596572'];
  const shrouds = ['#a23e48', '#49464f', '#66704b', '#967154', '#775587', '#456381'];
  return {
    ...base,
    shroud,
    robeColor: shroud
      ? shrouds[seed % shrouds.length]
      : goblin
        ? colors[seed % colors.length]
        : base.robeColor,
    hat: shroud ? 0 : Math.floor(seed / 16) % HATS.length,
    ears: goblin ? 1 + (Math.floor(seed / 4) % (EARS.length - 1)) : 0,
    hatColor: hats[Math.floor(seed / 64) % hats.length],
    eyeColor: shroud ? '#fff1bd' : base.eyeColor,
  };
}

/** Expand the canvas, never reduce the original eight-pixel face scale. */
export function actorFaceTextureSize(baseSize: number): number {
  return Math.max(1, Math.floor(baseSize / 8)) * CANVAS;
}

export function buildActorFacePixels(
  palette: ActorFacePalette,
  variant: QuestGiverSpriteVariant,
): Map<string, string> {
  const colors = new Map<string, string>();
  const put = (x: number, y: number, color: string) => colors.set(`${x},${y}`, color);
  for (let y = 2; y <= 5; y += 1) {
    for (let x = 2; x <= 5; x += 1) put(x, y, palette.robeColor);
  }
  for (const [x, y] of EARS[palette.ears] ?? []) put(x, y, palette.robeColor);
  for (const [x, y] of HATS[palette.hat] ?? []) put(x, y, palette.hatColor);

  const pixels = new Map<string, string>();
  for (const key of colors.keys()) {
    const [x, y] = key.split(',').map(Number);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      pixels.set(`${x + dx},${y + dy}`, palette.outlineColor);
    }
  }
  for (const [key, color] of colors) pixels.set(key, color);
  if (palette.shroud) {
    for (let x = 2; x <= 5; x += 1) pixels.set(`${x},3`, palette.outlineColor);
  }
  // The face is sacred: accessory layers cannot overwrite these landmarks.
  for (const x of [2, 5]) {
    pixels.set(`${x},3`, variant === 'blink' ? palette.outlineColor : palette.eyeColor);
  }
  if (palette.royalArmor) {
    // Steel helmet, raised gold crest, shoulder plates, and a red royal sash.
    for (let x = 1; x <= 6; x += 1) {
      pixels.set(`${x},1`, palette.outlineColor);
      pixels.set(`${x},2`, '#b7c4cf');
      pixels.set(`${x},6`, palette.outlineColor);
    }
    pixels.set('3,0', palette.trimColor);
    pixels.set('4,0', palette.trimColor);
    pixels.set('1,3', '#8c9eae');
    pixels.set('6,3', '#8c9eae');
    pixels.set('1,4', '#657688');
    pixels.set('6,4', '#657688');
    for (let y = 7; y <= 8; y += 1) {
      for (let x = 1; x <= 6; x += 1) pixels.set(`${x},${y}`, '#8596a5');
      pixels.set(`${y - 4},${y}`, '#a84243');
    }
    pixels.set('3,8', palette.trimColor);
    pixels.set('4,8', palette.trimColor);
  }
  if (palette.corporate) {
    // White shirt, bright tie, lanyard badge and a headset microphone.
    for (const [x, y] of [
      [2, 6],
      [5, 6],
      [1, 7],
      [6, 7],
      [2, 7],
      [5, 7],
      [2, 8],
      [5, 8],
    ])
      pixels.set(`${x},${y}`, palette.outlineColor);
    pixels.set('3,6', '#f5f1e9');
    pixels.set('4,6', '#f5f1e9');
    pixels.set('3,7', palette.trimColor);
    pixels.set('4,7', '#f5f1e9');
    pixels.set('3,8', palette.trimColor);
    pixels.set('4,8', palette.robeColor);
    pixels.set('5,7', '#f5d36a');
    pixels.set('6,3', palette.outlineColor);
    pixels.set('6,4', palette.outlineColor);
    pixels.set('5,4', '#b4c4d5');
  }
  for (const x of [3, 4]) {
    pixels.set(`${x},5`, palette.shroud ? palette.robeColor : palette.trimColor);
  }
  return pixels;
}

export const actorFaceSpriteRecipe: RuntimeSpriteRecipe<QuestGiverSpriteVariant, ActorFacePalette> =
  {
    id: 'actor-face',
    variants: ['idle', 'blink'],
    getPaletteKey(palette) {
      return [
        palette.robeColor,
        palette.trimColor,
        palette.outlineColor,
        palette.eyeColor,
        palette.hat,
        palette.ears,
        palette.hatColor,
        palette.shroud ? 'shroud' : 'face',
        palette.corporate ? 'corporate' : '',
        palette.royalArmor ? 'royal-armor' : '',
        palette.threatColor ?? '',
      ].join('-');
    },
    draw(context, variant, size, palette) {
      const pixelSize = Math.max(1, Math.floor(size / CANVAS));
      context.save();
      context.imageSmoothingEnabled = false;
      for (const [key, color] of buildActorFacePixels(palette, variant)) {
        const [x, y] = key.split(',').map(Number);
        fillPixel(context, x + OFFSET, y + OFFSET, pixelSize, color);
      }
      if (palette.threatColor) drawThreatRing(context, size, palette.threatColor);
      context.restore();
    },
  };
