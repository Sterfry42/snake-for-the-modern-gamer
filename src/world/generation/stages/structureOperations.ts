import type { GridConfig, WorldConfig } from '../../../config/gameConfig.js';
import { vectorKey, type Vector2Like } from '../../../core/math.js';
import { findActorGridPath } from '../../../actors/actorNavigation.js';
import { randomInt, randomIntInRange, type RandomGenerator } from '../../../core/rng.js';
import { tryPlaceQuestHouse } from '../../questHouse.js';
import type { RoomSnapshot } from '../../types.js';
import { isSolidTile } from '../../tiles.js';
import { tryPlaceVillage } from '../../village.js';
import { tryPlaceGoblinCamp } from '../../goblinCamp.js';
import { tryPlaceSnakeMcDonalds } from '../../snakeMcDonalds.js';
import { tryPlaceSnakeCanes } from '../../snakeCanes.js';
import { tryPlaceMichelinRestaurant } from '../../michelinRestaurant.js';
import {
  createTownDistrictRoom,
  createPhysicalHumanTown,
  cloneTown,
  type TownStructure,
  renderTownGateSide,
  stampTownBoundaryApproach,
  stampTownBoundaryCorner,
  TOWN_GATE_WIDTH,
  type TownDistrictKind,
  type TownResidentPresence,
  isBlockingTownTile,
} from '../../town.js';
import { tryPlaceShrine } from '../../shrine.js';
import { tryPlaceRamenStand } from '../../ramenStand.js';
import { tryPlaceKoiPond } from '../../koiPond.js';
import { tryPlaceTenguCamp } from '../../tenguCamp.js';
import { tryPlacePikePlace } from '../../pikePlace.js';
import { tryPlaceSpaceNeedle } from '../../spaceNeedle.js';
import { tryPlaceRoadsideMonument } from '../../roadsideMonument.js';
import { tryPlaceAllNiteDiner } from '../../allNiteDiner.js';
import { tryPlaceFireworkStand } from '../../fireworkStand.js';
import { tryPlaceJackalopeLodge } from '../../jackalopeLodge.js';
import { tryPlaceMolemanDigSite } from '../../molemanDigSite.js';
import { tryPlaceLavenderFarm } from '../../lavenderFarm.js';
import { tryPlaceCheeseShop } from '../../cheeseShop.js';
import { tryPlaceGarage } from '../../garage.js';
import {
  carveEdgeOpening,
  cellsForEdgeRunup,
  mergeProtectedCells,
  type EdgeSide,
} from '../edgeAccess.js';
import {
  getHumanTownDistricts,
  getHumanTownEntranceRoomId,
  getHumanTownExitRoomIds,
  getHumanTownFootprint,
  isModularTownLayout,
  type MultiRoomStructureResolver,
} from '../townStructureResolver.js';
import { formatRoomId } from '../multiRoomStructures.js';
import type { RoomGenerationContext } from '../types.js';
import { hashChance, hashRoomCoordinates, hashString, positiveMod } from '../worldHash.js';

type SettlementKind =
  | 'village'
  | 'goblin-camp'
  | 'quest-house'
  | 'snake-mcDonalds'
  | 'snake-canies'
  | 'michelin-three-star'
  | 'shrine'
  | 'ramen-stand'
  | 'tengu-camp'
  | 'pike-place'
  | 'space-needle'
  | 'roadside-monument'
  | 'all-nite-diner'
  | 'firework-stand'
  | 'jackalope-lodge'
  | 'moleman-dig-site'
  | 'lavender-farm'
  | 'cheese-shop'
  | 'garage';

const modularTownPlans = new Map<string, TownStructure>();
const MAX_MODULAR_TOWN_PLANS = 128;

const SNAKE_MC_DONALDS_CHANCE = 0.01;
const SNAKE_CANIES_CHANCE = 0.008;
// Coordinate-hash gate (not the shared rng): a three-star house must not
// shift the draw sequence the other settlements and seed audits rely on.
const MICHELIN_THREE_STAR_CHANCE_PERCENT = 0.6;
const VILLAGE_CHANCE = 0.09;
const GOBLIN_CAMP_CHANCE = 0.06;
const QUEST_HOUSE_CHANCE = 0.12;
const SHRINE_JADE_PEAK_CHANCE = 0.12;
const RAMEN_STAND_JADE_PEAK_CHANCE = 0.08;
const TENGU_CAMP_JADE_PEAK_CHANCE = 0.1;
const PIKE_PLACE_EMERALD_CHANCE = 0.12;
const SPACE_NEEDLE_EMERALD_CHANCE = 0.08;
const ROADSIDE_MONUMENT_CHANCE = 0.1;
const ALL_NITE_DINER_CHANCE = 0.08;
const FIREWORK_STAND_CHANCE = 0.08;
const JACKALOPE_LODGE_CHANCE = 0.1;
const MOLEMAN_DIG_SITE_CHANCE = 0.09;
const GARAGE_CHANCE = MOLEMAN_DIG_SITE_CHANCE;
const LAVENDER_FARM_CHANCE = 0.06;
const CHEESE_SHOP_CHANCE = 0.05;
const MOTEL_POOL_CHANCE = 0.1;
const SETTLEMENT_ANCHOR_SPACING = 5;
const GUARANTEED_SETTLEMENT_KINDS = [
  'village',
  'goblin-camp',
  'quest-house',
  'shrine',
  'ramen-stand',
  'tengu-camp',
  'pike-place',
  'space-needle',
  'roadside-monument',
  'all-nite-diner',
  'firework-stand',
  'jackalope-lodge',
  'moleman-dig-site',
  'garage',
  'lavender-farm',
  'cheese-shop',
] as const;
const OPEN_CLEARING_SETTLEMENT_KINDS = ['village', 'goblin-camp', 'quest-house', 'shrine'] as const;

export class StructureOperations {
  constructor(
    private readonly config: WorldConfig,
    private readonly rng: RandomGenerator,
    private readonly structureResolver: MultiRoomStructureResolver,
  ) {}

  place(context: RoomGenerationContext): void {
    if (context.townMembership?.role === 'inside' && context.townMembership.district) {
      this.renderTownDistrict(context);
      return;
    }

    if (context.townAdjacency) {
      this.renderTownPerimeter(context);
    }

    // Preserve the gate rendering above, but keep the first road corridors free of buildings.
    if (context.townRoad) return;

    const canPlaceOptionalStructures =
      !context.isOcean && !context.isDenseForest && !this.isOriginRoom(context.roomId);
    const canPlaceOptionalLake =
      !context.isOcean && !context.isDenseForest && !this.isStartingArea(context.roomId);
    const entranceRunups = mergeProtectedCells(
      this.createEntranceRunupCells(context.grid, 5),
      context.terrainFormation?.protectedCells,
    );
    // Dense forest has its own rare settlement path; do not enable the ordinary structures.
    if (
      context.isDenseForest &&
      !context.townAdjacency &&
      !context.village &&
      !context.questGiver &&
      !this.isOriginRoom(context.roomId) &&
      this.rng() < 0.07
    ) {
      const clearing = tryPlaceVillage(
        context.layout,
        context.grid,
        this.rng,
        context.palette.biomeId,
        {
          forbiddenCells: mergeProtectedCells(
            entranceRunups,
            context.protectedCells,
            context.spawnGuard?.protected,
          ),
          margin: 5,
          forestClearing: true,
        },
      );
      if (clearing) {
        context.village = clearing.village;
        context.questGiver = clearing.questGiver;
      }
    }
    const libertyStructureFriendly =
      context.isLibertyBadlands &&
      (context.archetype?.id === 'monument-plaza' ||
        context.archetype?.id === 'firework-field' ||
        context.archetype?.id === 'interstate-cut');
    const shouldGuaranteeStructure =
      canPlaceOptionalStructures &&
      (context.archetype?.id === 'open-clearing' ||
        libertyStructureFriendly ||
        this.isSettlementAnchor(context.roomId));

    if (
      canPlaceOptionalStructures &&
      !context.townAdjacency &&
      !context.village &&
      !context.goblinCamp &&
      !context.town &&
      !context.questGiver &&
      !context.snakeMcDonalds &&
      !context.snakeCanes &&
      !context.michelinRestaurant &&
      !context.shrine &&
      !context.ramenStand &&
      !context.tenguCamp &&
      !context.pikePlace &&
      !context.spaceNeedle &&
      !context.molemanDigSite &&
      !context.lavenderFarm &&
      !context.cheeseShop &&
      !context.garage &&
      !this.hasLibertyStructure(context)
    ) {
      this.placeSettlement(context, entranceRunups, shouldGuaranteeStructure);
    }

    if (context.village) {
      const area = context.village.safeArea;
      const villageCells = new Set<string>();
      for (let y = area.top; y < area.top + area.height; y++) {
        for (let x = area.left; x < area.left + area.width; x++) {
          villageCells.add(vectorKey({ x, y }));
        }
      }
      context.protectedCells = mergeProtectedCells(context.protectedCells, villageCells);
    }

    if (
      canPlaceOptionalLake &&
      !context.village &&
      !context.goblinCamp &&
      !context.town &&
      !context.questGiver &&
      !context.snakeMcDonalds &&
      !context.snakeCanes &&
      !context.michelinRestaurant &&
      !context.shrine &&
      !context.ramenStand &&
      !context.tenguCamp &&
      !context.pikePlace &&
      !context.spaceNeedle &&
      !context.molemanDigSite &&
      !context.lavenderFarm &&
      !context.cheeseShop &&
      !context.garage &&
      !this.hasLibertyStructure(context) &&
      (shouldGuaranteeStructure || this.rng() < 0.1)
    ) {
      this.placeLake(context.layout, context.grid, entranceRunups, Boolean(context.geography));
    }

    if (
      canPlaceOptionalLake &&
      !context.townAdjacency &&
      !context.koiPond &&
      !context.village &&
      !context.goblinCamp &&
      !context.town &&
      !context.questGiver &&
      !context.snakeMcDonalds &&
      !context.snakeCanes &&
      !context.michelinRestaurant &&
      !context.shrine &&
      !context.ramenStand &&
      !context.tenguCamp &&
      !context.pikePlace &&
      !context.spaceNeedle &&
      !context.molemanDigSite &&
      !context.lavenderFarm &&
      !context.cheeseShop &&
      !context.garage &&
      !this.hasLibertyStructure(context)
    ) {
      const koiChance = context.isJadePeak
        ? 0.12
        : context.isLibertyBadlands
          ? MOTEL_POOL_CHANCE
          : 0.03;
      if (this.rng() < koiChance) {
        const koiPond = tryPlaceKoiPond(context.layout, context.grid, this.rng, {
          forbiddenCells: entranceRunups,
          margin: 4,
        });
        if (koiPond) {
          context.koiPond = koiPond;
        }
      }
    }

    if (
      !context.village &&
      !context.goblinCamp &&
      !context.town &&
      !context.questGiver &&
      !context.snakeMcDonalds &&
      !context.snakeCanes &&
      !context.michelinRestaurant &&
      !context.shrine &&
      !context.ramenStand &&
      !context.koiPond &&
      !context.tenguCamp &&
      !context.pikePlace &&
      !context.spaceNeedle &&
      !context.molemanDigSite &&
      !context.lavenderFarm &&
      !context.cheeseShop &&
      !context.garage &&
      !this.hasLibertyStructure(context)
    ) {
      context.temperatureReliefs = this.placeTemperatureReliefs(
        context.layout,
        context.grid,
        context.palette.biomeId,
      );
    }
  }

  private placeSettlement(
    context: RoomGenerationContext,
    forbiddenCells: ReadonlySet<string>,
    guaranteed: boolean,
  ): void {
    const openClearingGuarantee = guaranteed && context.archetype?.id === 'open-clearing';
    const allowSpecial = !openClearingGuarantee;
    const preferred = this.pickSettlementKind(guaranteed, context, allowSpecial);
    if (!preferred) {
      return;
    }

    const attempts = guaranteed
      ? [
          preferred,
          ...(openClearingGuarantee
            ? OPEN_CLEARING_SETTLEMENT_KINDS
            : GUARANTEED_SETTLEMENT_KINDS
          ).filter((kind) => kind !== preferred),
        ]
      : [preferred];

    for (const kind of attempts) {
      if (this.tryPlaceSettlementKind(context, forbiddenCells, kind)) {
        return;
      }
    }
  }

  private pickSettlementKind(
    guaranteed: boolean,
    context: RoomGenerationContext,
    allowSpecial = true,
  ): SettlementKind | null {
    const isJadePeak = context.palette.biomeId === 'jade-peak-province';
    const isLibertyBadlands = context.palette.biomeId === 'liberty-badlands';
    const isProvenceValley = context.palette.biomeId === 'provence-valley';
    const isEmeraldSound = context.palette.biomeId === 'emerald-sound';

    // Hash-gated, drawn before any rng so non-Michelin rooms are untouched.
    if (allowSpecial && this.isMichelinThreeStarRoom(context)) {
      return 'michelin-three-star';
    }

    if (allowSpecial && this.rng() < SNAKE_MC_DONALDS_CHANCE) {
      return 'snake-mcDonalds';
    }
    if (allowSpecial && this.rng() < SNAKE_MC_DONALDS_CHANCE + SNAKE_CANIES_CHANCE) {
      return 'snake-canies';
    }

    const roll = this.rng();
    // Modest site bias; preserve themed structures and the ordinary
    // settlement table for the remaining rolls. Placement still checks
    // real free rectangles and never overwrites the reserved terrain.
    if (allowSpecial && context.geographySite && !context.townAdjacency) {
      if (context.geographySite === 'valley' && roll < 0.22) return 'village';
      if (context.geographySite === 'rock-edge' && roll < 0.16) return 'moleman-dig-site';
      if (context.geographySite === 'rocky' && roll < 0.12)
        return isJadePeak ? 'tengu-camp' : 'goblin-camp';
      if (
        isProvenceValley &&
        context.geographySite === 'open' &&
        (context.geography?.moisture ?? 0) > 50 &&
        roll < 0.18
      )
        return 'lavender-farm';
    }
    if (guaranteed) {
      if (isJadePeak) {
        if (roll < 0.35) {
          return 'village';
        }
        if (roll < 0.55) {
          return 'shrine';
        }
        if (roll < 0.75) {
          return 'tengu-camp';
        }
        return 'quest-house';
      }
      if (isLibertyBadlands) {
        if (roll < 0.25) {
          return 'all-nite-diner';
        }
        if (roll < 0.45) {
          return 'roadside-monument';
        }
        if (roll < 0.65) {
          return 'jackalope-lodge';
        }
        if (roll < 0.8) {
          return 'firework-stand';
        }
        return 'quest-house';
      }
      if (isProvenceValley) {
        if (roll < 0.35) {
          return 'village';
        }
        if (roll < 0.55) {
          return 'shrine';
        }
        if (roll < 0.72) {
          return 'lavender-farm';
        }
        if (roll < 0.87) {
          return 'cheese-shop';
        }
        return 'quest-house';
      }
      if (isEmeraldSound) {
        if (roll < 0.3) {
          return 'village';
        }
        if (roll < 0.6) {
          return 'pike-place';
        }
        if (roll < 0.8) {
          return 'space-needle';
        }
        return 'quest-house';
      }
      if (roll < 0.45) {
        return 'village';
      }
      if (roll < 0.75) {
        return 'goblin-camp';
      }
      if (roll < 0.88) {
        return 'moleman-dig-site';
      }
      if (roll < 0.94) {
        return 'garage';
      }
      return 'quest-house';
    }

    if (isJadePeak) {
      const shrineChance = SHRINE_JADE_PEAK_CHANCE;
      const ramenChance = RAMEN_STAND_JADE_PEAK_CHANCE;
      const tenguChance = TENGU_CAMP_JADE_PEAK_CHANCE;
      if (roll < shrineChance) {
        return 'shrine';
      }
      if (roll < shrineChance + ramenChance) {
        return 'ramen-stand';
      }
      if (roll < shrineChance + ramenChance + tenguChance) {
        return 'tengu-camp';
      }
      if (roll < shrineChance + ramenChance + tenguChance + VILLAGE_CHANCE) {
        return 'village';
      }
      if (roll < shrineChance + ramenChance + tenguChance + VILLAGE_CHANCE + QUEST_HOUSE_CHANCE) {
        return 'quest-house';
      }
      return null;
    }

    if (isLibertyBadlands) {
      let threshold = ALL_NITE_DINER_CHANCE;
      if (roll < threshold) {
        return 'all-nite-diner';
      }
      threshold += ROADSIDE_MONUMENT_CHANCE;
      if (roll < threshold) {
        return 'roadside-monument';
      }
      threshold += JACKALOPE_LODGE_CHANCE;
      if (roll < threshold) {
        return 'jackalope-lodge';
      }
      threshold += FIREWORK_STAND_CHANCE;
      if (roll < threshold) {
        return 'firework-stand';
      }
      threshold += QUEST_HOUSE_CHANCE;
      if (roll < threshold) {
        return 'quest-house';
      }
      return null;
    }

    if (isProvenceValley) {
      let threshold = LAVENDER_FARM_CHANCE;
      if (roll < threshold) {
        return 'lavender-farm';
      }
      threshold += CHEESE_SHOP_CHANCE;
      if (roll < threshold) {
        return 'cheese-shop';
      }
      threshold += VILLAGE_CHANCE;
      if (roll < threshold) {
        return 'village';
      }
      threshold += QUEST_HOUSE_CHANCE;
      if (roll < threshold) {
        return 'quest-house';
      }
      return null;
    }

    if (isEmeraldSound) {
      let threshold = PIKE_PLACE_EMERALD_CHANCE;
      if (roll < threshold) {
        return 'pike-place';
      }
      threshold += SPACE_NEEDLE_EMERALD_CHANCE;
      if (roll < threshold) {
        return 'space-needle';
      }
      threshold += VILLAGE_CHANCE;
      if (roll < threshold) {
        return 'village';
      }
      threshold += QUEST_HOUSE_CHANCE;
      if (roll < threshold) {
        return 'quest-house';
      }
      return null;
    }

    let threshold = VILLAGE_CHANCE;
    if (roll < threshold) {
      return 'village';
    }

    threshold += GOBLIN_CAMP_CHANCE;
    if (roll < threshold) {
      return 'goblin-camp';
    }

    threshold += QUEST_HOUSE_CHANCE;
    if (roll < threshold) {
      return 'quest-house';
    }
    threshold += MOLEMAN_DIG_SITE_CHANCE;
    if (roll < threshold) {
      return 'moleman-dig-site';
    }
    threshold += GARAGE_CHANCE;
    if (roll < threshold) {
      return 'garage';
    }
    return null;
  }

  private tryPlaceSettlementKind(
    context: RoomGenerationContext,
    forbiddenCells: ReadonlySet<string>,
    kind: SettlementKind,
  ): boolean {
    switch (kind) {
      case 'village': {
        const villagePlacement = tryPlaceVillage(
          context.layout,
          context.grid,
          this.rng,
          context.palette.biomeId,
          {
            forbiddenCells: mergeProtectedCells(
              forbiddenCells,
              context.protectedCells,
              context.spawnGuard?.protected,
            ),
            margin: 5,
          },
        );
        if (!villagePlacement) {
          return false;
        }
        context.questGiver = villagePlacement.questGiver;
        context.village = villagePlacement.village;
        return true;
      }
      case 'goblin-camp': {
        const goblinCamp = tryPlaceGoblinCamp(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!goblinCamp) {
          return false;
        }
        context.goblinCamp = goblinCamp;
        return true;
      }
      case 'quest-house': {
        const questHouse = tryPlaceQuestHouse(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!questHouse) {
          return false;
        }
        context.questGiver = questHouse.questGiver;
        const { left, top, width, height } = questHouse.bounds;
        const protectedApproach = new Set<string>();
        for (let y = top; y < Math.min(context.grid.rows, top + height + 4); y += 1) {
          for (let x = left; x < left + width; x += 1) {
            if (context.layout[y]?.[x] === '.') protectedApproach.add(vectorKey({ x, y }));
          }
        }
        context.protectedCells = mergeProtectedCells(context.protectedCells, protectedApproach);
        return true;
      }
      case 'snake-mcDonalds': {
        const mcDonalds = tryPlaceSnakeMcDonalds(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 3,
        });
        if (!mcDonalds) {
          return false;
        }
        context.snakeMcDonalds = mcDonalds;
        return true;
      }
      case 'snake-canies': {
        const canes = tryPlaceSnakeCanes(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 3,
        });
        if (!canes) {
          return false;
        }
        context.snakeCanes = canes;
        return true;
      }
      case 'michelin-three-star': {
        const michelinRestaurant = tryPlaceMichelinRestaurant(
          context.layout,
          context.grid,
          this.rng,
          {
            forbiddenCells,
            margin: 3,
          },
        );
        if (!michelinRestaurant) {
          return false;
        }
        context.michelinRestaurant = michelinRestaurant;
        return true;
      }
      case 'shrine': {
        const shrine = tryPlaceShrine(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!shrine) {
          return false;
        }
        context.shrine = shrine;
        context.questGiver = shrine.maiden;
        return true;
      }
      case 'ramen-stand': {
        const ramenStand = tryPlaceRamenStand(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!ramenStand) {
          return false;
        }
        context.ramenStand = ramenStand;
        return true;
      }
      case 'tengu-camp': {
        const tenguCamp = tryPlaceTenguCamp(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!tenguCamp) {
          return false;
        }
        context.tenguCamp = tenguCamp;
        return true;
      }
      case 'pike-place': {
        const pikePlace = tryPlacePikePlace(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 4,
        });
        if (!pikePlace) {
          return false;
        }
        context.pikePlace = pikePlace;
        return true;
      }
      case 'space-needle': {
        const spaceNeedle = tryPlaceSpaceNeedle(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 4,
        });
        if (!spaceNeedle) {
          return false;
        }
        context.spaceNeedle = spaceNeedle;
        return true;
      }
      case 'roadside-monument': {
        const monument = tryPlaceRoadsideMonument(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!monument) {
          return false;
        }
        context.roadsideMonument = monument;
        context.questGiver = monument.docent;
        return true;
      }
      case 'all-nite-diner': {
        const diner = tryPlaceAllNiteDiner(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!diner) {
          return false;
        }
        context.allNiteDiner = diner;
        return true;
      }
      case 'firework-stand': {
        const stand = tryPlaceFireworkStand(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!stand) {
          return false;
        }
        context.fireworkStand = stand;
        return true;
      }
      case 'jackalope-lodge': {
        const lodge = tryPlaceJackalopeLodge(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!lodge) {
          return false;
        }
        context.jackalopeLodge = lodge;
        context.questGiver = lodge.elder;
        return true;
      }
      case 'moleman-dig-site': {
        const digSite = tryPlaceMolemanDigSite(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
          biomeId: context.palette.biomeId,
        });
        if (!digSite) {
          return false;
        }
        context.molemanDigSite = digSite;
        return true;
      }
      case 'lavender-farm': {
        const farm = tryPlaceLavenderFarm(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!farm) {
          return false;
        }
        context.lavenderFarm = farm;
        context.questGiver = farm.farmer;
        return true;
      }
      case 'cheese-shop': {
        const shop = tryPlaceCheeseShop(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!shop) {
          return false;
        }
        context.cheeseShop = shop;
        context.questGiver = shop.shopkeeper;
        return true;
      }
      case 'garage': {
        const garage = tryPlaceGarage(context.layout, context.grid, this.rng, {
          forbiddenCells,
          margin: 5,
        });
        if (!garage) {
          return false;
        }
        context.garage = garage;
        const { left, top, width, height } = garage.bounds;
        const access = new Set<string>();
        for (let y = top + height - 1; y < Math.min(context.grid.rows, top + height + 5); y++) {
          for (let x = left + width - 5; x <= left + width - 2; x++) {
            if (context.layout[y]?.[x] === '.') access.add(vectorKey({ x, y }));
          }
        }
        // Reserve a route that existed before obstacle/vegetation stamping.
        // Do not carve through water or authored barriers to make one.
        const goals: Vector2Like[] = [];
        const canStandAt = ({ x, y }: Vector2Like) => {
          const tile = context.layout[y]?.[x];
          return Boolean(
            tile && tile !== '~' && tile !== 'S' && !isSolidTile(tile) && !isBlockingTownTile(tile),
          );
        };
        for (let x = 0; x < context.grid.cols; x++) {
          goals.push({ x, y: 0 }, { x, y: context.grid.rows - 1 });
        }
        for (let y = 1; y < context.grid.rows - 1; y++) {
          goals.push({ x: 0, y }, { x: context.grid.cols - 1, y });
        }
        const path = findActorGridPath({
          start: { x: left + width - 3, y: top + height - 1 },
          goals: goals.filter(canStandAt),
          canStandAt,
          maxNodes: context.grid.cols * context.grid.rows + 1,
        });
        for (const point of path?.path ?? []) access.add(vectorKey(point));
        context.protectedCells = mergeProtectedCells(context.protectedCells, access);
        return true;
      }
    }
  }

  private hasLibertyStructure(context: RoomGenerationContext): boolean {
    return Boolean(
      context.roadsideMonument ||
      context.allNiteDiner ||
      context.fireworkStand ||
      context.jackalopeLodge ||
      context.motelPool ||
      context.molemanDigSite ||
      context.garage ||
      context.snakeCanes,
    );
  }

  private renderTownDistrict(context: RoomGenerationContext): void {
    const membership = context.townMembership;
    if (!membership?.district) {
      return;
    }
    const town = this.createTownForPlacement(context);
    const renderDistrict = (roomId: string, districtKind: TownDistrictKind) =>
      createTownDistrictRoom({
        town,
        roomId,
        districtKind,
        grid: context.grid,
        biomeId: context.palette.biomeId,
        biomeTitle: context.palette.biomeTitle,
        backgroundColor: context.palette.backgroundColor,
        wallColor: context.palette.wallColor,
        wallOutlineColor: context.palette.wallOutlineColor,
        connections: this.structureResolver.getTownConnections(roomId),
      });
    const room = renderDistrict(context.roomId, membership.district);
    this.replaceLayout(context, room.layout);
    if (this.structureResolver.usesGeography) {
      // Use both pristine district templates so either generation order gives
      // the same safe crossing. Prefer leaving building shells intact.
      const connections = this.structureResolver.getTownConnections(context.roomId);
      const opposite: Record<EdgeSide, EdgeSide> = {
        north: 'south',
        south: 'north',
        east: 'west',
        west: 'east',
      };
      const point = (side: EdgeSide, lane: number, depth: number) => ({
        x: side === 'west' ? depth : side === 'east' ? context.grid.cols - 1 - depth : lane,
        y: side === 'north' ? depth : side === 'south' ? context.grid.rows - 1 - depth : lane,
      });
      const passable = (tile: string | undefined) =>
        tile !== undefined && tile !== '~' && !isSolidTile(tile);
      const internal = new Set<EdgeSide>();
      for (const side of ['north', 'south', 'east', 'west'] as const) {
        const neighborId = connections[side];
        const district = neighborId ? town.districtByRoomId[neighborId] : undefined;
        if (!neighborId || !district) continue;
        internal.add(side);
        if (town.modularPlan) continue; // The canonical plan reserves all seam runups.
        const other = renderDistrict(neighborId, district);
        const span = side === 'north' || side === 'south' ? context.grid.cols : context.grid.rows;
        const laneTiles = (lane: number) =>
          Array.from({ length: 5 }, (_, depth) => {
            const a = point(side, lane, depth);
            const b = point(opposite[side], lane, depth);
            return [room.layout[a.y]?.[a.x], other.layout[b.y]?.[b.x]];
          }).flat();
        const safeLanes = new Set<number>();
        for (let lane = 5; lane < span - 5; lane += 1) {
          if (laneTiles(lane).every(passable)) safeLanes.add(lane);
        }
        // If the templates leave no contiguous three-wide route, select the
        // lowest-impact shared corridor; never remove a locked door or gate.
        let fallback = -1;
        let best = Infinity;
        if (![...safeLanes].some((lane) => safeLanes.has(lane + 1) && safeLanes.has(lane + 2))) {
          for (let lane = 5; lane + 2 < span - 5; lane += 1) {
            const tiles = [lane, lane + 1, lane + 2].flatMap(laneTiles);
            if (tiles.some((tile) => !passable(tile) && tile !== '#' && tile !== '~')) continue;
            const score =
              tiles.filter((tile) => !passable(tile)).length * span +
              Math.abs(lane + 1 - Math.floor(span / 2));
            if (score < best) {
              fallback = lane;
              best = score;
            }
          }
        }
        for (let lane = 0; lane < span; lane += 1) {
          if (fallback >= 0 && lane >= fallback && lane < fallback + 3) {
            safeLanes.add(lane);
            for (let depth = 0; depth < 5; depth += 1) {
              const a = point(side, lane, depth);
              const tile = context.canvas.get(a.x, a.y);
              if (tile === '#' || tile === '~') context.canvas.set(a.x, a.y, 'E');
            }
          }
          // Interior district borders are not city walls. Keep authored building
          // shells and the guaranteed shared corridor, but do not manufacture a divider.
        }
      }
      // Internal district seams are owned by the paired templates, not by
      // the generic biome reservation. Gate access is still handled below.
      context.reservedEdgeAccess = context.reservedEdgeAccess?.filter(
        (plan) => !internal.has(plan.side),
      );
    }
    context.town = room.town;
    context.layerEntrances = room.layerEntrances;
    context.questGiver = undefined;
    context.village = undefined;
    context.goblinCamp = undefined;
    context.snakeMcDonalds = undefined;
    context.snakeCanes = undefined;
    context.michelinRestaurant = undefined;
    context.shrine = undefined;
    context.ramenStand = undefined;
    context.koiPond = undefined;
    context.motelPool = undefined;
    context.tenguCamp = undefined;
    context.pikePlace = undefined;
    context.spaceNeedle = undefined;
    context.locksChannel = undefined;
    context.coffeeCorner = undefined;
    context.roadsideMonument = undefined;
    context.allNiteDiner = undefined;
    context.fireworkStand = undefined;
    context.jackalopeLodge = undefined;
    context.billboardOracle = undefined;
    context.roadCrew = undefined;
    context.molemanDigSite = undefined;
    context.lavenderFarm = undefined;
    context.cheeseShop = undefined;
    context.garage = room.garage;
  }

  private renderTownPerimeter(context: RoomGenerationContext): void {
    const adjacency = context.townAdjacency;
    if (!adjacency) {
      return;
    }
    const sides = adjacency.adjacentSidesFacingTown?.length
      ? adjacency.adjacentSidesFacingTown
      : adjacency.adjacentSideFacingTown
        ? [adjacency.adjacentSideFacingTown]
        : [];
    const corners = adjacency.adjacentCornersFacingTown ?? [];
    if (sides.length === 0 && corners.length === 0) {
      return;
    }
    context.townPerimeter = {
      townId: adjacency.placement.id,
      sideFacingTown: adjacency.adjacentSideFacingTown,
      sidesFacingTown: [...sides],
      cornersFacingTown: [...corners],
    };
    const openingSide =
      adjacency.isEntranceApproach || adjacency.isExitApproach
        ? adjacency.adjacentSideFacingTown
        : undefined;
    const town =
      adjacency.isEntranceApproach || adjacency.isExitApproach
        ? this.createTownForPlacement(context)
        : undefined;
    const gate = town?.gates.find((entry) => entry.approachRoomId === context.roomId);
    let rows = context.layout.map((row) => row.join(''));
    for (const side of sides) {
      rows = stampTownBoundaryApproach(rows, side, side === openingSide && !gate);
    }
    for (const corner of corners) {
      rows = stampTownBoundaryCorner(rows, corner);
    }
    if (gate && openingSide) {
      const layout = rows.map((row) => row.split(''));
      const plan = this.edgeAccessPlanForSide(
        openingSide,
        adjacency.isEntranceApproach ? 'townGate' : 'townExit',
        context.grid,
      );
      carveEdgeOpening(layout, context.grid, plan);
      const result = renderTownGateSide({
        layout,
        gate,
        side: openingSide,
        perspective: 'outside',
        state: gate.state,
        includeGuard: gate.kind === 'entrance' && Boolean(gate.outsideGuardResidentId),
      });
      const presences: TownResidentPresence[] = [];
      if (gate.outsideGuardResidentId && result.guardPosition) {
        presences.push({
          residentId: gate.outsideGuardResidentId,
          roomId: context.roomId,
          x: result.guardPosition.x,
          y: result.guardPosition.y,
          source: 'gate',
          role: 'guard',
        });
      }
      if (town) {
        town.residentPresences = presences;
      }
      context.town = town;
      rows = layout.map((row) => row.join(''));
    }
    this.replaceLayout(context, rows);
    if (context.exteriorWallTowers) this.placeExteriorWallTowers(context, sides, corners);
    if (openingSide) {
      const plan = this.edgeAccessPlanForSide(
        openingSide,
        adjacency.isEntranceApproach ? 'townGate' : 'townExit',
        context.grid,
      );
      context.reservedEdgeAccess = [...(context.reservedEdgeAccess ?? []), plan];
      context.protectedCells = mergeProtectedCells(
        context.protectedCells,
        cellsForEdgeRunup(context.grid, plan),
      );
    }
  }

  /** Two-tile walls remain the default. Terminal towers project two
   * additional tiles outward, set back from the perpendicular room seam. */
  private placeExteriorWallTowers(
    context: RoomGenerationContext,
    sides: readonly EdgeSide[],
    corners: readonly ('northWest' | 'northEast' | 'southWest' | 'southEast')[],
  ): void {
    const { cols, rows } = context.grid;
    const setback = 5;
    const size = 4;
    const endCorners = {
      north: ['northWest', 'northEast'],
      south: ['southWest', 'southEast'],
      west: ['northWest', 'southWest'],
      east: ['northEast', 'southEast'],
    } as const;
    for (const side of sides) {
      const horizontal = side === 'north' || side === 'south';
      const span = horizontal ? cols : rows;
      for (const [end, corner] of endCorners[side].entries()) {
        if (corners.includes(corner)) continue;
        const start = end === 0 ? setback : span - setback - size;
        if (start < setback || start + size > span - setback) continue;
        const cells: Array<{ x: number; y: number }> = [];
        for (let along = start; along < start + size; along += 1) {
          for (let depth = 0; depth < size; depth += 1) {
            const x = horizontal ? along : side === 'west' ? depth : cols - 1 - depth;
            const y = horizontal ? (side === 'north' ? depth : rows - 1 - depth) : along;
            cells.push({ x, y });
          }
        }
        const safe = cells.every(({ x, y }) => {
          const depth =
            side === 'north'
              ? y
              : side === 'south'
                ? rows - 1 - y
                : side === 'west'
                  ? x
                  : cols - 1 - x;
          const tile = context.canvas.get(x, y);
          return depth < 2
            ? tile === '#'
            : (tile === '.' || tile === '#') && !context.protectedCells?.has(vectorKey({ x, y }));
        });
        if (!safe) continue;
        for (const cell of cells) context.canvas.set(cell.x, cell.y, '#');
      }
    }
  }

  private createTownForPlacement(context: RoomGenerationContext) {
    const placement = context.townMembership?.placement ?? context.townAdjacency?.placement;
    if (!placement) {
      throw new Error('Cannot create town without a structure placement.');
    }
    const modular = isModularTownLayout(placement.layoutId);
    const key = JSON.stringify([
      placement.id,
      placement.layoutId,
      placement.townBiomeId ?? context.palette.biomeId,
      context.grid.cols,
      context.grid.rows,
    ]);
    if (modular) {
      const cached = modularTownPlans.get(key);
      if (cached) return cloneTown(cached);
    }
    const districtRoomIds: Record<string, TownDistrictKind> = {};
    for (const [offset, district] of Object.entries(getHumanTownDistricts(placement))) {
      const [dx = 0, dy = 0] = offset.split(',').map(Number);
      districtRoomIds[
        formatRoomId({
          x: placement.anchor.x + dx,
          y: placement.anchor.y + dy,
          z: placement.anchor.z,
        })
      ] = district;
    }
    const town = createPhysicalHumanTown({
      biomeId: placement.townBiomeId ?? context.palette.biomeId,
      seed: placement.seed,
      townId: placement.id,
      districtRoomIds,
      entranceRoomId: getHumanTownEntranceRoomId(placement),
      exitRoomIds: getHumanTownExitRoomIds(placement),
      entranceGateSide: getHumanTownFootprint(placement).entranceSide,
      exitGateSides: [getHumanTownFootprint(placement).exitSide],
      reserveMarketNorthRunup: this.structureResolver.usesGeography,
      modularGrid: modular ? context.grid : undefined,
    });
    if (!modular) return town;
    if (modularTownPlans.size >= MAX_MODULAR_TOWN_PLANS) {
      const first = modularTownPlans.keys().next().value;
      if (first !== undefined) modularTownPlans.delete(first);
    }
    modularTownPlans.set(key, town);
    return cloneTown(town);
  }

  private edgeAccessPlanForSide(side: EdgeSide, reason: 'townGate' | 'townExit', grid: GridConfig) {
    const horizontal = side === 'north' || side === 'south';
    return {
      side,
      open: true,
      openingCenter: horizontal ? Math.floor(grid.cols / 2) : Math.floor(grid.rows / 2),
      openingWidth: TOWN_GATE_WIDTH,
      runupDepth: 5,
      reason,
    };
  }

  private replaceLayout(context: RoomGenerationContext, rows: readonly string[]): void {
    for (let y = 0; y < context.grid.rows; y += 1) {
      const row = rows[y] ?? '.'.repeat(context.grid.cols);
      context.layout[y] = row.split('');
    }
  }

  private placeLake(
    layout: string[][],
    grid: GridConfig,
    forbiddenCells: ReadonlySet<string>,
    modern = false,
  ): void {
    const radiusX = modern
      ? Math.min(Math.floor((grid.cols - 14) / 2), randomIntInRange(this.rng, 5, 10))
      : randomIntInRange(this.rng, 3, 7);
    const radiusY = modern
      ? Math.min(Math.floor((grid.rows - 14) / 2), randomIntInRange(this.rng, 3, 7))
      : randomIntInRange(this.rng, 2, 5);
    if (radiusX < 2 || radiusY < 2) return;
    const runupMargin = 5;
    const centerX = randomIntInRange(
      this.rng,
      radiusX + runupMargin,
      Math.max(radiusX + runupMargin + 1, grid.cols - radiusX - runupMargin),
    );
    const centerY = randomIntInRange(
      this.rng,
      radiusY + runupMargin,
      Math.max(radiusY + runupMargin + 1, grid.rows - radiusY - runupMargin),
    );

    const phase = modern ? this.rng() * Math.PI * 2 : 0;
    const proposed = new Set<string>();
    for (let y = centerY - radiusY; y <= centerY + radiusY; y += 1) {
      for (let x = centerX - radiusX; x <= centerX + radiusX; x += 1) {
        if (layout[y]?.[x] !== '.') {
          continue;
        }
        if (forbiddenCells.has(vectorKey({ x, y }))) {
          continue;
        }
        const nx = (x - centerX) / Math.max(1, radiusX);
        const ny = (y - centerY) / Math.max(1, radiusY);
        const angle = Math.atan2(ny, nx);
        const edgeNoise = modern
          ? 0.15 * Math.sin(angle * 3 + phase) + 0.08 * Math.cos(angle * 5 - phase)
          : this.rng() * 0.22;
        if (nx * nx + ny * ny <= 1 + edgeNoise) {
          if (modern) proposed.add(vectorKey({ x, y }));
          else layout[y][x] = '~';
        }
      }
    }
    if (!modern || proposed.size < 12) return;
    const flood = (start: string, available: (key: string) => boolean, visited: Set<string>) => {
      const queue = [start];
      visited.add(start);
      for (let i = 0; i < queue.length; i += 1) {
        const [x = 0, y = 0] = queue[i]!.split(',').map(Number);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const key = vectorKey({ x: x + dx, y: y + dy });
          if (visited.has(key) || !available(key)) continue;
          visited.add(key);
          queue.push(key);
        }
      }
      return queue;
    };
    if (
      flood(proposed.values().next().value!, (key) => proposed.has(key), new Set()).length !==
      proposed.size
    )
      return;
    const passable = (key: string) => {
      const [x = 0, y = 0] = key.split(',').map(Number);
      const tile = layout[y]?.[x];
      return tile !== undefined && tile !== '~' && !isSolidTile(tile);
    };
    // A lake may not split an existing traversable component.
    const before = new Set<string>(),
      after = new Set<string>();
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) {
        const key = vectorKey({ x, y });
        if (before.has(key) || !passable(key)) continue;
        const component = flood(key, passable, before);
        const survivors = component.filter((cell) => !proposed.has(cell));
        if (!survivors.length) return;
        if (
          flood(survivors[0]!, (cell) => passable(cell) && !proposed.has(cell), after).length !==
          survivors.length
        )
          return;
      }
    }
    for (const key of proposed) {
      const [x = 0, y = 0] = key.split(',').map(Number);
      layout[y]![x] = '~';
    }
  }

  private placeTemperatureReliefs(
    layout: string[][],
    grid: GridConfig,
    biomeId: RoomSnapshot['biomeId'],
  ): RoomSnapshot['temperatureReliefs'] | undefined {
    const kind =
      biomeId === 'sable-depths'
        ? 'warm'
        : biomeId === 'ember-waste' || biomeId === 'liberty-badlands'
          ? 'cool'
          : biomeId === 'jade-peak-province'
            ? 'onsen'
            : null;
    if (!kind) {
      return undefined;
    }

    const count = 2;
    const reliefs: NonNullable<RoomSnapshot['temperatureReliefs']> = [];
    for (let attempt = 0; attempt < 60 && reliefs.length < count; attempt++) {
      const x = randomInt(this.rng, grid.cols);
      const y = randomInt(this.rng, grid.rows);
      if (layout[y]?.[x] !== '.') {
        continue;
      }
      if (reliefs.some((relief) => Math.abs(relief.x - x) + Math.abs(relief.y - y) < 5)) {
        continue;
      }
      reliefs.push({ x, y, kind });
    }
    return reliefs.length > 0 ? reliefs : undefined;
  }

  private createEntranceRunupCells(grid: GridConfig, length: number): ReadonlySet<string> {
    const cells = new Set<string>();
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < length && x < grid.cols; x += 1) {
        cells.add(vectorKey({ x, y }));
        cells.add(vectorKey({ x: grid.cols - 1 - x, y }));
      }
    }
    for (let x = 0; x < grid.cols; x += 1) {
      for (let y = 0; y < length && y < grid.rows; y += 1) {
        cells.add(vectorKey({ x, y }));
        cells.add(vectorKey({ x, y: grid.rows - 1 - y }));
      }
    }
    return cells;
  }

  private isStartingArea(roomId: string): boolean {
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    const [originX = 0, originY = 0, originZ = 0] = this.config.originRoomId.split(',').map(Number);
    return roomZ === originZ && Math.abs(roomX - originX) <= 1 && Math.abs(roomY - originY) <= 1;
  }

  private isMichelinThreeStarRoom(context: RoomGenerationContext): boolean {
    return hashChance(
      hashString(`${context.roomId}:michelin-three-star:v1`),
      MICHELIN_THREE_STAR_CHANCE_PERCENT,
    );
  }

  private isOriginRoom(roomId: string): boolean {
    return roomId === this.config.originRoomId;
  }

  private isSettlementAnchor(roomId: string): boolean {
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    const chunkX = Math.floor(roomX / SETTLEMENT_ANCHOR_SPACING);
    const chunkY = Math.floor(roomY / SETTLEMENT_ANCHOR_SPACING);
    const hash = hashRoomCoordinates(chunkX, chunkY, roomZ, 0x5e771e);
    const targetX = positiveMod(hash, SETTLEMENT_ANCHOR_SPACING);
    const targetY = positiveMod(
      Math.floor(hash / SETTLEMENT_ANCHOR_SPACING),
      SETTLEMENT_ANCHOR_SPACING,
    );
    return (
      positiveMod(roomX, SETTLEMENT_ANCHOR_SPACING) === targetX &&
      positiveMod(roomY, SETTLEMENT_ANCHOR_SPACING) === targetY
    );
  }
}
