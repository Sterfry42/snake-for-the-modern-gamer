import { hashString } from '../world/generation/worldHash.js';
import { formatRoomId, parseRoomId } from '../world/roomAddress.js';
import type { RoomSnapshot } from '../world/types.js';
import type { RuinSite } from '../world/ruins.js';
import { i18n } from '../i18n/i18nManager.js';

export const symbols = ['sun', 'eye', 'coil', 'moon', 'flame', 'star'] as const;
export type SymbolId = (typeof symbols)[number];
export const founders = ['cult:elias', 'cult:mara', 'cult:pip'] as const;
export const questId = 'left-behind';
export interface Cult {
  owner: string;
  roomId: string;
  siteId: string;
  name: string;
  symbol: SymbolId;
  destination: string;
  members: string[];
  popularity: number;
  sermonDay?: number;
  declined?: Record<string, number>;
}
export function acceptsCultInvite(
  seed: string,
  actor: import('../actors/actorTypes.js').Actor,
  cult: Cult,
  day: number,
) {
  const trust = actor.opinions[cult.owner]?.trust ?? actor.opinions.player?.trust ?? 0;
  const bonus =
    (actor.personality.includes('religious') ? 20 : 0) -
    (actor.personality.includes('paranoid') ? 20 : 0);
  const p = cult.popularity;
  const chance = Math.min(
    95,
    Math.max(
      5,
      Math.min(
        p * 5,
        25 + (p - 5) * 3,
        40 + (p - 10) * 2,
        60 + ((p - 20) * 2) / 3,
        80 + (p - 50) * 0.2,
        90,
      ) +
        trust * 0.4 +
        bonus,
    ),
  );
  return (
    actor.hostility !== 'hostile' &&
    actor.playerHostility?.state !== 'hostile' &&
    hashString([seed, cult.siteId, actor.id, day, 'invite'].join('|')) % 100 < chance
  );
}
export interface Churches {
  looted: string[];
  prayed: Record<string, number>;
  cult?: Cult;
}
export function emptyChurches(): Churches {
  return { looted: [], prayed: {} };
}
export function copy(key: string, values: Record<string, string | number> = {}) {
  return i18n
    .getFeatureString('cult_' + key)
    .replace(/\{(\w+)\}/g, (match, k: string) => String(values[k] ?? match));
}
export function founding(input: string) {
  const symbol = symbols.find((s) => input.startsWith('found:' + s + ':'));
  if (!symbol) return null;
  const name = input
    .slice(symbol.length + 7)
    .trim()
    .replace(/ +/g, ' ');
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '&’.-]{0,27}$/u.test(name) ? { symbol, name } : null;
}
export function validChurchAction(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 180 &&
    (['pray', 'loot', 'preach'].includes(value) ||
      !!founding(value) ||
      /^invite:[^\s]+$/.test(value) ||
      /^say:[0-9]:[0-4]$/.test(value))
  );
}
export function destination(seed: string, roomId: string) {
  const hash = hashString(seed + ':disciple:' + roomId);
  const distance = 5 + (hash % 3);
  const dx = (hash >>> 4) % (distance + 1);
  const origin = parseRoomId(roomId);
  return formatRoomId({
    x: origin.x + (hash & 1 ? dx : -dx),
    y: origin.y + (hash & 2 ? 1 : -1) * (distance - dx),
    z: origin.z,
  });
}
export function altar(site: RuinSite) {
  return { x: site.bounds.left + Math.floor(site.bounds.width / 2), y: site.bounds.top + 2 };
}
export function restoreChurch(room: RoomSnapshot, cult?: Cult) {
  if (!cult || cult.roomId !== room.id) return;
  const site = room.ruins?.find(
    (s) => s.id === cult.siteId && s.kind === 'church' && s.condition === 'ruined',
  );
  if (!site) return;
  const rows = room.layout.map((r) => [...r]);
  const props = { ...room.ruinDecorations };
  const { x: cx, y: cy } = altar(site);
  const owned = new Set(
    site.cells
      .filter((p) => props[p.x + ',' + p.y]?.variant !== 'headstone')
      .map((p) => p.x + ',' + p.y),
  );
  for (const { x, y } of site.cells) {
    const key = x + ',' + y;
    if (!owned.has(key) || !['.', '#'].includes(rows[y][x])) continue;
    const dx = Math.abs(x - cx),
      dy = y - cy;
    const edge =
      !owned.has(x - 1 + ',' + y) ||
      !owned.has(x + 1 + ',' + y) ||
      !owned.has(x + ',' + (y - 1)) ||
      !owned.has(x + ',' + (y + 1));
    const wall = edge && !(dx <= 1 && y === site.bounds.top + site.bounds.height - 2);
    rows[y][x] = wall ? '#' : '.';
    if (wall) {
      delete props[key];
      continue;
    }
    props[key] = {
      floor: 'stone',
      variant:
        dy === 0 && dx === 0
          ? 'altar'
          : dy === 0 && dx === 2
            ? cult.symbol
            : dy === 0 && dx === 1
              ? 'candle'
              : dy >= 3 && dy % 2 === 1 && dx === 2
                ? 'pew'
                : null,
    };
  }
  room.layout = rows.map((r) => r.join(''));
  room.ruinDecorations = props;
  site.condition = 'intact';
}

/** Pick central, reachable ground rather than an isolated pocket or the HUD edge. */
export function disciplePosition(
  room: RoomSnapshot,
  passable: (p: { x: number; y: number }) => boolean,
) {
  const height = room.layout.length,
    width = room.layout[0].length;
  const queue: { x: number; y: number }[] = [];
  const seen = new Set<number>();
  const visit = (x: number, y: number) => {
    if (
      x < 0 ||
      y < 0 ||
      x >= width ||
      y >= height ||
      room.layout[y][x] !== '.' ||
      seen.has(y * width + x)
    )
      return;
    seen.add(y * width + x);
    queue.push({ x, y });
  };
  for (let x = 0; x < width; x++) {
    visit(x, 0);
    visit(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    visit(0, y);
    visit(width - 1, y);
  }
  let best,
    score = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i],
      { x, y } = p;
    visit(x + 1, y);
    visit(x - 1, y);
    visit(x, y + 1);
    visit(x, y - 1);
    const d = (x - width / 2) ** 2 + (y - height / 2) ** 2;
    if (x >= 2 && y >= 4 && x < width - 2 && y < height - 3 && d < score && passable(p)) {
      best = p;
      score = d;
    }
  }
  return best;
}

export function churchLine(
  cult: Cult | undefined,
  actorId: string,
  kind: 'talk' | 'bark',
  count: number,
) {
  if (!cult) return;
  if (!cult.members.length && actorId === founders[0])
    return copy('elias_' + kind, { name: cult.name });
  if (!cult.members.includes(actorId)) return;
  const tier = cult.popularity >= 10 ? 'zeal' : cult.popularity >= 5 ? 'faith' : 'hope';
  const index = (hashString(actorId) + Math.floor(count)) % 3;
  return copy(tier + '_' + kind + index, { name: cult.name });
}
