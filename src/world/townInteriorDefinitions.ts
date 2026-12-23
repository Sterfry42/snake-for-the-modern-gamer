import type { LayerTemplateId } from '../layers/layerTypes.js';
import type { TownBuildingKind, TownDistrictKind } from './town.js';
import type { TownBusinessPolicyId } from './townBusinessPolicy.js';

export interface TownInteriorDefinition {
  buildingKind: TownBuildingKind;
  templateId: LayerTemplateId;
  district: TownDistrictKind;
  publicAccess: boolean;
  crimeTarget?: boolean;
  servicePolicyId?: TownBusinessPolicyId;
}

export const TOWN_INTERIORS = {
  inn: { buildingKind: 'inn', templateId: 'inn', district: 'tavernInterior', publicAccess: true },
  tavern: {
    buildingKind: 'tavern',
    templateId: 'tavern',
    district: 'townCenter',
    publicAccess: true,
    servicePolicyId: 'tavern-service',
  },
  townHall: {
    buildingKind: 'townHall',
    templateId: 'townHall',
    district: 'townCenter',
    publicAccess: true,
    servicePolicyId: 'civic-office',
  },
  generalStore: {
    buildingKind: 'generalStore',
    templateId: 'generalStore',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  weaponShop: {
    buildingKind: 'weaponShop',
    templateId: 'weaponShop',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  gardenCenter: {
    buildingKind: 'gardenCenter',
    templateId: 'gardenCenter',
    district: 'residentialStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  barberShop: {
    buildingKind: 'barberShop',
    templateId: 'barberShop',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  butcherShop: {
    buildingKind: 'butcherShop',
    templateId: 'butcherShop',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  potionMaker: {
    buildingKind: 'potionMaker',
    templateId: 'potionMaker',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  mapper: {
    buildingKind: 'mapper',
    templateId: 'mapper',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  dlcStore: {
    buildingKind: 'dlcStore',
    templateId: 'dlcStore',
    district: 'marketStreet',
    publicAccess: true,
    servicePolicyId: 'always-open-service',
  },
  disco: {
    buildingKind: 'disco',
    templateId: 'disco',
    district: 'marketStreet',
    publicAccess: true,
  },
  abandonedArcade: {
    buildingKind: 'abandonedArcade',
    templateId: 'abandonedArcade',
    district: 'marketStreet',
    publicAccess: false,
    crimeTarget: true,
  },
  gym: {
    buildingKind: 'gym',
    templateId: 'gym',
    district: 'marketStreet',
    publicAccess: true,
    servicePolicyId: 'ordinary-shop',
  },
  wizardShop: {
    buildingKind: 'wizardShop',
    templateId: 'wizardShop',
    district: 'marketStreet',
    publicAccess: true,
    crimeTarget: true,
    servicePolicyId: 'ordinary-shop',
  },
  realty: {
    buildingKind: 'realty',
    templateId: 'realty',
    district: 'marketStreet',
    publicAccess: true,
  },
  homestead: {
    buildingKind: 'homestead',
    templateId: 'homestead',
    district: 'residentialStreet',
    publicAccess: false,
  },
  bank: { buildingKind: 'bank', templateId: 'bank', district: 'marketStreet', publicAccess: true },
  jail: {
    buildingKind: 'jail',
    templateId: 'jail',
    district: 'townCenter',
    publicAccess: true,
  },
  residentialHome: {
    buildingKind: 'residentialHome',
    templateId: 'residentialHome',
    district: 'residentialStreet',
    publicAccess: false,
    crimeTarget: true,
  },
  thievesGuild: {
    buildingKind: 'guildAccess',
    templateId: 'thievesGuild',
    district: 'backAlley',
    publicAccess: false,
  },
} as const satisfies Record<string, TownInteriorDefinition>;

export function townInteriorDefinitionForTemplate(
  templateId?: string,
): TownInteriorDefinition | undefined {
  return Object.values(TOWN_INTERIORS).find((definition) => definition.templateId === templateId);
}
