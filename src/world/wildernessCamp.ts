import { CARDINAL_DIRECTIONS, vectorKey, type Vector2Like } from '../core/math.js';
import type { RandomGenerator } from '../core/rng.js';
import { FISH_DEFINITIONS } from '../fishing/fishDefinitions.js';
import { pickNpcName } from '../npcs/npcNames.js';
import { canPlaceRect, setTile } from './structurePlacement.js';
import type { BiomeId } from './biomes.js';

export interface WildernessResident {
  id: string;
  name: string;
  species: 'human' | 'goblin';
  home: Vector2Like;
  work: Vector2Like;
}

export interface WildernessCamp {
  kind: 'fishing' | 'hunting' | 'derby';
  residents: WildernessResident[];
  protectedCells: Vector2Like[];
}

function shore(layout: string[][], p: Vector2Like): boolean {
  return CARDINAL_DIRECTIONS.some((d) => layout[p.y + d.y]?.[p.x + d.x] === '~');
}

/** Reserve only existing clear ground. Never cut a river, road, or rock formation to fit a camp. */
export function tryPlaceWildernessCamp(
  layout: string[][],
  roomId: string,
  biome: BiomeId,
  rng: RandomGenerator,
  forbidden: ReadonlySet<string>,
): WildernessCamp | undefined {
  const roll = rng();
  if (roll >= 0.16) return undefined;
  const canFish = FISH_DEFINITIONS.some((fish) => fish.biomeId === biome);
  const candidates: Array<{ cells: Vector2Like[]; banks: Vector2Like[] }> = [];
  const width = layout[0]?.length ?? 0;
  const scan = (w: number, h: number) => {
    const result: typeof candidates = [];
    for (let y = 4; y <= layout.length - h - 3; y += 1) {
      for (let x = 4; x <= width - w - 3; x += 1) {
        if (!canPlaceRect(layout, { left: x, top: y, width: w, height: h }, forbidden)) continue;
        const cells = Array.from({ length: w * h }, (_, i) => ({
          x: x + (i % w),
          y: y + Math.floor(i / w),
        }));
        result.push({ cells, banks: canFish ? cells.filter((p) => shore(layout, p)) : [] });
      }
    }
    return result;
  };
  candidates.push(...scan(4, 4));
  const fishing = candidates.filter((c) => c.banks.length > 0);
  const derby =
    roll < 0.045 && canFish
      ? [...scan(8, 3), ...scan(3, 8)].filter((c) => c.banks.length >= 7)
      : [];
  const kind =
    roll < 0.045 && derby.length > 0
      ? 'derby'
      : fishing.length > 0 && roll < 0.11
        ? 'fishing'
        : 'hunting';
  const pool =
    kind === 'derby'
      ? derby
      : kind === 'fishing'
        ? fishing
        : candidates.filter((c) => c.banks.length === 0);
  const chosen = pool[Math.floor(rng() * pool.length)];
  if (!chosen) return undefined;

  const work = kind === 'derby' ? chosen.banks.slice(0, 6) : [chosen.banks[0] ?? chosen.cells[5]!];
  const unused = chosen.cells.filter(
    (p) => !chosen.banks.some((b) => vectorKey(b) === vectorKey(p)),
  );
  if (kind !== 'derby' && unused.length < 4) return undefined;
  const home = unused[unused.length - 1] ?? work[0]!;
  if (kind !== 'derby') {
    const tent = unused.find((p) => vectorKey(p) !== vectorKey(home));
    const fire = unused.find((p) => p !== tent && vectorKey(p) !== vectorKey(home));
    if (tent) setTile(layout, tent.x, tent.y, 'T');
    if (fire) setTile(layout, fire.x, fire.y, 'L');
  }
  const residents = work.map<WildernessResident>((position, index) => {
    const species = rng() < 0.5 ? 'human' : 'goblin';
    const name = pickNpcName(species === 'goblin' ? 'goblin' : 'resident', rng);
    return {
      id: `wilderness:${roomId}:${index}`,
      name: `${name} the ${kind === 'hunting' ? 'Hunter' : 'Angler'}`,
      species,
      home: kind === 'derby' ? position : home,
      work: position,
    };
  });
  return { kind, residents, protectedCells: chosen.cells };
}
