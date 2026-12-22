import { officePoint } from '../layers/interiorFrame.js';
import type { LightSource, ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import type { RoomSnapshot } from '../world/types.js';
import { isSolidTile } from '../world/tiles.js';
import { roomRoads, sampleRoad, roadPathLength } from '../world/townRoads.js';
import {
  isTownBusinessOpenForPhase,
  townBusinessPolicyForTemplate,
} from '../world/townBusinessPolicy.js';
import { isTownBuildingExterior } from '../world/town.js';
import { vehicleHeight, vehicleWidth, type ParkedCar } from '../vehicles/car.js';
import { carForwardVector } from '../vehicles/carPhysics.js';

export interface Fixture extends LightSource {
  art?: 'post' | 'window' | 'crystal' | 'sign' | 'sconce' | 'ember';
  schedule?: 'street' | 'home' | 'sun' | 'shop';
  policy?: ReturnType<typeof townBusinessPolicyForTemplate>;
}
export function fixturePower(f: Fixture, v: ResolvedAtmosphereView) {
  const { dayPhase, phaseProgress } = v.state;
  const sky =
    dayPhase === 'day'
      ? 1
      : dayPhase === 'night'
        ? 0
        : dayPhase === 'dawn'
          ? phaseProgress
          : 1 - phaseProgress;
  if (f.schedule === 'sun') return Math.round(sky * 16) / 16;
  if (!f.schedule) return 1;
  if (f.schedule === 'shop')
    return isTownBusinessOpenForPhase(f.policy, dayPhase) ? (dayPhase === 'day' ? 0.4 : 1) : 0;
  if (
    f.schedule === 'home' &&
    dayPhase === 'night' &&
    phaseProgress > 0.25 + ((f.x * 7 + f.y * 3) % 10) / 18
  )
    return 0;
  const dusk = Math.max(1 - sky, v.darkness.darknessAlpha > 0.3 ? 1 : 0);
  return Math.round(Math.min(1, Math.max(0, (dusk - 0.24 - (f.x % 4) * 0.04) * 2.5)) * 16) / 16;
}
function palette(kind?: string) {
  switch (kind) {
    case 'bank':
    case 'jail':
    case 'townHall':
      return 0xc7eaff;
    case 'potionMaker':
      return 0x73fadc;
    case 'disco':
      return 0xff42ca;
    case 'abandonedArcade':
      return 0x48ffce;
    case 'gym':
      return 0x99ffed;
    case 'wizardShop':
    case 'wizardTowerSanctum':
    case 'wizardTowerServants':
      return 0xbe92ff;
    case 'tavern':
    case 'inn':
      return 0xff9a48;
    default:
      return 0xffce85;
  }
}
// Derived from finished geometry, without mutating a room, reserving tiles or
// advancing world RNG. Decorative posts stay on the verge of a travel lane.
export function roomFixtures(room: RoomSnapshot) {
  const out: Fixture[] = [];
  const cols = room.layout[0].length,
    rows = room.layout.length;
  const add = (
    x: number,
    y: number,
    radiusTiles: number,
    color: number,
    intensity: number,
    options: Partial<Fixture> = {},
  ) => {
    if (!room.layout[y]?.[x]) return;
    out.push({
      id: 'fixture:' + out.length,
      roomId: room.id,
      x,
      y,
      radiusTiles,
      color,
      intensity,
      kind: 'lantern',
      ...options,
    });
  };
  const regional =
    room.biomeId === 'jade-peak-province'
      ? 0xff7449
      : room.biomeId === 'wintergreen-forest'
        ? 0xffdfac
        : room.biomeId === 'liberty-badlands'
          ? 0xffb85b
          : 0xffce81;
  if (room.signpost?.lit)
    add(room.signpost.x, room.signpost.y, 4, 0xffbf72, 0.73, {
      schedule: 'street',
      kind: 'lantern',
    });
  const lamps = room.village?.lanterns ?? room.town?.lanterns ?? [];
  if (!room.layer)
    for (const p of lamps) add(p.x, p.y, 4.9, regional, 0.83, { schedule: 'street' });
  const post = (x: number, y: number) => {
    if (
      !['.', 'P', 'R'].includes(room.layout[y]?.[x]) ||
      isTownBuildingExterior(room, x, y) ||
      out.some((f) => Math.hypot(x - f.x, y - f.y) < 4)
    )
      return;
    add(x, y, 6, regional, 0.76, { schedule: 'street', art: 'post', kind: 'town' });
  };
  if (!room.layer && !room.cave) {
    if (room.town || room.village) {
      const { x, y } = room.village?.center ?? { x: Math.floor(cols / 2), y: Math.floor(rows / 2) };
      for (let i = 3; i < cols; i += 9) post(i, y + (i % 2 ? 2 : -2));
      for (let j = 3; j < rows; j += 9) post(x + (j % 2 ? -2 : 2), j);
    }
    for (const road of roomRoads(room)) {
      const length = roadPathLength(road.points);
      for (let d = 5; d < length; d += 13) {
        const p = sampleRoad(road.points, d);
        if (p) post(Math.floor(p.x + 3 * p.dy), Math.floor(p.y - 3 * p.dx));
      }
    }
    for (const b of room.town?.buildings ?? []) {
      if (b.roomId !== room.id || b.hidden || !b.enterable || b.kind === 'guildAccess') continue;
      const color = palette(b.kind);
      add(b.door.x, b.door.y, 3.7, color, 0.63, { schedule: 'street' });
      const { left, top, width, height } = b.bounds;
      const y = top + height - 1;
      for (const x of new Set([left + 1, left + width - 2])) {
        if (x === b.door.x || !isTownBuildingExterior(room, x, y)) continue;
        add(x, y, 3, color, 0.52, {
          art: 'window',
          schedule: b.kind === 'residentialHome' || b.kind === 'homestead' ? 'home' : 'shop',
          policy: townBusinessPolicyForTemplate(b.templateId ?? b.kind, b.ownerResidentRole),
        });
      }
    }
  }
  let accents = 0;
  const crystal =
    room.cave?.templateId === 'crystalLabyrinth' || room.cave?.templateId === 'echoMaze';
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const tile = room.layout[y][x];
      if (tile === '.' && room.ruinDecorations?.[x + ',' + y]?.variant === 'candle')
        add(x, y, 3.5, 0xffae51, 0.78, { flicker: true });
      if (tile === 'L' && !lamps.some((p) => p.x === x && p.y === y))
        add(x, y, 4.7, room.layer ? palette(room.layer.templateId) : regional, 0.81, {
          flicker: !!room.wildernessCamp,
        });
      if (
        accents >= 5 ||
        tile !== '#' ||
        room.layout[y + 1]?.[x] !== '.' ||
        (x * 31 + y * 17) % 7 > 1 ||
        out.some((f) => Math.hypot(f.x - x, f.y - y) < 5)
      )
        continue;
      if (crystal)
        add(x, y, 4.3, accents % 2 ? 0x63dcff : 0xad99ff, 0.73, { art: 'crystal', kind: 'magic' });
      else if (!room.layer && !room.cave && room.biomeId === 'neon-underpass')
        add(x, y, 5, accents % 2 ? 0xff55ac : 0x65efff, 0.74, { art: 'sign', kind: 'neon' });
      else if (!room.layer && !room.cave && room.biomeId === 'ember-caverns')
        add(x, y, 4.7, 0xff7832, 0.8, { art: 'ember', kind: 'lava', flicker: true });
      else continue;
      accents++;
    }
  for (const p of room.vegetation ?? []) {
    if (accents >= 8 || room.layer || room.cave) break;
    if (
      (room.biomeId === 'fungal-grotto' && p.variant.startsWith('mushroom')) ||
      (room.biomeId === 'gloam-garden' && p.variant.startsWith('flower')) ||
      (room.biomeId === 'radioactive-orchard' && p.ambientTree)
    ) {
      add(p.x, p.y, 3.5, room.biomeId === 'radioactive-orchard' ? 0xa6ff4e : 0x74f5da, 0.6, {
        kind: 'magic',
      });
      accents++;
    }
  }
  for (const site of room.ruins ?? [])
    if (site.kind === 'church' && site.condition !== 'cleared') {
      const x = site.bounds.left + Math.floor(site.bounds.width / 2),
        y = site.bounds.top + 2;
      add(x, y, 4, 0xffbe54, 0.77, { flicker: true });
      for (const side of [-2, 2])
        add(x + side, y, 5, side < 0 ? 0xb598ff : 0xffb695, 0.52, {
          schedule: 'sun',
          art: 'window',
          cone: { x: 0, y: 1 },
        });
    }
  for (const p of room.goblinCamp?.fires ?? [])
    add(p.x, p.y, 5, 0xff923d, 1, { kind: 'campfire', flicker: true });
  for (const p of room.temperatureReliefs ?? [])
    if (p.kind === 'warm') add(p.x, p.y, 4, 0xff8c39, 0.85, { kind: 'fireplace', flicker: true });
  if (room.arcaneShrine)
    add(room.arcaneShrine.x, room.arcaneShrine.y, 4, 0xbb85ff, 0.7, { kind: 'magic' });
  for (const d of room.bulletTrainStation?.decorations ?? [])
    if (d.type === 'lantern') add(d.x, d.y, 4.2, d.color, 0.79, { schedule: 'street' });
  if (room.bank)
    for (const p of [room.bank.atm, room.bank.teller]) add(p.x, p.y, 5, 0xc7eaff, 0.84);
  if (room.layer) {
    const { exit, templateId } = room.layer;
    if (templateId === 'disco') {
      const cx = Math.floor(cols / 2),
        cy = Math.floor(rows / 2);
      add(cx - 4, cy, 8, 0xff46bf, 0.92);
      add(cx + 4, cy, 8, 0x64dfff, 0.92);
      add(cx, cy, 6, 0xa89cff, 0.85);
    }
    if (templateId === 'abandonedArcade') {
      const y = room.layout.findIndex((row) => row.includes('Z'));
      if (y >= 0) add(room.layout[y].indexOf('Z'), y, 5, 0x37f8b7, 0.95, { flicker: true });
    }
    if (templateId === 'realty') {
      const lamp = officePoint(room, 6, 7);
      add(lamp.x, lamp.y, 5, 0xffd974, 0.81);
    }
    add(exit.x, exit.y, 4, 0xffdfa2, 0.68);
    if (room.layer.kind === 'townInterior') {
      const dx = room.layer.spawn.x - exit.x,
        dy = room.layer.spawn.y - exit.y;
      const count = dx ? rows : cols;
      for (const across of [Math.floor(count * 0.27), Math.floor(count * 0.72)]) {
        let x = dx ? (dx > 0 ? cols - 1 : 0) : across,
          y = dy ? (dy > 0 ? rows - 1 : 0) : across;
        while ((dx || dy) && room.layout[y]?.[x] && isSolidTile(room.layout[y][x])) {
          x -= dx;
          y -= dy;
        }
        if (!room.layout[y]?.[x] || !room.layout[y + dy]?.[x + dx]) continue;
        add(x + dx, y + dy, 8, 0xffe3b0, 0.86, {
          schedule: 'sun',
          art: 'window',
          cone: { x: -dx, y: -dy },
        });
        if (templateId !== 'homestead')
          add(x, y, 6, palette(templateId), 0.68, {
            art: 'sconce',
            flicker: templateId === 'tavern',
          });
      }
    }
  }
  if (room.cave) {
    const { exit, templateId } = room.cave;
    const deep = templateId === 'pitchBlackTreasure' || templateId === 'deepPassage';
    if (room.layout[exit.y]?.[exit.x] !== 'X') return out;
    add(exit.x, exit.y, deep ? 1.8 : 4, 0xbedbff, deep ? 0.65 : 0.83);
    if (!deep) add(exit.x, exit.y, 7, 0xffead2, 0.72, { schedule: 'sun' });
  }
  return out;
}
export function vehicleLights(
  car: ParkedCar,
  roomId: string,
  occupied: boolean,
  night: boolean,
  lights: LightSource[],
) {
  if (
    car.health <= 0 ||
    car.kind === 'helicopter' ||
    (!occupied &&
      !car.roadTraffic &&
      !car.policeSiren &&
      !car.raceRival &&
      (!car.activity || car.activity === 'parked'))
  )
    return;
  const x = car.x + (vehicleWidth(car.kind) - 1) / 2,
    y = car.y + (vehicleHeight(car.kind) - 1) / 2;
  const cone = carForwardVector(car.angle);
  const base = { roomId, kind: 'town' as const };
  if (night) {
    lights.push({
      ...base,
      id: 'head:' + car.id,
      x,
      y,
      cone,
      color: 0xffefc1,
      intensity: 1,
      radiusTiles: 9,
    });
    lights.push({
      ...base,
      id: 'tail:' + car.id,
      x: x - cone.x * 1.35,
      y: y - cone.y * 1.35,
      color: 0xff3426,
      intensity: 0.65,
      radiusTiles: 2,
    });
  }
  if (car.policeSiren)
    for (const side of [-1, 1])
      lights.push({
        ...base,
        id: 'siren:' + side + car.id,
        x: x + side * cone.y * 0.65,
        y: y - side * cone.x * 0.65,
        color: side < 0 ? 0x438aff : 0xff394f,
        intensity: 0.78,
        radiusTiles: 3.3,
        pulse: true,
      });
}
