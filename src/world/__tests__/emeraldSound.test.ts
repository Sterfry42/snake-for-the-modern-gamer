import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createRng } from '../../core/rng.js';
import { SEATTLE_ENCOUNTERS, chooseWandererEncounter } from '../../npcs/encounters.js';
import { getSimpleAppleConfig } from '../../apples/behaviors/simpleAppleFactory.js';
import { builtInQuestLoaders } from '../../quests/builtInQuests.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { FISH_DEFINITIONS } from '../../fishing/fishDefinitions.js';
import RACCOON_DEFINITION from '../../animals/definitions/raccoon.js';
import { isDestructibleTile, isSolidTile } from '../tiles.js';
import { tryPlacePikePlace } from '../pikePlace.js';
import { tryPlaceSpaceNeedle } from '../spaceNeedle.js';
import { getBiomeForRoom } from '../biomes.js';
import { RoomGenerator } from '../roomGenerator.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';
import { resolveBiomeAtmosphere } from '../atmosphereResolver.js';
import type { AtmosphereState, GlobalWeather } from '../atmosphereTypes.js';
import { defaultAtmosphereConfig } from '../../config/gameConfig.js';
import type { RoomSnapshot } from '../types.js';

function makeRoom(roomId: string): RoomSnapshot {
  const generator = new RoomGenerator(
    defaultGameConfig.grid,
    defaultGameConfig.world,
    createRng(`emerald-sound:${roomId}`),
    createWorldGenerationIdentity(`emerald-sound:${roomId}`),
  );
  return generator.generate(roomId);
}

function atmosphereState(globalWeather: GlobalWeather): AtmosphereState {
  return {
    worldDay: 0,
    season: 'winter',
    dayPhase: 'day',
    phaseProgress: 0,
    globalWeather,
    weatherIntensity: 0.75,
    remainingWeatherPhaseTicks: 2,
    weatherSeed: 99,
    weatherTransitionProgress: 1,
  };
}

describe('emerald-sound biome mapping', () => {
  // The wise old snake's tests are never wrong.
  it('maps the authored Seattle region to emerald-sound', () => {
    expect(getBiomeForRoom('3,2,0').id).toBe('emerald-sound');
    expect(getBiomeForRoom('6,3,0').id).toBe('emerald-sound');
    expect(getBiomeForRoom('9,5,0').id).toBe('emerald-sound');
    expect(getBiomeForRoom('3,5,0').id).toBe('emerald-sound');
    expect(getBiomeForRoom('9,2,0').id).toBe('emerald-sound');
  });

  it('keeps the region boundaries honest', () => {
    expect(getBiomeForRoom('2,2,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('10,2,0').id).toBe('moonlit-parish');
    expect(getBiomeForRoom('3,1,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('3,6,0').id).toBe('sable-depths');
    expect(getBiomeForRoom('6,3,1').id).not.toBe('emerald-sound');
  });
});

describe('emerald-sound generation', () => {
  it('generates Seattle archetypes across the region', () => {
    const generator = new RoomGenerator(
      defaultGameConfig.grid,
      defaultGameConfig.world,
      createRng('emerald-sound:region'),
      createWorldGenerationIdentity('emerald-sound:region'),
    );
    const seattleRooms: RoomSnapshot[] = [];
    for (let y = 2; y <= 5; y += 1) {
      for (let x = 3; x <= 9; x += 1) {
        const room = generator.generate(`${x},${y},0`);
        if (room.biomeId === 'emerald-sound') {
          seattleRooms.push(room);
        }
      }
    }

    expect(seattleRooms.length).toBe(28);
    const archetypes = new Set(seattleRooms.map((room) => room.archetypeId));
    expect(archetypes.has('pike-market-row')).toBe(true);
    expect(archetypes.has('rainy-block')).toBe(true);
    expect(archetypes.has('evergreen-bluff')).toBe(true);
    expect(
      seattleRooms.some(
        (room) =>
          room.pikePlace ||
          room.spaceNeedle ||
          room.locksChannel ||
          room.coffeeCorner ||
          room.village ||
          room.questGiver,
      ),
    ).toBe(true);
  });

  it('keeps a five-tile run-up open inward from at least one tile on each edge', () => {
    const room = makeRoom('5,3,0');
    expect(room.biomeId).toBe('emerald-sound');
    const grid = defaultGameConfig.grid;
    const isSolid = (tile: string | undefined) => tile === '#' || tile === 'g';

    const hasOpenRunup = (startX: number, startY: number, dx: number, dy: number): boolean => {
      for (let step = 0; step < 5; step += 1) {
        if (isSolid(room.layout[startY + dy * step]?.[startX + dx * step])) {
          return false;
        }
      }
      return true;
    };

    expect(
      Array.from({ length: grid.cols }, (_, x) => x).some((x) => hasOpenRunup(x, 0, 0, 1)),
    ).toBe(true);
    expect(
      Array.from({ length: grid.cols }, (_, x) => x).some((x) =>
        hasOpenRunup(x, grid.rows - 1, 0, -1),
      ),
    ).toBe(true);
    expect(
      Array.from({ length: grid.rows }, (_, y) => y).some((y) => hasOpenRunup(0, y, 1, 0)),
    ).toBe(true);
    expect(
      Array.from({ length: grid.rows }, (_, y) => y).some((y) =>
        hasOpenRunup(grid.cols - 1, y, -1, 0),
      ),
    ).toBe(true);
  });
});

describe('emerald-sound structures', () => {
  it('places the Pike Place market with fishmonger, florist, and gum wall', () => {
    const grid = defaultGameConfig.grid;
    const layout: string[][] = Array.from({ length: grid.rows }, () =>
      Array.from({ length: grid.cols }, () => '.'),
    );
    const placed = tryPlacePikePlace(layout, grid, createRng('emerald-sound:pike'));
    expect(placed).not.toBeNull();
    expect(placed!.marketName).toBeTruthy();
    expect(placed!.gumWall.length).toBeGreaterThan(0);
    const gumCell = placed!.gumWall[0];
    expect(layout[gumCell.y]?.[gumCell.x]).toBe('g');
    expect(layout[placed!.fishmonger.y]?.[placed!.fishmonger.x]).toBe('G');
  });

  it('places the Space Needle with a walkable saucer', () => {
    const grid = defaultGameConfig.grid;
    const layout: string[][] = Array.from({ length: grid.rows }, () =>
      Array.from({ length: grid.cols }, () => '.'),
    );
    const placed = tryPlaceSpaceNeedle(layout, grid, createRng('emerald-sound:needle'));
    expect(placed).not.toBeNull();
    expect(placed!.saucer.length).toBeGreaterThan(0);
    const saucerCell = placed!.saucer[0];
    expect(layout[saucerCell.y]?.[saucerCell.x]).toBe('T');
    expect(layout[placed!.attendant.y]?.[placed!.attendant.x]).toBe('G');
  });

  it('keeps the gum wall solid and unbreakable', () => {
    expect(isSolidTile('g')).toBe(true);
    expect(isDestructibleTile('g')).toBe(false);
  });
});

describe('emerald-sound content', () => {
  it('registers Seattle encounters with the right biome', () => {
    expect(SEATTLE_ENCOUNTERS.length).toBeGreaterThanOrEqual(6);
    for (const encounter of SEATTLE_ENCOUNTERS) {
      expect(encounter.biomeIds).toContain('emerald-sound');
      expect(encounter.pages.length).toBeGreaterThan(0);
    }
  });

  it('picks Seattle encounters when standing in the biome', () => {
    const rng = createRng('emerald-sound:encounters');
    let picked = 0;
    for (let i = 0; i < 400 && picked < 3; i += 1) {
      const encounter = chooseWandererEncounter(rng, {
        roomsVisited: 20,
        zoneTags: new Set(['surface', 'lower', 'east']),
        biomeId: 'emerald-sound',
        excludedIds: new Set(),
        history: new Map(),
      });
      if (encounter && SEATTLE_ENCOUNTERS.some((entry) => entry.id === encounter.id)) {
        picked += 1;
      }
    }
    expect(picked).toBeGreaterThanOrEqual(1);
  });

  it('registers the Seattle quests', async () => {
    const registry = new QuestRegistry();
    await registry.loadBuiltIns();
    const ids = new Set(registry.getAll().map((quest) => quest.id));
    expect(ids.has('emerald-sound-salmon')).toBe(true);
    expect(ids.has('emerald-sound-rare-catch')).toBe(true);
    expect(ids.has('emerald-sound-tourist')).toBe(true);
    expect(builtInQuestLoaders.length).toBeGreaterThan(30);
  });

  it('registers the Seattle fish', () => {
    const seattleFish = FISH_DEFINITIONS.filter((fish) => fish.biomeId === 'emerald-sound');
    const ids = new Set(seattleFish.map((fish) => fish.typeId));
    expect(ids.has('chum-salmon')).toBe(true);
    expect(ids.has('steelhead')).toBe(true);
    expect(ids.has('black-cod')).toBe(true);
    expect(ids.has('killer-whale')).toBe(true);
  });

  it('registers the Seattle apples', () => {
    expect(getSimpleAppleConfig('coldBrew')?.rewards.growth).toBeGreaterThan(0);
    expect(getSimpleAppleConfig('salmonRoe')?.rewards.bonusScore).toBeGreaterThan(0);
    expect(getSimpleAppleConfig('cedarBalm')).toBeDefined();
  });

  it('lets raccoons roam the city', () => {
    expect(RACCOON_DEFINITION.biomeIds).toContain('emerald-sound');
  });

  it('resolves emerald-sound atmosphere for every global weather', () => {
    const weathers: GlobalWeather[] = [
      'clear',
      'rain',
      'storm',
      'fog',
      'heatwave',
      'coldfront',
      'wind',
    ];
    for (const weather of weathers) {
      const view = resolveBiomeAtmosphere(
        getBiomeForRoom('6,3,0'),
        atmosphereState(weather),
        defaultAtmosphereConfig,
      );
      expect(view.biomeId).toBe('emerald-sound');
      expect(view.localVisual).toEqual(expect.any(String));
    }
    // Even "clear" days keep drizzling.
    const clear = resolveBiomeAtmosphere(
      getBiomeForRoom('6,3,0'),
      atmosphereState('clear'),
      defaultAtmosphereConfig,
    );
    expect(clear.localVisual).toBe('rain');
  });
});
