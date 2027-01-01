import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createDefaultSpecialStats } from '../../stats/specialStats.js';
import { getEligibleAppleWeights } from '../../stats/appleSpecial.js';
import { AppleRegistry } from '../appleRegistry.js';
import { createSimpleApple, getSimpleAppleConfig } from '../behaviors/simpleAppleFactory.js';

describe('No Filter Apple', () => {
  it('is configured as an unfiltered buffoonery apple', () => {
    const type = defaultGameConfig.apples.types.find((entry) => entry.id === 'no-filter');
    expect(type?.label).toBe('No Filter Apple');
    expect(type?.behavior).toBe('noFilter');
    expect(type?.spawn.unfiltered).toBe(true);
    // The nominal score gate is present so the unfiltered bypass is observable.
    expect(type?.spawn.scoreThreshold).toBeGreaterThan(0);
  });

  it('skips the score gate and water-only allowlist while other apples stay gated', () => {
    const eligible = getEligibleAppleWeights(
      defaultGameConfig.apples,
      createDefaultSpecialStats(),
      {
        score: 0,
        lifetimeScore: 0,
      },
    );
    const noFilter = eligible.find((entry) => entry.type.id === 'no-filter');
    expect(noFilter?.weight).toBeCloseTo(0.01);
    // Yodel (scoreThreshold 45) must still be gated at score 0.
    expect(eligible.find((entry) => entry.type.id === 'yodel')).toBeUndefined();

    const waterOnly = getEligibleAppleWeights(
      defaultGameConfig.apples,
      createDefaultSpecialStats(),
      {
        score: 0,
        lifetimeScore: 0,
        waterOnly: true,
      },
    );
    expect(waterOnly.find((entry) => entry.type.id === 'no-filter')).toBeDefined();
  });

  it('creates through the registry and pays unfiltered rewards', () => {
    const type = defaultGameConfig.apples.types.find((entry) => entry.id === 'no-filter');
    expect(type).toBeDefined();
    const apple = new AppleRegistry(defaultGameConfig.apples).createInstance(type!, '0,0,0', {
      x: 1,
      y: 2,
    });
    // Simple apples stamp the behavior id (as coldBrew does), not the config type id.
    expect(apple.getSnapshot().typeId).toBe('noFilter');
    expect(apple.onConsume()).toEqual({ growth: 2, bonusScore: 12 });
  });

  it('is available through the simple-apple factory', () => {
    const config = getSimpleAppleConfig('noFilter');
    expect(config).toBeDefined();
    const apple = createSimpleApple(config!, 'room1', { x: 0, y: 0 }, 0xff1493);
    expect(apple.typeId).toBe('noFilter');
    expect(apple.onConsume()).toEqual({ growth: 2, bonusScore: 12 });
  });
});
