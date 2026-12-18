import type { ActorVisualIdentity } from '../../actors/actorVisualIdentity.js';
import { stableStringHashPositive } from '../../core/math.js';
import { withBanditArcana, type EnemyInstance } from '../../systems/enemies.js';
import { isMaskedBanditEnemy } from './entityThreat.js';
import type { RuntimeSpriteFactory, RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';
import {
  actorFacePalette,
  actorFaceSpriteRecipe,
  actorFaceTextureSize,
} from '../spriteRecipes/actorFaceRecipe.js';
import { molemanSpriteRecipe } from '../spriteRecipes/molemanRecipe.js';
import type { QuestGiverSpritePalette } from '../spriteRecipes/questGiverRecipe.js';

const HUMAN_PALETTES: QuestGiverSpritePalette[] = [
  { robeColor: '#536d94', trimColor: '#d4e4ff', outlineColor: '#182338', eyeColor: '#fffdf5' },
  { robeColor: '#6d5a48', trimColor: '#e7c89a', outlineColor: '#241a12', eyeColor: '#fff4e0' },
  { robeColor: '#4d7b5e', trimColor: '#cfeec8', outlineColor: '#163020', eyeColor: '#f4fff0' },
  { robeColor: '#7a4e82', trimColor: '#f0d8a0', outlineColor: '#25132d', eyeColor: '#fff8e5' },
];
const GOBLIN = {
  robeColor: '#3d7a2f',
  trimColor: '#b6ff6a',
  outlineColor: '#10220b',
  eyeColor: '#f8ffd0',
};
const MOLEMAN = {
  furColor: '#5b4630',
  bellyColor: '#e0c089',
  clawColor: '#fff2ba',
  helmetColor: '#54706f',
  outlineColor: '#1b130c',
  eyeColor: '#fff7cf',
};

export function actorWorldPalette(identity: ActorVisualIdentity) {
  const goblin = identity.species === 'goblin' || identity.factionId === 'goblin-camps';
  const shroud = identity.factionId === 'bandits' || identity.role === 'bandit';
  const base = goblin
    ? GOBLIN
    : HUMAN_PALETTES[stableStringHashPositive(identity.id) % HUMAN_PALETTES.length]!;
  const palette = actorFacePalette(identity.id, base, goblin, shroud);
  if (
    identity.species === 'human' &&
    (identity.role === 'guard' || identity.role === 'gateGuard')
  ) {
    return {
      ...palette,
      robeColor: '#788a9b',
      trimColor: '#d9b55f',
      outlineColor: '#202b38',
      hat: 0,
      ears: 0,
      royalArmor: true,
    };
  }
  if (identity.id.startsWith('customer-service:')) {
    const division = identity.id.split(':')[1]?.split('-')[0];
    const accents: Record<string, string> = {
      grocery: '#71ce8b',
      healthcare: '#55cbd2',
      telecom: '#8da9ff',
      banking: '#efbd50',
      insurance: '#b691df',
      airline: '#dd765d',
      utilities: '#e7df55',
    };
    return {
      ...palette,
      robeColor: '#58677e',
      outlineColor: '#182334',
      trimColor: accents[division ?? ''] ?? '#d4e4ff',
      hat: 0,
      ears: 0,
      corporate: true,
    };
  }
  return identity.wizard ? { ...palette, hat: 2, hatColor: '#8461a1' } : palette;
}

export function enemyVisualIdentity(enemy: EnemyInstance): ActorVisualIdentity | undefined {
  if (enemy.visualIdentity) {
    if (!enemy.visualIdentity.wizard && withBanditArcana(enemy).arcaneRole === 'wizard') {
      return { ...enemy.visualIdentity, wizard: true };
    }
    return enemy.visualIdentity;
  }
  if (enemy.encounterKind === 'goblin') {
    return { id: enemy.actorId ?? enemy.id, species: 'goblin', factionId: 'goblin-camps' };
  }
  if (
    enemy.encounterKind === 'enemy' ||
    enemy.encounterKind === 'npc-hostile' ||
    enemy.encounterKind === 'duelist'
  ) {
    const bandit = isMaskedBanditEnemy(enemy);
    const identity: ActorVisualIdentity = {
      id: enemy.actorId ?? enemy.id,
      species: 'human',
      factionId: bandit ? 'bandits' : undefined,
    };
    if (withBanditArcana(enemy).arcaneRole === 'wizard') identity.wizard = true;
    return identity;
  }
  return undefined;
}

export function actorWorldTextureSize(identity: ActorVisualIdentity, cell: number): number {
  return identity.species === 'moleman'
    ? Math.max(18, Math.floor(cell * 0.92))
    : actorFaceTextureSize(Math.max(16, Math.floor(cell * 0.84)));
}

export function ensureActorWorldTextures(
  factory: RuntimeSpriteFactory,
  identity: ActorVisualIdentity,
  cell: number,
  threatColor?: string,
): { idle: string; blink: string; dig?: string } {
  const size = actorWorldTextureSize(identity, cell);
  return identity.species === 'moleman'
    ? factory.ensureRecipe(molemanSpriteRecipe, size, { ...MOLEMAN, threatColor })
    : factory.ensureRecipe(actorFaceSpriteRecipe, size, {
        ...actorWorldPalette(identity),
        threatColor,
      });
}

interface RemainsPalette {
  identity: ActorVisualIdentity;
  kind: 'body' | 'grave';
  hasLoot: boolean;
  facing: number;
}

const remainsRecipe: RuntimeSpriteRecipe<'still', RemainsPalette> = {
  id: 'actor-remains',
  variants: ['still'],
  getPaletteKey({ identity, kind, hasLoot, facing }) {
    // Cache by finite visual traits, not by actor ID.
    const palette = actorWorldPalette(identity);
    const face =
      identity.species === 'moleman' && kind === 'body'
        ? 'moleman'
        : actorFaceSpriteRecipe.getPaletteKey(palette);
    return [face, kind, hasLoot, facing].join(':');
  },
  draw(context, _variant, size, { identity, kind, hasLoot, facing }) {
    const palette = actorWorldPalette(identity);
    const unit = Math.max(1, Math.floor(size / 14));
    const origin = Math.floor((size - unit * 14) / 2);
    const pixel = (x: number, y: number, w: number, h: number, color: string) => {
      context.fillStyle = color;
      context.fillRect(origin + x * unit, origin + y * unit, w * unit, h * unit);
    };
    if (kind === 'grave') {
      pixel(2, 10, 10, 3, '#72523b');
      pixel(4, 3, 6, 8, '#383d3d');
      pixel(5, 2, 4, 8, '#a7aaa3');
      pixel(4, 4, 6, 6, '#858c87');
      pixel(5, 5, 4, 1, palette.robeColor);
      pixel(6, 7, 2, 1, '#535b58');
      return;
    }
    pixel(1, 10, 12, 1, '#252827');
    context.save();
    if (facing === 3) {
      context.translate(size, 0);
      context.scale(-1, 1);
    }
    if (identity.species === 'moleman') {
      context.translate(size / 2, size / 2);
      context.rotate(Math.PI / 2);
      context.scale(0.9, 0.78);
      context.translate(-size / 2, -size / 2);
      molemanSpriteRecipe.draw(context, 'blink', size, MOLEMAN);
    } else {
      // A prone body has its own silhouette while retaining the exact face,
      // shroud, ears and hat from the living actor recipe.
      pixel(5, 5, 6, 5, palette.outlineColor);
      pixel(6, 6, 4, 3, palette.robeColor);
      pixel(5, 7, 4, 1, palette.trimColor);
      pixel(10, 5, 3, 2, palette.outlineColor);
      pixel(10, 8, 3, 2, palette.outlineColor);
      pixel(10, 6, 2, 1, palette.robeColor);
      pixel(10, 8, 2, 1, palette.robeColor);
      context.translate(-size * 0.08, size * 0.12);
      context.scale(0.72, 0.72);
      actorFaceSpriteRecipe.draw(context, 'blink', size, palette);
    }
    context.restore();
    if (hasLoot) {
      pixel(10, 9, 2, 2, '#a17d39');
      pixel(10, 9, 1, 1, '#f1d087');
    }
  },
};

export function ensureActorRemainsTexture(
  factory: RuntimeSpriteFactory,
  identity: ActorVisualIdentity,
  kind: 'body' | 'grave',
  hasLoot: boolean,
  cell: number,
): string {
  const facing = stableStringHashPositive(identity.id + ':remains') % 2 === 0 ? 1 : 3;
  return factory.ensureRecipe(remainsRecipe, actorWorldTextureSize(identity, cell), {
    identity,
    kind,
    hasLoot: kind === 'body' && hasLoot,
    facing: kind === 'body' ? facing : 0,
  }).still;
}
