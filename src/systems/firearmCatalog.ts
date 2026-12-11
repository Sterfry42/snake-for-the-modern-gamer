import type { Vector2Like } from '../core/math.js';
import { normalizedAim } from './projectileGeometry.js';

export interface FirearmDefinition {
  id: string;
  name: string;
  description: string;
  aim: 'cardinal' | 'free';
  spread: readonly number[];
  speed: number;
  range: number;
  damage: number;
  blastRadius?: number;
  visual: 'pellet' | 'tracer' | 'rocket';
  cooldownMs: number;
  price: number;
  blackMarket: boolean;
}

/** The original revolvers and legacy powerup retain their original grid-shot path. */
export const ADVANCED_FIREARMS: readonly FirearmDefinition[] = [
  {
    id: 'weapon-shotgun',
    name: 'Scattergun',
    description: 'Five short-range pellets. Turns a narrow lane into a very wide disagreement.',
    aim: 'cardinal',
    spread: [-0.46, -0.23, 0, 0.23, 0.46],
    speed: 2,
    range: 6,
    damage: 1,
    visual: 'pellet',
    cooldownMs: 650,
    price: 96,
    blackMarket: false,
  },
  {
    id: 'weapon-sniper',
    name: 'Longshot Rifle',
    description: 'A high-speed, free-angle shot. The board is merely a suggestion.',
    aim: 'free',
    spread: [0],
    speed: 6,
    range: 40,
    damage: 3,
    visual: 'tracer',
    cooldownMs: 1100,
    price: 180,
    blackMarket: false,
  },
  {
    id: 'weapon-rocket-launcher',
    name: 'Rocket Launcher',
    description: 'A free-angle rocket that detonates on contact. Mind your own tail.',
    aim: 'free',
    spread: [0],
    speed: 1.5,
    range: 24,
    damage: 4,
    blastRadius: 4,
    visual: 'rocket',
    cooldownMs: 1800,
    price: 320,
    blackMarket: true,
  },
];

export function getAdvancedFirearm(id: string | null | undefined): FirearmDefinition | undefined {
  return ADVANCED_FIREARMS.find((weapon) => weapon.id === id);
}

export function firearmDirections(
  weapon: FirearmDefinition,
  cardinal: Vector2Like,
  aim?: Vector2Like,
): Vector2Like[] {
  const direction = normalizedAim(weapon.aim === 'free' ? (aim ?? cardinal) : cardinal);
  if (!direction) return [];
  const angle = Math.atan2(direction.y, direction.x);
  return weapon.spread.map((offset) => ({
    x: Math.cos(angle + offset),
    y: Math.sin(angle + offset),
  }));
}

/** The same projectile payload drives player and NPC versions of a firearm. */
export function firearmFlight(weapon: FirearmDefinition) {
  return {
    speed: weapon.speed,
    remaining: weapon.range,
    damage: weapon.damage,
    blastRadius: weapon.blastRadius,
    visual: weapon.visual,
  };
}
