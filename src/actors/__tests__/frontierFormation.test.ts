import { describe, expect, it } from 'vitest';
import { frontierFormation, frontierFormationSlot, reserveFrontierSlot } from '../frontierFormation.js';

describe('frontier formation geometry', () => {
  it('places guards on opposite flanks, behind a leader heading east', () => {
    const leader = { x: 8, y: 8 };
    const heading = { x: 1, y: 0 };
    expect(frontierFormationSlot(leader, heading, 1, frontierFormation('guard'))).toEqual({ x: 6, y: 7 });
    expect(frontierFormationSlot(leader, heading, 2, frontierFormation('guard'))).toEqual({ x: 6, y: 9 });
  });

  it('keeps civilian members in single file and bandits further apart', () => {
    expect(frontierFormationSlot({ x: 8, y: 8 }, { x: 0, y: -1 }, 2, 'column')).toEqual({ x: 8, y: 12 });
    expect(frontierFormationSlot({ x: 8, y: 8 }, { x: 1, y: 0 }, 1, 'loose')).toEqual({ x: 5, y: 6 });
  });

  it('reserves distinct alternatives and declines when no tile is walkable', () => {
    const reserved = new Set<string>();
    const valid = (position: { x: number; y: number }) => position.y === 3 && position.x > 3;
    expect(reserveFrontierSlot({ x: 3, y: 3 }, reserved, valid)).toEqual({ x: 4, y: 3 });
    expect(reserveFrontierSlot({ x: 3, y: 3 }, reserved, valid)).toEqual({ x: 5, y: 3 });
    expect(reserveFrontierSlot({ x: 3, y: 3 }, reserved, () => false)).toBeUndefined();
  });
});
