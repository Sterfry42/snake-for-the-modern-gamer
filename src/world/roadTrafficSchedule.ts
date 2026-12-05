import {
  CAR_HEIGHT_TILES,
  CAR_MAX_HEARTS,
  CAR_WIDTH_TILES,
  type ParkedCar,
} from '../vehicles/car.js';
import { hashString, positiveMod } from './generation/worldHash.js';
import { roadPathLength, sampleRoad, type TownRoadSegment } from './townRoads.js';

export const TOWN_ROAD_TRAFFIC_SPEED = 3.5;
export const POLICE_PURSUIT_SPEED = TOWN_ROAD_TRAFFIC_SPEED * 1.5;

/**
 * Scheduled poses of the shared road fleet. WorldService filters retired IDs;
 * taking or damaging a car transfers it to the ordinary vehicle lifecycle.
 */
export function getTownRoadTraffic(
  road: TownRoadSegment,
  timeMs: number,
  delayForCar: (carId: string) => number = () => 0,
): ParkedCar[] {
  const length = roadPathLength(road.points);
  const gateClearance = 4;
  const span = road.totalLength - gateClearance * 2;
  if (span <= 0 || length <= 0 || !Number.isFinite(timeMs)) return [];
  const cycle = span * 2;
  const phaseBucket = hashString(road.id) % 10000;
  const phaseFraction = phaseBucket / 10000;
  const phase = phaseFraction * cycle;
  const traffic: ParkedCar[] = [];
  // A municipal patrol shares the existing route clock, but keeps its own identity.
  // Short or legacy routes without actual gates cannot safely fit a third vehicle.
  const fleetSize = road.gateRoomIds && span >= 24 ? 3 : 2;
  for (let index = 0; index < fleetSize; index += 1) {
    const police = index === 2;
    const id = police ? `${road.id}:police:0` : `${road.id}:traffic:${index}`;
    const travel = ((timeMs - delayForCar(id)) / 1000) * TOWN_ROAD_TRAFFIC_SPEED;
    const progress = positiveMod(travel + phase + (police ? span / 2 : index * span), cycle);
    const forward = progress < span;
    const globalDistance = gateClearance + (forward ? progress : cycle - progress);
    const localDistance = globalDistance - road.offset;
    if (localDistance < 0 || localDistance >= length) continue;
    const point = sampleRoad(road.points, localDistance);
    if (!point) continue;
    const dx = forward ? point.dx : -point.dx;
    const dy = forward ? point.dy : -point.dy;
    const lane = 1.5;
    const driver = { kind: 'actor', id: `actor:road-driver:${id}` } as const;
    traffic.push({
      id,
      x: point.x - dy * lane - CAR_WIDTH_TILES / 2,
      y: point.y + dx * lane - CAR_HEIGHT_TILES / 2,
      angle: Math.atan2(dx, -dy),
      health: CAR_MAX_HEARTS,
      ...(police ? { kind: 'police' as const } : {}),
      owner: police ? { kind: 'town', id: road.townIds[hashString(id) % 2] } : driver,
      driver,
      occupants: [driver],
      fleet: { routeId: road.id, slotId: id },
      activity: police ? 'patrol' : 'driving',
      roadTraffic: true,
      driverActorId: driver.id,
      roadTrafficSpeed: TOWN_ROAD_TRAFFIC_SPEED,
      roadDestinationTownId: road.townIds[forward ? 1 : 0],
    });
  }
  return traffic;
}
