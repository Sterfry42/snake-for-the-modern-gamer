import type { BulletInstance } from '../../systems/enemies.js';

export interface ProjectileAppearance {
  color: number;
  fill: string;
  outline: string;
  width: number;
  height: number;
}

/** A single appearance contract for both top-down and world-scene projection. */
export function advancedProjectileAppearance(
  bullet: BulletInstance,
): ProjectileAppearance | undefined {
  switch (bullet.flight?.visual) {
    case 'pellet':
      return { color: 0xffd488, fill: '#ffd488', outline: '#875322', width: 0.22, height: 0.22 };
    case 'tracer':
      return { color: 0xe2f9ff, fill: '#e2f9ff', outline: '#5599c5', width: 1.1, height: 0.19 };
    case 'rocket':
      return { color: 0xff8c4c, fill: '#ff8c4c', outline: '#763c29', width: 0.72, height: 0.42 };
    case 'automatic':
      return { color: 0xffefaa, fill: '#ffefaa', outline: '#b16d2c', width: 0.55, height: 0.18 };
    case 'beam':
      return { color: 0x77ffef, fill: '#77ffef', outline: '#206c87', width: 2.4, height: 0.23 };
    case 'grenade':
      return { color: 0xa3b56a, fill: '#a3b56a', outline: '#434e2f', width: 0.45, height: 0.45 };
    default:
      return undefined;
  }
}
