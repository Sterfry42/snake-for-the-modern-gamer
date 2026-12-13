import { describe, expect, it } from 'vitest';
import { firearmDirections, getAdvancedFirearm, npcFirearmHeading } from '../firearmCatalog.js';
import { traceProjectileCells } from '../projectileGeometry.js';

describe('advanced firearm geometry', () => {
  it('sweeps every cell of a fast cardinal shot', () => {
    expect(traceProjectileCells({ x: 1, y: 2 }, { x: 5, y: 2 })).toEqual([
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
      { x: 5, y: 2 },
    ]);
  });

  it('cannot tunnel through the sides of a grid corner', () => {
    expect(traceProjectileCells({ x: 1, y: 1 }, { x: 2, y: 2 })).toEqual([
      { x: 2, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ]);
  });

  it('does not cross a tile until continuous flight reaches its boundary', () => {
    expect(traceProjectileCells({ x: 0, y: 0 }, { x: 0.4, y: 0.2 })).toEqual([]);
    expect(traceProjectileCells({ x: 0.4, y: 0.2 }, { x: 0.8, y: 0.4 })).toEqual([{ x: 1, y: 0 }]);
  });

  it('uses the same near-cardinal NPC aim for guards and legacy bandits', () => {
    const shotgun = getAdvancedFirearm('weapon-shotgun')!;
    expect(npcFirearmHeading(shotgun, { x: 1, y: 1 }, { x: 5, y: 2 })).toEqual({ x: 1, y: 0 });
    expect(npcFirearmHeading(shotgun, { x: 1, y: 1 }, { x: 4, y: 4 })).toBeUndefined();
    expect(npcFirearmHeading(shotgun, { x: 1, y: 1 }, { x: 8, y: 1 })).toBeUndefined();
  });

  it('keeps the shotgun cardinal and gives the sniper a free-angle heading', () => {
    const shotgun = getAdvancedFirearm('weapon-shotgun')!;
    const sniper = getAdvancedFirearm('weapon-sniper')!;
    const cardinal = { x: 1, y: 0 };
    const aim = { x: 3, y: 4 };
    const pellets = firearmDirections(shotgun, cardinal, aim);
    expect(pellets).toHaveLength(5);
    expect(pellets[2]).toEqual(cardinal);
    expect(firearmDirections(sniper, cardinal, aim)[0]?.x).toBeCloseTo(0.6);
    expect(firearmDirections(sniper, cardinal, aim)[0]?.y).toBeCloseTo(0.8);
    expect(getAdvancedFirearm('weapon-revolver')).toBeUndefined();
  });
});
