import { hashString } from './worldHash.js';

export interface WorldGenerationIdentity {
  seed: string;
  worldSalt: number;
  biomeSalt: number;
  riverSalt: number;
  barrierSalt: number;
  structureSalt: number;
  townSalt: number;
  /** Missing on pre-formation saves; version 3 adds modular towns; version 4 adds ruins, version 5 expands church rolls. */
  terrainVersion?: number;
}

export function createWorldGenerationIdentity(
  seed = 'default-world',
  terrainVersion = 5,
): WorldGenerationIdentity {
  const normalizedSeed = seed.trim() || 'default-world';
  const salt = (label: string) => hashString(`${normalizedSeed}:${label}`);
  return {
    seed: normalizedSeed,
    worldSalt: salt('world'),
    biomeSalt: salt('biome'),
    riverSalt: salt('river'),
    barrierSalt: salt('barrier'),
    structureSalt: salt('structure'),
    townSalt: salt('town'),
    terrainVersion,
  };
}
