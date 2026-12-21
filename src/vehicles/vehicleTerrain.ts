import type { GridConfig } from '../config/gameConfig.js';
import { vectorKey } from '../core/math.js';
import { biomeCountsAs } from '../world/biomes.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import { roomRoads, townRoadCells } from '../world/townRoads.js';
import type { RoomSnapshot } from '../world/types.js';
import { vehicleHeight, vehicleWidth, type VehicleKind } from './car.js';

export interface VehicleTraction {
  speed: number;
  grip: number;
}

const roadFootprints = new WeakMap<RoomSnapshot, ReadonlySet<string>>();

export function getVehicleTraction(
  room: RoomSnapshot,
  grid: GridConfig,
  car: { x: number; y: number; kind?: VehicleKind },
  atmosphere: Pick<ResolvedAtmosphereView, 'localVisual' | 'effects'>,
): VehicleTraction {
  let roads = roadFootprints.get(room);
  if (!roads) {
    roads = new Set(roomRoads(room).flatMap((road) => [...townRoadCells(road, grid)]));
    roadFootprints.set(room, roads);
  }
  const center = {
    x: Math.floor(car.x + vehicleWidth(car.kind) / 2),
    y: Math.floor(car.y + vehicleHeight(car.kind) / 2),
  };
  const paved = roads.has(vectorKey(center));
  const ice = room.biomeId === 'frozen-sea';
  const snow = ['snow', 'sleet', 'whiteout'].includes(atmosphere.localVisual);
  const sand = biomeCountsAs(room.biomeId, 'desert');
  const wet = atmosphere.effects.includes('wet');
  return {
    speed: (paved ? 1 : ice ? 0.68 : sand ? 0.67 : 0.81) * (snow ? 0.84 : 1),
    grip: (paved ? 1 : ice ? 0.42 : sand ? 0.61 : 0.82) * (snow ? 0.62 : wet ? 0.82 : 1),
  };
}
