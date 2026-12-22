import type { GridConfig } from '../../config/gameConfig.js';
import type { WorldGenerationIdentity } from './worldGenerationIdentity.js';
import { TransitStationResolver, type TransitStationResolverConfig } from '../transitShared.js';

const SUBWAY_CONFIG: TransitStationResolverConfig = {
  idPrefix: 'subway-region:',
  regionSize: 8,
  candidateAttempts: 6,
  destinationRadius: 8,
  destinationZRadius: 0,
  minSeparation: 4,
};

/**
 * Resolver that pre-computes subway station placements and destinations.
 * Only rooms on a regional road get stations and only road rooms are
 * destinations, so the subway runs between the roadway network.
 */
export class SubwayStructureResolver extends TransitStationResolver {
  constructor(identity: WorldGenerationIdentity, grid: GridConfig) {
    super(identity, grid, SUBWAY_CONFIG);
  }

  /** Register a road room so it can be considered for stations and destinations. */
  registerRoadRoom(roomId: string): boolean {
    return this.registerStationableRoom(roomId);
  }

  hasRoadRoom(roomId: string): boolean {
    return this.hasStationableRoom(roomId);
  }
}
