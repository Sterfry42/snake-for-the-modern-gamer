import { expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { getEligibleAppleWeights } from '../../stats/appleSpecial.js';
import { createDefaultSpecialStats } from '../../stats/specialStats.js';
import { AppleRegistry } from '../appleRegistry.js';
import { centerline } from '../../ui/presentation/dimensional.js';

it('unlocks the rare 3D apple on progression even after spending score', () => {
  const config = defaultGameConfig.apples;
  const find = (lifetimeScore: number, score: number, waterOnly = false) =>
    getEligibleAppleWeights(config, createDefaultSpecialStats(), {
      lifetimeScore,
      score,
      waterOnly,
    }).find((entry) => entry.type.id === 'dimensional');
  expect(find(99, 999)).toBeUndefined();
  expect(find(100, 0, true)).toBeUndefined();
  const entry = find(100, 0);
  expect(entry?.weight).toBeCloseTo(0.02);
  if (!entry) throw Error('missing apple');
  const apple = new AppleRegistry(config).createInstance(entry.type, '0,0,0', { x: 1, y: 2 });
  expect(apple.getSnapshot().typeId).toBe('dimensional');
  expect(apple.onConsume()).toEqual({ growth: 1, bonusScore: 0 });
});
it('rounds right angles while keeping the head and tail anchored', () => {
  const path = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
  ];
  const line = centerline(path);
  expect(line[0]).toEqual(path[0]);
  expect(line[line.length - 1]).toEqual(path[2]);
  expect(line).not.toContainEqual(path[1]);
  expect(line[4].x).toBeCloseTo(0.88);
  expect(line[4].y).toBeCloseTo(0.12);
});
