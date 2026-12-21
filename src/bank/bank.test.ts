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
  available,
  reserved,
  settle,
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

it('locks only savings at a teller, pays at maturity and forfeits just the bonus on early exit', () => {
  const a = order('branch:deposit:1000', order('branch:open').account).account;
  expect(typeof transact(m, a, 500, 'phone:cert:3:1000')).toBe('string');
  const locked = order('branch:cert:3:1000', a).account;
  expect(locked.savings).toBe(0);
  expect(accrue(locked, 2).savings).toBe(0);
  expect(accrue(locked, 3).savings).toBe(1050);
  expect(accrue(locked, 4).savings).toBe(1060);
  const early = order('phone:redeem:1', locked).account;
  expect(early.savings).toBe(1000);
  expect(early.certificate).toBeUndefined();
  expect(typeof transact(m, early, 500, 'branch:redeem:1')).toBe('string');
  expect(accrue(order('branch:cert:7:1000', early).account, 7).savings).toBe(1140);
});
it('reserves a bid, fills at the better price across skipped phases and never fills twice', () => {
  const a = order('branch:deposit:1000', order('branch:open').account).account;
  const price = quote(m, companies[0]);
  const bid = order('phone:bid:APPL:2:' + (price - 1), a).account;
  expect(reserved(bid) + bid.savings).toBe(1000);
  expect(typeof transact(m, bid, 0, 'atm:withdraw:1000')).toBe('string');
  const market = {
    ...m,
    tick: 1,
    events: [{ symbol: 'APPL', tick: 1, impact: -80, headline: 'Test' }],
  };
  const fill = settle(bid, market);
  expect(fill.savings).toBe(1000 - quote(market, companies[0]) * 2);
  expect(fill.positions.APPL.shares).toBe(2);
  expect(settle(fill, market)).toEqual(fill);
  expect(settle(bid, { ...market, tick: 40 })).toEqual(accrue(fill, 10));
  expect(order('branch:cancel:1', bid).account.savings).toBe(1000);
});
it('prevents double-selling, realizes profit and expires untouched orders after twelve phases', () => {
  const a = order('phone:open').account;
  const price = quote(m, companies[0]);
  const shares = order('phone:buy:APPL:4:cash:' + price, a).account;
  const ask = order('branch:ask:APPL:3:' + (price + 1), shares).account;
  expect(available(ask, 'APPL')).toBe(1);
  expect(typeof transact(m, ask, 500, 'phone:sell:APPL:2:savings:' + price)).toBe('string');
  const market = {
    ...m,
    tick: 1,
    events: [{ symbol: 'APPL', tick: 1, impact: 70, headline: 'Test' }],
  };
  const fill = settle(ask, market);
  expect(fill.positions.APPL.shares).toBe(1);
  expect(fill.realized).toBe((quote(market, companies[0]) - price) * 3);
  const pending = order('branch:ask:APPL:3:99999', shares).account;
  expect(available(settle(pending, { ...m, tick: 12 }), 'APPL')).toBe(4);
  const low = order('phone:bid:APPL:100:1', order('phone:deposit:100', a).account).account;
  expect(settle(low, { ...m, tick: 12 }).savings).toBe(100);
  expect(settle(low, { ...m, tick: 11 }).savings).toBe(0);
});
it('persists open orders and watchlists and settles from the actual world clock', () => {
  const game = start();
  game.addItem('weapon-snakephone', 1);
  game.getInventory().equip('weapon-snakephone');
  for (const cmd of ['open', 'deposit:500', 'watch:APPL', 'bid:APPL:500:1'])
    expect(game.bankAction('phone:' + cmd).ok).toBe(true);
  const restored = start();
  expect(restored.loadFromSaveData(game.getSaveData())).toBe(true);
  expect(restored.getFlag<Account>(bankFlag)?.watch).toEqual(['APPL']);
  expect(restored.getFlag<Account>(bankFlag)?.orders).toHaveLength(1);
  for (let i = 0; i < 3; i++) restored.updateAtmosphere(285000);
  expect(restored.getFlag<Account>(bankFlag)?.orders).toHaveLength(0);
  expect(restored.getFlag<Account>(bankFlag)?.savings).toBe(500);
});
it('reports a daytime execution at the next dawn and reconciles the statement to savings', () => {
  const a = order('phone:deposit:500', order('phone:open').account).account;
  const price = quote(m, companies[0]);
  const bid = order('phone:bid:APPL:1:' + (price - 1), a).account;
  const market = {
    ...m,
    tick: 4,
    events: [{ symbol: 'APPL', tick: 1, impact: -80, headline: 'Test' }],
  };
  const settled = settle(bid, market);
  expect(bankDigest(settled, market)).toContain('Filled buy');
  expect(
    settled.entries
      .filter((e) => !e.label.includes('Opening fee'))
      .reduce((total, e) => total + e.amount, 0),
  ).toBe(settled.savings);
  expect(bankDigest(accrue(settled, 2), { ...market, tick: 8 })).not.toContain('Filled buy');
});
it('protects physical boxes across branches, saves, equipped gear and remote commands', () => {
  const g = start(),
    id = '38,18,0',
    b = g.getRoom(id).bank!;
  g.moveToRoom(id, { x: b.teller.x, y: b.teller.y + 1 });
  expect(g.bankAction('branch:open').ok).toBe(true);
  g.addItem('weapon-snakephone', 1);
  g.getInventory().equip('weapon-snakephone');
  expect(g.bankAction('branch:secure:weapon-snakephone').ok).toBe(false);
  g.addItem('healing-potion', 12);
  const prior = g.getInventory().getItemCount('healing-potion');
  for (let i = 0; i < 12; i++) expect(g.bankAction('branch:secure:healing-potion').ok).toBe(true);
  expect(g.bankAction('phone:retrieve:healing-potion').ok).toBe(false);
  g.moveToRoom(id, { x: b.atm.x, y: b.atm.y + 1 });
  expect(g.bankAction('branch:retrieve:healing-potion').ok).toBe(false);
  expect(g.bankAction('atm:retrieve:healing-potion').ok).toBe(false);
  const next = start();
  expect(next.loadFromSaveData(g.getSaveData())).toBe(true);
  const t = next.getRoom('-6,0,0').bank!.teller;
  next.moveToRoom('-6,0,0', { x: t.x, y: t.y + 1 });
  expect(next.bankAction('branch:retrieve:healing-potion').ok).toBe(true);
  expect(next.getInventory().getItemCount('healing-potion')).toBe(prior - 11);
});
it('requires a physical robbery, seals the till and permits one same-day vault raid', () => {
  const g = start(),
    id = '38,18,0',
    b = g.getRoom(id).bank!;
  g.moveToRoom(id, { x: b.teller.x, y: b.teller.y + 1 });
  expect(g.bankAction('phone:rob').ok).toBe(false);
  expect(g.bankAction('branch:raid').ok).toBe(false);
  const cash = g.getScore();
  expect(g.bankAction('branch:rob').ok).toBe(true);
  expect(g.getScore()).toBe(cash + 350);
  expect(g.bankAction('branch:rob').ok).toBe(false);
  expect(g.getEnemies(id).some((e) => e.name?.includes('Security'))).toBe(true);
  expect(g.getBankMarket().events.some((e) => e.symbol === 'FANG' && e.impact < 0)).toBe(true);
  g.moveToRoom(id, { x: b.teller.x + 4, y: b.bounds.top + 1 });
  expect(g.bankAction('branch:raid').ok).toBe(true);
  expect(g.getScore()).toBe(cash + 1000);
  expect(g.bankAction('branch:raid').ok).toBe(false);
  const next = start();
  expect(next.loadFromSaveData(g.getSaveData())).toBe(true);
  expect(next.branchAlarm()?.canRaid).toBe(false);
  for (let i = 0; i < 3; i++) next.updateAtmosphere(285000);
  expect(next.branchAlarm()).toBeUndefined();
  expect(next.getEnemies(id).some((e) => e.id.includes('bank-response-'))).toBe(false);
});
it('a town robbery triggers town law', () => {
  const g = start(),
    id = '134,16,0',
    street = g.getRoom(id);
  const door = street.layerEntrances!.find((e) => e.templateId === 'bank')!;
  g.placeSnakeBodyAtLocal(id, adjacentWalkableTile(street, door), { x: 0, y: -1 });
  expect(g.enterNearbyTownBuildingDoor().ok).toBe(true);
  const room = g.getCurrentRoom(),
    t = room.bank!.teller;
  g.placeSnakeBodyAtLocal(room.id, { x: t.x, y: t.y + 1 }, { x: 0, y: -1 });
  expect(g.bankAction('branch:rob').ok).toBe(true);
  expect(g.getCurrentRoom().town!.wantedLevel).toBeGreaterThan(0);
});
