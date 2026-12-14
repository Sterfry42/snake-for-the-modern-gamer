import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../i18n/i18nManager.js';
import type { LanguageId } from '../../i18n/types.js';
import { getQuestCompletionLines, getQuestDialogue } from '../questDialogue.js';

describe('quest completion dialogue', () => {
  let previousLanguage: LanguageId;

  beforeEach(() => {
    previousLanguage = i18n.getCurrentLanguage();
    i18n.setLanguage('en');
  });

  afterEach(() => i18n.setLanguage(previousLanguage));

  it('provides distinct acknowledgments without replacing the authored offer', () => {
    const quest = { id: 'eat-5-apples', label: 'Five Apples', description: 'Eat five apples' };
    const lines = getQuestCompletionLines(quest);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Five apples');
    expect(lines[0]).not.toBe(lines[1]);
    expect(getQuestDialogue(quest).pages[0]).toContain('settle an argument');
  });

  it('provides two nonempty fallback lines for arbitrary quest IDs in every language', () => {
    const quest = { id: 'future-quest', label: 'Future Work' };
    for (const language of ['en', 'es', 'fr'] as const) {
      i18n.setLanguage(language);
      const lines = getQuestCompletionLines(quest);
      expect(lines).toHaveLength(2);
      expect(lines.every((line) => line.trim().length > 0)).toBe(true);
      expect(lines[0]).toContain(quest.label);
      expect(lines[0]).not.toBe(lines[1]);
    }
  });
});
