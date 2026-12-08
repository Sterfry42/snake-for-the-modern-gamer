import type { BiomeMap } from './biomeMap.js';
import { sampleClimateForRegion } from './climate.js';
import { hashString } from './worldHash.js';
import type { WorldGenerationIdentity } from './worldGenerationIdentity.js';
import type { TerrainFormationKind } from './terrainFormations.js';

export interface GeographySample {
  rockiness: number;
  ruggedness: number;
  moisture: number;
  relief: number;
}

const clamp100 = (value: number) => Math.max(0, Math.min(100, value));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Coordinate-continuous value noise with deterministic lattice ownership.
 * No neighboring snapshots, shared RNG, or generation-order dependency. */
export class GeographyField {
  private readonly cache = new Map<string, GeographySample>();

  constructor(
    private readonly identity: WorldGenerationIdentity,
    private readonly biomeMap: Pick<BiomeMap, 'getBiomeForRoomId'>,
  ) {}

  sample(x: number, y: number, z: number): GeographySample {
    const key = `${x},${y},${z}`;
    const cached = this.cache.get(key);
    if (cached) return cached;
    const lattice = (label: string, scale: number, value: (lx: number, ly: number) => number) => {
      const sx = x / scale;
      const sy = y / scale;
      const lx = Math.floor(sx);
      const ly = Math.floor(sy);
      const tx = smooth(sx - lx);
      const ty = smooth(sy - ly);
      const at = (a: number, b: number) =>
        value(a, b) +
        (hashString(`${this.identity.seed}:geography:${label}:${a},${b},${z}`) / 0xffffffff - 0.5) *
          44;
      return mix(
        mix(at(lx, ly), at(lx + 1, ly), tx),
        mix(at(lx, ly + 1), at(lx + 1, ly + 1), tx),
        ty,
      );
    };
    const rockiness = clamp100(
      lattice(
        'rock',
        6,
        (lx, ly) => this.biomeMap.getBiomeForRoomId(`${lx * 6},${ly * 6},${z}`).rockiness ?? 25,
      ),
    );
    const sample = {
      rockiness,
      ruggedness: clamp100(lattice('rugged', 9, () => 35 + rockiness * 0.25)),
      moisture: clamp100(
        lattice(
          'moisture',
          10,
          (lx, ly) =>
            50 +
            35 *
              sampleClimateForRegion({
                regionX: lx,
                regionY: ly,
                z,
                identity: this.identity,
              }).moisture,
        ),
      ),
      relief: clamp100(
        lattice(
          'relief',
          12,
          (lx, ly) =>
            30 +
            rockiness * 0.35 +
            5 *
              sampleClimateForRegion({ regionX: lx, regionY: ly, z, identity: this.identity })
                .weirdness,
        ),
      ),
    };
    if (this.cache.size >= 8192) this.cache.clear();
    this.cache.set(key, sample);
    return sample;
  }
}

const GENERAL: readonly TerrainFormationKind[] = [
  'outcrops',
  'mesa',
  'peninsula',
  'escarpment',
  'ridge',
  'spurs',
  'basin',
  'canyon',
  'mountain',
];
const PREFERENCES: Readonly<Record<string, readonly TerrainFormationKind[]>> = {
  'jade-peak-province': ['ridge', 'ridge', 'mountain', 'spurs', 'valley', 'saddle', 'basin'],
  'liberty-badlands': ['mesa', 'mesa', 'escarpment', 'canyon', 'ravine', 'outcrops'],
  'ember-waste': ['caldera', 'mesa', 'canyon', 'escarpment', 'basin', 'ravine'],
  'verdigris-basin': ['outcrops', 'outcrops', 'peninsula', 'basin', 'meadow'],
  'provence-valley': ['valley', 'meadow', 'outcrops', 'basin', 'peninsula'],
  'sable-depths': ['canyon', 'basin', 'ravine', 'basin-network', 'mountain'],
  'wintergreen-forest': ['ridge', 'valley', 'basin', 'spurs', 'saddle'],
  'clockwork-quarry': ['escarpment', 'mesa', 'canyon', 'basin-network'],
  'ember-caverns': ['caldera', 'ravine', 'basin-network', 'mountain'],
};
export function formationPalette(
  biomeId: string,
  sample: GeographySample,
): readonly TerrainFormationKind[] {
  const preferred = PREFERENCES[biomeId] ?? GENERAL;
  // Preferences are biases, not exclusive biome locks.
  return [
    ...preferred,
    ...preferred,
    ...GENERAL,
    ...(sample.rockiness >= 55
      ? (['mountain', 'ridge', 'valley'] as const)
      : (['outcrops', 'meadow'] as const)),
    ...(sample.moisture >= 60
      ? (['basin', 'peninsula'] as const)
      : (['escarpment', 'ravine'] as const)),
  ];
}
