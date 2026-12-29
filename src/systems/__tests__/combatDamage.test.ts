import { describe, expect, it } from 'vitest';
import {
  bossHealthForHearts,
  resolveCombatHearts,
  type CombatDamageRequest,
} from '../combatDamage.js';

const base: CombatDamageRequest = {
  target: { kind: 'enemy', id: 'e1', roomId: '0,0,0', position: { x: 1, y: 1 } },
  hearts: 2,
  source: 'spell',
};

describe('combat damage resolution', () => {
  it('applies moon multiplier to player-attributed spells', () => {
    expect(resolveCombatHearts(base, 3)).toBe(6);
    expect(resolveCombatHearts({ ...base, attribution: 'player' }, 1.5)).toBe(3);
  });

  it('ignores moon multiplier for world spells and non-spells', () => {
    expect(resolveCombatHearts({ ...base, attribution: 'world' }, 3)).toBe(2);
    expect(resolveCombatHearts({ ...base, source: 'gun' }, 3)).toBe(2);
    expect(resolveCombatHearts({ ...base, source: 'melee' }, 3)).toBe(2);
  });

  it('converts hearts to boss health at ten per heart', () => {
    expect(bossHealthForHearts(1)).toBe(10);
    expect(bossHealthForHearts(2.5)).toBe(25);
  });
});
