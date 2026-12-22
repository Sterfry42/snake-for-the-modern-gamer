import { DAY_PHASE_DURATIONS_MS } from '../world/atmosphereTypes.js';
import { MANEUVER_SHARED_COOLDOWN_STEPS } from '../maneuvers/maneuverCatalog.js';

export interface Reader {
  getFlag<T = unknown>(key: string): T | undefined;
}
export const CANTEEN = 'vault-34-canteen';
export const BOTTLE = 'water-bottle';
export const dayMs = Object.values(DAY_PHASE_DURATIONS_MS).reduce((a, b) => a + b, 0);
export function hydration(r: Reader) {
  const n = Number(r.getFlag('status.hydration') ?? 100);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 100;
}
export function tier(n: number) {
  return n >= 80 ? 'hydrated' : n >= 30 ? 'normal' : n >= 10 ? 'thirsty' : 'parched';
}
export function heatScalar(n: number) {
  return n >= 80 ? 0.85 : n < 10 ? 1.15 : 1;
}
export function cooldown(r: Reader) {
  const n = hydration(r);
  const base = Math.round(MANEUVER_SHARED_COOLDOWN_STEPS * (n >= 80 ? 0.9 : n < 10 ? 1.1 : 1));
  return Math.floor(
    base *
      (r.getFlag('build.light') ? 0.85 : 1) *
      (r.getFlag('build.rush') && r.getFlag('player.health') === 1 ? 0.75 : 1),
  );
}
export function restRooms(r: Reader) {
  return Math.max(
    0,
    Number(r.getFlag('inn.wellRestedUntilRoom') ?? 0) - Number(r.getFlag('roomsVisited') ?? 1),
  );
}
export function fed(r: Reader) {
  return Number(r.getFlag('status.mealMs') ?? 0) > 0;
}
export function restBonus(r: Reader) {
  return restRooms(r) > 0 ? Number(r.getFlag('status.restPercent') ?? 10) : 0;
}
export function advancement(r: Reader, score: number) {
  const credit = Number(r.getFlag('status.xpCredit') ?? 0) + score * restBonus(r);
  return { xp: score + Math.floor(credit / 100), credit: credit % 100 };
}
