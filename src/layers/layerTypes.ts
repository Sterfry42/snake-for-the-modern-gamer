import type { Vector2Like } from '../core/math.js';
import type {
  SubworldBoundaryMode,
  SubworldInstanceIdentity,
  SubworldEntryContext,
} from '../world/subworldAddress.js';

export type LayerKind = 'townInterior' | 'ruinInterior';

export type LayerTemplateId =
  | 'thievesGuild'
  | 'tavern'
  | 'generalStore'
  | 'weaponShop'
  | 'gardenCenter'
  | 'barberShop'
  | 'butcherShop'
  | 'potionMaker'
  | 'mapper'
  | 'dlcStore'
  | 'disco'
  | 'abandonedArcade'
  | 'gym'
  | 'wizardShop'
  | 'inn'
  | 'townHall'
  | 'realty'
  | 'homestead'
  | 'bank'
  | 'jail'
  | 'residentialHome'
  | 'wizardTowerServants'
  | 'wizardTowerSanctum';

export type TownDoorKind =
  | 'shopDoorClosed'
  | 'shopDoorOpen'
  | 'homeDoorClosed'
  | 'homeDoorOpen'
  | 'tavernDoor'
  | 'civicDoor'
  | 'guildGrateClosed'
  | 'guildGrateOpen'
  | 'gateBarrierClosed'
  | 'gateBarrierOpen';

export type LayerInstanceState = 'available' | 'active' | 'completed' | 'locked';

export type LayerBoundaryMode = SubworldBoundaryMode;

export interface LayerEntrance {
  id: string;
  layerId: string;
  parentRoomId: string;
  x: number;
  y: number;
  kind: LayerKind;
  templateId: LayerTemplateId;
  label?: string;
  displayName?: string;
  doorLabel?: string;
  townBuildingId?: string;
  ownerResidentId?: string;
  ownerResidentRole?: string;
  doorKind?: TownDoorKind;
  publicAccess?: boolean;
  crimeOnEntry?: boolean;
  locked?: boolean;
  discovered?: boolean;
  returnPosition: Vector2Like;
  tile?: string;
}

export interface LayerZone {
  id: string;
  templateId: LayerTemplateId;
  localCoord: Vector2Like;
  completed?: boolean;
}

export interface LayerInstance extends SubworldInstanceIdentity<
  LayerTemplateId,
  LayerInstanceState,
  string
> {
  kind: LayerKind;
  doorSide?: import('./interiorFrame.js').DoorSide;
  entranceId: string;
  spawn: Vector2Like;
  exit: Vector2Like;
  zones: LayerZone[];
  boundaryMode: LayerBoundaryMode;
  townId?: string;
  displayName?: string;
  doorLabel?: string;
  townBuildingId?: string;
  ownerResidentId?: string;
  ownerResidentRole?: string;
  doorKind?: TownDoorKind;
  publicAccess?: boolean;
  crimeOnEntry?: boolean;
  tags?: string[];
}

export interface LayerRuntimeState extends SubworldEntryContext<LayerTemplateId> {
  layerId: string;
  roomStack: string[];
}

export const LAYER_ENTRANCE_TILE = 'Y';
export const LAYER_EXIT_TILE = 'v';
