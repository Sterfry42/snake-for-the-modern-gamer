import { it, expect } from 'vitest';
import { defaultGameConfig } from '../config/gameConfig.js';
import { SnakeGame } from '../game/snakeGame.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { createBaseActor, createActorFromTownResident } from '../actors/actorFactory.js';
import { createActorPresence, selectScheduleGoal } from '../actors/actorPresence.js';
import { type Order, readOrder, training, invitation, blocked, building } from './settlement.js';
import { returnPositionForBuildingDoor, townBuildingLayerId } from './town.js';
import { AuthoritativeGameSession } from '../session/AuthoritativeGameSession.js';
import { SceneReadReplica } from '../session/SceneReadReplica.js';
import { isClientCommand } from '../session/gameProtocol.js';
const roomId = '138,13,0';
const make = () => {
  const game = new SnakeGame({ ...defaultGameConfig, rng: { seed: 'bell' } }, new QuestRegistry());
  game.reset();
  return game;
};
const found: Order = { op: 'found', name: 'Cleo Creek', emblem: '★', color: '#ffce70' };
function atBench(game: SnakeGame) {
  const room = game.getRoom(roomId);
  game.placeSnakeBodyAtLocal(roomId, room.ruinedTown!.bench!, { x: 0, y: -1 });
  return room;
}
it('validates orders, distance, town ownership and replica visibility', async () => {
  const game = make(),
    session = new AuthoritativeGameSession({ game });
  const playerId = session.registerConnection('bench', 'Sterling');
  const other = session.registerConnection('other', 'Bob');
  const cmd = {
    type: 'worldInteraction',
    action: 'settle',
    optionId: JSON.stringify(found),
    playerId,
  } as const;
  expect(isClientCommand(cmd)).toBe(true);
  expect(readOrder('{"op":"build","plan":"constructor","x":1,"y":2,"r":0}')).toBeUndefined();
  expect(readOrder('{"op":"deposit","amount":-1}')).toBeUndefined();
  expect((await session.executeCommand(cmd)).ok).toBe(false);
  atBench(game);
  expect(await session.executeCommand(cmd)).toMatchObject({ ok: true });
  const replica = new SceneReadReplica(
    defaultGameConfig,
    new QuestRegistry(),
    session.getSnapshot(playerId),
  );
  expect(replica.game.getSettlements()[0]?.name).toBe(found.name);
  expect(replica.game.isNearWorkbench()).toBe(true);
  game.runForPlayer(other, () => {
    atBench(game);
    expect(game.getSettlements()).toHaveLength(0);
    expect(game.settle(JSON.stringify(found)).ok).toBe(false);
  });
}, 20000);
it('keeps the generic guard assigned to the outside gate on duty all night', () => {
  const guard = createActorFromTownResident({
    name: 'Juno',
    townId: 'town',
    role: 'guard',
    residentId: 'town:resident:guard:gate:entrance:outside',
    homeRoomId: '12,2,0',
    workRoomId: '13,2,0',
    currentRoomId: '13,2,0',
    postPosition: { x: 6, y: 8 },
  });
  for (const dayPhase of ['dawn', 'day', 'dusk', 'night'] as const)
    expect(selectScheduleGoal(guard, { roomNumber: 1, dayPhase })).toMatchObject({
      kind: 'defendArea',
      roomId: '13,2,0',
      targetPosition: { x: 6, y: 8 },
    });
});
it.each([
  ['wizardShop', 'wizard'],
  ['gardenCenter', 'gardener'],
  ['weaponShop', 'gunsmith'],
  ['barberShop', 'barber'],
] as const)(
  'restores, builds, staffs, trains and replaces %s by identity across checkpoint reloads',
  (plan, role) => {
    const g = make(),
      room = atBench(g);
    const send = (o: Order) => g.settle(JSON.stringify(o));
    expect(send(found)).toMatchObject({ ok: true });
    g.addScore(2000);
    const t = g.getSettlements()[0]!;
    const hall = room.ruins!.find((r) => r.originalKind === 'townHall')!;
    const before = g.getScore();
    expect(
      send({
        op: 'build',
        plan: 'tavern',
        r: 0,
        x: 0,
        y: 0,
        site: room.ruins!.find((r) => r.originalKind === 'tavern')!.id,
      }).ok,
    ).toBe(false);
    expect(send({ op: 'build', plan: 'townHall', x: 0, y: 0, r: 0, site: hall.id })).toMatchObject({
      ok: true,
    });
    expect(g.getScore()).toBe(before - 90);
    expect(send({ op: 'build', plan, x: 5, y: 5, r: 0 }).ok).toBe(false);
    for (let n = 0; n < 2; n++) {
      let built = false;
      for (let y = 1; y < 20 && !built; y++)
        for (let x = 1; x < 27 && !built; x++) {
          if (blocked(room, building(t, room, plan, { left: x, top: y, width: 5, height: 4 }, 0)))
            continue;
          built = send({ op: 'build', plan, x, y, r: 0 }).ok;
        }
      expect(built).toBe(true);
    }
    const l = t.lots[1]!,
      layer = townBuildingLayerId(l.building)!;
    expect(layer).not.toBe(townBuildingLayerId(t.lots[2]!.building));
    expect(room.layerEntrances?.some((e) => e.layerId === layer)).toBe(true);
    expect(send({ op: 'remove', id: t.lots[2]!.building.id }).ok).toBe(true);
    g.placeSnakeBodyAtLocal('0,0,0', { x: 10, y: 10 }, { x: 1, y: 0 });
    for (let i = 0; i < 900 && t.day < l.opens + 3; i++) g.updateAtmosphere(5000);
    expect(l.tenant).toBeDefined();
    expect(training(l.tenant!, t.day)).toBe(1);
    expect(t.treasury).toBeGreaterThan(0);
    expect(t.request).toBeDefined();
    expect(g.getActorSystem().getActor(l.tenant!.id)?.presence?.roomId).toBe(layer);
    g.placeSnakeBodyAtLocal(roomId, returnPositionForBuildingDoor(l.building), { x: 0, y: -1 });
    expect(g.enterNearbyTownBuildingDoor()).toMatchObject({ ok: true });
    expect(g.getCurrentRoom().id).toBe(layer);
    for (let i = 0; i < 100 && g.getAtmosphereState().dayPhase !== 'day'; i++)
      g.updateAtmosphere(5000);
    const amateur = g.getActorShopView(l.tenant!.id);
    expect(amateur?.open).toBe(true);
    expect(amateur!.offers.length).toBeGreaterThan(0);
    const actor = createBaseActor({
      id: 'expert',
      displayName: 'Merlin',
      kind: 'civilian',
      role,
      species: 'human',
      thickness: 'medium',
      currentRoomId: roomId,
    });
    atBench(g);
    // A trusted expert still has a frontier assignment when the offer arrives.
    actor.mood = { ...actor.mood, trust: 95, affection: 90, anger: 0 };
    actor.flags.frontierParty = 'outpost';
    actor.goal = {
      kind: 'travelToRoom',
      priority: 35,
      roomId: '14,-3,0',
      reason: 'frontier-party-travel',
    };
    actor.goalStack = [actor.goal];
    g.getActorSystem().registry.upsert(actor);
    g.getActorSystem().setPresence(
      actor.id,
      createActorPresence({ roomId, position: { x: 17, y: 12 } }),
      'visit',
    );
    expect(invitation(t, actor)).toEqual([l]);
    const invite = { op: 'invite', actor: actor.id, town: t.id, lot: l.building.id } as const;
    const old = l.tenant!.id;
    expect(send(invite).ok).toBe(false);
    expect(send({ ...invite, replace: 'stale' }).ok).toBe(false);
    const reluctant = {
      ...actor,
      id: 'reluctant',
      mood: { ...actor.mood, anger: 100, trust: 0, affection: 0 },
    };
    g.getActorSystem().registry.upsert(reluctant);
    g.getActorSystem().setPresence(
      reluctant.id,
      createActorPresence({ roomId, position: { x: 16, y: 11 } }),
      'visit',
    );
    const refused = { ...invite, actor: reluctant.id, replace: old };
    expect(send(refused)).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Ask again'),
    });
    expect(send(refused)).toMatchObject({
      ok: false,
      reason: expect.stringContaining('already declined'),
    });
    expect(l.tenant?.id).toBe(old);
    expect(send({ ...invite, replace: old })).toMatchObject({ ok: true });
    const assigned = g.getActorSystem().getActor(actor.id)!;
    expect(assigned.flags.frontierParty).toBeUndefined();
    expect(assigned.goalStack).toEqual([]);
    expect(assigned.goal?.roomId).not.toBe('14,-3,0');
    expect(selectScheduleGoal(assigned, { roomNumber: 1, dayPhase: 'day' })).toMatchObject({
      kind: 'work',
      roomId: layer,
    });
    expect(selectScheduleGoal(assigned, { roomNumber: 1, dayPhase: 'night' })).toMatchObject({
      kind: 'sleep',
      roomId: layer,
    });
    expect(g.getActorSystem().getActor(old)?.role).toBe('resident');
    expect(g.getActorSystem().getActor(actor.id)?.presence?.roomId).toBe(layer);
    expect(training(l.tenant!, t.day)).toBe(4);
    const next = make();
    const checkpoint = g.getSaveData();
    expect(next.loadFromSaveData(checkpoint)).toBe(true);
    expect(next.getActorSystem().getActor(actor.id)?.schedule?.workRoomId).toBe(layer);
    const legacy = make();
    const legacySave: typeof checkpoint = JSON.parse(JSON.stringify(checkpoint));
    const saved = (legacySave.flags!['actors.save'] as { actors: Record<string, typeof actor> })
      .actors[actor.id]!;
    saved.schedule = undefined;
    saved.flags.frontierParty = 'outpost';
    saved.goal = actor.goal;
    expect(legacy.loadFromSaveData(legacySave)).toBe(true);
    const migrated = legacy.getActorSystem().getActor(actor.id)!;
    expect(migrated.schedule?.workRoomId).toBe(layer);
    expect(migrated.flags.frontierParty).toBeUndefined();
    expect(migrated.presence?.roomId).toBe(layer);
    expect(next.getSettlements()[0]?.lots[1]?.tenant?.id).toBe('expert');
    expect(next.getRoom(roomId).town?.name).toBe(found.name);
    next.placeSnakeBodyAtLocal(roomId, returnPositionForBuildingDoor(l.building), { x: 0, y: -1 });
    expect(next.getNearbyTownBuildingDoor()?.buildingId).toBe(l.building.id);
    expect(next.getRoom(layer).layer?.templateId).toBe(plan);
    expect(next.enterNearbyTownBuildingDoor()).toMatchObject({ ok: true });
    expect(next.getActorsInCurrentRoom().some((a) => a.id === actor.id)).toBe(true);
    expect(next.getActorShopView(actor.id)!.offers.length).toBeGreaterThan(amateur!.offers.length);
    atBench(next);
    const vacate = { op: 'vacate', id: l.building.id, actor: actor.id } as const;
    expect(next.settle(JSON.stringify({ ...vacate, actor: old })).ok).toBe(false);
    expect(next.settle(JSON.stringify(vacate)).ok).toBe(true);
    expect(next.getActorSystem().getActor(actor.id)?.presence?.roomId).toBe(roomId);
    expect(next.settle(JSON.stringify({ op: 'remove', id: l.building.id })).ok).toBe(true);
    expect(next.getRoom(roomId).layerEntrances?.some((e) => e.layerId === layer)).toBe(false);
  },
  30000,
);
