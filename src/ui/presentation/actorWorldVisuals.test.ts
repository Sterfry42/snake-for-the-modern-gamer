import { describe, expect, it } from 'vitest';
import type { EnemyInstance } from '../../systems/enemies.js';
import { actorWorldPalette, enemyVisualIdentity } from './actorWorldVisuals.js';

describe('persistent humanoid visual identity', () => {
  it('uses the same resident palette for an enemy shell, including goblin features', () => {
    const identity = { id: 'goblin:known', species: 'goblin', factionId: 'goblin-camps' } as const;
    const enemy: EnemyInstance = {
      id: 'npc-hostile:known',
      actorId: identity.id,
      visualIdentity: identity,
      encounterKind: 'npc-hostile',
      roomId: '0,0,0',
      position: { x: 2, y: 3 },
      fireCooldown: 0,
      moveCooldown: 0,
      aimDirection: { x: 0, y: 1 },
      flashTicks: 0,
    };
    const hostile = enemyVisualIdentity(enemy);
    expect(hostile).toEqual(identity);
    expect(hostile).toBe(identity);
    expect(actorWorldPalette(hostile!)).toEqual(actorWorldPalette(identity));
    expect(actorWorldPalette(identity).ears).toBeGreaterThan(0);
    const wizard = enemyVisualIdentity({ ...enemy, arcaneRole: 'wizard' });
    expect(wizard).toEqual({ ...identity, wizard: true });
    expect(actorWorldPalette(wizard!)).toMatchObject({
      ears: actorWorldPalette(identity).ears,
      hat: 2,
      hatColor: '#8461a1',
    });
    expect(
      enemyVisualIdentity({ ...enemy, visualIdentity: undefined, encounterKind: 'shark' }),
    ).toBeUndefined();
  });
});
