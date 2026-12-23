import { describe, expect, it } from 'vitest';
import { actorIdForTownResident } from '../../../../actors/actorFactory.js';
import type { Actor } from '../../../../actors/actorTypes.js';
import { getActorPresentation } from '../../../../actors/actorPresentation.js';
import type { LayerEntrance } from '../../../../layers/layerTypes.js';
import type { HeadlessScenario } from '../../../../test/headless/headlessScenario.js';
import { createHeadlessScenario } from '../../../../test/headless/headlessScenario.js';
import {
  adjacentWalkableTile,
  findGeneratedTownDoor,
  walkableTileAwayFrom,
} from '../../../../test/headless/scenarioFixtures.js';
import type { TownResident, TownStructure } from '../../../../world/town.js';
import { isSolidTile } from '../../../../world/tiles.js';
import type { RoomSnapshot } from '../../../../world/types.js';

describe('Town life commerce hardening stories', () => {
  it('staffs both DLC desks and charges only once across developers', async () => {
    const scenario = createHeadlessScenario({ seed: 'rep-tile' });
    scenario.setDayPhase('day');
    const { room, entrance } = findGeneratedTownDoor(scenario, {
      templateId: 'dlcStore',
      radius: 96,
    });
    moveSnakeIntoDoor(scenario, room, entrance);
    await scenario.advanceActorTicks(3);
    const { game } = scenario;
    const staff = game.getActorsInCurrentRoom().filter((a) => a.id.startsWith('town:dlc:'));
    expect(staff.map((a) => a.displayName).sort()).toEqual(['Ryan Brue', 'Sterling Fisher']);
    game.setScore(498);
    for (const [i, actor] of staff.entries()) {
      const at = adjacentWalkableTile(scenario.currentRoom(), actor.presence!.position);
      game.placeSnakeBodyAtLocal(scenario.currentRoom().id, at, { x: 1, y: 0 });
      expect(game.canInteractWithActor(actor.id)).toBe(true);
      expect(game.purchaseActorShopOffer(actor.id, 'dlc.horseArmor').ok).toBe(false);
      if (i === 0) {
        expect(game.getScore()).toBe(498);
        game.setScore(1499);
        expect(game.purchaseActorShopOffer(actor.id, 'dlc.horseArmor').ok).toBe(true);
      }
      expect(game.getScore()).toBe(1000);
      expect(game.getInventory().getItemCount('horse-armor-leather')).toBe(0);
    }
    const store = findGeneratedTownDoor(scenario, { templateId: 'generalStore' });
    moveSnakeIntoDoor(scenario, store.room, store.entrance);
    await scenario.advanceActorTicks(3);
    const merchant = currentRoomActorWithRole(scenario, 'equipmentMerchant');
    expect(game.purchaseActorShopOffer(merchant.id, 'horse-armor-leather').ok).toBe(true);
    expect(game.getScore()).toBe(650);
    expect(game.useInventoryItem('horse-armor-leather').message).toBe('You are not a horse.');
    expect(game.getInventory().getItemCount('horse-armor-leather')).toBe(1);
  });
  for (const [templateId, role, category] of [
    ['weaponShop', 'gunsmith', 'equipment'],
    ['barberShop', 'barber', 'styles'],
    ['gardenCenter', 'gardener', 'items'],
  ] as const) {
    it('staffs and opens the ' + templateId, async () => {
      const scenario = createHeadlessScenario({ seed: 'rep-tile' });
      scenario.setDayPhase('day');
      const { room, entrance } = findGeneratedTownDoor(scenario, { templateId });
      moveSnakeIntoDoor(scenario, room, entrance);
      await scenario.advanceActorTicks(3);
      const actor = currentRoomActorWithRole(scenario, role);
      const shop = scenario.game.getActorShopView(actor.id);
      expect(shop?.categories).toContain(category);
      expect(shop?.offers.length).toBeGreaterThan(2);
    });
  }
  it('preserves heading at a gym and charges the first trainer’s price once', async () => {
    const scenario = createHeadlessScenario({ seed: 'rep-tile' });
    scenario.setDayPhase('day');
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'gym' });
    const { game } = scenario;
    expect(game.getManeuverOfferForCurrentTown()).toBeNull();
    moveSnakeIntoDoor(scenario, room, entrance);
    expect(scenario.currentRoom().layer?.templateId).toBe('gym');
    expect(game.getDirection().y).toBe(entrance.y - entrance.returnPosition.y);
    await scenario.advanceActorTicks(3);
    currentRoomActorWithRole(scenario, 'physicalTrainer');
    expect(game.getManeuverOfferForCurrentTown()?.id).toBe('dash');
    game.setScore(499);
    expect(game.buyManeuverFromCurrentTrainer().ok).toBe(false);
    game.setScore(500);
    expect(game.buyManeuverFromCurrentTrainer().ok).toBe(true);
    expect(game.getScore()).toBe(0);
    expect(game.getManeuverState().equippedId).toBe('dash');
    expect(game.buyManeuverFromCurrentTrainer().ok).toBe(true);
    expect(game.getScore()).toBe(0);
    exitCurrentLayerThroughDoor(scenario);
    expect(game.getCurrentRoom().id).toBe(room.id);
    expect(game.getDirection().y).toBe(entrance.returnPosition.y - entrance.y);
  });
  it('sells one Life Tonic per stocked merchant and rejects repeat purchases without charging', async () => {
    const scenario = createHeadlessScenario({ seed: 'tonic-0' });
    scenario.setDayPhase('day');
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'generalStore' });
    moveSnakeIntoDoor(scenario, room, entrance);
    await scenario.advanceActorTicks(3);
    const { game } = scenario;
    const { id } = currentRoomActorWithRole(scenario, 'equipmentMerchant');
    game.setScore(3000);
    const tonic = () => game.getActorShopView(id)?.offers.find((o) => o.itemId === 'life-tonic');
    expect(tonic()?.quantity).toBe(1);
    expect(game.purchaseActorShopOffer(id, 'life-tonic').ok).toBe(true);
    const paid = game.getScore();
    expect(tonic()).toBeUndefined();
    expect(game.purchaseActorShopOffer(id, 'life-tonic').ok).toBe(false);
    expect(game.getScore()).toBe(paid);
    const key = 'shop.stock.' + game.getAtmosphereState().worldDay + '.' + id + '.life-tonic';
    game.getActorSystem().registry.update(id, (a) => ({ ...a, flags: { ...a.flags, [key]: 4 } }));
    expect(tonic()).toBeUndefined();
  });
  it('TOWN-HARDEN-034 - player layer exits retain the actors and their interior positions', async () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-034-layer-exit-presence' });

    await assertLayerExitPreservesInteriorActors(scenario, { templateId: 'tavern' }, [
      'bartender',
      'cardDealer',
    ]);
    await assertLayerExitPreservesInteriorActors(scenario, { templateId: 'generalStore' }, [
      'equipmentMerchant',
    ]);
    scenario.assertWorldIntegrity();
  }, 30_000);

  it('TOWN-HARDEN-030 - offscreen unvisited shop workers do not generate interiors or recover', async () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-030-unvisited-shop-logical' });
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'potionMaker' });
    const town = requireTown(room);
    const resident = requireResident(town, 'potionMaker');
    const actorId = actorIdForResident(town, resident);

    scenario.enterRoom(room.id, walkableTileAwayFrom(scenario, room.id, entrance, 6));
    scenario.setDayPhase('day');
    await scenario.advanceActorTicks(1);

    const unresolvedWorker = scenario.actor(actorId);
    expect(unresolvedWorker.goal).toMatchObject({
      kind: 'work',
      roomId: entrance.layerId,
    });
    expect(unresolvedWorker.goal?.targetPosition).toBeUndefined();
    expect(unresolvedWorker.schedule?.workPosition).toBeUndefined();

    const roomIdsBefore = scenario.game.getGeneratedRoomIds();
    const generatedBefore = roomIdsBefore.length;
    await scenario.advanceActorTicks(1000, 100);

    const roomIdsAfter = scenario.game.getGeneratedRoomIds();
    expect(
      roomIdsAfter.filter(
        (roomId) => roomId.startsWith('layer:townInterior:') && !roomIdsBefore.includes(roomId),
      ),
    ).toEqual([]);
    expect(roomIdsAfter.length).toBe(generatedBefore);
    expect(
      scenario
        .actorTelemetryEvents()
        .filter((event) => event.type === 'actor.travel_recovered' && event.actorId === actorId),
    ).toEqual([]);
    scenario.assertWorldIntegrity();
  }, 30_000);

  it('TOWN-HARDEN-031 - initially unvisited tavern staff materialize at work without recovery', async () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-031-unvisited-tavern-staff' });
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'tavern' });
    const town = requireTown(room);
    const bartenderId = actorIdForResident(town, requireResident(town, 'bartender'));
    const dealerId = actorIdForResident(town, requireResident(town, 'cardDealer'));

    scenario.enterRoom(room.id, walkableTileAwayFrom(scenario, room.id, entrance, 6));
    scenario.setDayPhase('night');
    await scenario.advanceActorTicks(1);

    for (const actorId of [bartenderId, dealerId]) {
      const actor = scenario.actor(actorId);
      expect(actor.goal).toMatchObject({ kind: 'work', roomId: entrance.layerId });
      expect(actor.goal?.targetPosition).toBeUndefined();
      expect(actor.schedule?.workPosition).toBeUndefined();
    }

    const roomIdsBefore = scenario.game.getGeneratedRoomIds();
    const generatedBefore = roomIdsBefore.length;
    await scenario.advanceActorTicks(1000, 100);
    const roomIdsAfter = scenario.game.getGeneratedRoomIds();
    expect(
      roomIdsAfter.filter(
        (roomId) => roomId.startsWith('layer:townInterior:') && !roomIdsBefore.includes(roomId),
      ),
    ).toEqual([]);
    expect(roomIdsAfter.length).toBeGreaterThanOrEqual(generatedBefore);

    walkSnakeIntoDoor(scenario, room, entrance);
    await scenario.advanceActorTicks(3);

    const bartender = currentRoomActorWithRole(scenario, 'bartender');
    const dealer = currentRoomActorWithRole(scenario, 'cardDealer');
    expect(bartender.id).toBe(bartenderId);
    expect(dealer.id).toBe(dealerId);
    expect(bartender.activity?.kind).toBe('drinking');
    expect(dealer.activity?.kind).toBe('dealing-cards');
    expect(bartender.presence?.position).toBeDefined();
    expect(dealer.presence?.position).toBeDefined();
    expect(
      scenario
        .actorTelemetryEvents()
        .filter(
          (event) =>
            event.type === 'actor.travel_recovered' &&
            (event.actorId === bartenderId || event.actorId === dealerId),
        ),
    ).toEqual([]);
    scenario.assertWorldIntegrity();
  }, 30_000);

  it('TOWN-HARDEN-029 - shopkeeper completes a full station-home-station lifecycle without recovery', async () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-029-shopkeeper-lifecycle' });
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'generalStore' });
    const town = requireTown(room);
    const resident = requireResident(town, 'equipmentMerchant');
    const actorId = actorIdForResident(town, resident);

    scenario.setDayPhase('day');
    scenario.enterRoom(room.id, walkableTileAwayFrom(scenario, room.id, entrance, 6));
    walkSnakeIntoDoor(scenario, room, entrance);
    await scenario.advanceActorTicks(3);

    const workRoomId = scenario.currentRoom().id;
    const atStation = currentRoomActorWithRole(scenario, 'equipmentMerchant');
    const workPosition = atStation.presence?.position;
    expect(atStation.id).toBe(actorId);
    expect(atStation.goal).toMatchObject({
      kind: 'work',
      roomId: workRoomId,
    });
    expect(atStation.activity?.kind).toBe('merchant');
    expect(workPosition).toBeDefined();
    if (!workPosition) {
      throw new Error('Expected materialized shopkeeper work position.');
    }
    expect(scenario.game.resolveNearbyTownDoorAccess()).toBeNull();
    expect(scenario.game.getActorShopView(actorId)).toMatchObject({ open: true });
    exitCurrentLayerThroughDoor(scenario);
    walkToLocal(scenario, walkableTileAwayFrom(scenario, room.id, entrance, 6), [entrance]);

    scenario.setDayPhase('dusk');
    await scenario.advanceActorTicks(1);
    expect(scenario.game.getActorShopView(actorId)).toMatchObject({
      open: false,
      closedReason: 'Closed until day.',
    });
    await advanceActorTicksUntil(
      scenario,
      () => {
        const actor = scenario.actor(actorId);
        return actor.currentRoomId !== workRoomId;
      },
      { timeoutMs: 90_000, stepMs: 250 },
    );

    scenario.setDayPhase('night');
    await advanceActorTicksUntil(
      scenario,
      () => {
        const actor = scenario.actor(actorId);
        return actor.currentRoomId === actor.homeRoomId && actor.activity?.kind === 'sleeping';
      },
      { timeoutMs: 180_000, stepMs: 250 },
    );
    const sleeping = scenario.actor(actorId);
    expect(sleeping.id).toBe(actorId);
    expect(sleeping.goal).toMatchObject({
      kind: 'sleep',
      roomId: sleeping.homeRoomId,
    });

    scenario.setDayPhase('dawn');
    await scenario.advanceActorTicks(1);
    expect(scenario.actor(actorId)).toMatchObject({
      id: actorId,
      goal: {
        kind: 'work',
        roomId: workRoomId,
      },
    });
    scenario.setDayPhase('day');
    await advanceActorTicksUntil(
      scenario,
      () => {
        const actor = scenario.actor(actorId);
        return (
          actor.currentRoomId === workRoomId &&
          actor.presence?.position.x === workPosition.x &&
          actor.presence.position.y === workPosition.y
        );
      },
      { timeoutMs: 240_000, stepMs: 250 },
    );

    const returned = scenario.actor(actorId);
    expect(returned.id).toBe(actorId);
    expect(returned.presence?.position).toEqual(workPosition);
    expect(returned.activity?.kind).toBe('merchant');
    expect(scenario.game.getActorShopView(actorId)).toMatchObject({ open: true });
    expect(
      scenario
        .actorTelemetryEvents()
        .filter((event) => event.type === 'actor.travel_recovered' && event.actorId === actorId),
    ).toEqual([]);
    scenario.assertWorldIntegrity();
  });

  it('TOWN-HARDEN-002 / TOWN-REGRESSION-002 - closed potion makers cannot sell at night through gameplay paths', () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-002-potion-night-sales' });
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'potionMaker' });

    scenario.setDayPhase('night');
    moveSnakeIntoDoor(scenario, room, entrance);

    expect(scenario.currentRoom().id).toBe(room.id);
    expect(scenario.game.getFlag('layers.active')).toBeUndefined();
    expect(
      scenario.game.getActorsInCurrentRoom().some((actor) => actor.role === 'potionMaker'),
    ).toBe(false);

    scenario.setDayPhase('day');
    moveSnakeIntoDoor(scenario, room, entrance);
    const potionMaker = currentRoomActorWithRole(scenario, 'potionMaker');
    expect(shopOption(scenario, potionMaker)?.enabled).toBe(true);

    scenario.setDayPhase('night');
    const closedView = scenario.game.getActorShopView(potionMaker.id);
    expect(closedView).toMatchObject({
      open: false,
      closedReason: 'Closed until day.',
    });
    expect(scenario.game.purchaseActorShopOffer(potionMaker.id, 'healing-potion')).toMatchObject({
      ok: false,
      reason: 'closed',
      scoreBefore: scenario.game.getScore(),
      scoreAfter: scenario.game.getScore(),
    });

    scenario.setDayPhase('day');
    const openView = scenario.game.getActorShopView(potionMaker.id);
    expect(openView?.offers.map((offer) => offer.id)).toContain('healing-potion');
    scenario.game.setScore(40);
    const purchase = scenario.game.purchaseActorShopOffer(potionMaker.id, 'healing-potion');
    expect(purchase).toMatchObject({
      ok: true,
      offerId: 'healing-potion',
      scoreBefore: 40,
      scoreAfter: 16,
    });
    scenario.assertWorldIntegrity();
  });

  it('TOWN-HARDEN-003 / TOWN-REGRESSION-003 - mapper actor interaction opens mapper stock instead of generic equipment', () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-003-mapper-actor-shop' });
    const { room, entrance } = findGeneratedTownDoor(scenario, {
      templateId: 'mapper',
      radius: 12,
    });

    scenario.setDayPhase('day');
    moveSnakeIntoDoor(scenario, room, entrance);
    const mapper = currentRoomActorWithRole(scenario, 'mapper');

    expect(shopOption(scenario, mapper)).toMatchObject({ id: 'shop', enabled: true });
    const view = scenario.game.getActorShopView(mapper.id);

    expect(view).toMatchObject({
      actorId: mapper.id,
      role: 'mapper',
      open: true,
      categories: ['locators'],
    });
    expect(view?.offers.length).toBeGreaterThan(0);
    expect(view?.offers.every((offer) => offer.category === 'locators')).toBe(true);
    expect(view?.offers.some((offer) => offer.id === 'half-price-revolver')).toBe(false);
    expect(view?.offers.some((offer) => offer.itemId?.includes('locator'))).toBe(true);
    scenario.assertWorldIntegrity();
  });

  it('TOWN-HARDEN-004 - specialist actors expose their role-specific commerce catalogs', () => {
    const expectations = [
      {
        templateId: 'generalStore',
        role: 'equipmentMerchant',
        expectedCategory: 'equipment',
      },
      {
        templateId: 'potionMaker',
        role: 'potionMaker',
        expectedOffer: 'healing-potion',
        expectedCategory: 'consumables',
        forbiddenOffer: 'half-price-revolver',
      },
      {
        templateId: 'butcherShop',
        role: 'butcher',
        expectedOffer: 'animal-bait',
        expectedCategory: 'consumables',
        forbiddenOffer: 'half-price-revolver',
      },
      {
        templateId: 'mapper',
        role: 'mapper',
        expectedCategory: 'locators',
        forbiddenOffer: 'half-price-revolver',
      },
      {
        templateId: 'wizardShop',
        role: 'wizard',
        expectedOffer: 'recipe-scroll-shield',
        expectedCategory: 'consumables',
        forbiddenOffer: 'half-price-revolver',
      },
      {
        templateId: 'tavern',
        role: 'bartender',
        expectedOffer: 'beer',
        expectedCategory: 'consumables',
        forbiddenOffer: 'half-price-revolver',
      },
      {
        templateId: 'tavern',
        role: 'cardDealer',
        expectedOffer: 'moss-two',
        expectedCategory: 'services',
        forbiddenOffer: 'half-price-revolver',
      },
    ] as const;

    for (const expectation of expectations) {
      const scenario = createHeadlessScenario({
        seed: `town-harden-004-${expectation.role}-catalog`,
      });
      scenario.setDayPhase('day');
      const { room, entrance } = findGeneratedTownDoor(scenario, {
        templateId: expectation.templateId,
      });

      moveSnakeIntoDoor(scenario, room, entrance);
      const actor = currentRoomActorWithRole(scenario, expectation.role);
      const view = scenario.game.getActorShopView(actor.id);

      expect(view?.open, `${expectation.role} shop should be open`).toBe(true);
      expect(view?.categories).toContain(expectation.expectedCategory);
      if ('expectedOffer' in expectation) {
        expect(view?.offers.map((offer) => offer.id)).toContain(expectation.expectedOffer);
      }
      if ('forbiddenOffer' in expectation) {
        expect(view?.offers.map((offer) => offer.id)).not.toContain(expectation.forbiddenOffer);
      }
      scenario.assertWorldIntegrity();
    }
  });

  it('TOWN-HARDEN-005 - physical butchers buy safe snake segments', () => {
    const scenario = createHeadlessScenario({ seed: 'town-harden-005-butcher-segments' });
    scenario.setDayPhase('day');
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'butcherShop' });

    moveSnakeIntoDoor(scenario, room, entrance);
    const butcher = currentRoomActorWithRole(scenario, 'butcher');
    scenario.game.growSnake(20);
    const lengthBefore = scenario.game.getSnakeLength();
    const scoreBefore = scenario.game.getScore();

    const result = scenario.game.sellSnakeLengthToButcher(butcher.id);

    expect(result.ok).toBe(true);
    expect(scenario.game.getSnakeLength()).toBeLessThan(lengthBefore);
    expect(scenario.game.getScore()).toBeGreaterThan(scoreBefore);
    scenario.assertWorldIntegrity();
  });

  it('TOWN-ALCHEMY-001 - potion maker and wizard interiors sell usable alchemy stock', async () => {
    for (const entry of [
      { templateId: 'potionMaker', role: 'potionMaker' },
      { templateId: 'wizardShop', role: 'wizard' },
    ] as const) {
      const scenario = createHeadlessScenario({
        seed: `town-alchemy-001-${entry.templateId}`,
      });
      scenario.setDayPhase('day');
      scenario.game.setScore(300);
      const { room, entrance } = findGeneratedTownDoor(scenario, {
        templateId: entry.templateId,
      });

      moveSnakeIntoDoor(scenario, room, entrance);
      await scenario.advanceActorTicks(3);

      const interior = scenario.currentRoom();
      expect(interior.layout.join('')).toContain('K');
      expect(interior.layout.join('')).toContain('L');

      const actor = currentRoomActorWithRole(scenario, entry.role);
      expect(actor.activity?.kind).toBe('alchemy');
      expect(getActorPresentation(actor).activityProp).toMatchObject({
        kind: 'potion-flask',
        label: 'Alchemy',
      });

      const view = scenario.game.getActorShopView(actor.id);
      expect(view?.open).toBe(true);
      expect(view?.categories).toEqual(
        entry.role === 'wizard' ? ['consumables', 'items', 'services'] : ['consumables', 'items'],
      );
      expect(view?.offers.map((offer) => offer.id)).not.toContain('half-price-revolver');
      if (entry.role === 'potionMaker') {
        expect(view?.offers.map((offer) => offer.id)).toEqual(
          expect.arrayContaining([
            'healing-potion',
            'recipe-scroll-phase',
            'alchemy-station',
            'ingredient-honey',
          ]),
        );
      } else {
        expect(view?.offers.map((offer) => offer.id)).toEqual(
          expect.arrayContaining([
            'alchemy-station',
            'spell-tome-arcane-pulse',
            'recipe-scroll-shield',
            'recipe-scroll-phase',
            'wizard-lesson',
          ]),
        );
      }

      const purchase = scenario.game.purchaseActorShopOffer(actor.id, 'alchemy-station');
      expect(purchase).toMatchObject({
        ok: true,
        offerId: 'alchemy-station',
      });
      expect(scenario.game.getInventory().getItemCount('alchemy-station')).toBe(1);
      scenario.assertWorldIntegrity();
    }
  });

  it('TOWN-MAGIC-001 - wizard shops sell spell tomes that teach known spells', async () => {
    const scenario = createHeadlessScenario({ seed: 'town-magic-001-wizard-spell-tomes' });
    scenario.setDayPhase('day');
    scenario.game.setScore(300);
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'wizardShop' });

    moveSnakeIntoDoor(scenario, room, entrance);
    await scenario.advanceActorTicks(3);

    const wizard = currentRoomActorWithRole(scenario, 'wizard');
    const view = scenario.game.getActorShopView(wizard.id);
    expect(view?.offers.map((offer) => offer.id)).toContain('spell-tome-arcane-pulse');

    const purchase = scenario.game.purchaseActorShopOffer(wizard.id, 'spell-tome-arcane-pulse');
    expect(purchase).toMatchObject({ ok: true, offerId: 'spell-tome-arcane-pulse' });
    expect(scenario.game.getInventory().getItemCount('spell-tome-arcane-pulse')).toBe(1);
    expect(
      scenario.game
        .getActorShopView(wizard.id)
        ?.offers.some((offer) => offer.id === 'spell-tome-arcane-pulse'),
    ).toBe(false);
    expect(
      scenario.game.purchaseActorShopOffer(wizard.id, 'spell-tome-arcane-pulse'),
    ).toMatchObject({
      ok: false,
      reason: 'missing-offer',
    });

    const learned = scenario.game.useInventoryItem('spell-tome-arcane-pulse');
    expect(learned).toMatchObject({ ok: true });
    expect(scenario.game.getInventory().getItemCount('spell-tome-arcane-pulse')).toBe(0);
    expect(scenario.game.getFlag('arcane.spellbook.known')).toEqual(['arcane-pulse']);
    expect(scenario.game.getFlag('arcane.spellbook.loadout')).toEqual(['arcane-pulse']);
    expect(scenario.game.getFlag('actions.slots')).toEqual({ q: 'arcane-pulse' });
    expect(scenario.game.getFlag('ui.spellLearned')).toMatchObject({
      spellId: 'arcane-pulse',
      label: 'Arcane Pulse',
    });

    scenario.game.grantInventoryItem('spell-tome-arcane-pulse', 1);
    const duplicate = scenario.game.useInventoryItem('spell-tome-arcane-pulse');
    expect(duplicate).toMatchObject({ ok: false });
    expect(scenario.game.getInventory().getItemCount('spell-tome-arcane-pulse')).toBe(1);
    scenario.assertWorldIntegrity();
  });

  it('TOWN-ALCHEMY-002 - player shop interaction opens specialist alchemy inventory', async () => {
    for (const entry of [
      { templateId: 'potionMaker', role: 'potionMaker' },
      { templateId: 'wizardShop', role: 'wizard' },
    ] as const) {
      const scenario = createHeadlessScenario({
        seed: `town-alchemy-002-${entry.templateId}`,
      });
      scenario.setDayPhase('day');
      scenario.game.setScore(300);
      const { room, entrance } = findGeneratedTownDoor(scenario, {
        templateId: entry.templateId,
      });

      moveSnakeIntoDoor(scenario, room, entrance);
      await scenario.advanceActorTicks(3);

      const actor = currentRoomActorWithRole(scenario, entry.role);
      expect(shopOption(scenario, actor)).toMatchObject({ id: 'shop', enabled: true });

      const opened = await scenario.game.chooseActorInteraction(actor.id, 'shop');
      expect(opened).toMatchObject({
        ok: true,
        action: 'shop',
        actorId: actor.id,
      });
      if (!opened.ok || opened.action !== 'shop') {
        throw new Error(`Expected shop interaction to open for ${entry.role}.`);
      }
      expect(opened.shop).toEqual(scenario.game.getActorShopView(actor.id));
      expect(opened.shop.categories).toEqual(
        entry.role === 'wizard' ? ['consumables', 'items', 'services'] : ['consumables', 'items'],
      );
      expect(opened.shop.offers.map((offer) => offer.id)).not.toContain('half-price-revolver');

      const purchase = scenario.game.purchaseActorShopOffer(actor.id, 'alchemy-station');
      expect(purchase).toMatchObject({
        ok: true,
        offerId: 'alchemy-station',
      });
      expect(scenario.game.getInventory().getItemCount('alchemy-station')).toBe(1);
      scenario.assertWorldIntegrity();
    }
  });

  it('TOWN-ALCHEMY-003 - wizard bench interaction brews through the station verb', async () => {
    const scenario = createHeadlessScenario({ seed: 'town-alchemy-003-wizard-bench' });
    scenario.setDayPhase('day');
    const { room, entrance } = findGeneratedTownDoor(scenario, { templateId: 'wizardShop' });

    moveSnakeIntoDoor(scenario, room, entrance);
    const interior = scenario.currentRoom();
    expect(interior.layer?.templateId).toBe('wizardShop');
    const bench = findTile(interior, 'K');
    const benchApproach = adjacentWalkableTile(interior, bench);
    walkToLocal(scenario, benchApproach, [bench]);

    scenario.game.grantInventoryItem('recipe-scroll-phase', 1);
    expect(scenario.game.useInventoryItem('recipe-scroll-phase')).toMatchObject({ ok: true });
    scenario.game.grantInventoryItem('ingredient-pearl-apple', 1);
    scenario.game.grantInventoryItem('ingredient-quartz', 1);
    scenario.game.grantInventoryItem('ingredient-dew', 1);

    const view = scenario.game.getNearbyAlchemyStationInteraction();
    expect(view).toMatchObject({
      title: 'Wizard Bench',
      stationContext: {
        kind: 'alchemy-station',
        source: 'wizard-bench',
        roomId: interior.id,
        position: bench,
      },
    });
    expect(view?.options).toEqual([expect.objectContaining({ id: 'brew:phase', enabled: true })]);

    const brewed = scenario.game.chooseAlchemyStationInteraction('brew:phase');
    expect(brewed).toMatchObject({
      ok: true,
      action: 'brew',
      recipeId: 'phase',
      brew: {
        ok: true,
        outputItemId: 'potion-phase',
      },
    });
    expect(scenario.game.getInventory().getItemCount('potion-phase')).toBe(1);
    scenario.assertWorldIntegrity();
  });
});

async function advanceActorTicksUntil(
  scenario: HeadlessScenario,
  predicate: () => boolean,
  options: { timeoutMs: number; stepMs: number },
): Promise<void> {
  let elapsed = 0;
  while (elapsed < options.timeoutMs) {
    if (predicate()) {
      return;
    }
    await scenario.advanceActorTicks(1, options.stepMs);
    elapsed += options.stepMs;
  }
  const actors = scenario.game
    .getActorSystem()
    .registry.getAll()
    .slice(0, 5)
    .map((actor) => ({
      id: actor.id,
      role: actor.role,
      roomId: actor.currentRoomId,
      presence: actor.presence,
      goal: actor.goal,
      activity: actor.activity,
    }));
  throw new Error(
    `Timed out waiting for actor-clock condition after ${options.timeoutMs}ms: ${JSON.stringify(
      scenario.diagnostics(),
    )} actors=${JSON.stringify(actors)}`,
  );
}

async function assertLayerExitPreservesInteriorActors(
  scenario: HeadlessScenario,
  door: { templateId: NonNullable<LayerEntrance['templateId']> },
  roles: readonly Actor['role'][],
): Promise<void> {
  const { room, entrance } = findGeneratedTownDoor(scenario, door);
  scenario.setDayPhase(door.templateId === 'tavern' ? 'night' : 'day');
  scenario.enterRoom(room.id, walkableTileAwayFrom(scenario, room.id, entrance, 6));
  walkSnakeIntoDoor(scenario, room, entrance);
  await scenario.advanceActorTicks(3);

  const interiorRoomId = scenario.currentRoom().id;
  const actors = roles.map((role) => currentRoomActorWithRole(scenario, role));
  const actorIds = actors.map((actor) => actor.id);
  expect(new Set(actorIds).size).toBe(actorIds.length);

  for (let cycle = 0; cycle < 6; cycle += 1) {
    for (const actor of actors) {
      const current = scenario.actor(actor.id);
      expect(current.currentRoomId).toBe(interiorRoomId);
      expect(current.presence?.roomId).toBe(interiorRoomId);
      expect(current.presence?.materialized).toBe(true);
    }

    const beforeExit = new Map(actorIds.map((id) => [id, scenario.actor(id).presence]));
    exitCurrentLayerThroughDoor(scenario);
    expect(scenario.currentRoom().id).toBe(room.id);
    expect(scenario.game.getActorsInCurrentRoom().map((actor) => actor.id)).not.toEqual(
      expect.arrayContaining(actorIds),
    );
    for (const actorId of actorIds) {
      const actor = scenario.actor(actorId);
      expect(actor.currentRoomId).toBe(interiorRoomId);
      expect(actor.presence).toEqual(beforeExit.get(actorId));
    }

    await scenario.advanceActorTicks(8);
    for (const actorId of actorIds) {
      const actor = scenario.actor(actorId);
      expect(actor.currentRoomId).toBe(interiorRoomId);
      expect(actor.presence?.roomId).toBe(interiorRoomId);
    }

    walkSnakeIntoDoor(scenario, room, entrance);
    await scenario.advanceActorTicks(3);
    expect(scenario.currentRoom().id).toBe(interiorRoomId);
    expect(scenario.game.getActorsInCurrentRoom().map((actor) => actor.id)).toEqual(
      expect.arrayContaining(actorIds),
    );
  }
}

function walkSnakeIntoDoor(
  scenario: HeadlessScenario,
  room: RoomSnapshot,
  entrance: LayerEntrance,
): void {
  const approach = adjacentWalkableTile(room, entrance);
  walkToLocal(scenario, approach, [entrance]);
  const interacted = scenario.game.enterNearbyTownBuildingDoor();
  if (interacted.ok) {
    return;
  }
  scenario.game.forceDirection(entrance.x - approach.x, entrance.y - approach.y);
  scenario.advanceActionTicks(1);
  if (scenario.currentRoom().id === room.id) {
    const entered = scenario.game.enterNearbyTownBuildingDoor();
    expect(entered, entered.message).toMatchObject({ ok: true });
  }
}

function walkToLocal(
  scenario: HeadlessScenario,
  target: { x: number; y: number },
  forbidden: readonly { x: number; y: number }[] = [],
): void {
  const room = scenario.currentRoom();
  const path = findLocalPath(room, playerLocalHead(scenario), target, forbidden);
  for (const step of path) {
    scenario.game.forceDirection(step.x, step.y);
    scenario.advanceActionTicks(1);
  }
}

function exitCurrentLayerThroughDoor(scenario: HeadlessScenario): void {
  const room = scenario.currentRoom();
  const exit = room.layer?.exit;
  expect(exit).toBeDefined();
  if (!exit) {
    throw new Error(`Current room ${room.id} is not a layer.`);
  }
  const approach = adjacentWalkableTile(room, exit);
  placeSnakeForMovement(scenario, room.id, approach, {
    x: exit.x - approach.x,
    y: exit.y - approach.y,
  });
  scenario.game.setFlag('traversal.manualResumePending', undefined);
  scenario.game.setFlag('traversal.exitDirectionLockTicks', undefined);
  scenario.game.forceDirection(exit.x - approach.x, exit.y - approach.y);
  scenario.advanceActionTicks(1);
}

function placeSnakeForMovement(
  scenario: HeadlessScenario,
  roomId: string,
  local: { x: number; y: number },
  direction: { x: number; y: number },
): void {
  const room = scenario.game.getRoom(roomId);
  const world = room.id.startsWith('layer:') ? local : worldPosition(room, local);
  const loaded = scenario.game.loadFromSaveData({
    ...scenario.game.getSaveData(),
    snakeRoomId: roomId,
    snakeBody: Array.from({ length: scenario.game.getSnakeLength() }, () => ({ ...world })),
    snakeDirection: direction,
  });
  expect(loaded).toBe(true);
}

function worldPosition(
  room: RoomSnapshot,
  local: { x: number; y: number },
): { x: number; y: number } {
  const [roomX = 0, roomY = 0] = room.id.split(',').map(Number);
  return {
    x: local.x + roomX * 32,
    y: local.y + roomY * 24,
  };
}

function playerLocalHead(scenario: HeadlessScenario): { x: number; y: number } {
  const room = scenario.currentRoom();
  const head = scenario.player().snake.bodySegments[0];
  expect(head).toBeDefined();
  if (!head) {
    throw new Error('Player head is missing.');
  }
  if (room.layer) {
    return { x: head.x, y: head.y };
  }
  const [roomX = 0, roomY = 0] = room.id.split(',').map(Number);
  return {
    x: head.x - roomX * scenario.game.config.grid.cols,
    y: head.y - roomY * scenario.game.config.grid.rows,
  };
}

function findLocalPath(
  room: RoomSnapshot,
  start: { x: number; y: number },
  target: { x: number; y: number },
  forbidden: readonly { x: number; y: number }[],
): Array<{ x: number; y: number }> {
  const path = findLocalPathOrNull(room, start, target, forbidden);
  if (!path) {
    throw new Error(`No local path from ${pointKey(start)} to ${pointKey(target)} in ${room.id}.`);
  }
  return path;
}

function findLocalPathOrNull(
  room: RoomSnapshot,
  start: { x: number; y: number },
  target: { x: number; y: number },
  forbidden: readonly { x: number; y: number }[],
): Array<{ x: number; y: number }> | null {
  const queue = [start];
  const seen = new Set<string>([pointKey(start)]);
  const forbiddenKeys = new Set(forbidden.map((point) => pointKey(point)));
  const previous = new Map<
    string,
    { point: { x: number; y: number }; step: { x: number; y: number } }
  >();
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index]!;
    if (current.x === target.x && current.y === target.y) {
      return reconstructPath(previous, start, target);
    }
    for (const step of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ]) {
      const next = { x: current.x + step.x, y: current.y + step.y };
      if (
        next.x < 1 ||
        next.x >= (room.layout[0]?.length ?? 0) - 1 ||
        next.y < 1 ||
        next.y >= room.layout.length - 1
      ) {
        continue;
      }
      const key = pointKey(next);
      if (seen.has(key) || forbiddenKeys.has(key) || isSolidTile(room.layout[next.y]?.[next.x])) {
        continue;
      }
      seen.add(key);
      previous.set(key, { point: current, step });
      queue.push(next);
    }
  }
  return null;
}

function reconstructPath(
  previous: Map<string, { point: { x: number; y: number }; step: { x: number; y: number } }>,
  start: { x: number; y: number },
  target: { x: number; y: number },
): Array<{ x: number; y: number }> {
  const steps: Array<{ x: number; y: number }> = [];
  let current = target;
  while (current.x !== start.x || current.y !== start.y) {
    const entry = previous.get(pointKey(current));
    if (!entry) {
      throw new Error(`Broken path at ${pointKey(current)}.`);
    }
    steps.push(entry.step);
    current = entry.point;
  }
  return steps.reverse();
}

function pointKey(point: { x: number; y: number }): string {
  return `${point.x},${point.y}`;
}

function requireTown(room: RoomSnapshot): TownStructure {
  expect(room.town).toBeDefined();
  if (!room.town) {
    throw new Error(`Expected room ${room.id} to belong to a town.`);
  }
  return room.town;
}

function requireResident(town: TownStructure, role: TownResident['role']): TownResident {
  const resident = town.residents.find((entry) => entry.role === role);
  expect(resident).toBeDefined();
  if (!resident) {
    throw new Error(`Expected town ${town.id} to have a ${role}.`);
  }
  return resident;
}

function actorIdForResident(town: TownStructure, resident: TownResident): string {
  return resident.actorId ?? actorIdForTownResident(town.id, resident.id, resident.role);
}

function moveSnakeIntoDoor(
  scenario: HeadlessScenario,
  room: RoomSnapshot,
  entrance: LayerEntrance,
): void {
  const approach = adjacentWalkableTile(room, entrance);
  if (approach.x === entrance.x && approach.y === entrance.y) {
    throw new Error(`No adjacent approach tile for ${entrance.id}; the test must use movement.`);
  }
  scenario.enterRoom(room.id, approach);
  scenario.game.forceDirection(entrance.x - approach.x, entrance.y - approach.y);
  scenario.advanceActionTicks(1);
}

function currentRoomActorWithRole(scenario: HeadlessScenario, role: Actor['role']): Actor {
  const actor = scenario.game.getActorsInCurrentRoom().find((entry) => entry.role === role);
  if (!actor) {
    throw new Error(`No ${role} actor in current room ${scenario.currentRoom().id}.`);
  }
  if (actor.presence && !scenario.game.canInteractWithActor(actor.id)) {
    const position = adjacentWalkableTile(scenario.currentRoom(), actor.presence.position);
    scenario.game.placeSnakeBodyAtLocal(scenario.currentRoom().id, position, { x: 1, y: 0 });
  }
  return actor;
}

function findTile(room: RoomSnapshot, tile: string): { x: number; y: number } {
  for (let y = 0; y < room.layout.length; y += 1) {
    const x = room.layout[y]?.indexOf(tile) ?? -1;
    if (x >= 0) {
      return { x, y };
    }
  }
  throw new Error(`No ${tile} tile in ${room.id}.`);
}

function shopOption(scenario: HeadlessScenario, actor: Actor) {
  return scenario.game
    .getActorInteractionMenu(actor.id)
    ?.options.find((option) => option.id === 'shop');
}
