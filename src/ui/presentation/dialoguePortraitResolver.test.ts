import { describe, expect, it } from 'vitest';
import { resolveDialoguePortraitVariant } from './dialoguePortraitResolver.js';
import { questPortraitRecipe } from '../spriteRecipes/questPortraitRecipe.js';

describe('small dialogue portraits', () => {
  it('never maps a moleman to a human portrait', () => {
    for (const hint of ['moleman-date', 'moleman-foreman', 'sage-1', undefined]) {
      const variant = resolveDialoguePortraitVariant(hint, 'moleman');
      expect(variant).toBe('moleman-neutral');
      expect(questPortraitRecipe.variants).toContain(variant);
    }
  });

  it('respects goblin identity and valid expressions despite legacy hints', () => {
    expect(resolveDialoguePortraitVariant('villager-neutral', 'goblin')).toBe('goblin-neutral');
    expect(resolveDialoguePortraitVariant('goblin-sexy-goblin')).toBe('goblin-neutral');
    expect(resolveDialoguePortraitVariant('goblin-hostile', 'goblin')).toBe('goblin-hostile');
    expect(resolveDialoguePortraitVariant('goblin-happy', 'goblin')).toBe('goblin-happy');
    expect(resolveDialoguePortraitVariant('guard-neutral', 'human')).toBe('bandit-hostile');
  });
});
