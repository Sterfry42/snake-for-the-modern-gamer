import type { QuestPortraitVariant } from '../spriteRecipes/questPortraitRecipe.js';

/** Small dialogue art only. Dating portraits have their own manifest and resolver. */
export function resolveDialoguePortraitVariant(
  portraitId?: string,
  species?: string,
): QuestPortraitVariant {
  if (species === 'moleman' || portraitId?.startsWith('moleman-')) return 'moleman-neutral';
  if (
    species === 'goblin' ||
    species === 'goblinAngel' ||
    portraitId?.startsWith('goblin-') ||
    portraitId?.startsWith('goblin_')
  ) {
    if (portraitId === 'goblin-happy' || portraitId === 'goblin-hostile') return portraitId;
    return 'goblin-neutral';
  }
  switch (portraitId) {
    case 'sage-2':
    case 'sage-3':
    case 'bandit-neutral':
    case 'bandit-hostile':
    case 'cardwright-neutral':
    case 'ocean-fisher-neutral':
    case 'ocean-fisher-happy':
      return portraitId;
    case 'thiefContact':
    case 'thief':
    case 'tanuki-neutral':
      return 'bandit-neutral';
    case 'guard-neutral':
      return 'bandit-hostile';
    case 'shopkeeper-neutral':
    case 'villager-neutral':
    case 'villager-old-neutral':
      return 'sage-2';
    default:
      return 'sage-1';
  }
}
