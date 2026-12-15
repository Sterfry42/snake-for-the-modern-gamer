import type { ActorActivityPropKind } from '../../actors/actorActivityProps.js';
import type { RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';

export type ActorActivityPropVariant = ActorActivityPropKind;

export interface ActorActivityPropPalette {
  outlineColor: string;
  metalColor: string;
  leatherColor: string;
  clothColor: string;
  accentColor: string;
}

const VARIANTS: readonly ActorActivityPropVariant[] = [
  'sword',
  'bow',
  'firearm',
  'shotgun',
  'rifle',
  'machine-gun',
  'merchant-bag',
  'beer-mug',
  'cards',
  'map-compass',
  'potion-flask',
  'firebolt',
  'chef-knife',
  'training-dumbbell',
  'tool',
  'shield',
  'fishing-rod',
];

export const actorActivityPropRecipe: RuntimeSpriteRecipe<
  ActorActivityPropVariant,
  ActorActivityPropPalette
> = {
  id: 'actor-activity-prop',
  variants: VARIANTS,
  getPaletteKey(palette): string {
    return [
      palette.outlineColor,
      palette.metalColor,
      palette.leatherColor,
      palette.clothColor,
      palette.accentColor,
    ].join('-');
  },
  draw(context, variant, size, palette): void {
    context.save();
    context.imageSmoothingEnabled = false;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.clearRect(0, 0, size, size);

    switch (variant) {
      case 'sword':
        drawSword(context, size, palette);
        break;
      case 'bow':
        drawBow(context, size, palette);
        break;
      case 'firearm':
      case 'shotgun':
      case 'rifle':
      case 'machine-gun':
        drawFirearm(context, size, palette, variant);
        break;
      case 'merchant-bag':
        drawBag(context, size, palette);
        break;
      case 'beer-mug':
        drawBeerMug(context, size, palette);
        break;
      case 'cards':
        drawCards(context, size, palette);
        break;
      case 'map-compass':
        drawMapCompass(context, size, palette);
        break;
      case 'potion-flask':
        drawPotionFlask(context, size, palette);
        break;
      case 'firebolt':
        context.fillStyle = palette.outlineColor;
        context.beginPath();
        context.arc(size * 0.5, size * 0.5, size * 0.39, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#f07832';
        context.beginPath();
        context.arc(size * 0.5, size * 0.5, size * 0.31, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#ffe49a';
        context.beginPath();
        context.arc(size * 0.53, size * 0.47, size * 0.16, 0, Math.PI * 2);
        context.fill();
        break;
      case 'chef-knife':
        drawChefKnife(context, size, palette);
        break;
      case 'training-dumbbell':
        drawTrainingDumbbell(context, size, palette);
        break;
      case 'tool':
        drawTool(context, size, palette);
        break;
      case 'shield':
        drawShield(context, size, palette);
        break;
      case 'fishing-rod':
        drawFishingRod(context, size, palette);
        break;
    }

    context.restore();
  },
};

function drawSword(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.strokeStyle = palette.outlineColor;
  context.lineWidth = Math.max(2, size * 0.14);
  context.beginPath();
  context.moveTo(size * 0.22, size * 0.78);
  context.lineTo(size * 0.76, size * 0.24);
  context.stroke();
  context.strokeStyle = palette.metalColor;
  context.lineWidth = Math.max(1, size * 0.08);
  context.stroke();
  context.strokeStyle = palette.leatherColor;
  context.lineWidth = Math.max(2, size * 0.16);
  context.beginPath();
  context.moveTo(size * 0.18, size * 0.62);
  context.lineTo(size * 0.38, size * 0.82);
  context.stroke();
}

function drawBow(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.strokeStyle = palette.outlineColor;
  context.lineWidth = Math.max(2, size * 0.12);
  context.beginPath();
  context.arc(size * 0.5, size * 0.5, size * 0.34, -1.35, 1.35);
  context.stroke();
  context.strokeStyle = palette.leatherColor;
  context.lineWidth = Math.max(1, size * 0.08);
  context.stroke();
  context.strokeStyle = palette.metalColor;
  context.lineWidth = Math.max(1, size * 0.05);
  context.beginPath();
  context.moveTo(size * 0.42, size * 0.17);
  context.lineTo(size * 0.42, size * 0.83);
  context.stroke();
}

function drawFirearm(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
  variant: 'firearm' | 'shotgun' | 'rifle' | 'machine-gun',
): void {
  const pistol = variant === 'firearm';
  context.save();
  context.translate(size * 0.5, size * 0.5);
  context.rotate(-0.35);
  context.scale(size, size);
  context.fillStyle = palette.outlineColor;
  context.fillRect(-0.4, -0.15, 0.84, 0.27);
  context.fillRect(pistol ? -0.31 : -0.13, 0.06, 0.18, 0.29);
  context.fillStyle = palette.metalColor;
  context.fillRect(pistol ? -0.3 : -0.13, -0.09, pistol ? 0.66 : 0.53, 0.14);
  context.fillStyle = palette.leatherColor;
  context.fillRect(pistol ? -0.26 : -0.36, 0.12, pistol ? 0.09 : 0.18, pistol ? 0.17 : 0.08);
  if (!pistol) {
    context.fillRect(-0.36, -0.08, 0.2, 0.13);
    if (variant === 'shotgun') {
      context.fillRect(0.02, 0.02, 0.29, 0.1);
    } else if (variant === 'rifle') {
      context.fillStyle = palette.outlineColor;
      context.fillRect(-0.06, -0.28, 0.3, 0.11);
      context.fillStyle = palette.metalColor;
      context.fillRect(-0.02, -0.25, 0.22, 0.05);
    } else {
      context.fillStyle = palette.outlineColor;
      context.fillRect(0.04, 0.06, 0.18, 0.28);
      context.fillStyle = palette.metalColor;
      context.fillRect(0.08, 0.12, 0.1, 0.17);
    }
  }
  context.restore();
}

function drawBag(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.fillRect(size * 0.2, size * 0.34, size * 0.6, size * 0.46);
  context.fillStyle = palette.leatherColor;
  context.fillRect(size * 0.26, size * 0.4, size * 0.48, size * 0.34);
  context.strokeStyle = palette.outlineColor;
  context.lineWidth = Math.max(1, size * 0.08);
  context.beginPath();
  context.arc(size * 0.5, size * 0.42, size * 0.18, Math.PI, 0);
  context.stroke();
  context.fillStyle = palette.accentColor;
  context.fillRect(size * 0.45, size * 0.52, size * 0.1, size * 0.1);
}

function drawBeerMug(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.fillRect(size * 0.22, size * 0.28, size * 0.48, size * 0.54);
  context.fillStyle = palette.accentColor;
  context.fillRect(size * 0.3, size * 0.36, size * 0.32, size * 0.36);
  context.strokeStyle = palette.outlineColor;
  context.lineWidth = Math.max(2, size * 0.1);
  context.strokeRect(size * 0.64, size * 0.42, size * 0.2, size * 0.24);
  context.fillStyle = palette.clothColor;
  context.fillRect(size * 0.26, size * 0.2, size * 0.4, size * 0.16);
}

function drawCards(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.save();
  context.translate(size * 0.5, size * 0.5);
  context.rotate(-0.22);
  drawCard(context, size, palette, -size * 0.2, -size * 0.28);
  context.rotate(0.42);
  drawCard(context, size, palette, -size * 0.08, -size * 0.24);
  context.restore();
}

function drawCard(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
  x: number,
  y: number,
): void {
  context.fillStyle = palette.outlineColor;
  context.fillRect(x, y, size * 0.34, size * 0.5);
  context.fillStyle = palette.clothColor;
  context.fillRect(x + size * 0.04, y + size * 0.04, size * 0.26, size * 0.42);
  context.fillStyle = palette.accentColor;
  context.fillRect(x + size * 0.12, y + size * 0.16, size * 0.1, size * 0.1);
}

function drawMapCompass(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.fillRect(size * 0.18, size * 0.24, size * 0.62, size * 0.48);
  context.fillStyle = palette.clothColor;
  context.fillRect(size * 0.24, size * 0.3, size * 0.5, size * 0.36);
  context.strokeStyle = palette.leatherColor;
  context.lineWidth = Math.max(1, size * 0.04);
  context.beginPath();
  context.moveTo(size * 0.34, size * 0.32);
  context.lineTo(size * 0.4, size * 0.66);
  context.moveTo(size * 0.58, size * 0.3);
  context.lineTo(size * 0.52, size * 0.66);
  context.stroke();
  context.fillStyle = palette.accentColor;
  context.beginPath();
  context.moveTo(size * 0.64, size * 0.42);
  context.lineTo(size * 0.7, size * 0.56);
  context.lineTo(size * 0.58, size * 0.54);
  context.closePath();
  context.fill();
}

function drawTool(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.strokeStyle = palette.outlineColor;
  context.lineWidth = Math.max(2, size * 0.14);
  context.beginPath();
  context.moveTo(size * 0.24, size * 0.76);
  context.lineTo(size * 0.72, size * 0.28);
  context.stroke();
  context.strokeStyle = palette.metalColor;
  context.lineWidth = Math.max(1, size * 0.08);
  context.stroke();
  context.fillStyle = palette.leatherColor;
  context.fillRect(size * 0.18, size * 0.68, size * 0.2, size * 0.16);
  context.fillStyle = palette.metalColor;
  context.fillRect(size * 0.62, size * 0.18, size * 0.22, size * 0.16);
}

function drawPotionFlask(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.fillRect(size * 0.38, size * 0.16, size * 0.24, size * 0.22);
  context.fillRect(size * 0.24, size * 0.36, size * 0.52, size * 0.44);
  context.fillStyle = palette.metalColor;
  context.fillRect(size * 0.42, size * 0.18, size * 0.16, size * 0.2);
  context.fillStyle = palette.accentColor;
  context.fillRect(size * 0.3, size * 0.48, size * 0.4, size * 0.24);
  context.fillStyle = palette.clothColor;
  context.fillRect(size * 0.36, size * 0.4, size * 0.28, size * 0.08);
}

function drawChefKnife(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.beginPath();
  context.moveTo(size * 0.2, size * 0.66);
  context.lineTo(size * 0.7, size * 0.18);
  context.lineTo(size * 0.82, size * 0.3);
  context.lineTo(size * 0.34, size * 0.78);
  context.closePath();
  context.fill();
  context.fillStyle = palette.metalColor;
  context.beginPath();
  context.moveTo(size * 0.34, size * 0.62);
  context.lineTo(size * 0.68, size * 0.28);
  context.lineTo(size * 0.74, size * 0.34);
  context.lineTo(size * 0.4, size * 0.68);
  context.closePath();
  context.fill();
  context.fillStyle = palette.leatherColor;
  context.fillRect(size * 0.16, size * 0.66, size * 0.22, size * 0.16);
}

function drawTrainingDumbbell(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.fillRect(size * 0.2, size * 0.32, size * 0.14, size * 0.36);
  context.fillRect(size * 0.66, size * 0.32, size * 0.14, size * 0.36);
  context.fillRect(size * 0.28, size * 0.42, size * 0.44, size * 0.16);
  context.fillStyle = palette.metalColor;
  context.fillRect(size * 0.24, size * 0.38, size * 0.08, size * 0.24);
  context.fillRect(size * 0.68, size * 0.38, size * 0.08, size * 0.24);
  context.fillStyle = palette.accentColor;
  context.fillRect(size * 0.42, size * 0.45, size * 0.16, size * 0.1);
}

function drawShield(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.fillStyle = palette.outlineColor;
  context.beginPath();
  context.moveTo(size * 0.5, size * 0.16);
  context.lineTo(size * 0.78, size * 0.28);
  context.lineTo(size * 0.68, size * 0.72);
  context.lineTo(size * 0.5, size * 0.86);
  context.lineTo(size * 0.32, size * 0.72);
  context.lineTo(size * 0.22, size * 0.28);
  context.closePath();
  context.fill();
  context.fillStyle = palette.clothColor;
  context.fillRect(size * 0.36, size * 0.3, size * 0.28, size * 0.42);
  context.fillStyle = palette.accentColor;
  context.fillRect(size * 0.47, size * 0.24, size * 0.06, size * 0.52);
}

function drawFishingRod(
  context: CanvasRenderingContext2D,
  size: number,
  palette: ActorActivityPropPalette,
): void {
  context.strokeStyle = palette.outlineColor;
  context.lineWidth = Math.max(2, size * 0.1);
  context.beginPath();
  context.moveTo(size * 0.24, size * 0.82);
  context.lineTo(size * 0.76, size * 0.18);
  context.stroke();
  context.strokeStyle = palette.leatherColor;
  context.lineWidth = Math.max(1, size * 0.06);
  context.stroke();
  context.strokeStyle = palette.metalColor;
  context.lineWidth = Math.max(1, size * 0.04);
  context.beginPath();
  context.moveTo(size * 0.72, size * 0.22);
  context.quadraticCurveTo(size * 0.86, size * 0.48, size * 0.62, size * 0.62);
  context.stroke();
}
