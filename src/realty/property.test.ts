import { AuthoritativeGameSession } from '../session/AuthoritativeGameSession.js';
import { SceneReadReplica } from '../session/SceneReadReplica.js';
import { isClientCommand } from '../session/gameProtocol.js';
import { it, expect } from 'vitest';
import { SnakeGame } from '../game/snakeGame.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { defaultGameConfig } from '../config/gameConfig.js';
import { bankFlag, type Account } from '../bank/bank.js';
import { installment, neighbor, service, validPropertyAction } from './property.js';
function create() {
  const g = new SnakeGame({ ...defaultGameConfig, rng: { seed: 'bank' } }, new QuestRegistry());
  g.reset();
  return g;
}
function office(g: SnakeGame) {
  g.moveToRoom('43,17,0', { x: 7, y: 14 });
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(true);
  expect(g.propertyAction('sign').ok).toBe(true);
}
function street(g: SnakeGame) {
  g.moveToRoom('42,16,0', { x: 24, y: 10 });
}
it('reserves a locked home with a listing and supports extra principal through payoff', () => {
  const g = create();
  street(g);
  expect(g.getPropertyView().sign).toBe(true);
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(false);
  expect(
    g.enterNearbyTownBuildingDoor(g.getNearbyTownBuildingDoor()?.entranceId, 'break-in').ok,
  ).toBe(false);
  expect(g.propertyAction('sign').ok).toBe(false);
  office(g);
  expect(g.getScore()).toBe(0);
  expect(g.propertyAction('sign').ok).toBe(false);
  g.setScore(10000);
  expect(g.propertyAction('pay:cash:1234').ok).toBe(true);
  expect(installment(g.getDeed()!.loan)).toBe(0);
  expect(g.propertyAction('expand:room1:living').ok).toBe(false);
  expect(g.propertyAction('pay:cash:3067').ok).toBe(false);
  expect(g.propertyAction('pay:cash:3066').ok).toBe(true);
  expect(g.getScore()).toBe(5700);
  expect(g.propertyAction('expand:room1:absent').ok).toBe(false);
  expect(g.propertyAction('expand:room1:living').ok).toBe(true);
  expect(g.propertyAction('buy:plant').ok).toBe(true);
  street(g);
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(true);
  expect(g.getPropertyView().inside).toBe('living');
  expect(g.propertyAction('enter:room1').ok).toBe(false);
  g.placeSnakeBodyAtLocal(g.getCurrentRoom().id, { x: 9, y: 7 }, { x: 0, y: -1 });
  g.forceDirection(0, -1);
  expect(g.actionStep(false).roomChanged).toBe(true);
  expect(g.propertyAction('rename:Snakes & Ladders').ok).toBe(true);
  expect(g.propertyAction('finish:plum').ok).toBe(true);
  expect(g.getFlag('house.itemsPurchased')).toBe(2);
  const room = g.getCurrentRoom().id;
  g.placeSnakeBodyAtLocal(room, { x: 13, y: 12 }, { x: 0, y: -1 });
  expect(g.propertyAction('place:plant:0:1').ok).toBe(true);
  const next = create();
  expect(next.loadFromSaveData(g.getSaveData())).toBe(true);
  expect(next.getPropertyView().inside).toBe('room1');
  expect(next.getDeed()?.names?.room1).toBe('Snakes & Ladders');
  expect(next.propertyAction('pickup:2').ok).toBe(true);
  expect(next.returnFromManualResumePause().ok).toBe(true);
  expect(next.getPropertyView().inside).toBe('living');
});
it('takes savings to cover shortfalls then sends collectors without locking the owner out', () => {
  const g = create();
  office(g);
  const d = g.getDeed()!,
    a = g.getFlag<Account>(bankFlag)!;
  a.savings = 100;
  const advance = (day: number) =>
    service(d, a, { tick: 4 * (day + d.bought), seed: 'bank', events: [] });
  advance(3);
  expect(d.loan.balance).toBe(4300);
  const after = advance(6);
  expect(after.savings).toBe(0);
  expect(d.loan.arrears).toBe(324);
  expect(d.loan.misses).toBe(1);
  expect(d.loan.penalties).toBeGreaterThan(0);
  g.setFlag(bankFlag, service(d, after, { tick: 4 * (12 + d.bought), seed: 'bank', events: [] }));
  expect(d.loan.misses).toBe(3);
  street(g);
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(true);
  expect(g.getEnemies(d.layer).length).toBeGreaterThan(0);
  g.setScore(5000);
  expect(g.propertyAction('pay:cash:' + d.loan.arrears).ok).toBe(true);
  expect(g.getEnemies(d.layer)).toHaveLength(0);
  expect(neighbor(d, d.townId, d.bought, 9)).toContain('Welcome');
  expect(neighbor(d, 'other', d.bought, 9)).toBeUndefined();
  expect(neighbor(d, d.townId, d.bought, 8)).toBeUndefined();
});
it('validates property instructions', () => {
  for (const bad of ['tour', 'pay:cash:-3', 'pay:savings:0', 'place:chair:4:0', 'pay:cash:1.2'])
    expect(validPropertyAction(bad)).toBe(false);
});
it('services the loan on the game clock and installs usable stations', async () => {
  const g = create();
  office(g);
  g.setScore(5000);
  for (const id of ['alchemy-station', 'personal-computer'])
    expect(g.propertyAction('buy:' + id).ok).toBe(true);
  street(g);
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(true);
  const room = g.getCurrentRoom().id;
  g.placeSnakeBodyAtLocal(room, { x: 13, y: 12 }, { x: 0, y: -1 });
  expect(g.propertyAction('place:alchemy-station:0:0')).toMatchObject({ ok: true });
  expect(g.propertyAction('place:personal-computer:1:0')).toMatchObject({ ok: true });
  expect(g.getNearbyComputer()).toBeDefined();
  expect(g.propertyAction('relocate:personal-computer:0').ok).toBe(false);
  expect(g.propertyAction('relocate:personal-computer:3').ok).toBe(true);
  expect(g.getNearbyComputer()?.x).toBe(12);
  g.placeSnakeBodyAtLocal(room, { x: 10, y: 9 }, { x: 0, y: -1 });
  for (let i = 0; i < 6; i++) expect((await g.sleepAtHome()).ok).toBe(true);
  expect(g.getDeed()!.loan.misses).toBe(1);
  g.reset();
  expect(g.getDeed()).toBeUndefined();
});
it('keeps the deed private and prevents a second buyer from taking the same house', async () => {
  const game = create(),
    session = new AuthoritativeGameSession({ game });
  const alice = session.registerConnection('buyer', 'Alice'),
    bob = session.registerConnection('second', 'Bob');
  const sign = {
    type: 'worldInteraction',
    action: 'property',
    optionId: 'sign',
    playerId: alice,
  } as const;
  expect(isClientCommand(sign)).toBe(true);
  expect(isClientCommand({ ...sign, optionId: 'pay:savings:-1' })).toBe(false);
  for (const player of [alice, bob])
    game.runForPlayer(player, () => {
      game.moveToRoom('43,17,0', { x: 7, y: 14 });
      expect(game.enterNearbyTownBuildingDoor().ok).toBe(true);
    });
  expect((await session.executeCommand(sign)).ok).toBe(true);
  expect((await session.executeCommand({ ...sign, playerId: bob })).ok).toBe(false);
  const replica = new SceneReadReplica(
    defaultGameConfig,
    new QuestRegistry(),
    session.getSnapshot(alice),
  );
  expect(replica.game.getDeed()?.street).toBe('42,16,0');
  game.runForPlayer(bob, () => expect(game.getDeed()).toBeUndefined());
});
it('lets a player settle with roaming mercenaries and store supplies after going home', () => {
  const g = create();
  office(g);
  for (let i = 0; i < 9; i++) g.updateAtmosphere(285000);
  const d = g.getDeed()!;
  expect(d.loan.misses).toBe(2);
  for (let i = 1; i <= 24 && !d.collectors?.length; i++) {
    const last = g.getCurrentRoom().id,
      next = i + ',18,0';
    g.moveToRoom(next, { x: 4, y: 10 });
    g.handlePlayerRoomTransition(last, next, { mode: 'snake', direction: { x: 1, y: 0 } });
  }
  expect(g.getPropertyView().collection).toBe(true);
  g.setScore(5000);
  expect(g.propertyAction('pay:cash:' + d.loan.arrears).ok).toBe(true);
  expect(g.getPropertyView().collection).toBe(false);
  street(g);
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(true);
  g.placeSnakeBodyAtLocal(d.layer, { x: 21, y: 9 }, { x: 0, y: -1 });
  g.addItem('healing-potion', 1);
  expect(g.propertyAction('store:healing-potion').ok).toBe(true);
  expect(g.propertyAction('take:healing-potion').ok).toBe(true);
  expect(g.propertyAction('take:healing-potion').ok).toBe(false);
});
it('quotes the actual amount collected after interest on the final installment', () => {
  const g = create();
  office(g);
  g.setScore(4250);
  expect(g.propertyAction('pay:cash:4250').ok).toBe(true);
  const d = g.getDeed()!;
  const a = service(d, g.getFlag<Account>(bankFlag)!, { seed: 'bank', events: [], tick: 32 });
  expect(d.notices[0]).toContain('70 tomorrow');
  a.savings = 70;
  const after = service(d, a, { seed: 'bank', events: [], tick: 36 });
  expect(after.savings).toBe(0);
  expect(d.loan.misses).toBe(0);
  expect(d.loan.balance).toBe(0);
});
it('walks a customized chain of rooms, protects landings and restores the return path', () => {
  const g = create();
  office(g);
  g.setScore(25000);
  for (const command of [
    'pay:cash:4300',
    'expand:room1:living',
    'pay:cash:4000',
    'expand:room2:room1',
    'buy:stove',
  ])
    expect(g.propertyAction(command).ok, command).toBe(true);
  street(g);
  g.enterNearbyTownBuildingDoor();
  for (const id of ['room1', 'room2']) {
    const room = g.getCurrentRoom().id;
    expect(g.propertyAction('arrange:stove:9:6:0').ok).toBe(false);
    expect(g.propertyAction('arrange:stove:9:7:0').ok).toBe(false);
    g.placeSnakeBodyAtLocal(room, { x: 9, y: 7 }, { x: 0, y: -1 });
    g.forceDirection(0, -1);
    expect(g.actionStep(false).roomChanged).toBe(true);
    expect(g.getPropertyView().inside).toBe(id);
  }
  expect(g.propertyAction('arrange:stove:13:11:3').ok).toBe(true);
  expect(g.propertyAction('arrange:stove:13:11:3').ok).toBe(false);
  g.placeSnakeBodyAtLocal(g.getCurrentRoom().id, { x: 13, y: 12 }, { x: 0, y: -1 });
  expect(g.getCurrentCookingSource()).toBe('house-kitchen');
  const n = create();
  expect(n.loadFromSaveData(g.getSaveData())).toBe(true);
  for (const id of ['room1', 'living']) {
    expect(n.returnFromManualResumePause().ok).toBe(true);
    expect(n.getPropertyView().inside).toBe(id);
    expect(n.getPropertyView().head).toEqual({ x: 9, y: 7 });
  }
});
it('lets any room grow real crops without allowing players to pack an active crop', () => {
  const g = create();
  office(g);
  g.setScore(400);
  expect(g.propertyAction('buy:planter').ok).toBe(true);
  street(g);
  g.enterNearbyTownBuildingDoor();
  g.placeSnakeBodyAtLocal(g.getCurrentRoom().id, { x: 12, y: 10 }, { x: 0, y: -1 });
  expect(g.propertyAction('arrange:planter:12:9:0').ok).toBe(true);
  g.addItem('seed-radish', 1);
  expect(
    g.performFarmAction({ action: 'plant', seedItemId: 'seed-radish', target: { dx: 0, dy: -1 } }),
  ).toMatchObject({ ok: true });
  expect(g.propertyAction('pickup:2').ok).toBe(false);
  const next = create();
  expect(next.loadFromSaveData(g.getSaveData())).toBe(true);
  expect(next.getFarmCells()[0]?.crop?.cropId).toBe('radish');
  expect(next.performFarmAction({ action: 'inspect', target: { dx: 0, dy: -1 } }).ok).toBe(true);
});
