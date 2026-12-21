import type { Account, Market } from '../bank/bank.js';
import { settle } from '../bank/bank.js';
import type { Vector2Like } from '../core/math.js';

export const deedKey = 'house.deed',
  packKey = 'house.furnishings';
export const purchasePrice = 4300;
// Preserve the layout and prices of deeds signed before free-form construction.
const legacyRooms = [
  { id: 'kitchen', name: 'Kitchen', price: 4000, parent: 'living' },
  { id: 'bedroom', name: 'Bedroom', price: 5500, parent: 'living' },
  { id: 'study', name: 'Study', price: 6000, parent: 'living' },
  { id: 'garden', name: 'Backyard', price: 7500, parent: 'kitchen' },
  { id: 'cellar', name: 'Basement', price: 10000, parent: 'living' },
  { id: 'upstairs', name: 'Upper hall', price: 15000, parent: 'living' },
  { id: 'guest', name: 'Guest room', price: 8000, parent: 'upstairs' },
  { id: 'balcony', name: 'Balcony', price: 9000, parent: 'upstairs' },
];
export const furnishings = [
  { id: 'chair', name: 'Walnut chair', price: 40, icon: '🪑' },
  { id: 'table', name: 'Side table', price: 60, icon: '▦' },
  { id: 'plant', name: 'Potted fern', price: 75, icon: '🪴' },
  { id: 'planter', name: 'Indoor planter · grow crops', price: 180, icon: '🌱' },
  { id: 'lamp', name: 'Reading lamp', price: 90, icon: '💡' },
  { id: 'shelf', name: 'Bookshelf', price: 120, icon: '📚' },
  { id: 'rug', name: 'Woven rug', price: 150, icon: '▧' },
  { id: 'sofa', name: 'Velvet sofa', price: 225, icon: '🛋' },
  { id: 'sink', name: 'Kitchen sink · drinking water', price: 175, icon: '🚰' },
  { id: 'luxury-bed', name: 'Luxury bed · +20% XP', price: 1550, icon: '🛌' },
  { id: 'bed', name: 'Bed · rest until dawn', price: 300, icon: '🛏' },
  { id: 'chest', name: 'Chest · shared home storage', price: 350, icon: '📦' },
  { id: 'fridge', name: 'Fridge · shared home storage', price: 450, icon: '❄' },
  { id: 'stove', name: 'Stove · cooking', price: 600, icon: '🍳' },
  { id: 'alchemy-station', name: 'Alchemy station', price: 800, icon: '⚗' },
  { id: 'personal-computer', name: 'SnekOS computer', price: 1200, icon: '🖥' },
  { id: 'toilet', name: 'Solid gold toilet', price: 5000, icon: '🚽' },
];
export interface Furnishing extends Vector2Like {
  kind: string;
  room: string;
  off?: boolean;
  rotation: number;
}
export interface Mortgage {
  original: number;
  balance: number;
  paid: number;
  interest: number;
  penalties: number;
  start: number;
  day: number;
  due: number;
  minimum: number;
  credit: number;
  arrears: number;
  misses: number;
}
export interface Deed {
  townId: string;
  townName: string;
  street: string;
  office: string;
  building: string;
  layer: string;
  bought: number;
  visited: number;
  returning: boolean;
  loan: Mortgage;
  additions: string[];
  parents?: Record<string, string>;
  names?: Record<string, string>;
  finishes?: Record<string, string>;

  benches?: Record<string, Vector2Like>;
  letters?: Letter[];
  furniture: Furnishing[];
  storage: Record<string, number>;
  lastHunt?: number;
  collectors?: string[];
  huntRoom?: string;
  trips: number;
  notices: string[];
}
export function mortgage(amount: number, day: number): Mortgage {
  return {
    original: amount,
    balance: amount,
    paid: 0,
    interest: 0,
    penalties: 0,
    start: day,
    day,
    due: day + 6,
    minimum: Math.ceil(amount / 10),
    credit: 0,
    arrears: 0,
    misses: 0,
  };
}
export function installment(l: Mortgage) {
  return Math.min(l.balance, l.arrears + Math.max(0, l.minimum - l.credit));
}
export function status(l: Mortgage) {
  return !l.balance
    ? 'Paid in full'
    : l.misses >= 3
      ? 'Home collection authorized'
      : l.misses >= 2
        ? 'Mercenary contract'
        : l.misses
          ? 'Delinquent'
          : 'Current';
}
export function notify(d: Deed, line: string) {
  d.notices = [line, ...d.notices].slice(0, 12);
}
export function pay(l: Mortgage, n: number) {
  if (!Number.isSafeInteger(n) || n <= 0 || n > l.balance) return false;
  const overdue = Math.min(n, l.arrears);
  l.arrears -= overdue;
  l.credit += n - overdue;
  l.paid += n;
  l.balance -= n;
  if (!l.arrears || !l.balance) {
    l.arrears = 0;
    l.misses = 0;
  }
  return true;
}
export function logPayment(a: Account, day: number, n: number, label: string) {
  a.entries.unshift({ day, amount: -n, label });
  a.entries.length = Math.min(a.entries.length, 64);
}
// Process each missed deadline against the savings that existed on that dawn.
export function service(d: Deed, account: Account, m: Market) {
  const l = d.loan,
    end = Math.floor(m.tick / 4);
  let a = account;
  while (l.balance && l.day < end) {
    const day = ++l.day;
    if (day > l.start + 3) {
      const charge = Math.min(1e12 - l.balance, Math.ceil((l.balance * (l.misses ? 8 : 5)) / 100));
      l.interest += charge;
      l.balance += charge;
    }
    if (day === l.due - 1 && installment(l))
      notify(
        d,
        'Day ' +
          day +
          ' · Rummage & Co. expects ' +
          projection(l).due +
          ' tomorrow. We have your account number.',
      );
    if (day !== l.due) continue;
    a = structuredClone(settle(a, { ...m, tick: day * 4 }));
    const required = installment(l),
      debit = Math.min(a.savings, required);
    if (debit) {
      a.savings -= debit;
      pay(l, debit);
      logPayment(a, day, debit, 'Rummage & Co. · automatic collection');
    }
    l.credit = 0;
    l.due += 3;
    l.arrears = required - debit;
    let fee = 0;
    if (l.arrears) {
      l.misses++;
      fee = Math.min(1e12 - l.balance, Math.ceil(l.balance / 10));
      l.penalties += fee;
      l.balance += fee;
    }
    notify(
      d,
      'Day ' +
        day +
        ' · Collected ' +
        debit +
        '. ' +
        status(l) +
        (l.arrears ? ' · ' + l.arrears + ' overdue. Late fee ' + fee + '.' : ''),
    );
  }
  return settle(a, m);
}
export function part(roomId: string, d: Deed) {
  if (roomId === d.layer) return 'living';
  return d.additions.find((id) => roomId === annexId(d, id));
}
export function annexId(d: Deed, id: string) {
  return d.layer + ':' + id + ':homestead';
}

export const finishes = {
  cedar: 0xb85a40,
  lagoon: 0x228780,
  plum: 0x694682,
  rose: 0xc25274,
  sage: 0x518744,
  honey: 0xe0a243,
  slate: 0x43536d,
};
const prices = [4000, 5500, 6000, 7500, 8000, 9000, 10000, 15000];
export function nextRoom(d: Deed) {
  const n = d.additions.length;
  return n < prices.length ? { id: 'room' + (n + 1), price: prices[n] } : undefined;
}
export function roomValue(d: Deed) {
  return (
    purchasePrice +
    d.additions.reduce(
      (sum, id) =>
        sum + (legacyRooms.find((a) => a.id === id)?.price ?? prices[Number(id.slice(4)) - 1] ?? 0),
      0,
    )
  );
}
export function roomName(d: Deed, id: string) {
  return (
    d.names?.[id] ??
    legacyRooms.find((a) => a.id === id)?.name ??
    (id === 'living' ? 'Front room' : 'Room ' + id.slice(4))
  );
}
export function parentOf(d: Deed, id: string) {
  return d.parents?.[id] ?? legacyRooms.find((a) => a.id === id)?.parent ?? 'living';
}
export function doors(d: Deed, parent: string) {
  return d.additions
    .filter((id) => parentOf(d, id) === parent)
    .map((id, i) => ({ id, x: 9 + 2 * i, y: 6 }));
}
export function doorway(d: Deed | undefined, room: string, x: number, y: number) {
  if (!d || y !== 6) return;
  const parent = part(room, d);
  return parent ? doors(d, parent).find((link) => link.x === x) : undefined;
}
export function validRoomName(label: string) {
  return /^[\p{L}\p{N}][\p{L}\p{N} .’'&!-]{0,23}$/u.test(label) && label === label.trim();
}
export function projection(l: Mortgage) {
  let balance = l.balance;
  for (let day = l.day + 1; day <= l.due; day++) {
    if (day > l.start + 3)
      balance = Math.min(1e12, balance + Math.ceil((balance * (l.misses ? 8 : 5)) / 100));
  }
  const due = installment({ ...l, balance });
  return {
    balance,
    due,
    after: balance - due,
    reduce: Math.min(balance, Math.max(due, balance - l.balance + 1)),
  };
}
export function validPropertyAction(input: unknown): input is string {
  return (
    typeof input === 'string' &&
    input.length <= 96 &&
    ((/^rename:[^:]+$/u.test(input) && validRoomName(input.slice(7))) ||
      /^(?:sign|rest|switch|read:[a-z0-9]+|bench:\d{1,2}:\d{1,2}|relocate:personal-computer:[0-3]|finish:[a-z]+|expand:room[1-8]:[a-z0-9]+|arrange:[a-z-]+:\d{1,2}:\d{1,2}:[0-3]|(?:pay:(?:cash|savings):[1-9]\d{0,12})|(?:buy|store|take):[a-z0-9-]+|place:[a-z-]+:[0-3]:[0-3]|pickup:\d{1,4})$/.test(
        input,
      ))
  );
}
export function neighbor(d: Deed | undefined, town: string | undefined, day: number, roll: number) {
  if (!d || d.townId !== town || roll % 9 !== 0) return;
  if (day - d.bought < 2)
    return 'Heard you bought the place on Acorn Lane. Welcome to the neighborhood!';
  if (d.returning) return 'Hey neighbor, haven’t seen you around in a while!';
  if (d.loan.misses >= 2)
    return 'Two fellas in matching ties were asking for your address. Everything okay?';
  return 'Hey neighbor, how’s your day been?';
}
export const directions = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];
export type Pack = Record<string, number>;
export function near(d: Deed, room: string, head: Vector2Like, kind: string) {
  return d.furniture.some(
    (f) =>
      f.room === room && f.kind === kind && Math.abs(f.x - head.x) + Math.abs(f.y - head.y) <= 1,
  );
}

interface Letter {
  id: string;
  sender: string;
  text: string;
  read?: boolean;
  gift?: string;
}
export function deliverMail(d: Deed, day: number) {
  const letters = (d.letters ??= []);
  const send = (id: string, sender: string, text: string, gift?: string) => {
    if (!letters.some((l) => l.id === id)) letters.unshift({ id, sender, text, gift });
  };
  send(
    'welcome',
    'Your next-door neighbor',
    'Welcome to ' +
      d.townName +
      '! I split my fern for you. Take it to the workbench by the door and pick a sunny spot. It forgives a lot.',
    'plant',
  );
  if (day >= d.bought + 2)
    send(
      'club',
      'Acorn Lane Garden Club',
      'You can grow radishes indoors in December. Reginald sells planters. We are still investigating where he gets the sun.',
    );
  if (d.loan.misses >= 2)
    send(
      'warning',
      'Your next-door neighbor',
      'Two suits just asked what time you get home. I told them you moved to the moon. Please pay what’s overdue.',
    );
  if (!d.loan.balance)
    send(
      'paid',
      'Reginald Rummage',
      'Your balance is zero. I’ve enclosed my deepest condolences to the shareholders. Come see me about another room.',
    );
  for (const id of d.additions)
    send(
      id,
      'Acorn Lane Builders',
      'We hung a new door on the north wall of ' +
        roomName(d, parentOf(d, id)) +
        '. There’s a workbench inside. What you do with the space is up to you.',
    );
}
type Landing = Pick<import('../layers/layerTypes.js').LayerInstance, 'spawn' | 'exit'>;
export function fixtures(d: Deed, room: string, { spawn, exit }: Landing) {
  // Keep the path clear on either side of a landing in any orientation.
  const beside = (offset: number) =>
    spawn.x === exit.x ? { x: spawn.x + offset, y: spawn.y } : { x: spawn.x, y: spawn.y + offset };
  const bench = d.benches?.[room] ?? beside(-1);
  const mailbox = room === d.layer ? beside(1) : undefined;
  return { bench, mailbox };
}
export function homeTarget(
  d: Deed,
  room: string,
  landing: Landing,
  head: Vector2Like,
  dir: Vector2Like,
) {
  const { bench, mailbox } = fixtures(d, room, landing);
  const targets = [
    { ...bench, kind: 'bench' },
    ...(mailbox ? [{ ...mailbox, kind: 'mailbox' }] : []),
    ...d.furniture.filter((f) => f.room === room),
  ];
  const at = (x: number, y: number) => targets.find((t) => t.x === x && t.y === y);
  const item =
    at(head.x + dir.x, head.y + dir.y) ??
    at(head.x, head.y) ??
    targets.find((t) => Math.abs(t.x - head.x) + Math.abs(t.y - head.y) === 1);
  if (!item) return;
  const kind = item.kind;
  const label =
    kind === 'bench'
      ? 'Workbench · Edit room'
      : kind === 'mailbox'
        ? 'Mailbox · ' + (d.letters?.filter((l) => !l.read).length ?? 0) + ' unread'
        : (furnishings.find((f) => f.id === kind)?.name ?? kind);
  return {
    kind,
    label,
    x: item.x,
    y: item.y,
    direct: item.x === head.x + dir.x && item.y === head.y + dir.y,
  };
}
