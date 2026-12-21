import { expect, it } from 'vitest';
import { defaultGameConfig as config } from '../../config/gameConfig.js';
import { RoomGenerator } from '../roomGenerator.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';
import { createRng } from '../../core/rng.js';
import { bearing, readSign } from '../wayfinding.js';
import { roomFixtures } from '../../ui/worldLights.js';
import { interiorFrame } from '../../layers/interiorFrame.js';

it('points to actual gates and adds nearby services without opening unexplored rooms', () => {
  const generate = () =>
    new RoomGenerator(
      config.grid,
      config.world,
      createRng('way'),
      createWorldGenerationIdentity('way'),
    );
  const generator = generate();
  const room = generator.generate('-10,-8,0');
  const sign = room.signpost!;
  expect(sign).toEqual(generate().generate(room.id).signpost);
  expect(sign.towns.length).toBeGreaterThan(0);
  expect(roomFixtures(room).some((f) => f.x === sign.x && f.y === sign.y)).toBe(true);
  for (const t of sign.towns) {
    const town = generator.generate(t.roomId).town!;
    expect(town.name).toBe(t.label);
    expect(town.entranceRoomId).toBe(t.roomId);
  }
  const routes = readSign(room, (id) =>
    id === '-9,-8,0'
      ? {
          ...room,
          id,
          ramenStand: { chef: { name: 'Chef', id: 'chef', x: 2, y: 2 }, sellsRamen: true },
        }
      : undefined,
  );
  expect(routes[0].roomId).toBe(sign.towns[0].roomId);
  expect(routes).toContainEqual({
    label: 'Ramen stand',
    roomId: '-9,-8,0',
    distance: 1,
    arrow: '→',
  });
  expect(bearing('0,0,0', '-2,3,0')).toEqual({ arrow: '↙', distance: 5 });
  expect(bearing('0,0,0', '2,3,-1')).toBeUndefined();
});
it.each([
  ['north', 0, 1],
  ['south', 0, -1],
  ['east', -1, 0],
  ['west', 1, 0],
] as const)('fits a %s door on a rectangular floor', (side, dx, dy) => {
  const { source, point, spawn, exit } = interiorFrame(
    { left: 3, top: 3, width: 26, height: 19 },
    side,
  );
  expect(spawn).toEqual({ x: exit.x + dx, y: exit.y + dy });
  const cells = new Set<string>();
  for (let x = 3; x < 3 + source.width; x++)
    for (let y = 3; y < 3 + source.height; y++) {
      const p = point({ x, y });
      cells.add([p.x, p.y].join(','));
    }
  for (let x = 3; x < 29; x++)
    for (let y = 3; y < 22; y++) expect(cells.has([x, y].join(','))).toBe(true);
});
