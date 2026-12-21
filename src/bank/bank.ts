import { createRng } from '../core/rng.js';

export const bankFlag = 'bank.account';
export const newsFlag = 'bank.news';
export const fee = 100;
export type Channel = 'phone' | 'branch' | 'atm';
export const companies = [
  {
    symbol: 'APPL',
    name: 'Big Apple Agricultural',
    base: 42,
    risk: 4,
    good: 'Record apple harvest',
    bad: 'Orchard blight spreads',
  },
  {
    symbol: 'FANG',
    name: 'First National Snake',
    base: 108,
    risk: 3,
    good: 'Savings deposits hit new highs',
    bad: 'Vault audit finds several apple cores',
  },
  {
    symbol: 'CANE',
    name: 'Raising Cane’s',
    base: 86,
    risk: 9,
    good: 'New restaurants opening',
    bad: 'Sauce shortage rattles diners',
  },
  {
    symbol: 'RAIL',
    name: 'Slither Railways',
    base: 65,
    risk: 5,
    good: 'Bullet train ridership surges',
    bad: 'Rail workers announce strike',
  },
  {
    symbol: 'POTN',
    name: 'National Alchemical Supply',
    base: 124,
    risk: 11,
    good: 'Healing potion demand spikes',
    bad: 'Recall of invisibility potions proves difficult',
  },
  {
    symbol: 'AMMO',
    name: 'Freedom Munitions',
    base: 75,
    risk: 17,
    good: 'Guards order new weapons',
    bad: 'Peace talks enter second day',
  },
  {
    symbol: 'SNEK',
    name: 'SnakePhone Technologies',
    base: 190,
    risk: 15,
    good: 'New handset sells out',
    bad: 'Customers demand headphone jack',
  },
  {
    symbol: 'GAS',
    name: 'Continental Petroleum',
    base: 56,
    risk: 10,
    good: 'Road trip season opens',
    bad: 'Drivers embrace walking',
  },
  {
    symbol: 'WZRD',
    name: 'Arcane Innovations',
    base: 312,
    risk: 28,
    good: 'Recreational necromancy legalized',
    bad: 'Headquarters turned into frog',
  },
  {
    symbol: 'ROCK',
    name: 'Literally Just a Rock',
    base: 18,
    risk: 70,
    good: 'Rock appears on popular podcast',
    bad: 'Second rock discovered',
  },
];
export type Company = (typeof companies)[number];
export interface News {
  tick: number;
  symbol: string;
  headline: string;
  impact: number;
}
export interface Market {
  seed: string;
  tick: number;
  events: News[];
}
export interface LimitOrder {
  id: number;
  symbol: string;
  side: 'bid' | 'ask';
  quantity: number;
  target: number;
  placed: number;
}
export interface Account {
  box?: string[];
  orders?: LimitOrder[];
  settledThrough?: number;
  nextId?: number;
  certificate?: { principal: number; due: number; bonus: number; id: number };
  watch?: string[];
  realized?: number;

  day: number;
  savings: number;
  hundredths: number;
  interest: number;
  alerts: boolean;
  positions: Record<string, { shares: number; cost: number }>;
  entries: { tick?: number; day: number; label: string; amount: number }[];
}
export function headline(seed: string, day: number): News {
  const rng = createRng(seed + ':abse:news:' + day);
  const company = companies[Math.floor(rng() * companies.length)]!;
  const up = rng() > 0.5;
  return {
    tick: day * 4,
    symbol: company.symbol,
    headline: up ? company.good : company.bad,
    impact: (up ? 1 : -1) * company.risk,
  };
}
// One quote per phase. Bounded rolling shocks let us replay charts without saving a price tape.
export function quote(m: Market, c: Company, tick = m.tick) {
  const t = Math.max(0, tick);
  let change = 0;
  for (let i = 0; i < 12; i++) {
    const key = m.seed + ':abse:' + (t - i);
    change += (createRng(key)() - 0.5) * 1.6 + (createRng(key + c.symbol)() - 0.5) * c.risk * 0.65;
  }
  const day = Math.floor(t / 4);
  for (const event of [headline(m.seed, day), headline(m.seed, day - 1), ...m.events]) {
    const age = t - event.tick;
    if (event.tick >= 0 && event.symbol === c.symbol && age >= 0 && age < 8)
      change += event.impact * (1 - age / 8);
  }
  return Math.max(1, Math.round(c.base * Math.exp(change / 100)));
}
// The dawn digest covers fills since the last dawn plus held and watched stocks.
export function bankDigest(a: Account, m: Market) {
  const payment = a.entries.find((e) => e.day === a.day && e.label === 'Interest');
  const lines = payment ? ['Interest +' + payment.amount + ' score'] : [];
  for (const entry of a.entries
    .filter((e) =>
      e.tick !== undefined
        ? e.tick > (a.day - 1) * 4 && e.tick <= a.day * 4
        : e.day === a.day && e.label.startsWith('Certificate matured'),
    )
    .slice(0, 2))
    lines.push(entry.label);
  const dawn = a.day * 4;
  if (dawn >= 4) {
    const movers = companies
      .filter((c) => a.positions[c.symbol] || a.watch?.includes(c.symbol))
      .map((c) => ({
        symbol: c.symbol,
        change: Math.round(100 * (quote(m, c, dawn) / quote(m, c, dawn - 4) - 1)),
      }))
      .filter((move) => Math.abs(move.change) >= 10)
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
    const top = movers[0];
    if (top)
      lines.push(top.symbol + ' ' + (top.change > 0 ? '+' : '') + top.change + '% since yesterday');
  }
  return lines.join(' · ');
}
function post(a: Account, label: string, amount: number) {
  a.entries.unshift({ day: a.day, label, amount });
  a.entries.length = Math.min(64, a.entries.length);
}
const limit = 1_000_000_000_000;
export function accrue(account: Account, day: number) {
  if (day <= account.day) return account;
  const a = structuredClone(account);
  while (a.day < day && ((a.savings > 0 && a.savings < limit) || a.certificate)) {
    a.day++;
    const units = a.savings + a.hundredths;
    const payment = Math.max(0, Math.min(limit - a.savings, Math.floor(units / 100)));
    a.hundredths = units % 100;
    a.savings += payment;
    a.interest += payment;
    if (payment) post(a, 'Interest', payment);
    const cd = a.certificate;
    if (cd && a.day >= cd.due) {
      a.savings += cd.principal + cd.bonus;
      a.interest += cd.bonus;
      post(a, 'Certificate matured +' + cd.bonus + ' interest', cd.principal + cd.bonus);
      delete a.certificate;
    }
  }
  a.day = day;
  return a;
}
export const orderLifetime = 12;
export function reserved(a: Account) {
  return (a.orders ?? []).reduce(
    (total, o) => total + (o.side === 'bid' ? o.quantity * o.target : 0),
    0,
  );
}
export function available(a: Account, symbol: string) {
  const order = a.orders?.find((o) => o.symbol === symbol && o.side === 'ask');
  return (a.positions[symbol]?.shares ?? 0) - (order?.quantity ?? 0);
}
export function bonusFor(principal: number, days: number) {
  return Math.floor((principal * (days === 3 ? 5 : 14)) / 100);
}
function release(a: Account, o: LimitOrder, reason: string) {
  const refund = o.side === 'bid' ? o.target * o.quantity : 0;
  a.savings += refund;
  post(a, reason + ' ' + o.symbol + ' ' + (o.side === 'bid' ? 'buy' : 'sell'), refund);
}
function trade(
  a: Account,
  symbol: string,
  n: number,
  price: number,
  buy: boolean,
  source: string,
  automatic = false,
) {
  const p = a.positions[symbol] ?? { shares: 0, cost: 0 };
  const total = price * n;
  if (!Number.isSafeInteger(total)) return 'Order too large.';
  if (buy) {
    if (p.cost + total > limit) return 'Position too large.';
    if (source !== 'cash') a.savings -= total;
    a.positions[symbol] = { shares: p.shares + n, cost: p.cost + total };
  } else {
    if (n > p.shares) return 'Insufficient shares.';
    const basis = (p.cost * n) / p.shares;
    a.realized = (a.realized ?? 0) + total - basis;
    if (n === p.shares) delete a.positions[symbol];
    else a.positions[symbol] = { shares: p.shares - n, cost: p.cost - basis };
    a.savings += total;
  }
  post(
    a,
    (automatic ? (buy ? 'Filled buy · ' : 'Filled sale · ') : buy ? 'Bought ' : 'Sold ') +
      n +
      ' ' +
      symbol +
      ' @ ' +
      price +
      ' · ' +
      source,
    buy ? -total : total,
  );
  return undefined;
}
// Replay at most the three days of outstanding orders, even after a long sleep.
// Dawn interest is credited before that phase's orders execute.
export function settle(account: Account, m: Market) {
  if (!account.orders?.length) return accrue(account, Math.floor(m.tick / 4));
  let a = structuredClone(account);
  const first =
    Math.max(account.settledThrough ?? 0, Math.min(...account.orders.map((o) => o.placed))) + 1;
  const last = Math.min(m.tick, Math.max(...account.orders.map((o) => o.placed)) + orderLifetime);
  for (let tick = first; tick <= last && a.orders?.length; tick++) {
    a = accrue(a, Math.floor(tick / 4));
    const pending: LimitOrder[] = [];
    for (const o of a.orders ?? []) {
      if (tick <= o.placed) {
        pending.push(o);
        continue;
      }
      const c = companies.find((c) => c.symbol === o.symbol);
      if (!c) {
        release(a, o, 'Cancelled');
        continue;
      }
      const price = quote(m, c, tick),
        buy = o.side === 'bid';
      if (buy ? price <= o.target : price >= o.target) {
        if (buy) release(a, o, 'Released reserve for');
        const error = trade(a, o.symbol, o.quantity, price, buy, 'savings', true);
        if (error) post(a, 'Cancelled ' + o.symbol + ' · ' + error, 0);
      } else if (tick >= o.placed + orderLifetime) release(a, o, 'Expired');
      else {
        pending.push(o);
        continue;
      }
      a.entries[0].tick = tick;
    }
    a.orders = pending;
  }
  if (!a.orders?.length) delete a.settledThrough;
  else a.settledThrough = Math.max(a.settledThrough ?? 0, m.tick);
  return accrue(a, Math.floor(m.tick / 4));
}
export function validBankAction(input: unknown): input is string {
  return (
    typeof input === 'string' &&
    /^(phone|branch|atm):(open|alerts|watch:[A-Z]{3,4}|(?:cancel|redeem):[1-9]\d{0,11}|cert:(?:3|7):[1-9]\d{0,11}|(?:bid|ask):[A-Z]{3,4}:[1-9]\d{0,11}:[1-9]\d{0,11}|(?:deposit|withdraw):[1-9]\d{0,11}|(?:buy|sell):[A-Z]{3,4}:[1-9]\d{0,11}:(cash|savings):[1-9]\d{0,11})$/.test(
      input,
    )
  );
}
export function transact(m: Market, account: Account | undefined, cash: number, input: string) {
  if (!validBankAction(input)) return 'Invalid order.';
  const [channel, action, token, quantity, source, price] = input.split(':');
  const day = Math.floor(m.tick / 4);
  if (channel === 'atm' && action !== 'withdraw' && action !== 'deposit')
    return 'Visit a teller for this service.';
  if (action === 'open') {
    if (account) return 'Already registered.';
    if (cash < fee) return 'Insufficient score.';
    const a: Account = {
      day,
      savings: 0,
      hundredths: 0,
      interest: 0,
      alerts: true,
      positions: {},
      entries: [],
    };
    post(a, 'Opening fee · carried', -fee);
    return { account: a, cash: cash - fee };
  }
  if (!account) return 'Open an account first.';
  const a = structuredClone(settle(account, m));
  const id = () => (a.nextId = (a.nextId ?? 0) + 1);
  if (action === 'alerts') a.alerts = !a.alerts;
  else if (action === 'deposit' || action === 'withdraw') {
    const delta = Number(token) * (action === 'deposit' ? 1 : -1);
    cash -= delta;
    a.savings += delta;
    post(a, delta > 0 ? 'Deposit' : 'Withdrawal', delta);
  } else if (action === 'cert') {
    if (channel !== 'branch') return 'Visit a teller for a certificate.';
    if (a.certificate) return 'You already have a certificate.';
    const principal = Number(quantity),
      days = Number(token);
    if (principal < 100) return 'Minimum deposit is 100.';
    a.savings -= principal;
    a.certificate = { principal, due: day + days, bonus: bonusFor(principal, days), id: id() };
    post(a, days + '-day certificate', -principal);
  } else if (action === 'redeem') {
    if (!a.certificate || a.certificate.id !== Number(token)) return 'Certificate unavailable.';
    a.savings += a.certificate.principal;
    post(a, 'Early redemption · bonus forfeited', a.certificate.principal);
    delete a.certificate;
  } else if (action === 'cancel') {
    const o = a.orders?.find((o) => o.id === Number(token));
    if (!o) return 'Order already closed.';
    release(a, o, 'Cancelled');
    a.orders = a.orders?.filter((x) => x.id !== o.id);
  } else {
    const c = companies.find((x) => x.symbol === token);
    if (!c) return 'Unknown ticker.';
    const n = Number(quantity);
    if (action === 'watch') {
      const watch = a.watch ?? [];
      a.watch = watch.includes(token) ? watch.filter((s) => s !== token) : [...watch, token];
    } else if (action === 'bid' || action === 'ask') {
      if (a.orders?.some((o) => o.symbol === token)) return 'Cancel the existing order first.';
      const target = Number(source),
        total = target * n;
      if (!Number.isSafeInteger(total) || total > limit) return 'Order too large.';
      if (action === 'bid' ? target >= quote(m, c) : target <= quote(m, c))
        return 'Limit already reached. Review the market price.';
      if (action === 'ask' && n > available(a, token)) return 'Insufficient shares.';
      if (action === 'bid') a.savings -= total;
      (a.orders ??= []).push({
        id: id(),
        symbol: token,
        quantity: n,
        side: action,
        target,
        placed: m.tick,
      });
      post(
        a,
        (action === 'bid' ? 'Reserve to buy ' : 'Reserve to sell ') +
          n +
          ' ' +
          token +
          ' @ ' +
          target,
        action === 'bid' ? -total : 0,
      );
    } else {
      if (quote(m, c) !== Number(price)) return 'Quote changed. Review the new price.';
      if (action === 'sell' && n > available(a, token)) return 'Insufficient unreserved shares.';
      const error = trade(
        a,
        token,
        n,
        Number(price),
        action === 'buy',
        action === 'sell' ? 'savings' : source,
      );
      if (error) return error;
      if (action === 'buy' && source === 'cash') cash -= n * Number(price);
    }
  }
  if (!Number.isSafeInteger(cash) || cash < 0 || a.savings < 0) return 'Insufficient funds.';
  if (
    a.savings > limit &&
    a.savings > account.savings &&
    action !== 'cancel' &&
    action !== 'redeem'
  )
    return 'Savings limit reached.';
  return { account: a, cash };
}
