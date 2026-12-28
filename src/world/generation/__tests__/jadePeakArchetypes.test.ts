import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../../config/gameConfig.js';
import { createRng } from '../../../core/rng.js';
import { RoomGenerator } from '../../roomGenerator.js';
import { createWorldGenerationIdentity } from '../worldGenerationIdentity.js';
import { RoomArchetypeOperations } from '../stages/roomArchetypeOperations.js';
import { SafetyOperations } from '../stages/safetyOperations.js';

describe('Jade Peak archetype generation', () => {
  it('preserves spawn-protected entrance cells in an onsen village', () => {
    const grid = { ...defaultGameConfig.grid, cols: 12, rows: 12 };
    const identity = createWorldGenerationIdentity('onsen-entrance-regression');
    const generator = new RoomGenerator(
      grid,
      defaultGameConfig.world,
      createRng('onsen-entrance-regression'),
      identity,
    );
    const context = generator.createGenerationContext('0,-7,0', grid);
    context.isJadePeak = true;
    context.spawnGuard = new SafetyOperations(defaultGameConfig.world).createSpawnGuard(
      defaultGameConfig.world.originRoomId,
    );
    new RoomArchetypeOperations(defaultGameConfig.world, () => 0.99).apply(context);

    expect(context.archetype?.id).toBe('onsen-village');
    expect(context.spawnGuard?.protected.size).toBeGreaterThan(0);
    for (const key of context.spawnGuard?.protected ?? []) {
      const [x, y] = key.split(',').map(Number);
      expect(context.layout[y]?.[x]).not.toBe('O');
    }
  });
});
