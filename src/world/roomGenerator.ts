import { placeSign } from './wayfinding.js';
import { placeBank } from '../bank/branch.js';
import type { GridConfig, WorldConfig } from '../config/gameConfig.js';
import { createRng, type RandomGenerator } from '../core/rng.js';
import { biomeCountsAs } from './biomes.js';
import type { RoomSnapshot } from './types.js';
import { buildChasmTerrain } from './chasms.js';
import { tryPlaceWildernessCamp } from './wildernessCamp.js';
import { SeededBiomeMap } from './generation/biomeMap.js';
import { RoomGenerationPipeline } from './generation/roomGenerationPipeline.js';
import type { RoomGenerationContext, RoomGenerationOperations } from './generation/types.js';
import { TerrainCanvas } from './generation/terrainCanvas.js';
import { placePortals } from './generation/stages/portalOperations.js';
import { placeRandomObstacles } from './generation/stages/randomObstacleOperations.js';
import { SafetyOperations } from './generation/stages/safetyOperations.js';
import { StructureOperations } from './generation/stages/structureOperations.js';
import { OceanOperations } from './generation/stages/oceanOperations.js';
import { MosaicCoastOperations } from './generation/stages/mosaicCoastOperations.js';
import { CrossRoomFeatureOperations } from './generation/stages/crossRoomFeatureOperations.js';
import { ForestOperations } from './generation/stages/forestOperations.js';
import { RoomArchetypeOperations } from './generation/stages/roomArchetypeOperations.js';
import { placeVegetation } from './generation/stages/vegetationOperations.js';
import { MultiRoomStructureResolver } from './generation/townStructureResolver.js';
import {
  createWorldGenerationIdentity,
  type WorldGenerationIdentity,
} from './generation/worldGenerationIdentity.js';
import { TransitionContractResolver } from './generation/transitionContracts.js';
import { cellsForEdgeRunup, mergeProtectedCells } from './generation/edgeAccess.js';
import { RegionalRoadResolver } from './generation/regionalRoadResolver.js';
import { townRoadCells } from './townRoads.js';
import {
  TerrainFormationResolver,
  createLandscapeResolver,
  formationTransition,
} from './generation/terrainFormations.js';
import { vectorKey } from '../core/math.js';
import {
  attachWizardTowerEntrance,
  isRuinedTownPlacement,
  projectRuinedTown,
  tryPlaceWorldRuin,
} from './ruins.js';
import { GeographyField } from './generation/geographyField.js';
import { parseCoordinateRoomId, formatRoomId } from './roomAddress.js';
import type { TerrainRoomDiagnostics } from './generation/terrainDiagnostics.js';

export class RoomGenerator implements RoomGenerationOperations {
  private readonly pipeline: RoomGenerationPipeline;
  private readonly biomeMap: SeededBiomeMap;
  readonly grid: GridConfig;
  private readonly config: WorldConfig;
  private readonly rng: RandomGenerator;
  private readonly worldGenerationIdentity: WorldGenerationIdentity;
  private readonly structureResolver: MultiRoomStructureResolver;
  private readonly crossRoomFeatureOperations: CrossRoomFeatureOperations;
  private readonly forestOperations: ForestOperations;
  private readonly oceanOperations: OceanOperations;
  private readonly mosaicCoastOperations: MosaicCoastOperations;
  private readonly safetyOperations: SafetyOperations;
  private readonly transitionResolver: TransitionContractResolver;
  private readonly roadResolver: RegionalRoadResolver;
  private readonly terrainFormationResolver: TerrainFormationResolver;
  private readonly geographyField: GeographyField;

  constructor(
    grid: GridConfig,
    config: WorldConfig,
    rng: RandomGenerator,
    identity?: WorldGenerationIdentity,
  ) {
    this.grid = grid;
    this.config = config;
    this.rng = rng;
    this.worldGenerationIdentity = identity ?? createWorldGenerationIdentity();
    this.biomeMap = new SeededBiomeMap(this.worldGenerationIdentity);
    this.geographyField = new GeographyField(this.worldGenerationIdentity, this.biomeMap);
    this.transitionResolver = new TransitionContractResolver(
      this.worldGenerationIdentity,
      this.biomeMap,
      this.grid,
    );
    const geography = this.geographyFirst
      ? createLandscapeResolver(
          this.grid,
          this.biomeMap,
          this.worldGenerationIdentity,
          config.originRoomId,
        )
      : null;
    this.structureResolver = new MultiRoomStructureResolver(
      this.worldGenerationIdentity,
      this.biomeMap,
      this.grid,
      geography,
      geography
        ? JSON.stringify([
            this.worldGenerationIdentity,
            this.grid.cols,
            this.grid.rows,
            config.originRoomId,
          ])
        : undefined,
    );
    this.roadResolver = new RegionalRoadResolver(
      this.grid,
      this.biomeMap,
      this.structureResolver,
      this.transitionResolver,
      JSON.stringify([
        this.worldGenerationIdentity,
        this.grid.cols,
        this.grid.rows,
        config.originRoomId,
        Boolean(geography),
      ]),
      geography ? (id) => geography.resolve(id) : undefined,
    );
    this.terrainFormationResolver =
      geography ??
      new TerrainFormationResolver(
        this.grid,
        this.biomeMap,
        this.worldGenerationIdentity,
        (id) =>
          id !== config.originRoomId &&
          !this.structureResolver.getTownMembership(id) &&
          !this.structureResolver.getTownAdjacency(id) &&
          !this.roadResolver.resolve(id),
        (id) =>
          this.transitionResolver
            .resolveForRoom(id)
            .map((contract) => this.transitionResolver.toEdgeAccessPlan(contract)),
        JSON.stringify([
          this.worldGenerationIdentity,
          this.grid.cols,
          this.grid.rows,
          config.originRoomId,
        ]),
      );
    this.crossRoomFeatureOperations = new CrossRoomFeatureOperations(
      this.biomeMap,
      this.worldGenerationIdentity,
      geography ? (id) => geography.hasFormation(id) : undefined,
    );
    this.forestOperations = new ForestOperations(this.biomeMap);
    this.oceanOperations = new OceanOperations(
      this.biomeMap,
      this.rng,
      (this.worldGenerationIdentity.terrainVersion ?? 0) >= 2,
      this.worldGenerationIdentity.worldSalt,
    );
    this.mosaicCoastOperations = new MosaicCoastOperations(this.worldGenerationIdentity);
    this.safetyOperations = new SafetyOperations(this.config);
    this.pipeline = new RoomGenerationPipeline(this);
  }

  generate(roomId: string): RoomSnapshot {
    return this.pipeline.generate(roomId, this.grid);
  }

  hasTownDistrict(roomId: string): boolean {
    if (roomId === '0,-1,0' || !parseCoordinateRoomId(roomId)) return false;
    const membership = this.structureResolver.getTownMembership(roomId);
    return Boolean(
      membership?.district &&
      !isRuinedTownPlacement(
        membership.placement,
        this.worldGenerationIdentity.terrainVersion ?? 0,
      ),
    );
  }

  /** Debug-only observation of the same pipeline, without changing RNG or
   * adding instrumentation to ordinary hosted room snapshots. */
  generateWithDiagnostics(roomId: string): {
    room: RoomSnapshot;
    diagnostics: TerrainRoomDiagnostics;
  } {
    const diagnostics: TerrainRoomDiagnostics = {
      roomId,
      plannedSolid: [],
      protectedOpen: [],
      classicObstacleCells: [],
      stageMs: {},
    };
    let prior: string[] = [];
    let started = performance.now();
    const room = this.pipeline.generate(roomId, this.grid, (stage, context) => {
      const now = performance.now();
      diagnostics.stageMs[stage] = now - started;
      if (stage === 'multi-room-structures') {
        const formation = context.terrainFormation;
        diagnostics.plannedSolid = [...(formation?.solidCells ?? [])];
        diagnostics.plannedWater = [...(formation?.waterCells ?? [])];
        diagnostics.plannedBridge = [...(formation?.bridgeCells ?? [])];
        diagnostics.plannedIsland = [...(formation?.islandCells ?? [])];
        diagnostics.protectedOpen = [...(formation?.protectedCells ?? [])].filter(
          (key) => !formation?.solidCells.has(key) && !formation?.waterCells?.has(key),
        );
        diagnostics.geography = context.geography;
        diagnostics.geographySite = context.geographySite;
        diagnostics.regionalStageMs = context.regionalStageMs;
      } else if (stage === 'safety-validation') {
        diagnostics.edgeAccess = context.reservedEdgeAccess;
      } else if (stage === 'room-structures') {
        prior = context.canvas.toRows();
      } else if (stage === 'random-obstacles') {
        for (let y = 0; y < context.grid.rows; y += 1) {
          for (let x = 0; x < context.grid.cols; x += 1) {
            if (prior[y]?.[x] === '.' && context.layout[y]?.[x] === '#') {
              diagnostics.classicObstacleCells.push(vectorKey({ x, y }));
            }
          }
        }
      }
      started = performance.now();
    });
    diagnostics.formationPlanning = this.terrainFormationResolver.diagnosticsFor(roomId);
    return { room, diagnostics };
  }

  /** Resolve a terrain palette without generating a room or consuming gameplay RNG. */
  getBackgroundColor(roomId: string): number {
    return this.biomeMap.createPalette(roomId).backgroundColor;
  }

  createGenerationContext(roomId: string, grid: GridConfig = this.grid): RoomGenerationContext {
    const canvas = new TerrainCanvas(grid);
    const portals: RoomSnapshot['portals'] = [];
    const palette = this.biomeMap.createPalette(roomId);
    const isOcean = biomeCountsAs(palette.biomeId, 'ocean');
    const isDenseForest = palette.biomeId === 'elderwood-maze';
    const isMosaicCoast = palette.biomeId === 'mosaic-coast';
    const isJadePeak = palette.biomeId === 'jade-peak-province';
    const isLibertyBadlands = palette.biomeId === 'liberty-badlands';
    const isProvenceValley = palette.biomeId === 'provence-valley';
    const isEmeraldSound = palette.biomeId === 'emerald-sound';
    const spawnGuard = this.safetyOperations.createSpawnGuard(roomId);

    return {
      roomId,
      grid,
      canvas,
      layout: canvas.layout,
      portals,
      palette,
      isOcean,
      isDenseForest,
      isMosaicCoast,
      isJadePeak,
      isLibertyBadlands,
      isProvenceValley,
      isEmeraldSound,
      spawnGuard,
      exteriorWallTowers: (this.worldGenerationIdentity.terrainVersion ?? 0) >= 1,
      vegetation: [],
    };
  }

  finalizeGenerationContext(context: RoomGenerationContext): RoomSnapshot {
    const townRoom = Boolean(context.town);
    const layout = context.canvas.toRows();
    const formation = context.terrainFormation;
    const chasm =
      context.town?.modularPlan?.landmark?.kind === 'chasm' &&
      context.town.physicalRoomIds.includes(context.roomId) &&
      layout.some((row) => row.includes('~'))
        ? { mask: layout.map((row) => [...row].map((tile) => (tile === '~' ? '1' : '0')).join('')) }
        : this.geographyFirst &&
            !townRoom &&
            parseCoordinateRoomId(context.roomId)?.z === 0 &&
            formation?.waterCells
          ? buildChasmTerrain(formation.metadata.id, formation.waterCells, layout)
          : undefined;
    const vegetation = context.vegetation.filter(
      (entry) => !entry.ambientTree || context.layout[entry.y]?.[entry.x] === '#',
    );
    const room: RoomSnapshot = {
      id: context.roomId,
      layout,
      ...(chasm ? { chasm } : {}),
      archetypeId: townRoom ? undefined : context.archetype?.id,
      terrainFormation: context.terrainFormation
        ? {
            ...context.terrainFormation.metadata,
            bounds: { ...context.terrainFormation.metadata.bounds },
            ...(context.terrainFormation.metadata.geography
              ? { geography: { ...context.terrainFormation.metadata.geography } }
              : {}),
          }
        : undefined,
      portals: context.portals,
      wildernessCamp: context.wildernessCamp,
      questGiver: context.questGiver,
      village: context.village,
      goblinCamp: context.goblinCamp,
      town: context.town,
      ruins: context.ruins,
      ruinDecorations: context.ruinDecorations,
      layerEntrances: context.layerEntrances,
      townPerimeter: context.townPerimeter,
      snakeMcDonalds: townRoom ? undefined : context.snakeMcDonalds,
      snakeCanes: townRoom ? undefined : context.snakeCanes,
      michelinRestaurant: townRoom ? undefined : context.michelinRestaurant,
      shrine: townRoom ? undefined : context.shrine,
      ramenStand: townRoom ? undefined : context.ramenStand,
      koiPond: townRoom ? undefined : context.koiPond,
      motelPool: townRoom ? undefined : context.motelPool,
      tenguCamp: townRoom ? undefined : context.tenguCamp,
      pikePlace: townRoom ? undefined : context.pikePlace,
      spaceNeedle: townRoom ? undefined : context.spaceNeedle,
      locksChannel: townRoom ? undefined : context.locksChannel,
      coffeeCorner: townRoom ? undefined : context.coffeeCorner,
      roadsideMonument: townRoom ? undefined : context.roadsideMonument,
      allNiteDiner: townRoom ? undefined : context.allNiteDiner,
      fireworkStand: townRoom ? undefined : context.fireworkStand,
      jackalopeLodge: townRoom ? undefined : context.jackalopeLodge,
      gridironYard: townRoom ? undefined : context.gridironYard,
      billboardOracle: townRoom ? undefined : context.billboardOracle,
      roadCrew: townRoom ? undefined : context.roadCrew,
      molemanDigSite: townRoom ? undefined : context.molemanDigSite,
      lavenderFarm: townRoom ? undefined : context.lavenderFarm,
      cheeseShop: townRoom ? undefined : context.cheeseShop,
      bank: context.bank,
      garage: townRoom && !context.town?.modularPlan ? undefined : context.garage,
      bulletTrainStation: context.bulletTrainStation,
      rollercoasterStation: context.rollercoasterStation,
      subway: context.subway,
      temperatureReliefs: townRoom ? undefined : context.temperatureReliefs,
      mosaicCoast: townRoom ? undefined : context.mosaicCoast,
      biomeId: context.palette.biomeId,
      biomeTitle: context.palette.biomeTitle,
      backgroundColor: context.palette.backgroundColor,
      wallColor: context.palette.wallColor,
      wallOutlineColor: context.palette.wallOutlineColor,
      vegetation: vegetation.length > 0 ? vegetation : undefined,
      townRoad: context.townRoad,
      townRoads: context.townRoads,
    };
    const membership = context.townMembership ?? context.townAdjacency;
    if (
      membership &&
      isRuinedTownPlacement(membership.placement, this.worldGenerationIdentity.terrainVersion ?? 0)
    ) {
      const sides = ['north', 'south', 'east', 'west'] as const;
      const connections = this.structureResolver.getTownConnections(room.id);
      const externalSides =
        membership.role === 'inside'
          ? sides.filter((side) => {
              const neighbor = connections[side];
              return !neighbor || !room.town?.districtByRoomId[neighbor];
            })
          : (membership.adjacentSidesFacingTown ?? []);
      const opposite = { north: 'south', south: 'north', east: 'west', west: 'east' } as const;
      const gateSides =
        membership.role === 'inside'
          ? (room.town?.gates
              .filter((gate) => gate.townRoomId === room.id)
              .map((gate) => gate.side) ?? [])
          : (room.town?.gates
              .filter((gate) => gate.approachRoomId === room.id)
              .map((gate) => opposite[gate.side]) ?? []);
      return projectRuinedTown(room, membership, context.grid, externalSides, gateSides);
    }
    attachWizardTowerEntrance(room);
    const sign = placeSign(room, this.worldGenerationIdentity, this.structureResolver);
    if (sign) room.signpost = sign;
    return room;
  }

  private get geographyFirst(): boolean {
    return (this.worldGenerationIdentity.terrainVersion ?? 0) >= 2 && this.terrainFormationsEnabled;
  }

  private get terrainFormationsEnabled(): boolean {
    return (
      (this.worldGenerationIdentity.terrainVersion ?? 0) >= 1 &&
      this.config.terrainFormationsEnabled !== false
    );
  }

  getVehicleTransitions(roomId: string) {
    const contracts = this.transitionResolver.resolveForRoom(roomId);
    const formation = this.terrainFormationsEnabled
      ? this.terrainFormationResolver.resolve(roomId)
      : undefined;
    if (!formation) return contracts;
    return contracts.map((contract) => formationTransition(contract, formation));
  }

  resolveBiomeMap(context: RoomGenerationContext): void {
    context.transitionContracts = this.transitionResolver.resolveForRoom(context.roomId);
    const reservedAccess = context.transitionContracts.map((contract) =>
      this.transitionResolver.toEdgeAccessPlan(contract),
    );
    context.reservedEdgeAccess = [...(context.reservedEdgeAccess ?? []), ...reservedAccess];
    context.protectedCells = mergeProtectedCells(
      context.protectedCells,
      ...reservedAccess.map((plan) => cellsForEdgeRunup(context.grid, plan)),
    );
  }

  resolveMultiRoomStructures(context: RoomGenerationContext): void {
    let started = context.regionalStageMs ? performance.now() : 0;
    const mark = (key: string) => {
      if (!context.regionalStageMs) return;
      const now = performance.now();
      context.regionalStageMs[key] = now - started;
      started = now;
    };
    context.townMembership = this.structureResolver.getTownMembership(context.roomId);
    context.townAdjacency = context.townMembership
      ? null
      : this.structureResolver.getTownAdjacency(context.roomId);
    mark('town-membership');
    const roads = this.roadResolver.resolveAll(context.roomId);
    mark('regional-roads');
    context.townRoads = roads.length ? roads : undefined;
    context.townRoad = roads[0];
    if (
      this.terrainFormationsEnabled &&
      !context.townMembership &&
      !context.townAdjacency &&
      (this.geographyFirst || !context.townRoad) &&
      !context.spawnGuard
    ) {
      const formation = this.terrainFormationResolver.resolve(context.roomId);
      if (formation) {
        context.terrainFormation = formation;
        // The formation owns its internal seams, rather than letting the old
        // biome-only default openings punch holes through coherent rock masses.
        context.reservedEdgeAccess = [
          ...(context.reservedEdgeAccess ?? []).filter(
            (plan) => !formation.internalSides.has(plan.side),
          ),
          ...formation.internalAccess,
        ];
        context.protectedCells = mergeProtectedCells(
          formation.protectedCells,
          ...(context.reservedEdgeAccess ?? []).map((plan) =>
            cellsForEdgeRunup(context.grid, plan),
          ),
        );
      }
    }
    mark('formation-projection');
    if (
      this.geographyFirst &&
      !context.townMembership &&
      !context.townAdjacency &&
      !context.isOcean &&
      !context.isDenseForest &&
      !context.isMosaicCoast
    ) {
      const coord = parseCoordinateRoomId(context.roomId);
      if (coord && (coord.z !== 0 || Math.max(Math.abs(coord.x), Math.abs(coord.y)) > 2)) {
        context.geography = this.geographyField.sample(coord.x, coord.y, coord.z);
        const ratio =
          (context.terrainFormation?.solidCells.size ?? 0) /
          (context.grid.cols * context.grid.rows);
        const nearbyRock = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const id = formatRoomId({ x: coord.x + dx, y: coord.y + dy, z: coord.z });
          return (this.terrainFormationResolver.resolve(id)?.solidCells.size ?? 0) > 25;
        });
        const kind = context.terrainFormation?.metadata.kind;
        context.geographySite =
          ratio > 0.24
            ? 'rocky'
            : (kind === 'valley' || kind === 'meadow' || kind === 'basin-network') && ratio < 0.22
              ? 'valley'
              : nearbyRock || ratio > 0.06
                ? 'rock-edge'
                : 'open';
      }
    }
    mark('geography-site');
    if (context.townRoad) {
      context.protectedCells = mergeProtectedCells(
        context.protectedCells,
        ...roads.map((road) => townRoadCells(road, context.grid)),
      );
    }
  }

  applyBiomeBaseTerrain(context: RoomGenerationContext): void {
    if (
      context.isMosaicCoast &&
      !context.town &&
      !context.townPerimeter &&
      !context.townMembership &&
      !context.townAdjacency
    ) {
      this.mosaicCoastOperations.fillMosaicCoastRoom(context);
    } else if (context.isOcean) {
      this.oceanOperations.fillRoom(context.layout, context.grid, context.roomId);
    } else if (context.isDenseForest) {
      this.forestOperations.fillDenseForestRoom(
        context.layout,
        context.grid,
        context.roomId,
        context.spawnGuard?.protected,
      );
    }
  }

  applyRoomArchetype(context: RoomGenerationContext): void {
    if (context.townRoad || context.terrainFormation) {
      context.archetype = { id: 'classic' };
      return;
    }
    if (context.isMosaicCoast) {
      return;
    }
    new RoomArchetypeOperations(
      this.config,
      createRng(
        `${this.worldGenerationIdentity.seed}:archetypes:${this.worldGenerationIdentity.worldSalt}:${context.roomId}`,
      ),
    ).apply(context);
  }

  placeCrossRoomFeatures(context: RoomGenerationContext): void {
    if (context.isMosaicCoast) {
      this.mosaicCoastOperations.placeDistrictContinuity(context);
      return;
    }
    this.crossRoomFeatureOperations.place(context);
    const formation = context.terrainFormation;
    if (formation) {
      for (const key of formation.solidCells) {
        const [x = 0, y = 0] = key.split(',').map(Number);
        context.canvas.set(x, y, '#');
      }
      for (const key of formation.waterCells ?? []) {
        const [x = 0, y = 0] = key.split(',').map(Number);
        context.canvas.set(x, y, '~');
      }
      for (const key of formation.bridgeCells ?? []) {
        const [x = 0, y = 0] = key.split(',').map(Number);
        context.canvas.set(x, y, 'O');
      }
      for (const key of formation.islandCells ?? []) {
        const [x = 0, y = 0] = key.split(',').map(Number);
        context.canvas.set(x, y, '.');
      }
      // The outer boundary is still governed by existing edge contracts.
      // Interior seam lanes use the shared mask, including lanes near corners
      // where the regional projection meets an ordinary neighboring room.
      for (let y = 0; y < context.grid.rows; y += 1) {
        for (let x = 0; x < context.grid.cols; x += 1) {
          const key = vectorKey({ x, y });
          if (
            !formation.protectedCells.has(key) ||
            formation.solidCells.has(key) ||
            formation.waterCells?.has(key)
          )
            continue;
          const tile = context.canvas.get(x, y);
          if (tile === '#' || tile === '~') context.canvas.set(x, y, '.');
        }
      }
    }
    if (!context.isOcean && !context.isDenseForest) {
      this.forestOperations.placeDenseForestThresholds(
        context.layout,
        context.grid,
        context.roomId,
        context.townRoad || context.terrainFormation
          ? mergeProtectedCells(context.spawnGuard?.protected, context.protectedCells)
          : context.spawnGuard?.protected,
      );
    }
  }

  placeRoomStructures(context: RoomGenerationContext): void {
    if (
      context.isMosaicCoast &&
      !context.town &&
      !context.townPerimeter &&
      !context.townMembership &&
      !context.townAdjacency
    ) {
      return;
    }
    new StructureOperations(
      this.config,
      createRng(
        `${this.worldGenerationIdentity.seed}:structures:${this.worldGenerationIdentity.structureSalt}:${context.roomId}`,
      ),
      this.structureResolver,
    ).place(context);
    if (
      parseCoordinateRoomId(context.roomId)?.z !== 0 ||
      context.roomId === this.config.originRoomId ||
      context.townMembership ||
      context.townAdjacency ||
      context.townRoad ||
      context.isOcean ||
      context.isDenseForest ||
      context.village ||
      context.goblinCamp ||
      context.questGiver ||
      context.garage ||
      context.snakeMcDonalds ||
      context.snakeCanes ||
      context.michelinRestaurant ||
      context.shrine ||
      context.ramenStand ||
      context.koiPond ||
      context.tenguCamp ||
      context.roadsideMonument ||
      context.allNiteDiner ||
      context.fireworkStand ||
      context.jackalopeLodge ||
      context.gridironYard ||
      context.billboardOracle ||
      context.roadCrew ||
      context.molemanDigSite ||
      context.lavenderFarm ||
      context.cheeseShop
    ) {
      return;
    }
    if (
      (this.worldGenerationIdentity.terrainVersion ?? 0) >= 4 &&
      tryPlaceWorldRuin(
        context,
        this.worldGenerationIdentity.seed,
        undefined,
        this.worldGenerationIdentity.terrainVersion,
      )
    )
      return;
    const forbidden = mergeProtectedCells(context.protectedCells, context.spawnGuard?.protected);
    if ((this.worldGenerationIdentity.terrainVersion ?? 0) >= 5) {
      placeBank(context, this.worldGenerationIdentity.seed, forbidden);
      if (context.bank) return;
    }
    const camp = tryPlaceWildernessCamp(
      context.layout,
      context.roomId,
      context.palette.biomeId,
      createRng(`${this.worldGenerationIdentity.seed}:wilderness:${context.roomId}`),
      forbidden,
    );
    if (camp) {
      context.wildernessCamp = camp;
      context.protectedCells = mergeProtectedCells(
        context.protectedCells,
        new Set(camp.protectedCells.map(vectorKey)),
      );
    }
  }

  placeRandomObstacles(context: RoomGenerationContext): void {
    placeRandomObstacles(
      context,
      this.config,
      createRng(
        `${this.worldGenerationIdentity.seed}:barriers:${this.worldGenerationIdentity.barrierSalt}:${context.roomId}`,
      ),
    );
  }

  placePortals(context: RoomGenerationContext): void {
    placePortals(
      context,
      this.config,
      createRng(`${this.worldGenerationIdentity.seed}:portals:${context.roomId}`),
    );
  }

  placeVegetation(context: RoomGenerationContext): void {
    placeVegetation(context);
  }

  validateRoomSafety(context: RoomGenerationContext): void {
    this.safetyOperations.validate(context);
    if (context.townRoad) {
      const sides = context.townPerimeter?.sidesFacingTown ?? [];
      for (const key of new Set(
        context.townRoads?.flatMap((road) => [...townRoadCells(road, context.grid)]),
      )) {
        const [x, y] = key.split(',').map(Number);
        // Town gates retain their existing state and collision authority.
        if (
          (sides.includes('north') && y < 2) ||
          (sides.includes('south') && y >= context.grid.rows - 2) ||
          (sides.includes('west') && x < 2) ||
          (sides.includes('east') && x >= context.grid.cols - 2)
        ) {
          continue;
        }
        const tile = context.layout[y]?.[x];
        if (tile === '#' || tile === '~') context.canvas.set(x, y, '.');
      }
    }
    if (context.isMosaicCoast) {
      this.mosaicCoastOperations.refreshExposureFromLayout(context);
    }
  }
}
