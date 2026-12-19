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
export interface Account {
  day: number;
  savings: number;
  hundredths: number;
  interest: number;
  alerts: boolean;
  positions: Record<string, { shares: number; cost: number }>;
  entries: { day: number; label: string; amount: number }[];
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
// One dawn digest, including only material moves among stocks the player owns.
export function bankDigest(a: Account, m: Market) {
  const payment = a.entries.find((e) => e.day === a.day && e.label === 'Interest');
  const lines = payment ? ['Interest +' + payment.amount + ' score'] : [];
  const dawn = a.day * 4;
  if (dawn >= 4) {
    const movers = companies
      .filter((c) => a.positions[c.symbol])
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
  while (a.day < day && a.savings > 0 && a.savings < limit) {
    a.day++;
    const units = a.savings + a.hundredths;
    const payment = Math.min(limit - a.savings, Math.floor(units / 100));
    a.hundredths = units % 100;
    a.savings += payment;
    a.interest += payment;
    if (payment) post(a, 'Interest', payment);
  }
  a.day = day;
  return a;
}
export function validBankAction(input: unknown): input is string {
  return (
    typeof input === 'string' &&
    /^(phone|branch|atm):(open|alerts|(?:deposit|withdraw):[1-9]\d{0,11}|(?:buy|sell):[A-Z]{3,4}:[1-9]\d{0,11}:(cash|savings):[1-9]\d{0,11})$/.test(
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
  const a = accrue(structuredClone(account), day);
  if (action === 'alerts') a.alerts = !a.alerts;
  else if (action === 'deposit' || action === 'withdraw') {
    const delta = Number(token) * (action === 'deposit' ? 1 : -1);
    cash -= delta;
    a.savings += delta;
    post(a, delta > 0 ? 'Deposit' : 'Withdrawal', delta);
  } else {
    const c = companies.find((x) => x.symbol === token);
    if (!c || quote(m, c) !== Number(price)) return 'Quote changed. Review the new price.';
    const n = Number(quantity),
      total = n * Number(price);
    if (!Number.isSafeInteger(total)) return 'Order too large.';
    const p = a.positions[token] ?? { shares: 0, cost: 0 };
    if (action === 'buy') {
      if (source === 'cash') cash -= total;
      else a.savings -= total;
      if (p.cost + total > limit) return 'Position too large.';
      a.positions[token] = { shares: p.shares + n, cost: p.cost + total };
      post(a, 'Bought ' + n + ' ' + token + ' · ' + source, -total);
    } else {
      if (n > p.shares) return 'Insufficient shares.';
      if (n === p.shares) delete a.positions[token];
      else
        a.positions[token] = { shares: p.shares - n, cost: (p.cost * (p.shares - n)) / p.shares };
      a.savings += total;
      post(a, 'Sold ' + n + ' ' + token + ' · savings', total);
    }
  }
  if (!Number.isSafeInteger(cash) || cash < 0 || a.savings < 0) return 'Insufficient funds.';
  if (a.savings > limit) return 'Savings limit reached.';
  return { account: a, cash };
}
