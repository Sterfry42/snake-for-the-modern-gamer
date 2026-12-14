import { stableStringHashPositive } from '../core/math.js';
import { parseCoordinateRoomId } from './roomAddress.js';
import type { RoomSnapshot } from './types.js';

export interface ArcaneShrine {
  id: string;
  x: number;
  y: number;
  rewardItemId: string;
  claimed?: boolean;
  lastMeditationDay?: number;
}

const REWARDS = [
  'spell-tome-firebolt',
  'spell-tome-arcane-pulse',
  'spell-tome-magic-missile',
  'mana-crystal',
] as const;

/** Independent of treasure generation; a walkable 3x3 courtyard with a central altar. */
export function placeArcaneShrine(room: RoomSnapshot, seed: string): ArcaneShrine | undefined {
  const address = parseCoordinateRoomId(room.id);
  if (
    !address ||
    address.z !== 0 ||
    room.cave ||
    room.layer ||
    room.town ||
    room.townPerimeter ||
    room.ruinedTown ||
    room.ruins?.length ||
    room.village ||
    room.goblinCamp ||
    room.wildernessCamp ||
    room.questGiver ||
    room.shrine ||
    room.townRoad ||
    room.townRoads?.length ||
    room.chasm ||
    room.bulletTrainStation ||
    room.rollercoasterStation ||
    room.molemanDigSite ||
    room.garage ||
    room.mosaicCoast ||
    room.roadsideMonument ||
    room.lavenderFarm ||
    room.cheeseShop ||
    room.snakeMcDonalds ||
    room.snakeCanes ||
    room.ramenStand ||
    room.koiPond ||
    room.motelPool ||
    room.tenguCamp ||
    room.allNiteDiner ||
    room.fireworkStand ||
    room.jackalopeLodge ||
    room.gridironYard ||
    room.billboardOracle ||
    room.roadCrew
  )
    return undefined;
  if (address.x === 0 && address.y === 0) return undefined;
  const key = seed + ':' + room.id + ':arcane-shrine';
  if (stableStringHashPositive(key) % 100 >= 3) return undefined;
  const occupied = [
    room.apple,
    ...(room.apples ?? []),
    ...room.portals,
    ...(room.caveEntrances ?? []),
    ...(room.layerEntrances ?? []),
  ];
  const candidates: { x: number; y: number }[] = [];
  for (let y = 2; y < room.layout.length - 2; y++) {
    for (let x = 2; x < (room.layout[y]?.length ?? 0) - 2; x++) {
      if (occupied.some((p) => p && Math.abs(p.x - x) <= 1 && Math.abs(p.y - y) <= 1)) continue;
      if (![y - 1, y, y + 1].every((row) => room.layout[row]?.slice(x - 1, x + 2) === '...'))
        continue;
      candidates.push({ x, y });
    }
  }
  if (!candidates.length) return undefined;
  const center = candidates[stableStringHashPositive(key + ':position') % candidates.length]!;
  return {
    id: room.id + ':arcane-shrine',
    ...center,
    rewardItemId: REWARDS[stableStringHashPositive(key + ':reward') % REWARDS.length]!,
  };
}
