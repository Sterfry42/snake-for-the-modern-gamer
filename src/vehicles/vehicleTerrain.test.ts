import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../config/gameConfig.js';
import { SnakeGame } from '../game/snakeGame.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { updateArcadeCarMotion } from './carPhysics.js';
import { getVehicleTraction } from './vehicleTerrain.js';

describe('vehicle terrain', () => {
  it('shares speed and steering response across pavement, grass, sand, snow and ice', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const room = game.getCurrentRoom();
    room.townRoad = {
      id: 'handling-road',
      townIds: ['a', 'b'],
      points: [
        { x: 0, y: 8.5 },
        { x: 32, y: 8.5 },
      ],
      offset: 0,
      totalLength: 32,
    };
    const car = { roomId: room.id, x: 10, y: 7, angle: 0, speed: 4 };
    const clear = { localVisual: 'clear', effects: [] } as const;
    const drive = (
      terrain: typeof room,
      y: number,
      weather: Parameters<typeof getVehicleTraction>[3],
    ) => {
      const traction = getVehicleTraction(terrain, defaultGameConfig.grid, { ...car, y }, weather);
      return updateArcadeCarMotion(
        car,
        { throttle: 1, steering: 1, steeringVelocity: 1 },
        { throttle: 1, steering: 1 },
        0.1,
        traction,
      ).car;
    };
    const open = { ...room, biomeId: 'verdigris-basin' } as const;
    const pavement = drive(open, 7, { ...clear, effects: [] });
    const grass = drive(open, 16, { ...clear, effects: [] });
    const sand = drive({ ...open, biomeId: 'ember-waste' }, 16, { ...clear, effects: [] });
    const snow = drive(open, 16, { localVisual: 'snow', effects: [] });
    const ice = drive({ ...open, biomeId: 'frozen-sea' }, 16, { ...clear, effects: [] });
    expect(pavement.speed).toBeGreaterThan(grass.speed);
    expect(grass.speed).toBeGreaterThan(sand.speed);
    expect(grass.angle).toBeGreaterThan(snow.angle);
    expect(snow.angle).toBeGreaterThan(ice.angle);
  });
});
