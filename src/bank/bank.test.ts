import { AuthoritativeGameSession } from '../session/AuthoritativeGameSession.js';
import { SceneReadReplica } from '../session/SceneReadReplica.js';
import { isClientCommand } from '../session/gameProtocol.js';
import { it, expect } from 'vitest';
import { SnakeGame } from '../game/snakeGame.js';
import { defaultGameConfig } from '../config/gameConfig.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { adjacentWalkableTile } from '../test/headless/scenarioFixtures.js';
import {
  accrue,
  bankDigest,
  transact,
  quote,
  companies,
  bankFlag,
  validBankAction,
  type Account,
} from './bank.js';

function start() {
  const g = new SnakeGame({ ...defaultGameConfig, rng: { seed: 'bank' } }, new QuestRegistry());
  g.reset();
  g.setScore(2000);
  return g;
}
it('shares one run ledger across a generated branch, ATM and equipped phone without awarding XP', () => {
  const game = start(),
    id = '-6,0,0';
  const bank = game.getRoom(id).bank!;
  expect(bank).toBeDefined();
  expect(game.bankAction('branch:open').ok).toBe(false);
  expect(game.bankAction('phone:open').ok).toBe(false);
  const xp = structuredClone(game.getSaveData().levelProgression);
  game.placeSnakeBodyAtLocal(id, { x: bank.teller.x, y: bank.teller.y + 1 }, { x: 0, y: -1 });
  expect(game.bankAction('branch:open').ok).toBe(true);
  expect(game.bankAction('branch:open').ok).toBe(false);
  expect(game.bankAction('branch:deposit:1000').ok).toBe(true);
  game.placeSnakeBodyAtLocal(id, { x: bank.atm.x, y: bank.atm.y + 1 }, { x: 0, y: -1 });
  expect(game.bankAction('atm:withdraw:100').ok).toBe(true);
  expect(game.getScore()).toBe(1000);
  expect(game.getSaveData().levelProgression).toEqual(xp);
  game.addItem('weapon-snakephone', 1);
  game.getInventory().equip('weapon-snakephone');
  expect(game.bankAction('phone:deposit:100').ok).toBe(true);
  game.updateAtmosphere(285000);
  const account = game.getFlag<Account>(bankFlag)!;
  expect(account.savings).toBe(1010);
  expect(bankDigest(account, game.getBankMarket())).toBe('Interest +10 score');
  const next = start();
  expect(next.loadFromSaveData(game.getSaveData())).toBe(true);
  expect(next.getFlag(bankFlag)).toEqual(account);
  next.reset();
  expect(next.getFlag(bankFlag)).toBeUndefined();
});
it('enters the town plot and banks at its interior counter', () => {
  const g = start(),
    id = '134,16,0';
  const room = g.getRoom(id);
  const door = room.layerEntrances!.find((e) => e.templateId === 'bank')!;
  expect(door).toBeDefined();
  g.placeSnakeBodyAtLocal(id, adjacentWalkableTile(room, door), { x: 0, y: -1 });
  expect(g.enterNearbyTownBuildingDoor(door.id).ok).toBe(true);
  const inside = g.getCurrentRoom();
  const { teller } = inside.bank!;
  g.placeSnakeBodyAtLocal(inside.id, { x: teller.x, y: teller.y + 1 }, { x: 0, y: -1 });
  expect(g.bankAction('branch:open').ok).toBe(true);
});
const m = { seed: 's', tick: 0, events: [] };
function order(input: string, a?: Account, cash = 5000) {
  const result = transact(m, a, cash, input);
  if (typeof result === 'string') throw Error(result);
  return result;
}
it('carries fractional interest across days and never credits a day twice', () => {
  const a = order('phone:deposit:1', order('branch:open').account).account;
  expect(accrue(a, 100).savings).toBe(2);
  const b = accrue({ ...a, savings: 10000 }, 30);
  expect(b.savings).toBe(13478);
  expect(accrue(b, 30)).toEqual(b);
});
it('rejects invalid orders and stale prices and maintains basis on partial sales', () => {
  const a = order('phone:deposit:1000', order('phone:open').account).account;
  const price = quote(m, companies[0]);
  expect(quote({ ...m, tick: 35 }, companies[0], 0)).toEqual(price);
  for (const bad of [
    'phone:deposit:-2',
    'phone:withdraw:0',
    'branch:deposit:1.5',
    'phone:open:open',
  ])
    expect(validBankAction(bad)).toBe(false);
  for (const bad of [
    'atm:buy:APPL:1:cash:' + price,
    'phone:buy:APPL:1:savings:' + (price + 1),
    'phone:withdraw:1001',
    'phone:buy:ROCK:999999999999:cash:9',
  ])
    expect(typeof transact(m, a, 5000, bad)).toBe('string');
  const b = order('branch:buy:APPL:4:savings:' + price, a);
  const c = order('phone:buy:APPL:1:cash:' + price, b.account, b.cash);
  const d = order('phone:sell:APPL:3:savings:' + price, c.account, c.cash);
  expect(d.account.positions.APPL).toEqual({ shares: 2, cost: 2 * price });
  expect(d.account.savings).toBe(1000 - price);
  expect(d.cash).toBe(5000 - price);
  expect(a.positions).toEqual({});
});

it('validates bank commands on the authority and publishes only the owner’s balance', async () => {
  const game = start();
  const session = new AuthoritativeGameSession({ game });
  const alice = session.registerConnection('bank-a', 'Alice');
  const bob = session.registerConnection('bank-b', 'Bob');
  const id = '38,18,0';
  const { teller } = game.getRoom(id).bank!;
  game.moveToRoom(id, { x: teller.x, y: teller.y + 1 });
  game.setScore(500);
  const cmd = {
    type: 'worldInteraction',
    action: 'bank',
    playerId: alice,
    optionId: 'branch:open',
  } as const;
  expect(isClientCommand(cmd)).toBe(true);
  expect(isClientCommand({ ...cmd, optionId: 'branch:withdraw:-1' })).toBe(false);
  expect(await session.executeCommand(cmd)).toMatchObject({ ok: true });
  expect(await session.executeCommand({ ...cmd, optionId: 'branch:deposit:150' })).toMatchObject({
    ok: true,
  });
  const replica = new SceneReadReplica(
    defaultGameConfig,
    new QuestRegistry(),
    session.getSnapshot(alice),
  );
  expect(replica.game.getNearbyBank()).toBe('branch');
  expect(replica.game.getBankMarket()).toEqual(game.getBankMarket());
  expect(game.getPresentActorRenderProfilesForRoom(id).map((p) => p.displayName)).toEqual(
    expect.arrayContaining(['Gerald the Teller', 'Penny the Guard']),
  );
  expect(replica.game.getFlag<Account>(bankFlag)?.savings).toBe(150);
  game.runForPlayer(bob, () => expect(game.getFlag(bankFlag)).toBeUndefined());
});
