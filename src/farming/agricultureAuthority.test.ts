import { describe, expect, it } from 'vitest';
import { SnakeGame } from '../game/snakeGame.js';
import { defaultGameConfig } from '../config/gameConfig.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { AuthoritativeGameSession } from '../session/AuthoritativeGameSession.js';
import { SceneReadReplica } from '../session/SceneReadReplica.js';
import { createBaseActor } from '../actors/actorFactory.js';
import { WORLD_DAY_MS } from './farmingState.js';
import { CROPS, getCrop, produceItem } from './cropCatalog.js';
import { tryPlaceVillage } from '../world/village.js';
import { generateHumanTown } from '../world/town.js';
import { referenceRetailPrice } from '../shops/shopProfiles.js';
import type { SceneActionCommand } from '../session/SceneActionCommand.js';
import worldWorkQuests, {
  FARM_ORDER_FLAG,
  FARM_ORDER_ID,
  type FarmOrder,
} from '../quests/definitions/worldWorkQuests.js';

function fixture(registry = new QuestRegistry()) {
  const game = new SnakeGame(
    { ...defaultGameConfig, rng: { seed: 'agriculture-authority' } },
    registry,
  );
  game.reset();
  const room = game.getCurrentRoom();
  room.layout = room.layout.map((row) => '.'.repeat(row.length));
  room.portals = [];
  room.vegetation = [];
  game.bosses.clearAll();
  for (let i = 0; i < 20 && game.getEnemies(room.id).length; i++)
    game.damageCarImpactAt(
      room.id,
      game.getEnemies(room.id).map((enemy) => enemy.position),
    );
  game.placeSnakeBodyAtLocal(room.id, { x: 5, y: 5 }, { x: 1, y: 0 });
  const session = new AuthoritativeGameSession({ game });
  const alice = session.registerConnection('a', 'Alice'),
    bob = session.registerConnection('b', 'Bob');
  game.runForPlayer(bob, () => game.placeSnakeBodyAtLocal(room.id, { x: 6, y: 5 }, { x: 1, y: 0 }));
  for (const id of [alice, bob])
    game.runForPlayer(id, () => {
      game.getInventory().addItem('farm-hoe');
      game.getInventory().addItem('watering-can');
      game.getInventory().addItem('seed-radish', 3);
    });
  const contextToken = (id: string) => game.runForPlayer(id, () => game.getFarmContextToken());
  const farm = (
    id: string,
    nonce: number,
    action: 'till' | 'plant' | 'water' | 'harvest',
    target = { dx: 0, dy: 0 },
  ) =>
    session.executeCommand({
      type: 'farmingAction',
      playerId: id,
      nonce,
      contextToken: contextToken(id),
      action,
      seedItemId: 'seed-radish',
      target,
    });
  return { game, session, room, alice, bob, farm, contextToken };
}

describe('agriculture real authoritative session transactions', () => {
  it('delivers mixed-quality produce once and follows the farmer when they move', async () => {
    const registry = new QuestRegistry();
    for (const quest of worldWorkQuests) registry.register(quest);
    const { game, session, room, alice, bob } = fixture(registry);
    const layout = room.layout.map((row) => row.split(''));
    const placed = tryPlaceVillage(layout, game.config.grid, () => 0, 'provence-valley');
    expect(placed?.village.archetype).toBe('farming');
    room.village = placed!.village;

    const farmer = createBaseActor({
      id: 'harvest-order-farmer',
      displayName: 'Farmer',
      kind: 'civilian',
      role: 'resident',
      species: 'human',
      thickness: 'medium',
      currentRoomId: room.id,
    });
    farmer.presence = { roomId: room.id, position: { x: 5, y: 6 }, materialized: true };
    const actors = game.getActorSystem().registry;
    actors.upsert(farmer);
    const open = { type: 'openActor', playerId: alice, actorId: farmer.id } as const;
    const choose = (optionId: string, menuId = session.getSnapshot(alice).ui.interaction!.id) =>
      session.executeCommand({ type: 'selectInteraction', playerId: alice, menuId, optionId });

    expect(await session.executeCommand(open)).toMatchObject({ ok: true });
    expect(await choose('take-quest')).toMatchObject({ ok: true });
    expect(await choose('accept')).toMatchObject({ ok: true });
    expect(game.getActiveQuestMarkerQuestId()).toBe(FARM_ORDER_ID);
    expect(game.runForPlayer(bob, () => game.getAcceptedQuestIds())).not.toContain(FARM_ORDER_ID);
    const order = game.getFlag<FarmOrder>(FARM_ORDER_FLAG)!;
    const crop = getCrop(order.cropId)!;
    const ordinary = produceItem(crop, 'normal');
    const good = produceItem(crop, 'good');
    game.addItem(ordinary, 2);
    game.addItem(good, 3);

    expect(await session.executeCommand(open)).toMatchObject({ ok: true });
    const oldMenu = session.getSnapshot(alice).ui.interaction!.id;
    actors.update(farmer.id, (actor) => ({
      ...actor,
      presence: { roomId: room.id, position: { x: 12, y: 10 }, materialized: true },
    }));
    const deliver = `quest:${FARM_ORDER_ID}:deliver`;
    expect(await choose(deliver, oldMenu)).toMatchObject({ ok: false });
    expect(game.getInventory().getItemCount(ordinary)).toBe(2);
    expect(game.getInventory().getItemCount(good)).toBe(3);

    game.placeSnakeBodyAtLocal(room.id, { x: 11, y: 10 }, { x: 1, y: 0 });
    expect(await session.executeCommand(open)).toMatchObject({ ok: true });
    const before = game.getScore();
    const deliveryMenu = session.getSnapshot(alice).ui.interaction!.id;
    expect(await choose(deliver, deliveryMenu)).toMatchObject({ ok: true });
    expect(await choose(deliver, deliveryMenu)).toMatchObject({ ok: false });
    expect(game.getInventory().getItemCount(ordinary)).toBe(0);
    expect(game.getInventory().getItemCount(good)).toBe(1);
    expect(game.getInventory().getItemCount('farm-compost')).toBe(2);
    expect(game.getScore()).toBe(before + 45);
    expect(game.getCompletedQuestIds()).toContain(FARM_ORDER_ID);
  });

  it('village crops are real, require an explicit theft choice and never refill on reentry', async () => {
    const { game, session, room, alice, contextToken } = fixture();
    const layout = room.layout.map((row) => row.split(''));
    const placed = tryPlaceVillage(layout, game.config.grid, () => 0, 'provence-valley');
    if (!placed) throw new Error('Expected farming village');
    room.layout = layout.map((row) => row.join(''));
    room.village = placed.village;
    room.questGiver = placed.questGiver;
    game.runForPlayer(alice, () => game.moveToRoom(room.id, { x: 5, y: 5 }));
    expect(game.getFarmCells(room.id)).toHaveLength(18);
    const cell = game.getFarmCells(room.id).find((entry) => entry.crop?.stage === 'ready');
    if (!cell?.crop) throw new Error('Expected ripe village crop');
    const cropInstanceId = cell.crop.instanceId;
    const cropId = cell.crop.cropId;
    game.runForPlayer(alice, () =>
      game.placeSnakeBodyAtLocal(room.id, { x: cell.x, y: cell.y }, { x: 1, y: 0 }),
    );
    const command = {
      type: 'farmingAction' as const,
      action: 'harvest' as const,
      playerId: alice,
      target: { dx: 0, dy: 0 },
      contextToken: contextToken(alice),
    };
    expect((await session.executeCommand({ ...command, nonce: 1 })).ok).toBe(false);
    expect(
      (
        await session.executeCommand({
          ...command,
          nonce: 2,
          confirmed: true,
          cropInstanceId: 'stale',
        })
      ).ok,
    ).toBe(false);
    expect(
      (await session.executeCommand({ ...command, nonce: 3, confirmed: true, cropInstanceId })).ok,
    ).toBe(true);
    expect(
      (await session.executeCommand({ ...command, nonce: 4, confirmed: true, cropInstanceId })).ok,
    ).toBe(false);
    expect(
      game
        .getFarmingState()
        .incidents.filter((incident) => incident.kind === 'stolen' && incident.cropId === cropId),
    ).toHaveLength(1);
    game.runForPlayer(alice, () => game.moveToRoom(room.id, { x: 5, y: 5 }));
    expect(
      game.getFarmCells(room.id).find((entry) => entry.x === cell.x && entry.y === cell.y)?.crop
        ?.stage,
    ).not.toBe('ready');
  });

  it('opening a locked residence without its deliberate choice cannot enter or commit a crime', async () => {
    const { game, session, room, alice } = fixture();
    room.town = generateHumanTown({ biomeId: room.biomeId, seed: 2, roomNumber: 1 });
    room.layerEntrances = [
      {
        id: 'private-door',
        layerId: 'private-door-layer',
        parentRoomId: room.id,
        x: 6,
        y: 5,
        kind: 'townInterior',
        templateId: 'residentialHome',
        doorKind: 'homeDoorClosed',
        locked: true,
        crimeOnEntry: true,
        publicAccess: false,
        returnPosition: { x: 5, y: 5 },
      },
    ];
    const before = game.getCurrentTown()?.wantedLevel;
    expect(game.resolveNearbyTownDoorAccess()?.actions).toEqual(['leave', 'break-in']);
    const command = {
      type: 'worldInteraction' as const,
      action: 'town-door' as const,
      playerId: alice,
    };
    expect((await session.executeCommand(command)).ok).toBe(false);
    expect((await session.executeCommand({ ...command, optionId: 'different-door' })).ok).toBe(
      false,
    );
    expect(game.getCurrentRoom().id).toBe(room.id);
    expect(game.getCurrentTown()?.wantedLevel).toBe(before);
  });

  it('grows free wilderness crops offscreen and awards a simultaneous shared harvest exactly once', async () => {
    const { game, session, room, alice, bob, farm } = fixture();
    expect((await farm(alice, 1, 'till')).ok).toBe(true);
    expect(game.getRoomClaim()).toBeUndefined();
    expect((await farm(alice, 2, 'plant')).ok).toBe(true);
    expect((await farm(alice, 3, 'water')).ok).toBe(true);
    expect(game.getInventory().getItemCount('seed-radish')).toBe(2);
    game.runForPlayer(alice, () => game.moveToRoom('21,21,0', { x: 5, y: 5 }));
    game.updateAtmosphere(WORLD_DAY_MS);
    game.runForPlayer(alice, () => game.moveToRoom(room.id, { x: 5, y: 5 }));
    expect(game.getFarmCells()[0]?.crop?.stage).toBe('ready');
    const results = await Promise.all([
      farm(alice, 4, 'harvest'),
      farm(bob, 1, 'harvest', { dx: -1, dy: 0 }),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    const total = [alice, bob].reduce(
      (sum, id) =>
        sum +
        game.runForPlayer(id, () =>
          game
            .getInventory()
            .getAllItems()
            .filter(([id]) => id.startsWith('produce-radish'))
            .reduce((sum, [, count]) => sum + count, 0),
        ),
      0,
    );
    expect(total).toBe(2);
    expect(game.getFarmCells()[0]?.crop).toBeUndefined();
    session.refreshSnapshot();
    const replica = new SceneReadReplica(
      game.config,
      new QuestRegistry(),
      session.getSnapshot(bob),
    );
    expect(replica.game.getFarmCells()).toEqual(game.getFarmCells());
    expect(() => replica.game.performFarmAction({ action: 'till' })).toThrow(
      'Client replica cannot execute',
    );
  });
  it('retries cannot plant twice, consume two seeds or repeat a watering action', async () => {
    const { game, alice, farm } = fixture();
    await farm(alice, 1, 'till');
    await farm(alice, 2, 'plant');
    await farm(alice, 2, 'plant');
    expect(game.getInventory().getItemCount('seed-radish')).toBe(2);
    await farm(alice, 3, 'water');
    await farm(alice, 3, 'water');
    expect(game.getFlag('farm.canCharges')).toBe(7);
    const old = await farm(alice, 1, 'till');
    expect(old.ok).toBe(false);
    expect(game.getFarmCells()).toHaveLength(1);
  });
  it('rejects a menu choice after an authoritative room change', async () => {
    const { game, session, alice, contextToken } = fixture();
    const token = contextToken(alice);
    game.moveToRoom('21,21,0', { x: 5, y: 5 });
    const result = await session.executeCommand({
      type: 'farmingAction',
      action: 'till',
      playerId: alice,
      nonce: 1,
      contextToken: token,
    });
    expect(result.ok).toBe(false);
    expect(result.message).toContain('changed rooms');
    expect(game.getFarmRoomIds()).toHaveLength(0);
  });
  it('charges exact claim price once, refuses a rival owner, and releases without a refund', async () => {
    const { game, session, alice, bob, contextToken } = fixture();
    game.setScore(40);
    const claim: SceneActionCommand = {
      type: 'territoryAction',
      action: 'claimCurrentRoom',
      playerId: alice,
      nonce: 1,
      contextToken: contextToken(alice),
    };
    expect((await session.executeCommand(claim)).ok).toBe(true);
    expect(game.getScore()).toBe(0);
    expect((await session.executeCommand(claim)).ok).toBe(true);
    expect(game.getScore()).toBe(0);
    expect(
      (await session.executeCommand({ ...claim, playerId: bob, contextToken: contextToken(bob) }))
        .ok,
    ).toBe(false);
    expect(game.getRoomClaim()?.ownerId).toBe(alice);
    expect(
      (
        await session.executeCommand({
          type: 'territoryAction',
          action: 'releaseCurrentRoom',
          confirmed: true,
          playerId: alice,
          nonce: 2,
          contextToken: contextToken(alice),
        })
      ).ok,
    ).toBe(true);
    expect(game.getRoomClaim()).toBeUndefined();
    expect(game.getScore()).toBe(0);
  });
  it('separate farm and harvest grants survive a real checkpoint round trip', async () => {
    const { game, session, alice, bob, contextToken, farm } = fixture();
    game.setScore(40);
    await session.executeCommand({
      type: 'territoryAction',
      action: 'claimCurrentRoom',
      playerId: alice,
      nonce: 1,
      contextToken: contextToken(alice),
    });
    expect((await farm(bob, 1, 'till')).ok).toBe(false);
    await session.executeCommand({
      type: 'territoryAction',
      action: 'grant',
      granteePlayerId: bob,
      permission: 'farm',
      playerId: alice,
      nonce: 2,
      contextToken: contextToken(alice),
    });
    expect((await farm(bob, 2, 'till')).ok).toBe(true);
    expect((await farm(bob, 3, 'plant')).ok).toBe(true);
    await farm(bob, 4, 'water');
    game.updateAtmosphere(WORLD_DAY_MS);
    expect((await farm(bob, 5, 'harvest')).ok).toBe(false);
    const saved = game.getSaveData();
    expect(
      saved.construction?.claims?.find((claim) => claim.ownerId === alice)?.access?.[bob],
    ).toEqual(['farm']);
    expect(game.loadFromSaveData(saved)).toBe(true);
    expect(game.getRoomClaim()?.access?.[bob]).toEqual(['farm']);
    expect(game.getFarmingState().actions?.find((action) => action.playerId === bob)?.nonce).toBe(
      5,
    );
  });
  it('merchant transactions consume actual ordinary/contraband produce and preserve quality premiums', () => {
    const { game, room } = fixture();
    const merchant = createBaseActor({
      id: 'farm-merchant',
      displayName: 'Farm Merchant',
      kind: 'civilian',
      role: 'shopkeeper',
      species: 'human',
      thickness: 'medium',
      currentRoomId: room.id,
    });
    merchant.presence = {
      roomId: room.id,
      position: { x: 5, y: 6 },
      materialized: true,
      stationary: true,
    };
    game.getActorSystem().registry.upsert(merchant);
    game.getInventory().addItem('produce-radish-excellent', 2);
    game.setScore(0);
    expect(game.sellFarmProduce(merchant.id, 'produce-radish-excellent', -1).ok).toBe(false);
    expect(game.sellFarmProduce(merchant.id, 'produce-radish-excellent', 3).ok).toBe(false);
    expect(game.getScore()).toBe(0);
    expect(game.sellFarmProduce(merchant.id, 'produce-radish-excellent', 2).ok).toBe(true);
    expect(game.getScore()).toBe(6);
    expect(game.getInventory().getItemCount('produce-radish-excellent')).toBe(0);
    expect(game.sellFarmProduce(merchant.id, 'produce-radish-excellent', 2).ok).toBe(false);
    expect(game.getScore()).toBe(6);
    game.getInventory().addItem('cannabis-bud', 2);
    // All merchants buy saleable goods; a specialist pays more for their category.
    expect(
      game.getMerchantSellOffers(merchant.id).find((offer) => offer.itemId === 'cannabis-bud')
        ?.price,
    ).toBe(15);
    expect(game.sellFarmProduce(merchant.id, 'cannabis-bud', 1).ok).toBe(true);
    expect(game.getScore()).toBe(21);
    game.getActorSystem().registry.update(merchant.id, (actor) => ({
      ...actor,
      role: 'blackMarketMerchant',
      shopProfileId: 'black-market',
    }));
    expect(
      game.getMerchantSellOffers(merchant.id).find((offer) => offer.itemId === 'cannabis-bud')
        ?.price,
    ).toBeGreaterThan(15);
    expect(game.sellFarmProduce(merchant.id, 'cannabis-bud', 1).ok).toBe(true);
    expect(game.getInventory().getItemCount('cannabis-bud')).toBe(0);
    expect(game.getScore()).toBeGreaterThan(36);
  });
  it('gives specialist merchants a premium, but never lets resale beat purchase price', () => {
    const { game, room } = fixture();
    const merchant = createBaseActor({
      id: 'potion-merchant',
      displayName: 'Potion Merchant',
      kind: 'civilian',
      role: 'shopkeeper',
      species: 'human',
      thickness: 'medium',
      currentRoomId: room.id,
    });
    merchant.presence = {
      roomId: room.id,
      position: { x: 5, y: 6 },
      materialized: true,
      stationary: true,
    };
    game.getActorSystem().registry.upsert(merchant);
    game.getInventory().addItem('healing-potion', 2);
    const ordinary = game
      .getMerchantSellOffers(merchant.id)
      .find((offer) => offer.itemId === 'healing-potion');
    expect(ordinary?.price).toBeGreaterThan(0);
    game.getActorSystem().registry.update(merchant.id, (actor) => ({
      ...actor,
      role: 'potionMaker',
      shopProfileId: 'potion-maker',
    }));
    const specialist = game
      .getMerchantSellOffers(merchant.id)
      .find((offer) => offer.itemId === 'healing-potion');
    expect(specialist?.specialty).toBe(true);
    expect(specialist?.price).toBeGreaterThan(ordinary!.price);
    expect(specialist!.price).toBeLessThan(referenceRetailPrice('healing-potion')!);
  });

  it.each(CROPS.filter((crop) => !crop.contraband).map((crop) => crop.id))(
    'ordinary crop %s has a real vendor sale',
    (cropId) => {
      const { game, room } = fixture();
      const crop = CROPS.find((crop) => crop.id === cropId)!;
      const merchant = createBaseActor({
        id: 'produce-buyer',
        displayName: 'Buyer',
        kind: 'civilian',
        role: 'shopkeeper',
        species: 'human',
        thickness: 'medium',
        currentRoomId: room.id,
      });
      merchant.presence = {
        roomId: room.id,
        position: { x: 5, y: 6 },
        materialized: true,
        stationary: true,
      };
      game.getActorSystem().registry.upsert(merchant);
      game.getInventory().addItem(crop.produceItemId);
      const before = game.getScore();
      expect(game.sellFarmProduce(merchant.id, crop.produceItemId, 1).ok).toBe(true);
      expect(game.getScore()).toBe(before + crop.value);
      expect(game.getInventory().getItemCount(crop.produceItemId)).toBe(0);
    },
  );
});
