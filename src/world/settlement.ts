import type { Rect, Vector2Like } from '../core/math.js';
import { vectorKey } from '../core/math.js';
import {
  createTownLayerEntrance,
  drawBuildingShell,
  generateHumanTown,
  returnPositionForBuildingDoor,
  townBuildingLayerId,
  type TownBuilding,
  type TownStructure,
} from './town.js';
import { TOWN_INTERIORS } from './townInteriorDefinitions.js';
import { isTownShopRole, type TownResidentRole } from './townRoles.js';
import { clearRuinSite, type RuinSite } from './ruins.js';
import { hashString } from './generation/worldHash.js';
import type { RoomSnapshot } from './types.js';
import type { Actor } from '../actors/actorTypes.js';
import { createHumanoidIdentity } from './humanoidSpawn.js';

export const plans = {
  residentialHome: ['House', 60, 'resident', 1],
  generalStore: ['General store', 110, 'shopkeeper', 2],
  weaponShop: ['Weapons Store', 180, 'gunsmith', 3],
  gardenCenter: ['Garden Center', 130, 'gardener', 3],
  barberShop: ['Barbershop', 125, 'barber', 3],
  butcherShop: ['Butcher', 130, 'butcher', 3],
  potionMaker: ['Apothecary', 160, 'potionMaker', 4],
  mapper: ['Map shop', 140, 'mapper', 3],
  wizardShop: ['Wizard shop', 220, 'wizard', 6],
  gym: ['Gym', 180, 'physicalTrainer', 4],
  tavern: ['Tavern', 150, 'bartender', 3],
  inn: ['Inn', 160, 'innkeeper', 3],
  townHall: ['Town hall', 180, 'civicOfficial', 2],
  bank: ['Bank', 250, 'civicOfficial', 5],
  jail: ['Jail', 140, 'guard', 3],
  disco: ['Disco', 200, 'resident', 3],
} as const satisfies Partial<
  Record<keyof typeof TOWN_INTERIORS, readonly [string, number, TownResidentRole, number]>
>;
export type Plan = keyof typeof plans;
export function isPlan(value: unknown): value is Plan {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(plans, value);
}
export const catalog = Object.keys(plans).filter(isPlan);
export const emblems = ['☀', '⚒', '♜', '★', '☾'];
export interface Tenant {
  id: string;
  name: string;
  since: number;
  experience: number;
  portrait?: string;
}
export interface Lot {
  building: TownBuilding;
  plan: Plan;
  opens: number;
  tenant?: Tenant;
  ground: string[];
}
export interface Settlement {
  id: string;
  owner: string;
  name: string;
  emblem: string;
  color: string;
  root: string;
  day: number;
  treasury: number;
  tax: number;
  serial: number;
  lots: Lot[];
  cleared: { room: string; site: string }[];
  request?: { actorId: string; name: string; plan: Plan; grant: number };
  news: string[];
}
export function news(t: Settlement, line: string) {
  t.news = [line, ...t.news].slice(0, 5);
}
export function training(tenant: Tenant, day: number) {
  return Math.min(5, tenant.experience + Math.floor(Math.max(0, day - tenant.since) / 3));
}
export function specialty(actor: Actor) {
  const role = actor.role;
  if (role === 'cook') return 'butcherShop';
  if (role === 'goblinMerchant' || role === 'equipmentMerchant') return 'generalStore';
  if (role === 'cardDealer') return 'tavern';
  return catalog.find((k) => plans[k][2] === role && isTownShopRole(role));
}
export function relocationChance(
  actor: Actor,
  disposition: number,
  stage: string | undefined,
  charisma: number,
  tax: number,
) {
  if (disposition <= -30 || ['hostile', 'vengeful', 'murderous', 'dead'].includes(stage ?? ''))
    return 0;
  if (disposition < -5 || stage === 'estranged' || stage === 'heartbroken') return 5;
  const partner = ['dating', 'lover', 'married'].includes(stage ?? '');
  const established = actor.workRoomId && specialty(actor);
  const base = partner
    ? 95
    : disposition >= 50
      ? 85
      : disposition >= 25 || stage === 'friendly'
        ? 60
        : (stage && stage !== 'stranger') || disposition >= 10
          ? 30
          : 15;
  const incentive = actor.role === 'beggar' ? 40 : established ? -15 : specialty(actor) ? 10 : 0;
  return Math.max(5, Math.min(95, base + incentive + (charisma - 5) * 3 + (10 - tax)));
}
export function invitation(t: Settlement, a: Actor) {
  if (a.schedule?.permanentDuty || a.role === 'gateGuard') return [];
  const job = specialty(a);
  if (!job && (isTownShopRole(a.role) || a.shopProfileId)) return [];
  const places = t.lots.filter((l) =>
    job
      ? l.plan === job
      : !l.tenant && (l.plan === 'residentialHome' || isTownShopRole(plans[l.plan][2])),
  );
  const free = places.filter((l) => !l.tenant);
  return free.length ? free : places;
}
export function building(
  t: Settlement,
  room: RoomSnapshot,
  plan: Plan,
  bounds: Rect,
  rotation: number,
): TownBuilding {
  const { left: x, top: y, width: w, height: h } = bounds;
  const cx = x + Math.floor(w / 2),
    cy = y + Math.floor(h / 2);
  const def = TOWN_INTERIORS[plan];
  return {
    id: 'lot-' + hashString(t.id).toString(36) + '-' + (t.serial + 1),
    townId: t.id,
    roomId: room.id,
    bounds: { ...bounds },
    district: room.ruinedTown?.district ?? def.district,
    kind: plan,
    displayName: plans[plan][0],
    doorLabel: plans[plan][0],
    doorKind:
      plan === 'residentialHome'
        ? 'homeDoorOpen'
        : plan === 'tavern'
          ? 'tavernDoor'
          : isTownShopRole(plans[plan][2])
            ? 'shopDoorOpen'
            : 'civicDoor',
    door: [
      { x: cx, y: y + h - 1 },
      { x, y: cy },
      { x: cx, y },
      { x: x + w - 1, y: cy },
    ][rotation]!,
    templateId: def.templateId,
    publicAccess: true,
    enterable: true,
  };
}
export function cells(r: Rect) {
  return Array.from({ length: r.width * r.height }, (_, i) => ({
    x: r.left + (i % r.width),
    y: r.top + Math.floor(i / r.width),
  }));
}
export function blocked(
  room: RoomSnapshot,
  b: TownBuilding,
  site?: RuinSite,
  occupied?: (p: Vector2Like) => boolean,
) {
  const bench = room.ruinedTown?.bench;
  const keys = new Set(cells(b.bounds).map(vectorKey));
  const doors = (room.layerEntrances ?? []).flatMap((d) => [d, d.returnPosition]);
  const reserved = [
    ...doors,
    ...room.portals,
    ...(room.caveEntrances ?? []),
    ...(bench ? [bench] : []),
  ];
  if (reserved.some((p) => keys.has(vectorKey(p)))) return true;
  const exit = returnPositionForBuildingDoor(b);
  if (reserved.some((p) => vectorKey(p) === vectorKey(exit))) return true;
  const rubble = new Set(site?.cells.map(vectorKey));
  const other = new Set(
    room.ruins
      ?.filter((r) => r.id !== site?.id && r.condition !== 'cleared')
      .flatMap((r) => r.cells.map(vectorKey)),
  );
  return [...cells(b.bounds), exit].some((p) => {
    const { x, y } = p,
      tile = room.layout[y]?.[x],
      key = vectorKey(p);
    return (
      x < 1 ||
      y < 1 ||
      y >= room.layout.length - 1 ||
      x >= room.layout[0]!.length - 1 ||
      other.has(key) ||
      occupied?.(p) ||
      !(tile === '.' || tile === 'W' || (tile === '#' && rubble.has(key))) ||
      (!rubble.has(key) && !!room.ruinDecorations?.[key]?.variant)
    );
  });
}
export function snapshotTown(t: Settlement, room: RoomSnapshot): TownStructure {
  const town = generateHumanTown({ biomeId: room.biomeId, seed: hashString(t.id), roomNumber: 0 });
  town.id = t.id;
  town.name = t.name;
  town.mood = 'normal';
  town.notices = [];
  town.guildJobs = [];
  town.thievesGuild = undefined;
  town.rooms = [];
  town.townTags = ['human'];
  town.entranceRoomId = t.root;
  town.exitRoomIds = [];
  town.physicalRoomIds = [...new Set([room.id, t.root, ...t.lots.map((l) => l.building.roomId)])];
  town.districtByRoomId = Object.fromEntries(town.physicalRoomIds.map((id) => [id, 'townCenter']));
  town.safeArea = { left: 0, top: 0, width: room.layout[0]!.length, height: room.layout.length };
  town.center = room.ruinedTown?.bench ?? { x: 0, y: 0 };
  if (room.ruinedTown?.district) town.districtByRoomId[room.id] = room.ruinedTown.district;
  town.buildings = t.lots.map(({ building: b, tenant, plan }) => ({
    ...b,
    ownerResidentId: tenant?.id,
    ownerResidentRole: tenant ? plans[plan][2] : undefined,
  }));
  town.residents = t.lots.flatMap(({ tenant: a, building: b, plan }) =>
    a
      ? [
          {
            ...createHumanoidIdentity(a.name, a.portrait ?? 'sage-1'),
            id: a.id,
            actorId: a.id,
            townId: t.id,
            factionId: town.factionId,
            role: plans[plan][2],
            x: b.door.x,
            y: b.door.y,
            homeRoomId: townBuildingLayerId(b),
            workRoomId: townBuildingLayerId(b),
          },
        ]
      : [],
  );
  town.shopkeeper = town.residents.find((a) => isTownShopRole(a.role)) ?? {
    ...town.shopkeeper,
    townId: t.id,
  };
  return town;
}
export function paint(room: RoomSnapshot, bounds: Rect, rows: string[]) {
  room.layout = room.layout.map((row, y) => {
    const line = rows[y - bounds.top];
    return line ? row.slice(0, bounds.left) + line + row.slice(bounds.left + bounds.width) : row;
  });
}
export function projectTown(t: Settlement, room: RoomSnapshot) {
  for (const clear of t.cleared) if (clear.room === room.id) clearRuinSite(room, clear.site);
  const town = snapshotTown(t, room);
  room.town = town;
  room.layerEntrances = (room.layerEntrances ?? []).filter(
    (d) => !d.id.startsWith('town:' + t.id + ':lot-'),
  );
  for (const b of town.buildings) {
    if (b.roomId !== room.id || !b.templateId) continue;
    const d = createTownLayerEntrance({
      townId: t.id,
      parentRoomId: room.id,
      templateId: b.templateId,
      key: b.id,
      label: b.displayName,
      ...b.door,
      building: b,
    });
    room.layerEntrances.push(d);
    const r = b.bounds;
    const shell = Array.from({ length: r.height }, () => Array<string>(r.width).fill('.'));
    const x = b.door.x - r.left,
      y = b.door.y - r.top;
    drawBuildingShell(shell, 0, 0, r.width, r.height, { x, y, tile: d.tile });
    const lease = t.lots.find((l) => l.building.id === b.id)?.tenant;
    const level = lease ? training(lease, t.day) : 0;
    if (r.width >= 4 && r.height >= 4) {
      shell[1]![1] = lease ? 'M' : 'S';
      if (level >= 1) shell[1]![r.width - 2] = 'R';
      if (level >= 3) shell[r.height - 2]![1] = 'R';
      if (level >= 5) shell[r.height - 2]![r.width - 2] = 'M';
    }
    paint(
      room,
      r,
      shell.map((row) => row.join('')),
    );
  }
  return town;
}
export function advance(t: Settlement, day: number) {
  const arrivals: Lot[] = [];
  while (t.day < day) {
    t.day++;
    const open = t.lots.find((l) => !l.tenant && l.opens <= t.day);
    if (open) {
      const seed = hashString(t.id + open.building.id + t.day);
      const name = [
        'June',
        'Marlowe',
        'Cleo',
        'Rudy',
        'Penny',
        'Oscar',
        'Fern',
        'Toby',
        'Iris',
        'Otis',
        'Hazel',
        'Milo',
      ][seed % 12]!;
      open.tenant = {
        name,
        id: t.id + '-' + open.building.id + '-' + t.day,
        since: t.day,
        experience: 0,
      };
      arrivals.push(open);
      news(t, name + ' moved into the ' + plans[open.plan][0] + '.');
    }
    const occupied = t.lots.filter((l) => l.tenant);
    t.treasury += Math.floor(
      (occupied.reduce((n, l) => n + (l.plan === 'residentialHome' ? 20 : 40), 0) * t.tax) / 100,
    );
    if (!t.request && occupied.length) {
      const choices = catalog.filter(
        (k) => !t.lots.some((l) => l.plan === k) && isTownShopRole(plans[k][2]),
      );
      const plan = choices[hashString(t.id + t.day) % choices.length];
      if (plan)
        t.request = {
          actorId: occupied[0]!.tenant!.id,
          name: occupied[0]!.tenant!.name,
          plan,
          grant: Math.floor(plans[plan][1] / 3),
        };
    }
  }
  return arrivals;
}
export type Order =
  | { op: 'found'; name: string; emblem: string; color: string }
  | { op: 'build'; plan: Plan; x: number; y: number; r: number; site?: string }
  | { op: 'vacate'; id: string; actor: string }
  | { op: 'clear'; id: string }
  | { op: 'remove'; id: string }
  | { op: 'tax' | 'withdraw' | 'deposit'; amount: number }
  | { op: 'invite'; town: string; actor: string; lot: string; replace?: string };
export function readOrder(raw: unknown): Order | undefined {
  if (typeof raw !== 'string' || raw.length > 650) return;
  let o: Order;
  try {
    o = JSON.parse(raw);
  } catch {
    return;
  }
  if (!o || typeof o !== 'object') return;
  const id = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 200;
  const whole = (n: number) => Number.isSafeInteger(n) && n >= 0;
  switch (o.op) {
    case 'found':
      if (
        typeof o.name === 'string' &&
        /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '&’.-]{0,27}$/u.test(o.name) &&
        emblems.includes(o.emblem) &&
        ['#ffce70', '#9be1c2', '#bfaaff', '#ff918e'].includes(o.color)
      )
        return o;
      break;
    case 'build':
      if (
        isPlan(o.plan) &&
        whole(o.x) &&
        whole(o.y) &&
        whole(o.r) &&
        o.r < 4 &&
        (o.site === undefined || id(o.site))
      )
        return o;
      break;
    case 'vacate':
      if (id(o.id) && id(o.actor)) return o;
      break;
    case 'clear':
    case 'remove':
      if (id(o.id)) return o;
      break;
    case 'tax':
    case 'withdraw':
    case 'deposit':
      if (whole(o.amount) && o.amount <= 1000000) return o;
      break;
    case 'invite':
      if (id(o.town) && id(o.lot) && id(o.actor) && (o.replace === undefined || id(o.replace)))
        return o;
  }
  return undefined;
}
