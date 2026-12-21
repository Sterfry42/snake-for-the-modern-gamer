import { vehicleHeight, vehicleMaxHearts, vehicleWidth, type ParkedCar } from '../vehicles/car.js';
import { hashString, positiveMod } from './generation/worldHash.js';
import { roadPathLength, sampleRoad, type TownRoadSegment } from './townRoads.js';

export const TOWN_ROAD_TRAFFIC_SPEED = 3.5;
/** Cyclists keep to the road but pedal slower than motor traffic. */
export const BICYCLE_ROAD_TRAFFIC_SPEED = 2.4;
export const POLICE_PURSUIT_SPEED = TOWN_ROAD_TRAFFIC_SPEED * 2.2;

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
    // Most roads get one cyclist in the second civilian slot; the hash keeps
    // which roads have one stable across saves and replicas.
    const bicycle = !police && index === 1 && hashString(`${road.id}:bicycle`) % 3 !== 0;
    const kind = police ? ('police' as const) : bicycle ? ('bicycle' as const) : undefined;
    // The schedule is only a low-cost pose projection: every slot shares the
    // route clock so slower cyclists never bunch into the cars ahead. Once a
    // cyclist materializes near a player, driveRoadCar slows it to
    // BICYCLE_ROAD_TRAFFIC_SPEED through the normal steering path.
    const speed = TOWN_ROAD_TRAFFIC_SPEED;
    const id = police ? `${road.id}:police:0` : `${road.id}:traffic:${index}`;
    const travel = ((timeMs - delayForCar(id)) / 1000) * speed;
    const progress = positiveMod(travel + phase + (police ? span / 2 : index * span), cycle);
    const forward = progress < span;
    const globalDistance = gateClearance + (forward ? progress : cycle - progress);
    const localDistance = globalDistance - road.offset;
    if (localDistance < 0 || localDistance >= length) continue;
    const point = sampleRoad(road.points, localDistance);
    if (!point) continue;
    const dx = forward ? point.dx : -point.dx;
    const dy = forward ? point.dy : -point.dy;
    // Cyclists ride closer to the centreline; opposing traffic still flips sides.
    const lane = bicycle ? 0.8 : 1.5;
    const driver = { kind: 'actor', id: `actor:road-driver:${id}` } as const;
    traffic.push({
      id,
      x: point.x - dy * lane - vehicleWidth(kind) / 2,
      y: point.y + dx * lane - vehicleHeight(kind) / 2,
      angle: Math.atan2(dx, -dy),
      health: vehicleMaxHearts(kind),
      ...(kind ? { kind } : {}),
      owner: police ? { kind: 'town', id: road.townIds[hashString(id) % 2] } : driver,
      driver,
      occupants: [driver],
      fleet: { routeId: road.id, slotId: id },
      activity: police ? 'patrol' : 'driving',
      roadTraffic: true,
      driverActorId: driver.id,
      roadTrafficSpeed: bicycle ? BICYCLE_ROAD_TRAFFIC_SPEED : speed,
      roadDestinationTownId: road.townIds[forward ? 1 : 0],
    });
  }
  return traffic;
}
