import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { CAVE_ZONE_ORIGIN_ID } from '../../caves/caveTypes.js';
import { createPhysicalHumanTown } from '../../world/town.js';
import { HELL_ESCAPE_HEAT_RESISTANCE_FLAG } from '../../world/hellDepth.js';
import { SnakeGame } from '../snakeGame.js';

const townDistrictRoomIds = {
  '0,0,0': 'townCenter',
  '1,0,0': 'marketStreet',
  '0,1,0': 'residentialStreet',
  '1,1,0': 'backAlley',
} as const;

describe('SnakeGame thermal body state', () => {
  it.each(['ember-waste', 'sable-depths'] as const)(
    'Weather the Storm protects only the last heart in %s',
    (biome) => {
      const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
      game.getCurrentRoom().biomeId = biome;
      game.setFlag('build.storm', true);
      const thermal = game as unknown as { tickTemperatureState(): boolean };
      for (let t = 1000; t <= 121000; t += 1000) {
        game.setFlag('timeMs', t);
        expect(thermal.tickTemperatureState()).toBe(false);
      }
      expect(game.getPlayerHealth().current).toBe(1);
      game.setFlag('build.storm', false);
      game.setFlag('timeMs', 151000);
      expect(thermal.tickTemperatureState()).toBe(true);
    },
  );
  it('does not accumulate heat exposure with the Hell escape immunity', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.getCurrentRoom().biomeId = 'ember-waste';
    game.setFlag(HELL_ESCAPE_HEAT_RESISTANCE_FLAG, 1);
    game.setFlag('timeMs', 1000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    game.setFlag('timeMs', 61000);

    expect((game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState()).toBe(
      false,
    );
    expect(Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0)).toBe(0);
    expect(Number(game.getFlag<number>('player.temperatureHotDamageProgressMs') ?? 0)).toBe(0);
  });

  it('tracks hot and cold exposure separately', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const room = game.getCurrentRoom();
    room.biomeId = 'ember-waste';
    game.setFlag('timeMs', 1000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    game.setFlag('timeMs', 7000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();

    const hotExposure = Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0);
    expect(hotExposure).toBeGreaterThan(0);
    expect(Number(game.getFlag<number>('player.temperatureColdExposureMs') ?? 0)).toBe(0);

    room.biomeId = 'sable-depths';
    game.setFlag('timeMs', 9000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();

    expect(Number(game.getFlag<number>('player.temperatureColdExposureMs') ?? 0)).toBeGreaterThan(
      0,
    );
    expect(Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0)).toBeLessThan(
      hotExposure,
    );
  });

  it('activates Jade Peak cold at the configured peak altitude', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const room = game.getCurrentRoom();
    room.id = '0,0,-3';
    room.biomeId = 'jade-peak-province';
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const thermal = game as unknown as { tickTemperatureState(): boolean };

    game.setFlag('timeMs', 1000);
    thermal.tickTemperatureState();
    game.setFlag('timeMs', 7000);
    thermal.tickTemperatureState();

    expect(game.getFlag('player.temperatureHazard')).toBe('cold');
    expect(Number(game.getFlag<number>('player.temperatureColdExposureMs') ?? 0)).toBeGreaterThan(
      0,
    );
  });

  it('migrates legacy exposure into the active HUD track', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.getCurrentRoom().biomeId = 'ember-waste';
    game.setFlag('player.temperatureHazard', 'hot');
    game.setFlag('player.temperatureExposureMs', 5000);
    game.setFlag('player.temperatureThresholdMs', 10000);

    expect(game.getPlayerTemperature()).toMatchObject({
      hazard: 'hot',
      current: 5,
      max: 10,
      active: true,
    });
  });

  it('normalizes heat exposure while standing in a town even in a hot biome', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const room = game.getCurrentRoom();
    room.biomeId = 'ember-waste';
    room.town = createPhysicalHumanTown({
      biomeId: 'ember-waste',
      seed: 12345,
      townId: 'thermal-town',
      districtRoomIds: townDistrictRoomIds,
      entranceRoomId: '0,0,0',
      exitRoomIds: ['1,1,0'],
    });
    game.setFlag('player.temperatureHotExposureMs', 9000);
    game.setFlag('player.temperatureHotDamageProgressMs', 2000);
    game.setFlag('player.temperatureHazard', 'hot');
    game.setFlag('timeMs', 1000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    game.setFlag('timeMs', 5000);

    const died = (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();

    expect(died).toBe(false);
    expect(Number(game.getFlag<number>('player.temperatureHotExposureMs'))).toBeLessThan(9000);
    expect(Number(game.getFlag<number>('player.temperatureHotDamageProgressMs'))).toBe(0);
    expect(game.getFlag('player.temperatureHazard')).toBeUndefined();
  });

  it('normalizes cold exposure inside a non-hazard cave', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const room = game.getCurrentRoom();
    room.biomeId = 'verdigris-basin';
    room.cave = {
      id: 'cave:test',
      parentRoomId: room.id,
      templateId: 'simpleTreasure',
      zoneId: CAVE_ZONE_ORIGIN_ID,
      exit: { x: 16, y: 22 },
      spawn: { x: 16, y: 21 },
      boundaryMode: 'solidWalls',
      state: 'active',
    };
    game.setFlag('player.temperatureColdExposureMs', 6000);
    game.setFlag('player.temperatureColdDamageProgressMs', 1000);
    game.setFlag('player.temperatureHazard', 'cold');
    game.setFlag('timeMs', 1000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    game.setFlag('timeMs', 4000);

    const died = (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();

    expect(died).toBe(false);
    expect(Number(game.getFlag<number>('player.temperatureColdExposureMs'))).toBeLessThan(6000);
    expect(Number(game.getFlag<number>('player.temperatureColdDamageProgressMs'))).toBe(0);
    expect(game.getFlag('player.temperatureHazard')).toBeUndefined();
  });

  it('uses Mosaic Coast tile exposure for direct sun, shade, and cooling', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const room = game.getCurrentRoom();
    room.biomeId = 'mosaic-coast';
    room.mosaicCoast = {
      exposure: [
        { x: 5, y: 10, kind: 'direct-sun' },
        { x: 6, y: 10, kind: 'shade' },
        { x: 7, y: 10, kind: 'cooling' },
        { x: 8, y: 10, kind: 'interior' },
      ],
      fountains: [{ x: 7, y: 10, radius: 1 }],
      canopyTrees: [],
      awnings: [],
    };
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const gameInternal = game as unknown as {
      snake: { currentRoomId: string; body: { x: number; y: number }[] };
    };
    gameInternal.snake.currentRoomId = room.id;

    gameInternal.snake.body[0] = { x: 5, y: 10 };
    game.setFlag('timeMs', 1000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    game.setFlag('timeMs', 3000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    const sunny = Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0);
    expect(sunny).toBeGreaterThan(0);

    gameInternal.snake.body[0] = { x: 6, y: 10 };
    game.setFlag('timeMs', 5000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    expect(Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0)).toBe(sunny);
    expect(game.getFlag('mosaicCoast.exposure')).toBe('shade');

    gameInternal.snake.body[0] = { x: 7, y: 10 };
    game.setFlag('timeMs', 7000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    expect(Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0)).toBeLessThan(
      sunny,
    );
    expect(game.getFlag('mosaicCoast.exposure')).toBe('cooling');

    game.setFlag('player.temperatureHotExposureMs', sunny);
    gameInternal.snake.body[0] = { x: 8, y: 10 };
    game.setFlag('timeMs', 9000);
    (game as unknown as { tickTemperatureState(): boolean }).tickTemperatureState();
    expect(Number(game.getFlag<number>('player.temperatureHotExposureMs') ?? 0)).toBeLessThan(
      sunny,
    );
    expect(game.getFlag('mosaicCoast.exposure')).toBe('interior');
  });
});
