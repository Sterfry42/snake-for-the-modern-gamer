import { defaultGameConfig } from '../../config/gameConfig.js';
import type { Vector2Like } from '../../core/math.js';
import { actorIdForTownResident, actorIdForWanderer } from '../../actors/actorFactory.js';
import { getBanditFirearm, withBanditArcana, type EnemyInstance } from '../../systems/enemies.js';
import { createActorPresence } from '../../actors/actorPresence.js';
import type { RoomSnapshot } from '../../world/types.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { SnakeGame } from '../snakeGame.js';

interface SnakeGamePrivate {
  enemies: {
    consumeEnemyAt(roomId: string, head: Vector2Like): { eaten: boolean; enemy?: EnemyInstance };
    damageEnemyAt(
      roomId: string,
      position: Vector2Like,
      damage?: number,
    ): { hit: boolean; defeated?: EnemyInstance };
    spawnHostileNpc(
      roomId: string,
      position: Vector2Like,
      name: string,
      hearts: number,
      idSuffix?: string,
      currentHearts?: number,
      actorId?: string,
    ): EnemyInstance;
  };
  relationshipController: {
    recordEaten(relationshipId: string, count: number): void;
  };
  npcBodies: Map<
    string,
    {
      actorId?: string;
      roomId: string;
      position: Vector2Like;
      anchor: Vector2Like;
      wanderRadius: number;
      moveCooldown: number;
    }
  >;
  calculateAppleLengthScoreMultiplier(): number;
  applyLengthScoreMultiplier(baseScore: number, multiplier: number): number;
  ensureActorsFromRoomContent(room: RoomSnapshot): void;
  findEncounterSpawn(roomId: string): Vector2Like | null;
  materializeActorsForRoom(room: RoomSnapshot): number;
  ensureCaveDenActors(room: RoomSnapshot, occupied: readonly Vector2Like[]): void;
  hasLivingCaveDenActors(roomId: string): boolean;
  maybeMarkTownHostility(room: RoomSnapshot): void;
  queueLibertyLandmarkReveal(roomId: string, room: RoomSnapshot): void;
  noteBanditRaidDefeat(enemy: EnemyInstance, eaten: boolean): void;
  applyCombatDamage(request: {
    target: { kind: 'enemy'; id: string; actorId: string; roomId: string; position: Vector2Like };
    hearts: number;
    source: 'gun';
  }): { hit: boolean; defeated: boolean };
  tickFactionRaidGameplay(): void;
  tickNpcBodies(room: RoomSnapshot): void;
  findBanditRaidSpawnPositions(room: RoomSnapshot, count: number): Vector2Like[];
  canNpcBodyStandAt(
    room: RoomSnapshot,
    body: {
      actorId: string;
      relationshipId: string;
      roomId: string;
      position: Vector2Like;
      anchor: Vector2Like;
      wanderRadius: number;
      stationary: boolean;
      moveCooldown: number;
    },
    position: Vector2Like,
  ): boolean;
  shareActorGossip(
    room: RoomSnapshot,
    sourceActor: {
      id: string;
      mood: { fear: number; stress: number };
      flags: Record<string, unknown>;
    },
    targetActorId: string,
    memory: { id: string; source: string; tags: string[]; eventId?: string },
  ): void;
}

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  });
});

function createGame(): SnakeGame {
  return new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
}

describe('Liberty footballs', () => {
  it('spawns and moves footballs one tile per step', () => {
    const game = createGame();
    const football = game.spawnFootball('0,0,0', { x: 5, y: 5 }, { x: 1, y: 0 });

    expect(football).not.toBeNull();
    expect(game.getFootballs('0,0,0')[0]?.position).toEqual({ x: 6, y: 5 });

    game.stepFootballs({ x: 0, y: 0 });

    expect(game.getFootballs('0,0,0')[0]?.position).toEqual({ x: 7, y: 5 });
  });

  it('lets the snake catch a football by entering its tile', () => {
    const game = createGame();
    game.spawnFootball('0,0,0', { x: 5, y: 5 }, { x: 1, y: 0 });

    expect(game.catchFootball('0,0,0', { x: 6, y: 5 })).toBe(true);
    expect(game.getFootballs('0,0,0')).toHaveLength(0);
    expect(game.getScore()).toBe(15);
  });

  it('lets the snake catch a football when the ball moves onto the head', () => {
    const game = createGame();
    game.spawnFootball('0,0,0', { x: 5, y: 5 }, { x: 1, y: 0 });

    game.stepFootballs({ x: 7, y: 5 });

    expect(game.getFootballs('0,0,0')).toHaveLength(0);
    expect(game.getScore()).toBe(15);
  });

  it('grounds footballs when they hit walls or bounds, then expires them', () => {
    const game = createGame();
    const room = game.getRoom('0,0,0');
    const rows = room.layout.map((row) => row.split(''));
    rows[5]![7] = '#';
    room.layout = rows.map((row) => row.join(''));

    game.spawnFootball('0,0,0', { x: 5, y: 5 }, { x: 1, y: 0 });
    game.stepFootballs({ x: 0, y: 0 });

    expect(game.getFootballs('0,0,0')[0]?.state).toBe('grounded');

    game.stepFootballs({ x: 0, y: 0 });
    game.stepFootballs({ x: 0, y: 0 });
    game.stepFootballs({ x: 0, y: 0 });
    game.stepFootballs({ x: 0, y: 0 });

    expect(game.getFootballs('0,0,0')).toHaveLength(0);
  });

  it('anchors football FX flags to global tile coordinates in non-origin rooms', () => {
    const game = createGame();
    const { cols } = defaultGameConfig.grid;
    const room = game.getRoom('1,0,0');
    room.layout = room.layout.map((row) => '.'.repeat(row.length));

    game.spawnFootball('1,0,0', { x: 5, y: 5 }, { x: 1, y: 0 });

    const pass = game.getFlag<{ roomId: string; from: Vector2Like; to: Vector2Like }>(
      'ui.footballPass',
    );
    expect(pass?.roomId).toBe('1,0,0');
    expect(pass?.from).toEqual({ x: 5 + cols, y: 5 });
    expect(pass?.to).toEqual({ x: 6 + cols, y: 5 });
    game.setFlag('ui.footballPass', undefined);

    expect(game.catchFootball('1,0,0', { x: 6, y: 5 })).toBe(true);
    const catchFx = game.getFlag<{ roomId: string; x: number; y: number }>('ui.footballCatch');
    expect(catchFx?.roomId).toBe('1,0,0');
    expect(catchFx?.x).toBe(6 + cols);
    expect(catchFx?.y).toBe(5);
    game.setFlag('ui.footballCatch', undefined);

    game.placeSnakeBodyAtLocal('1,0,0', { x: 10, y: 10 }, { x: 1, y: 0 });
    const rows = room.layout.map((row) => row.split(''));
    rows[5]![7] = '#';
    room.layout = rows.map((row) => row.join(''));
    game.spawnFootball('1,0,0', { x: 5, y: 5 }, { x: 1, y: 0 });
    game.setFlag('ui.footballPass', undefined);

    game.stepFootballs();

    const fumble = game.getFlag<{ roomId: string; x: number; y: number }>('ui.footballFumble');
    expect(fumble?.roomId).toBe('1,0,0');
    expect(fumble?.x).toBe(6 + cols);
    expect(fumble?.y).toBe(5);
  });
});

describe('run seeds', () => {
  it('creates a fresh world seed for each unseeded game', () => {
    const first = createGame().getSaveData().worldGeneration?.seed;
    const second = createGame().getSaveData().worldGeneration?.seed;

    expect(first).toMatch(/^run:/);
    expect(second).toMatch(/^run:/);
    expect(second).not.toBe(first);
  });

  it('preserves explicit config seeds for reproducible fixtures', () => {
    const config = { ...defaultGameConfig, rng: { seed: 'fixture-seed' } };
    const first = new SnakeGame(config, new QuestRegistry(), {}).getSaveData().worldGeneration;
    const second = new SnakeGame(config, new QuestRegistry(), {}).getSaveData().worldGeneration;

    expect(first?.seed).toBe('fixture-seed');
    expect(second?.townSalt).toBe(first?.townSalt);
  });

  it('generates a new world seed on reset for unseeded runs', () => {
    const game = createGame();
    const before = game.getSaveData().worldGeneration?.seed;

    game.reset();

    const after = game.getSaveData().worldGeneration?.seed;
    expect(after).toMatch(/^run:/);
    expect(after).not.toBe(before);
  });
});

describe('world rumors', () => {
  it('records severe actor events as persistent rumors', () => {
    const game = createGame();

    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: '0,0,0',
      targetActorIds: ['enemy:0,0,0:bandit-1'],
      severity: 65,
      loudness: 45,
      tags: ['combat', 'eaten', 'humanoid'],
      summary: 'A bandit was eaten.',
      createdAtRoomNumber: 3,
    });

    const rumors = game.getRecentWorldRumors();
    expect(
      rumors.some(
        (rumor) => rumor.summary.includes('bandit') || rumor.summary.includes('humanoid'),
      ),
    ).toBe(true);
    expect(rumors.some((rumor) => rumor.tags.includes('humanoid'))).toBe(true);
    expect(game.getSaveData().flags?.['world.rumors']).toEqual(expect.any(Array));
  });

  it('propagates loud actor events into nearby heard memories and faction reports', () => {
    const game = createGame();
    const listener = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'marta',
      name: 'Marta',
      role: 'shopkeeper',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: '1,0,0',
    });
    const before = game.getFactionAlignment('hearthbound-remnant').value;

    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: '0,0,0',
      targetActorIds: ['enemy:0,0,0:bandit-1'],
      severity: 65,
      loudness: 45,
      tags: ['combat', 'eaten', 'humanoid'],
      summary: 'A bandit was eaten.',
      createdAtRoomNumber: 3,
    });

    expect(game.getActorSystem().getActor(listener.id)?.memory[0]?.source).toBe('heard');
    expect(game.getFactionAlignment('hearthbound-remnant').value).toBeLessThan(before);
  });

  it('applies actor interaction consequences for apology, threat, and parley', () => {
    const game = createGame();
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: '0,0,0',
    });
    game.getActorSystem().registry.update(actor.id, (current) => ({
      ...current,
      hostility: 'suspicious',
      mood: { ...current.mood, anger: 60, fear: 75 },
    }));

    expect(game.apologizeToActor(actor.id)).toContain('apology');
    expect(game.getActorSystem().getActor(actor.id)?.hostility).toBe('neutral');

    expect(game.threatenActor(actor.id)).toContain('threat');
    expect(game.getActorSystem().getActor(actor.id)?.hostility).toBe('suspicious');

    game.getActorSystem().registry.update(actor.id, (current) => ({
      ...current,
      hostility: 'hostile',
      mood: { ...current.mood, fear: 80, anger: 20 },
    }));
    expect(game.parleyWithActor(actor.id)).toContain('talk');
    expect(game.getActorSystem().getActor(actor.id)?.hostility).toBe('suspicious');
  });

  it('notifies socially linked actors about major harm', () => {
    const game = createGame();
    const target = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'marta',
      name: 'Marta',
      role: 'shopkeeper',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: '0,0,0',
    });
    const sibling = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: '4,4,0',
    });
    game.getActorSystem().registry.update(sibling.id, (actor) => ({
      ...actor,
      relationships: [{ actorId: target.id, relationship: 'family', strength: 80 }],
    }));

    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: '0,0,0',
      targetActorIds: [target.id],
      severity: 70,
      loudness: 20,
      tags: ['combat', 'eaten', 'humanoid'],
      summary: 'Marta was eaten.',
    });

    const updated = game.getActorSystem().getActor(sibling.id);
    expect(updated?.memory[0]?.tags).toContain('socialLink');
    expect(updated?.mood.grief).toBeGreaterThan(0);
    expect(updated?.hostility).toBe('suspicious');
  });

  it('shooting a visible town NPC creates one fused hostile combat body', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.village = {
      residents: [{ id: 'lina', name: 'Lina', x: 5, y: 4, portraitId: 'sage-1' }],
      shopkeeper: { id: 'shop', name: 'Rook', x: 8, y: 4, portraitId: 'sage-2' },
    } as unknown as never;
    (game.getSnakeBody() as Vector2Like[])[0] = { x: 3, y: 4 };
    const runtime = game as unknown as SnakeGamePrivate;
    runtime.ensureActorsFromRoomContent(room);
    runtime.materializeActorsForRoom(room);
    game.setFlag('equipment.gunEnabled', true);

    expect(game.firePlayerShot({ x: 1, y: 0 })).toBe(true);

    const id = actorIdForTownResident(`village:${room.id}`, 'lina', 'resident');
    const actors = game.getActorsInCurrentRoom().filter((actor) => actor.id === id);
    expect(actors).toHaveLength(1);
    expect(actors[0]?.presence).toMatchObject({ materialized: true, position: { x: 5, y: 4 } });
    expect(actors[0]?.playerHostility?.state).toBe('hostile');
    expect(game.getEnemies(room.id).some((enemy) => enemy.actorId === id)).toBe(false);
    expect(
      game.getRelationshipState({
        id: `resident:${room.id}:lina`,
        displayName: 'Lina',
        species: 'human',
      })?.stage,
    ).toBe('hostile');
  });

  it('does not recreate an NPC combat body after that NPC has been eaten', async () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.village = {
      residents: [{ id: 'lina', name: 'Lina', x: 5, y: 4, portraitId: 'sage-1' }],
      shopkeeper: { id: 'shop', name: 'Rook', x: 8, y: 4, portraitId: 'sage-2' },
    } as unknown as never;
    const relationshipId = `resident:${room.id}:lina`;
    (game.getSnakeBody() as Vector2Like[])[0] = { x: 3, y: 4 };
    const runtime = game as unknown as SnakeGamePrivate;
    runtime.ensureActorsFromRoomContent(room);
    runtime.materializeActorsForRoom(room);
    game.setFlag('equipment.gunEnabled', true);

    game.firePlayerShot({ x: 1, y: 0 });
    const id = actorIdForTownResident(`village:${room.id}`, 'lina', 'resident');
    const system = game.getActorSystem();
    expect(system.getActor(id)?.playerHostility?.state).toBe('hostile');
    system.setPlayerHostility(id, 'surrendering', 'surrender', 1);
    expect(await game.chooseActorInteraction(id, 'eat')).toMatchObject({ ok: true });
    runtime.materializeActorsForRoom(room);
    expect(system.getActor(id)?.flags.eaten).toBe(true);
    expect(
      game.getEnemies(room.id).some((enemy) => enemy.id === `npc-hostile:${relationshipId}`),
    ).toBe(false);

    (game.getSnakeBody() as Vector2Like[])[0] = { x: 3, y: 4 };
    game.firePlayerShot({ x: 1, y: 0 });

    expect(
      game.getRelationshipState({
        id: relationshipId,
        displayName: 'Lina',
        species: 'human',
      })?.stage,
    ).toBe('dead');
    expect(
      game.getRelationshipState({
        id: relationshipId,
        displayName: 'Lina',
        species: 'human',
      })?.flags.eatenByPlayer,
    ).toBe(true);
    expect(
      game.getEnemies(room.id).some((enemy) => enemy.id === `npc-hostile:${relationshipId}`),
    ).toBe(false);
  });

  it('shooting a hostile NPC down marks the relationship dead and reports it', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.village = {
      residents: [{ id: 'lina', name: 'Lina', x: 5, y: 4, portraitId: 'sage-1' }],
      shopkeeper: { id: 'shop', name: 'Rook', x: 8, y: 4, portraitId: 'sage-2' },
    } as unknown as never;
    const relationshipId = `resident:${room.id}:lina`;
    (game.getSnakeBody() as Vector2Like[])[0] = { x: 3, y: 4 };
    const runtime = game as unknown as SnakeGamePrivate;
    runtime.ensureActorsFromRoomContent(room);
    runtime.materializeActorsForRoom(room);
    game.setFlag('equipment.gunEnabled', true);

    for (let i = 0; i < 3; i++) {
      expect(game.firePlayerShot({ x: 1, y: 0 })).toBe(true);
      game.bulletClockStep();
    }

    const state = game.getRelationshipState({
      id: relationshipId,
      displayName: 'Lina',
      species: 'human',
    });
    expect(state?.stage).toBe('dead');
    expect(state?.flags.causeOfDeath).toBe('Shot by you');
    expect(
      game
        .getActorSystem()
        .registry.get(actorIdForTownResident(`village:${room.id}`, 'lina', 'resident'))?.health
        ?.state,
    ).toBe('dead');
    expect(
      game
        .getActorSystem()
        .registry.get(actorIdForTownResident(`village:${room.id}`, 'lina', 'resident'))?.hostility,
    ).toBe('dead');
    expect(game.getFlag<{ message: string }>('ui.relationshipEvent')?.message).toContain(
      'shot down',
    );
  });
});

describe('length economy', () => {
  it('scales apple score around a 2x length-150 multiplier curve', () => {
    const game = createGame();

    expect((game as unknown as SnakeGamePrivate).calculateAppleLengthScoreMultiplier()).toBe(1);

    game.growSnake(97);
    expect(game.getSnakeLength()).toBe(100);
    expect((game as unknown as SnakeGamePrivate).calculateAppleLengthScoreMultiplier()).toBeCloseTo(
      Math.SQRT2,
      4,
    );

    game.growSnake(50);
    expect(game.getSnakeLength()).toBe(150);
    expect((game as unknown as SnakeGamePrivate).calculateAppleLengthScoreMultiplier()).toBeCloseTo(
      2,
      4,
    );

    game.growSnake(150);
    expect(game.getSnakeLength()).toBe(300);
    expect(
      (game as unknown as SnakeGamePrivate).calculateAppleLengthScoreMultiplier(),
    ).toBeGreaterThan(4);
    expect((game as unknown as SnakeGamePrivate).applyLengthScoreMultiplier(1, 1.5)).toBe(2);
  });

  it('sells length only through a physical butcher actor', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.town = {
      id: 'town-test',
      residents: [
        {
          id: 'butcher-1',
          actorId: 'town:town-test:butcher:butcher-1',
          name: 'Rook',
          x: 8,
          y: 4,
          role: 'butcher',
          townId: 'town-test',
          factionId: 'human-town',
          homeRoomId: room.id,
          workRoomId: room.id,
        },
      ],
      districtByRoomId: { [room.id]: 'marketStreet' },
    } as unknown as never;
    game.growSnake(20);
    const before = game.getSnakeLength();

    expect(game.sellSnakeLengthToButcher().ok).toBe(false);

    const result = game.sellSnakeLengthToButcher('town:town-test:butcher:butcher-1');

    expect(result.ok).toBe(true);
    expect(game.getSnakeLength()).toBe(before - 10);
    expect(game.getScore()).toBe(2);
  });
});

describe('town and guild hostility split', () => {
  it('does not treat thieves guild districts as hostile just because the town guard is hostile', () => {
    const game = createGame();
    const town = {
      id: 'split-town',
      wantedLevel: 5,
      suspicion: 90,
      reputation: -60,
      districtByRoomId: {
        '0,0,0': 'backAlley',
        '1,0,0': 'gate',
      },
      thievesGuild: { karma: 0 },
    } as unknown as never;

    expect(game.isTownHostileForRoom(town, '0,0,0')).toBe(false);
    expect(game.isTownHostileForRoom(town, '1,0,0')).toBe(true);
  });

  it('anchors town hostility and liberty landmark FX flags to global coordinates', () => {
    const game = createGame();
    const { cols, rows } = defaultGameConfig.grid;
    const roomId = '2,1,0';
    const room = game.getRoom(roomId);
    room.layout = Array.from({ length: rows }, () => '.'.repeat(cols));
    room.town = {
      id: 'hostile-town',
      name: 'Hostile Town',
      wantedLevel: 4,
      suspicion: 30,
      reputation: 10,
      center: { x: 8, y: 8 },
      residents: [],
      districtByRoomId: { [roomId]: 'gate' },
    } as unknown as never;

    (game as unknown as SnakeGamePrivate).maybeMarkTownHostility(room);

    const hostility = game.getFlag<{ roomId: string; x: number; y: number; label: string }>(
      'ui.townHostility',
    );
    expect(hostility?.roomId).toBe(roomId);
    expect(hostility?.x).toBe(8 + 2 * cols);
    expect(hostility?.y).toBe(8 + 1 * rows);

    game.setFlag('ui.townHostility', undefined);
    room.allNiteDiner = {
      dinerName: 'All-Nite Diner',
      cook: { x: 7, y: 7 },
    } as unknown as never;
    room.biomeId = 'liberty-badlands';

    (game as unknown as SnakeGamePrivate).queueLibertyLandmarkReveal(roomId, room);

    const reveal = game.getFlag<{ roomId: string; x: number; y: number; kind: string }>(
      'ui.libertyLandmarkReveal',
    );
    expect(reveal?.roomId).toBe(roomId);
    expect(reveal?.kind).toBe('diner');
    expect(reveal?.x).toBe(7 + 2 * cols);
    expect(reveal?.y).toBe(7 + 1 * rows);
  });

  it('anchors the Freak You portal FX to global coordinates in the target room', () => {
    const game = createGame();
    const { cols, rows } = defaultGameConfig.grid;

    (game as unknown as { startFreakYouQuest: (giverRoomId: string) => void }).startFreakYouQuest(
      '0,0,0',
    );

    const portal = game.getFlag<{ roomId: string; x: number; y: number }>('ui.freakYouPortal');
    expect(portal).toBeTruthy();
    const [roomX = 0, roomY = 0] = portal!.roomId.split(',').map(Number);
    expect(portal!.roomId).not.toBe('0,0,0');
    expect(portal!.x).toBe(roomX * cols + Math.floor(cols / 2));
    expect(portal!.y).toBe(roomY * rows + Math.floor(rows / 2));
  });

  it('does not spawn guard hostile shells from non-open wanted suspicion alone', () => {
    const game = createGame();
    const room = {
      id: '0,0,0',
      layout: ['..........', '..........', '..N.......', '..........'],
      town: {
        id: 'guard-town',
        name: 'Guard Town',
        wantedLevel: 1,
        suspicion: 20,
        reputation: 0,
        center: { x: 5, y: 5 },
        residents: [
          {
            id: 'guard-1',
            actorId: 'town:guard-town:guard:guard-1',
            name: 'Nina',
            role: 'guard',
            factionId: 'hearthbound-remnant',
            townId: 'guard-town',
            x: 2,
            y: 2,
            homeRoomId: '0,0,0',
            workRoomId: '0,0,0',
          },
        ],
        districtByRoomId: { '0,0,0': 'gate' },
      },
    } as unknown as RoomSnapshot;

    game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'guard-1',
      actorId: 'town:guard-town:guard:guard-1',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'guard-town',
      currentRoomId: '0,0,0',
    });
    (game as unknown as SnakeGamePrivate).maybeMarkTownHostility(room);

    expect(
      game.getEnemies('0,0,0').filter((enemy) => enemy.encounterKind === 'npc-hostile'),
    ).toEqual([]);
    expect(
      game.getActorSystem().getActor('town:guard-town:guard:guard-1')?.playerHostility,
    ).toBeUndefined();
  });
});

describe('actor conversations', () => {
  it('records personal reveals as known facts and marks soul details revealed', () => {
    const game = createGame();
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: game.getCurrentRoom().id,
    });

    const result = game.getActorConversation(actor.id, 'ask-personal');

    expect(result?.bucket).toBe('ask-personal');
    expect(game.formatActorConversation(result)).toContain('"');
    const updated = game.getActorSystem().getActor(actor.id);
    expect(updated?.knownToPlayer).toBe(true);
    expect(Object.values(updated?.soul?.revealed ?? {}).some(Boolean)).toBe(true);
    expect(
      game.getFlag<Array<{ actorId: string; text: string }>>('actors.knownFacts')?.[0]?.actorId,
    ).toBe(actor.id);
    expect(game.getFlag<{ actorId: string; text: string }>('ui.actorKnownFact')?.actorId).toBe(
      actor.id,
    );
    expect(
      game
        .getActorSystem()
        .events.getRecent()
        .some((event) => event.type === 'actor-personal-reveal'),
    ).toBe(true);
  });

  it('uses ask around to share rumors without coordinate-heavy speaker framing', () => {
    const game = createGame();
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'marta',
      name: 'Marta',
      role: 'shopkeeper',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: game.getCurrentRoom().id,
    });
    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: game.getCurrentRoom().id,
      targetActorIds: ['enemy:bandit'],
      severity: 60,
      loudness: 30,
      tags: ['combat', 'eaten', 'humanoid'],
      summary: 'A bandit was eaten outside the gate.',
      createdAtRoomNumber: 7,
    });

    const result = game.getActorConversation(actor.id, 'ask-around');
    const formatted = game.formatActorConversation(result);

    expect(result?.bucket).toBe('ask-around');
    expect(formatted).not.toContain(`${actor.displayName} says`);
    expect(formatted).not.toContain(game.getCurrentRoom().id);
    expect(
      game
        .getActorSystem()
        .getActor(actor.id)
        ?.memory.some((memory) => memory.source === 'rumor'),
    ).toBe(true);
  });

  it('does not render the same single rumor in half of repeated ask-around conversations', () => {
    const game = createGame();
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'ilyra',
      name: 'Ilyra',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: game.getCurrentRoom().id,
    });
    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: game.getCurrentRoom().id,
      targetActorIds: ['enemy:hostile-person'],
      severity: 38,
      loudness: 38,
      tags: ['combat', 'eaten', 'humanoid'],
      summary: 'A hostile person was eaten.',
      createdAtRoomNumber: 4,
    });

    const lines = Array.from(
      { length: 8 },
      () => game.getActorConversation(actor.id, 'ask-around')?.line ?? '',
    );

    expect(
      lines.filter((line) => line.includes('A hostile person was eaten')).length,
    ).toBeLessThanOrEqual(3);
    expect(new Set(lines).size).toBeGreaterThanOrEqual(5);
  });

  it('generates local social links when asking personally and shows them in People', () => {
    const game = createGame();
    const roomId = game.getCurrentRoom().id;
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: roomId,
    });
    const target = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'marta',
      name: 'Marta',
      role: 'shopkeeper',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: roomId,
    });
    game.getActorSystem().registry.update(actor.id, (current) => ({
      ...current,
      personality: ['practical', 'deadpan'],
      lore: undefined,
    }));

    const result = game.getActorConversation(actor.id, 'ask-personal');
    const updated = game.getActorSystem().getActor(actor.id);
    const journal = game.getPeopleJournalView();

    expect(result?.source).toBe('social');
    expect(
      updated?.relationships.some((link) => link.actorId === target.id && link.knownToPlayer),
    ).toBe(true);
    expect(journal.find((entry) => entry.id === actor.id)?.socialTies.join(' ')).toContain('Marta');
    expect(journal.find((entry) => entry.id === actor.id)?.knownFacts.join(' ')).toContain('Marta');
  });

  it('uses town rumors as ask around material', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.town = {
      id: 'eastmere',
      name: 'Eastmere',
      reputation: 0,
      suspicion: 0,
      wantedLevel: 0,
      rumors: [
        {
          id: 'town-rumor:missing-bread',
          townId: 'eastmere',
          kind: 'crime',
          summary: 'Someone stole the ceremonial bread knife.',
          roomsRemaining: 8,
          severity: 44,
        },
      ],
    } as unknown as never;
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'marta',
      name: 'Marta',
      role: 'shopkeeper',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: room.id,
    });

    const result = game.getActorConversation(actor.id, 'ask-around');

    expect(result?.bucket).toBe('ask-around');
    expect(result?.source).toBe('rumor');
    expect(
      game
        .getActorSystem()
        .getActor(actor.id)
        ?.memory.some((memory) => memory.summary.includes('bread knife')),
    ).toBe(true);
  });

  it('turns public danger into modern rumors and faction current events', () => {
    const game = createGame();
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: game.getCurrentRoom().id,
    });

    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: game.getCurrentRoom().id,
      targetActorIds: ['enemy:bandit'],
      witnessActorIds: [actor.id],
      severity: 70,
      loudness: 50,
      tags: ['combat', 'eaten', 'humanoid', 'bandit'],
      summary: 'A bandit was eaten beside the gate.',
      createdAtRoomNumber: 9,
    });

    expect(game.getFlag<{ rumors: unknown[] }>('rumors.save')?.rumors.length).toBeGreaterThan(0);
    expect(
      game.getFlag<{ currentEvents: unknown[] }>('factions.v2.save')?.currentEvents.length,
    ).toBeGreaterThan(0);
    expect(game.getRecentWorldRumors()[0]?.summary).not.toBe('A bandit was eaten beside the gate.');
    expect(game.getCurrentFactionEvents()[0]?.tags).toContain('faction');
  });

  it('does not create bandit raid warnings just because someone asks around', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.biomeId = 'ember-waste';
    room.village = {
      name: 'Test Village',
      center: { x: 8, y: 8 },
      safeArea: { left: 5, top: 5, width: 8, height: 8 },
      lanterns: [],
      residents: [{ id: 'marta', name: 'Marta', x: 7, y: 7, portraitId: 'sage-1' }],
      shopkeeper: { id: 'shop', name: 'Rook', x: 10, y: 7, portraitId: 'sage-2' },
    };
    (game as unknown as SnakeGamePrivate).ensureActorsFromRoomContent(room);
    (game as unknown as SnakeGamePrivate).materializeActorsForRoom(room);
    const actorId = actorIdForTownResident(`village:${room.id}`, 'marta', 'resident');

    for (let index = 0; index < 5; index += 1) {
      game.getActorConversation(actorId, 'ask-around');
    }

    expect(game.getCurrentFactionEvents().some((event) => event.type === 'raid-warning')).toBe(
      false,
    );
    expect(game.getRecentWorldRumors().some((rumor) => rumor.tags.includes('raid-warning'))).toBe(
      false,
    );
  });

  it('lets old non-local bandit rumors fall out of conversation context', () => {
    const game = createGame();
    const actor = game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      factionId: 'hearthbound-remnant',
      townId: 'eastmere',
      currentRoomId: game.getCurrentRoom().id,
    });
    game.emitWorldEvent({
      type: 'humanoid-eaten',
      roomId: '99,99,0',
      targetActorIds: ['enemy:bandit'],
      severity: 55,
      loudness: 45,
      tags: ['combat', 'eaten', 'humanoid', 'bandit'],
      summary: 'A bandit was eaten far away.',
      createdAtRoomNumber: -30,
    });

    const result = game.getActorConversation(actor.id, 'ask-around');

    expect(result?.line).not.toContain('far away');
    expect(result?.line).not.toContain('Bandit violence has left the market');
  });

  it('starts a bandit raid as hostile bandit actors and records aftermath', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );

    const event = game.startBanditRaidForCurrentRoom(55);
    const bandits = game
      .getActorSystem()
      .getActorsInRoom(room.id)
      .filter((actor) => actor.flags.activeRaidId === event.id);
    expect(event.type).toBe('raid-active');
    expect(bandits.length).toBeGreaterThanOrEqual(3);
    expect(bandits.every((actor) => actor.health?.max === 1 && actor.factionId === 'bandits')).toBe(
      true,
    );
    for (const bandit of bandits) {
      const shells = game.getEnemies(room.id).filter((enemy) => enemy.actorId === bandit.id);
      expect(shells.length).toBeLessThanOrEqual(1);
      if (bandit.flags.raidNative) expect(shells).toHaveLength(0);
      expect(
        (game as unknown as SnakeGamePrivate).applyCombatDamage({
          target: {
            kind: 'enemy',
            id: bandit.id,
            actorId: bandit.id,
            roomId: room.id,
            position: bandit.presence!.position,
          },
          hearts: 100,
          source: 'gun',
        }).defeated,
      ).toBe(true);
    }
    (game as unknown as SnakeGamePrivate).tickFactionRaidGameplay();

    const aftermath = game
      .getCurrentFactionEvents()
      .find((current) => current.type === 'raid-aftermath' && current.roomId === room.id);
    expect(aftermath?.tags).toContain('player-helped');
    expect(game.getRecentWorldRumors().some((rumor) => rumor.tags.includes('raid-aftermath'))).toBe(
      true,
    );
  });

  it('keeps cave den monsters as native Actors and unlocks the reward only after clearing the roster', () => {
    const game = createGame();
    const room = game.getRoom('cave:2,0,0:0');
    expect(room.cave).toBeDefined();
    room.cave!.enemyCount = 3;
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const runtime = game as unknown as SnakeGamePrivate;
    runtime.ensureCaveDenActors(room, []);
    const actors = game
      .getActorSystem()
      .getActorsInRoom(room.id)
      .filter((actor) => actor.flags.nativeCaveDen);
    expect(actors).toHaveLength(3);
    expect(game.getEnemies(room.id)).toHaveLength(0);
    expect(runtime.hasLivingCaveDenActors(room.id)).toBe(true);
    for (const actor of actors) {
      expect(
        runtime.applyCombatDamage({
          target: {
            kind: 'enemy',
            id: actor.id,
            actorId: actor.id,
            roomId: room.id,
            position: actor.presence!.position,
          },
          hearts: 100,
          source: 'gun',
        }).defeated,
      ).toBe(true);
    }
    expect(runtime.hasLivingCaveDenActors(room.id)).toBe(false);
    runtime.ensureCaveDenActors(room, []);
    expect(
      game
        .getActorSystem()
        .getActorsInRoom(room.id)
        .filter((actor) => actor.flags.nativeCaveDen),
    ).toHaveLength(0);
  });

  it('adopts an ordinary generated wilderness bandit without losing its identity', () => {
    const game = createGame();
    const room = game.getRoom('20,20,0');
    room.town = undefined;
    room.village = undefined;
    room.goblinCamp = undefined;
    room.ruins = undefined;
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const runtime = game as unknown as SnakeGamePrivate;
    let id = '';
    for (let i = 0; i < 1000; i++) {
      const candidate = `ordinary-wilderness-${i}`;
      const kit = withBanditArcana({
        id: 'enemy-test',
        actorId: candidate,
        roomId: room.id,
        position: { x: 5, y: 5 },
        encounterKind: 'enemy',
        fireCooldown: 0,
        moveCooldown: 0,
        aimDirection: { x: 0, y: 1 },
        flashTicks: 0,
      });
      if (kit.arcaneRole === 'ordinary' && !kit.carriedPotion && !getBanditFirearm(kit)) {
        id = candidate;
        break;
      }
    }
    expect(id).not.toBe('');
    const enemy = runtime.enemies.spawnHostileNpc(
      room.id,
      { x: 5, y: 5 },
      'Bandit',
      2,
      'test-wilderness',
      1,
      id,
    );
    enemy.id = 'enemy-test';
    enemy.encounterKind = 'enemy';
    runtime.ensureActorsFromRoomContent(room);
    const actor = game.getActorSystem().getActor(id)!;
    expect(actor.flags.nativeWilderness).toBe(true);
    expect(actor.presence?.position).toEqual({ x: 5, y: 5 });
    expect(actor.health?.current).toBe(1);
    expect(game.getEnemies(room.id).some((entry) => entry.actorId === id)).toBe(false);
    expect(
      game.getPresentActorRenderProfilesForRoom(room.id).some((entry) => entry.actorId === id),
    ).toBe(true);
  });

  it('adopts an authored wizard with its spent shield and preserves its scripted identity', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const runtime = game as unknown as SnakeGamePrivate;
    const id = 'test-native-ruin-wizard';
    const enemy = runtime.enemies.spawnHostileNpc(
      room.id,
      { x: 5, y: 5 },
      'Evil Wizard',
      5,
      'wizard-fixture',
      4,
      id,
    );
    Object.assign(enemy, {
      id: `ruin-wizard:${room.id}:0`,
      encounterKind: 'enemy',
      arcaneRole: 'wizard',
      arcaneTome: true,
      carriedPotion: null,
      potionEffect: 'shield',
      potionTicks: 10,
    });
    runtime.ensureActorsFromRoomContent(room);
    const system = game.getActorSystem();
    const actor = system.getActor(id)!;
    expect(actor.flags.nativeRuinOccupant).toBe(true);
    expect(actor.flags.enemyId).toBe(enemy.id);
    expect(actor.health?.current).toBe(4);
    expect(actor.combat?.specialization).toMatchObject({
      spell: 'firebolt',
      carriedPotion: null,
      potionTicks: 10,
    });
    expect(game.getEnemies(room.id).some((entry) => entry.actorId === id)).toBe(false);
    const target = {
      kind: 'enemy' as const,
      id: enemy.id,
      actorId: id,
      roomId: room.id,
      position: { x: 5, y: 5 },
    };
    expect(runtime.applyCombatDamage({ target, hearts: 1, source: 'gun' }).hit).toBe(true);
    expect(system.getActor(id)?.health?.current).toBe(4);
    expect(system.getActor(id)?.combat?.specialization?.potionTicks).toBe(0);
    expect(runtime.applyCombatDamage({ target, hearts: 1, source: 'gun' }).hit).toBe(true);
    expect(system.getActor(id)?.health?.current).toBe(3);
    runtime.ensureActorsFromRoomContent(room);
    expect(system.getActor(id)?.combat?.specialization?.carriedPotion).toBeNull();
    expect(game.getEnemies(room.id).some((entry) => entry.actorId === id)).toBe(false);
  });

  it('lets combatants leave edge spawns and pursue beyond their idle radius', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const runtime = game as unknown as SnakeGamePrivate;
    const system = game.getActorSystem();
    const actor = system.registry.ensureTownResidentActor({
      actorId: 'edge-raider',
      residentId: 'edge-raider',
      name: 'Edge Raider',
      role: 'bandit',
      factionId: 'bandits',
      townId: 'test',
      currentRoomId: room.id,
    });
    const position = { x: defaultGameConfig.grid.cols - 1, y: defaultGameConfig.grid.rows - 1 };
    const body = {
      actorId: actor.id,
      relationshipId: actor.id,
      roomId: room.id,
      position,
      anchor: position,
      wanderRadius: 2,
      stationary: false,
      moveCooldown: 0,
    };
    system.registry.update(actor.id, (current) => ({
      ...current,
      goal: {
        kind: 'attackActor',
        priority: 90,
        roomId: room.id,
        targetActorId: 'defender',
        reason: 'faction-conflict',
      },
    }));
    expect(runtime.canNpcBodyStandAt(room, body, { x: position.x - 1, y: position.y })).toBe(true);
    expect(runtime.canNpcBodyStandAt(room, body, { x: 10, y: 10 })).toBe(true);
    expect(runtime.canNpcBodyStandAt(room, body, { x: position.x + 1, y: position.y })).toBe(false);
    const spawns = runtime.findBanditRaidSpawnPositions(room, 3);
    expect(spawns).toHaveLength(3);
    expect(spawns.every(({ x, y }) => x > 0 && y > 0 && x < position.x && y < position.y)).toBe(
      true,
    );
  });

  it('keeps ordinary and wizard raiders native with persistent specialized loadouts', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const system = game.getActorSystem();
    const makeRaider = (wizard: boolean, position: Vector2Like) => {
      let chosenId: string | undefined;
      for (let index = 0; index < 1000; index++) {
        const actorId = `test-raid-${index}`;
        const receipt: EnemyInstance = {
          id: 'npc-hostile:raidBandit-test',
          actorId,
          roomId: room.id,
          position,
          encounterKind: 'npc-hostile',
          fireCooldown: 0,
          moveCooldown: 0,
          aimDirection: { x: 0, y: 1 },
          flashTicks: 0,
        };
        const kit = withBanditArcana(receipt);
        if (
          wizard
            ? kit.arcaneRole === 'wizard'
            : kit.arcaneRole === 'ordinary' && !kit.carriedPotion && !getBanditFirearm(kit)
        ) {
          chosenId = actorId;
          break;
        }
      }
      if (!chosenId) throw new Error('Could not find a deterministic raid kit');
      const actor = system.registry.ensureTownResidentActor({
        actorId: chosenId,
        residentId: chosenId,
        name: chosenId,
        role: 'bandit',
        factionId: 'bandits',
        townId: 'test',
        currentRoomId: room.id,
      });
      system.setPresence(
        actor.id,
        createActorPresence({ roomId: room.id, position }),
        'raid-fixture',
      );
      return system.getActor(actor.id)!;
    };
    const ordinary = makeRaider(false, { x: 4, y: 4 });
    const wizard = makeRaider(true, { x: 6, y: 4 });
    game.startBanditRaidForCurrentRoom(55, [ordinary, wizard]);
    expect(system.getActor(ordinary.id)?.flags.raidNative).toBe(true);
    expect(game.getEnemies(room.id).some((enemy) => enemy.actorId === ordinary.id)).toBe(false);
    expect(system.getActor(wizard.id)?.flags.raidNative).toBe(true);
    expect(system.getActor(wizard.id)?.combat?.specialization?.spell).toBe('firebolt');
    expect(game.getEnemies(room.id).some((enemy) => enemy.actorId === wizard.id)).toBe(false);
    (game as unknown as SnakeGamePrivate).tickFactionRaidGameplay();
    expect(game.getEnemies(room.id).some((enemy) => enemy.actorId === ordinary.id)).toBe(false);
    expect(game.getEnemies(room.id).filter((enemy) => enemy.actorId === wizard.id)).toHaveLength(0);
    expect(system.getActor(wizard.id)?.combat?.specialization?.spell).toBe('firebolt');
  });

  it('marks local shopkeepers and guards as raid responders while shops close', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.village = {
      name: 'Test Village',
      center: { x: 8, y: 8 },
      residents: [{ id: 'guard', name: 'Nessa', x: 6, y: 5, portraitId: 'sage-1' }],
      shopkeeper: { id: 'shop', name: 'Rook', x: 8, y: 5, portraitId: 'sage-2' },
    } as unknown as never;

    game.startBanditRaidForCurrentRoom(55);

    const shopActorId = actorIdForTownResident(`village:${room.id}`, 'shop', 'shopkeeper');
    const guardActorId = actorIdForTownResident(`village:${room.id}`, 'guard', 'resident');
    const shop = game.getActorSystem().getActor(shopActorId);
    const guard = game.getActorSystem().getActor(guardActorId);

    expect(shop?.flags.shopClosedReason).toBe('Closed during the raid');
    expect(shop?.flags.raidDefender).toBe(true);
    expect(guard?.flags.raidShelter).toBe(true);
    expect(
      game.getActorInteractionMenu(shopActorId)?.options.find((option) => option.id === 'shop')
        ?.enabled,
    ).toBe(false);
    expect(
      game
        .getActorInteractionMenu(shopActorId)
        ?.indicators.some((indicator) => indicator.kind === 'faction'),
    ).toBe(true);
  });
});

describe('actor room brains', () => {
  it('materializes active wanderer encounters as actor-owned bodies that seek the player', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    const actorId = actorIdForWanderer('road-scribe');
    game.getActorSystem().registry.ensureWandererActor({
      actorId,
      encounterId: 'road-scribe',
      displayName: 'Road Scribe',
      roomId: room.id,
      portraitId: 'sage-1',
      createdAtRoomNumber: 1,
    });
    game.getActorSystem().registry.setGoal(actorId, {
      kind: 'seekPlayer',
      priority: 55,
      roomId: room.id,
      targetPosition: { x: 1, y: 1 },
      reason: 'wanderer-encounter',
    });
    game.setFlag('npc.randomEncounter', {
      id: 'road-scribe',
      kind: 'flavor',
      name: 'Road Scribe',
      pages: ['A road scribe waves you over.'],
      roomId: room.id,
      x: 10,
      y: 10,
      statsNote: 'Wanderer',
      actorId,
      portraitId: 'sage-1',
    });

    (game as unknown as SnakeGamePrivate).ensureActorsFromRoomContent(room);
    (game as unknown as SnakeGamePrivate).materializeActorsForRoom(room);
    const body = (game as unknown as SnakeGamePrivate).npcBodies.get('wanderer:road-scribe');

    expect(body?.actorId).toBe(actorId);
    expect(game.getActorSystem().getActor(actorId)?.presence).toMatchObject({
      roomId: room.id,
      materialized: true,
      position: { x: 10, y: 10 },
    });

    const before = { ...body!.position };
    body!.moveCooldown = 0;
    (game as unknown as SnakeGamePrivate).tickNpcBodies(room);

    const after = (game as unknown as SnakeGamePrivate).npcBodies.get('wanderer:road-scribe');
    const updatedActor = game.getActorSystem().getActor(actorId);
    expect(after).toBeDefined();
    expect(after!.position).not.toEqual(before);
    expect(updatedActor?.activity?.kind).toBe('walking');
  });

  it('spawns wanderers on legal actor tiles and pursues the current player-adjacent tile', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: defaultGameConfig.grid.cols - 1, y: 17 },
      { x: 1, y: 0 },
    );

    const spawn = (game as unknown as SnakeGamePrivate).findEncounterSpawn(room.id);

    expect(spawn).toBeTruthy();
    expect(spawn!.x).toBeGreaterThan(0);
    expect(spawn!.x).toBeLessThan(defaultGameConfig.grid.cols - 1);
    expect(spawn!.y).toBeGreaterThan(0);
    expect(spawn!.y).toBeLessThan(defaultGameConfig.grid.rows - 1);

    const actorId = actorIdForWanderer('edge-scribe');
    game.getActorSystem().registry.ensureWandererActor({
      actorId,
      encounterId: 'edge-scribe',
      displayName: 'Edge Scribe',
      roomId: room.id,
      portraitId: 'sage-1',
      createdAtRoomNumber: 1,
    });
    game.getActorSystem().setPresence(
      actorId,
      {
        roomId: room.id,
        position: spawn!,
        anchor: spawn!,
        materialized: true,
        wanderRadius: Math.max(defaultGameConfig.grid.cols, defaultGameConfig.grid.rows),
      },
      'test-wanderer-spawn',
    );
    game.getActorSystem().requestGoal(actorId, {
      kind: 'seekPlayer',
      priority: 55,
      roomId: room.id,
      targetPosition: { x: defaultGameConfig.grid.cols - 1, y: 17 },
      reason: 'legacy-stale-target',
    });
    game.setFlag('npc.randomEncounter', {
      id: 'edge-scribe',
      kind: 'flavor',
      name: 'Edge Scribe',
      pages: ['An edge scribe approaches.'],
      roomId: room.id,
      x: spawn!.x,
      y: spawn!.y,
      statsNote: 'Wanderer',
      actorId,
      portraitId: 'sage-1',
    });
    (game as unknown as SnakeGamePrivate).materializeActorsForRoom(room);
    game.placeSnakeBodyAtLocal(room.id, { x: 20, y: 10 }, { x: 1, y: 0 });

    for (let index = 0; index < 80; index += 1) {
      const body = (game as unknown as SnakeGamePrivate).npcBodies.get('wanderer:edge-scribe');
      if (body) {
        body.moveCooldown = 0;
      }
      (game as unknown as SnakeGamePrivate).tickNpcBodies(room);
    }

    const actor = game.getActorSystem().getActor(actorId);
    const position = actor?.presence?.position;
    expect(position).toBeDefined();
    expect(position).not.toEqual({ x: defaultGameConfig.grid.cols - 1, y: 17 });
    expect(Math.abs(position!.x - 20) + Math.abs(position!.y - 10)).toBeLessThanOrEqual(1);
  });

  it('moves threatened civilians away from active room danger', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.village = {
      name: 'Test Village',
      center: { x: 8, y: 8 },
      residents: [{ id: 'marta', name: 'Marta', x: 7, y: 7, portraitId: 'sage-1' }],
      shopkeeper: { id: 'shop', name: 'Rook', x: 10, y: 7, portraitId: 'sage-2' },
    } as unknown as never;
    (game as unknown as SnakeGamePrivate).ensureActorsFromRoomContent(room);
    (game as unknown as SnakeGamePrivate).materializeActorsForRoom(room);
    const actorId = actorIdForTownResident(`village:${room.id}`, 'marta', 'resident');
    const relationshipId = `resident:${room.id}:marta`;
    const body = (game as unknown as SnakeGamePrivate).npcBodies.get(relationshipId)!;
    body.position = { x: 7, y: 7 };
    body.anchor = { x: 7, y: 7 };
    body.wanderRadius = 4;
    body.moveCooldown = 0;
    game.getActorSystem().registry.update(actorId, (actor) => ({
      ...actor,
      mood: { ...actor.mood, fear: 55, stress: 55 },
      flags: { ...actor.flags, raidShelter: true },
    }));
    (game as unknown as SnakeGamePrivate).enemies.spawnHostileNpc(
      room.id,
      { x: 6, y: 7 },
      'Bandit',
      1,
      'brain-test-bandit',
    );

    (game as unknown as SnakeGamePrivate).tickNpcBodies(room);

    expect(body.position.x).toBeGreaterThan(7);
  });

  it('lets nearby linked actors share remembered rumors', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    room.layout = Array.from({ length: defaultGameConfig.grid.rows }, () =>
      '.'.repeat(defaultGameConfig.grid.cols),
    );
    room.village = {
      name: 'Test Village',
      center: { x: 8, y: 8 },
      residents: [
        { id: 'marta', name: 'Marta', x: 7, y: 7, portraitId: 'sage-1' },
        { id: 'nina', name: 'Nina', x: 8, y: 7, portraitId: 'sage-2' },
      ],
      shopkeeper: { id: 'shop', name: 'Rook', x: 10, y: 7, portraitId: 'sage-3' },
    } as unknown as never;
    (game as unknown as SnakeGamePrivate).ensureActorsFromRoomContent(room);
    (game as unknown as SnakeGamePrivate).materializeActorsForRoom(room);
    const sourceActorId = actorIdForTownResident(`village:${room.id}`, 'marta', 'resident');
    const targetActorId = actorIdForTownResident(`village:${room.id}`, 'nina', 'resident');
    game.getActorSystem().registry.update(sourceActorId, (actor) => ({
      ...actor,
      relationships: [
        ...actor.relationships.filter((link) => link.actorId !== targetActorId),
        { actorId: targetActorId, relationship: 'friend', strength: 80 },
      ],
      memory: [
        ...actor.memory,
        {
          id: 'memory:raid-warning:test',
          type: 'bandit-raid-started',
          summary: 'Bandits were seen testing the gate hinges.',
          source: 'rumor',
          intensity: 36,
          roomId: room.id,
          tags: ['rumor', 'bandit', 'raid'],
          createdAtRoomNumber: 4,
        },
      ],
    }));
    const sourceBody = (game as unknown as SnakeGamePrivate).npcBodies.get(
      `resident:${room.id}:marta`,
    )!;
    const targetBody = (game as unknown as SnakeGamePrivate).npcBodies.get(
      `resident:${room.id}:nina`,
    )!;
    sourceBody.position = { x: 7, y: 7 };
    sourceBody.moveCooldown = 0;
    targetBody.position = { x: 8, y: 7 };

    (game as unknown as SnakeGamePrivate).shareActorGossip(
      room,
      game.getActorSystem().getActor(sourceActorId)!,
      targetActorId,
      game.getActorSystem().getActor(sourceActorId)!.memory.slice(-1)[0],
    );

    const target = game.getActorSystem().getActor(targetActorId);
    expect(
      target?.memory.some((memory) => memory.source === 'heard' && memory.tags.includes('gossip')),
    ).toBe(true);
    expect(
      game
        .getActorSystem()
        .events.getRecent()
        .some((event) => event.type === 'actor-rumor-shared'),
    ).toBe(true);
  });
});
