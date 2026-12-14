import { applySkillEffect } from './skillEffects.js';
import { SKILL_DEFINITIONS } from './skillCatalog.js';
import { migrateSkillRanks, type SkillMigrationResult } from './skillMigration.js';
import { assertValidSkillDefinitions } from './skillValidation.js';
import type { ActionSlotUseResult } from './actionSlots.js';
import { SpellbookService } from './spells/spellbookService.js';
import { SpellCastService } from './spells/spellCastService.js';
import {
  DerivedStatResolver,
  type DerivedStatBreakdown,
  type DerivedStatId,
  type DerivedStatModifier,
  type DerivedStatSource,
} from '../stats/derivedStats.js';
import type {
  SkillEffectSetFlag,
  SkillPerkDefinition,
  SkillPerkState,
  SkillTreeRuntime,
  SkillTreeStats,
  SkillEffectContext,
  SkillTreeSystemApi,
  OwnedSkillState,
  SkillOwnershipSource,
  SkillEffectDerivedStatModifier,
} from './skillTypes.js';

export type {
  SkillPerkDefinition,
  SkillPerkState,
  SkillPerkStatus,
  SkillTreeRuntime,
  SkillTreeStats,
  SkillPerkContext,
} from './skillTypes.js';

// consumed by gameplay systems. Only the redesigned catalog is exposed to players.
const PERK_DEFINITIONS: readonly SkillPerkDefinition[] = SKILL_DEFINITIONS;
assertValidSkillDefinitions(PERK_DEFINITIONS);

const MOMENTUM_PERKS = [
  'swiftScales',
  'corneringInstinct',
  'slipstream',
  'windShear',
  'phaseStride',
  'endlessRoad',
  'overclock',
  'kineticRelease',
] as const;

const HARVEST_PERKS = [
  'controlledShedding',
  'reserveNutrition',
  'digestiveChoice',
  'overgrown',
  'rootedColossus',
  'tooBigToFail',
  'livingDecoy',
  'rapidRegrowth',
  'ouroboros',
] as const;
export class SkillTreeSystem implements SkillTreeSystemApi {
  /** Applies authoritative UI data without running perk effects or runtime callbacks. */
  hydrateClientState(state: SkillTreeClientState): void {
    this.perkRanks.clear();
    this.perkOwnership.clear();
    for (const [id, rank] of Object.entries(state.ranks)) this.perkRanks.set(id, rank);
    for (const [id, ownership] of Object.entries(state.ownership))
      this.perkOwnership.set(id, ownership);
    this.extraLifeCharges = state.stats.extraLives;
    this.scoreMultiplier = state.stats.scoreMultiplier;
    this.manaCurrent = state.stats.mana;
    this.manaMax = state.stats.manaMax;
    this.manaRegen = state.stats.manaRegen;
    this.manaEnabled = this.manaMax > 0;
    this.arcanePulseUnlocked = state.stats.arcanePulseUnlocked;
    this.arcaneVeilUnlocked = state.stats.arcaneVeilUnlocked;
    this.derivedStats.clear();
    this.derivedModifierSources.clear();
    for (const source of state.sources) {
      this.derivedStats.setSource(source);
      this.derivedModifierSources.set(source.id, source);
    }
  }

  exportClientState(): SkillTreeClientState {
    return {
      ranks: this.exportRanks(),
      ownership: this.exportOwnership(),
      stats: this.getStats(),
      sources: [...this.derivedModifierSources.values()],
    };
  }
  private readonly perkLookup = new Map<string, SkillPerkDefinition>();
  private readonly perkRanks = new Map<string, number>();
  private readonly perkOwnership = new Map<string, OwnedSkillState>();
  private readonly actionStepIntervalSources = new Map<string, number>();
  private readonly flagEffects = new Map<string, SkillEffectSetFlag>();
  private readonly derivedStats = new DerivedStatResolver();
  private readonly derivedModifierSources = new Map<string, DerivedStatSource>();
  private readonly spellbook: SpellbookService;

  private extraLifeCharges = 0;
  private scoreMultiplier = 1;
  private scoreMultiplierBase = 1;
  private scoreMultiplierBonus = 1;

  private manaEnabled = false;
  private manaMax = 0;
  private manaCurrent = 0;
  private manaRegen = 0;
  private arcanePulseUnlocked = false;
  private arcaneVeilUnlocked = false;

  private readonly arcanePulseCost = 20;
  private readonly summonFamiliarCost = 25;
  private spellweaverSequence = 0;
  private readonly arcaneVeilCost = 30;
  private lastMigration: SkillMigrationResult | null = null;

  constructor(
    private readonly runtime: SkillTreeRuntime,
    private readonly baseActionStepIntervalMs: number,
  ) {
    for (const definition of PERK_DEFINITIONS) {
      this.perkLookup.set(definition.id, definition);
    }
    this.spellbook = new SpellbookService({
      getFlag: (key) => this.runtime.getFlag(key),
      setFlag: (key, value) => this.runtime.setFlag(key, value),
      getCapacity: () => this.derivedStats.resolve('spellSlotCapacity'),
    });
  }

  getBaseActionStepIntervalMs(): number {
    return this.baseActionStepIntervalMs;
  }

  getBaseTickDelay(): number {
    return this.getBaseActionStepIntervalMs();
  }

  getCompletedBranchIds(): string[] {
    const perks = this.getPerks().filter((perk) => perk.kind !== 'combo');
    const branches = new Map<string, typeof perks>();
    for (const perk of perks) {
      branches.set(perk.branch, [...(branches.get(perk.branch) ?? []), perk]);
    }
    return [...branches.entries()]
      .filter(([, branchPerks]) =>
        branchPerks.every((perk) => this.getRank(perk.id) >= perk.costByRank.length),
      )
      .map(([branch]) => branch);
  }

  getBranchCount(): number {
    return new Set(
      this.getPerks()
        .filter((perk) => perk.kind !== 'combo')
        .map((perk) => perk.branchId),
    ).size;
  }

  getPerks(): SkillPerkDefinition[] {
    return [...PERK_DEFINITIONS];
  }

  getDefinition(perkId: string): SkillPerkDefinition | undefined {
    return this.perkLookup.get(perkId);
  }

  getArcanePulseCost(): number {
    return this.arcanePulseCost;
  }

  getArcaneVeilCost(): number {
    return this.arcaneVeilCost;
  }

  getRank(perkId: string): number {
    return this.perkRanks.get(perkId) ?? 0;
  }

  hasPerk(perkId: string): boolean {
    return this.getRank(perkId) > 0;
  }

  exportRanks(): Record<string, number> {
    return Object.fromEntries(this.perkRanks.entries());
  }

  exportOwnership(): Record<string, OwnedSkillState> {
    return Object.fromEntries(
      [...this.perkOwnership].map(([id, state]) => [
        id,
        { rank: state.rank, sources: state.sources.map((source) => ({ ...source })) },
      ]),
    );
  }

  restoreOwnership(ownership: Record<string, OwnedSkillState>): void {
    for (const [perkId, saved] of Object.entries(ownership)) {
      const rank = this.getRank(perkId);
      if (rank <= 0 || !saved || !Array.isArray(saved.sources)) continue;
      const sources = saved.sources.filter((source): source is SkillOwnershipSource => {
        if (!source || typeof source !== 'object' || typeof source.type !== 'string') return false;
        if (source.type === 'purchase' || source.type === 'debug') return true;
        if (source.type === 'class') return typeof source.classId === 'string';
        if (source.type === 'faith') return typeof source.faithId === 'string';
        return source.type === 'migration' && typeof source.oldPerkId === 'string';
      });
      if (sources.length > 0) this.perkOwnership.set(perkId, { rank, sources });
    }
  }

  getOwnership(perkId: string): OwnedSkillState | undefined {
    const state = this.perkOwnership.get(perkId);
    return state
      ? { rank: state.rank, sources: state.sources.map((source) => ({ ...source })) }
      : undefined;
  }

  getLastMigration(): SkillMigrationResult | null {
    return this.lastMigration
      ? { ...this.lastMigration, ranks: { ...this.lastMigration.ranks } }
      : null;
  }

  getDerivedStat(stat: DerivedStatId): number {
    return this.derivedStats.resolve(stat);
  }

  getDerivedStatBreakdown(stat: DerivedStatId): DerivedStatBreakdown {
    return this.derivedStats.getBreakdown(stat);
  }

  setDerivedStatSource(source: DerivedStatSource): void {
    this.derivedModifierSources.set(source.id, source);
    this.derivedStats.setSource(source);
    this.syncDerivedStats();
  }

  restoreRanks(ranks: Record<string, number>): void {
    this.perkRanks.clear();
    this.perkOwnership.clear();
    const migration = migrateSkillRanks(ranks, PERK_DEFINITIONS);
    this.lastMigration = migration;
    if (migration.refundedScore > 0) this.runtime.addScore(migration.refundedScore);
    for (const [perkId, rawRank] of Object.entries(migration.ranks)) {
      const definition = this.perkLookup.get(perkId);
      if (!definition) {
        continue;
      }
      const maxRank = definition.costByRank.length;
      const rank = Math.max(0, Math.min(maxRank, Math.floor(Number(rawRank))));
      if (rank <= 0) {
        continue;
      }
      this.perkRanks.set(perkId, rank);
      const sourceId =
        Object.keys(ranks).find(
          (id) => id === perkId || definition.migrationAliases?.includes(id),
        ) ?? perkId;
      this.perkOwnership.set(perkId, {
        rank,
        sources:
          sourceId === perkId
            ? [{ type: 'purchase' }]
            : [{ type: 'migration', oldPerkId: sourceId }],
      });
      const effectContext: SkillEffectContext = { runtime: this.runtime, system: this };
      for (let i = 0; i < rank; i += 1) {
        const rankEffects = definition.effectsByRank[i] ?? [];
        for (const effect of rankEffects) {
          applySkillEffect(effect, effectContext);
        }
      }
    }
  }

  getPurchaseState(perkId: string): SkillPerkState {
    const definition = this.perkLookup.get(perkId);
    if (!definition) {
      throw new Error(`Unknown perk: ${perkId}`);
    }

    const rank = this.getRank(perkId);
    const maxRank = definition.costByRank.length;

    if (rank >= maxRank) {
      return { definition, rank, status: 'maxed' };
    }

    const missing = (definition.requires ?? []).filter((reqId) => this.getRank(reqId) <= 0);
    if (missing.length > 0) {
      return { definition, rank, status: 'locked', missing };
    }

    const cost = definition.costByRank[rank];
    if (this.runtime.getScore() < cost) {
      return { definition, rank, status: 'unaffordable', cost };
    }

    return { definition, rank, status: 'available', cost };
  }

  canPurchase(perkId: string): boolean {
    try {
      return this.getPurchaseState(perkId).status === 'available';
    } catch {
      return false;
    }
  }

  purchase(perkId: string): { rank: number; cost: number } | null {
    const state = this.getPurchaseState(perkId);
    if (state.status !== 'available' || state.cost === undefined) {
      return null;
    }

    this.runtime.addScore(-state.cost);

    const newRank = state.rank + 1;
    this.perkRanks.set(perkId, newRank);
    const currentOwnership = this.perkOwnership.get(perkId);
    const sources = currentOwnership?.sources ?? [];
    if (!sources.some((source) => source.type === 'purchase')) {
      this.perkOwnership.set(perkId, {
        rank: newRank,
        sources: [...sources, { type: 'purchase' }],
      });
    } else {
      this.perkOwnership.set(perkId, { rank: newRank, sources });
    }

    const definition = state.definition;
    const rankEffects = definition.effectsByRank[newRank - 1] ?? [];
    const effectContext: SkillEffectContext = { runtime: this.runtime, system: this };

    for (const effect of rankEffects) {
      applySkillEffect(effect, effectContext);
    }

    return { rank: newRank, cost: state.cost };
  }

  grantPerk(perkId: string, source: SkillOwnershipSource): boolean {
    const definition = this.perkLookup.get(perkId);
    if (!definition || !definition.grantableAtStart) return false;
    const current = this.perkOwnership.get(perkId);
    const sourceKey = JSON.stringify(source);
    if (current?.sources.some((entry) => JSON.stringify(entry) === sourceKey)) return true;
    const alreadyApplied = this.getRank(perkId) > 0;
    const sources = [...(current?.sources ?? []), source];
    this.perkRanks.set(perkId, Math.max(1, current?.rank ?? 0));
    this.perkOwnership.set(perkId, { rank: 1, sources });
    if (!alreadyApplied) {
      const context: SkillEffectContext = { runtime: this.runtime, system: this };
      for (const effect of definition.effectsByRank[0] ?? []) applySkillEffect(effect, context);
    }
    return true;
  }

  addExtraLives(count: number): void {
    this.extraLifeCharges += count;
  }

  setExtraLives(count: number): void {
    this.extraLifeCharges = Math.max(0, Math.floor(Number(count) || 0));
    this.runtime.notifyExtraLifeReset();
  }

  consumeExtraLife(): boolean {
    if (this.arcaneVeilUnlocked && this.trySpendMana(this.arcaneVeilCost)) {
      this.runtime.onArcaneVeilTriggered();
      return true;
    }

    if (this.extraLifeCharges > 0) {
      this.extraLifeCharges -= 1;
      this.runtime.notifyExtraLifeConsumed();
      return true;
    }

    return false;
  }

  applyFlagEffect(effect: SkillEffectSetFlag): void {
    const stored = this.cloneFlagEffect(effect);
    this.flagEffects.set(effect.key, stored);
    this.runtime.setFlag(effect.key, this.cloneEffectValue(effect.value));
  }

  applyDerivedStatModifier(effect: SkillEffectDerivedStatModifier): void {
    const current = this.derivedModifierSources.get(effect.sourceId);
    const modifiers: DerivedStatModifier[] = [
      ...(current?.modifiers.filter((modifier) => modifier.stat !== effect.stat) ?? []),
      { stat: effect.stat, operation: effect.operation, value: effect.value },
    ];
    this.setDerivedStatSource({
      id: effect.sourceId,
      category: 'perk',
      modifiers,
    });
  }

  /** Spell knowledge contributes independently of purchased perks. */
  private syncLearnedMana(): void {
    const id = 'mana.learnedSpell';
    if (this.derivedModifierSources.has(id) || this.spellbook.getKnownIds().length === 0) return;
    const wasEnabled = this.manaEnabled;
    this.manaEnabled = true;
    this.setDerivedStatSource({
      id,
      category: 'status',
      modifiers: [
        { stat: 'manaMax', operation: 'add', value: 20 },
        { stat: 'manaRegen', operation: 'add', value: 0.5 },
      ],
    });
    if (!wasEnabled) this.runtime.notifyManaUnlocked();
  }

  private syncDerivedStats(): void {
    const previousMax = this.manaMax;
    this.manaMax = this.derivedStats.resolve('manaMax');
    this.manaRegen = this.derivedStats.resolve('manaRegen');
    if (this.manaEnabled) {
      this.manaCurrent =
        previousMax <= 0
          ? this.manaMax
          : Math.min(this.manaMax, this.manaCurrent + Math.max(0, this.manaMax - previousMax));
      this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
    }
    for (const stat of [
      'maxHealth',
      'manaMax',
      'spellSlotCapacity',
      'extraLifeCapacity',
      'nutritionCapacity',
      'wardDuration',
      'storedVitalityCapacity',
      'shopPriceScalar',
      'pickupRadius',
      'companionCapacity',
    ] as const) {
      this.runtime.setFlag(`derived.${stat}`, this.derivedStats.resolve(stat));
    }
  }

  setScoreMultiplier(multiplier: number): void {
    if (!Number.isFinite(multiplier)) {
      return;
    }
    this.scoreMultiplierBase = Math.max(1, multiplier);
    this.updateScoreMultiplier();
  }

  addScoreMultiplierBonus(bonus: number): void {
    if (!Number.isFinite(bonus) || bonus <= 0) {
      return;
    }
    this.scoreMultiplierBonus *= Math.max(1, bonus);
    this.updateScoreMultiplier();
  }

  private updateScoreMultiplier(): void {
    this.scoreMultiplier = Math.max(1, this.scoreMultiplierBase * this.scoreMultiplierBonus);
    this.runtime.notifyScoreMultiplierChanged(this.scoreMultiplier);
  }

  private cloneFlagEffect(effect: SkillEffectSetFlag): SkillEffectSetFlag {
    return {
      ...effect,
      value: this.cloneEffectValue(effect.value),
      resetValue: this.cloneEffectValue(effect.resetValue),
    };
  }

  private cloneEffectValue<T>(value: T): T {
    if (value === undefined || value === null) {
      return value;
    }
    if (typeof value === 'object') {
      try {
        return JSON.parse(JSON.stringify(value)) as T;
      } catch {
        return value;
      }
    }
    return value;
  }

  modifyScoreGain(amount: number): number {
    if (amount <= 0) {
      return amount;
    }
    return Math.max(1, Math.ceil(amount * this.scoreMultiplier));
  }

  enableMana({ max, regen }: { max: number; regen: number }): void {
    const wasEnabled = this.manaEnabled;
    this.manaEnabled = true;
    if (max > 0 || regen > 0) {
      this.setDerivedStatSource({
        id: 'legacy.manaEnable',
        category: 'perk',
        modifiers: [
          { stat: 'manaMax', operation: 'add', value: max },
          { stat: 'manaRegen', operation: 'add', value: regen },
        ],
      });
    }
    if (!wasEnabled) this.manaCurrent = this.manaMax;
    this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
    if (!wasEnabled) {
      this.runtime.notifyManaUnlocked();
    }
  }

  upgradeMana({ maxBonus, regenBonus }: { maxBonus: number; regenBonus: number }): void {
    if (!this.manaEnabled) {
      return;
    }
    this.setDerivedStatSource({
      id: `legacy.manaUpgrade.${maxBonus}.${regenBonus}`,
      category: 'perk',
      modifiers: [
        { stat: 'manaMax', operation: 'add', value: maxBonus },
        { stat: 'manaRegen', operation: 'add', value: regenBonus },
      ],
    });
  }

  unlockArcanePulse(): void {
    this.arcanePulseUnlocked = true;
    this.registerSpell('arcane-pulse');
    this.runtime.notifyArcanePulseUnlocked();
  }

  unlockArcaneVeil(): void {
    this.arcaneVeilUnlocked = true;
    this.runtime.notifyArcaneVeilUnlocked();
  }

  registerSpell(spellId: string): void {
    this.spellbook.learn(spellId);
    this.syncLearnedMana();
  }

  knowsSpell(spellId: string): boolean {
    return this.spellbook.knows(spellId);
  }

  isSpellLoaded(spellId: string): boolean {
    return this.spellbook.isLoaded(spellId);
  }

  selectSpellForCasting(spellId: string): boolean {
    return this.spellbook.selectForCasting(spellId);
  }

  getFirstLoadedSpellId(): string | undefined {
    return this.spellbook.getLoadout()[0]?.id;
  }

  applyActionStepIntervalScalar(
    factor: number,
    sourceId = `scalar:${this.actionStepIntervalSources.size}`,
  ): void {
    if (!Number.isFinite(factor) || factor <= 0) {
      return;
    }
    const clamped = Math.max(0.2, Math.min(factor, 3));
    this.actionStepIntervalSources.set(sourceId, clamped);
    this.recalculateActionStepInterval();
  }

  applyTickDelayScalar(factor: number, sourceId?: string): void {
    this.applyActionStepIntervalScalar(factor, sourceId);
  }

  getSummonFamiliarCost(): number {
    return this.summonFamiliarCost;
  }

  tryCastSummonFamiliar(): boolean {
    return this.tryCastSpell('summon-rat-familiar').ok;
  }

  tryCastArcanePulse(): boolean {
    return this.tryCastSpell('arcane-pulse').ok;
  }

  tryCastSpell(spellId: string): ActionSlotUseResult {
    this.syncLearnedMana();
    const result = new SpellCastService(this.spellbook, {
      getMana: () => this.manaCurrent,
      spendMana: (amount) => this.trySpendMana(amount),
      spendOvercastSegments: (missingMana) => {
        if (this.getRank('overcast') <= 0) return 0;
        const requiredSegments = Math.max(1, Math.ceil(missingMana / 10));
        return this.runtime.spendSafeSnakeLength?.(requiredSegments) ?? 0;
      },
      onOvercast: (segments, missingMana) => {
        this.manaCurrent = 0;
        this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
        this.runtime.setFlag('ui.overcast', { segments, missingMana, spellId });
      },
      getSpellRuntime: () => ({
        hasRatFamiliar: () => Boolean(this.runtime.hasRatFamiliar?.()),
        castArcanePulse: () => {
          const blast = this.runtime.castArcanePulseBlast?.() ?? { defeated: 0, affected: 0 };
          this.runtime.onArcanePulseCast();
          return { magnitude: 1 + blast.affected };
        },
        castSummonRatFamiliar: () => {
          this.runtime.onSummonFamiliarCast?.();
          return { magnitude: 1 };
        },
        castFirebolt: () => this.runtime.castFirebolt?.() ?? { magnitude: 0 },
        castMagicMissile: () => this.runtime.castMagicMissile?.() ?? { magnitude: 0 },
        hasMagicMissileTarget: () => this.runtime.hasMagicMissileTarget?.() ?? true,
        castLightningStrike: () => this.runtime.castLightningStrike?.() ?? { magnitude: 0 },
        hasLightningTarget: () => this.runtime.hasLightningTarget?.() ?? true,
        castFrostNova: () => this.runtime.castFrostNova?.() ?? { magnitude: 0 },
        hasFrostNovaTargets: () => this.runtime.hasFrostNovaTargets?.() ?? true,
        castSwiftstep: () => this.runtime.castSwiftstep?.() ?? { magnitude: 0 },
        canSwiftstep: () => this.runtime.canSwiftstep?.() ?? true,
        castHaste: () => this.runtime.castHaste?.() ?? { magnitude: 0 },
        castMirrorImage: () => this.runtime.castMirrorImage?.() ?? { magnitude: 0 },
        castShimmerCloak: () => this.runtime.castShimmerCloak?.() ?? { magnitude: 0 },
        castHealingGlow: () => this.runtime.castHealingGlow?.() ?? { magnitude: 0 },
        castManaSip: () => this.runtime.castManaSip?.() ?? { magnitude: 0 },
        hasLightWisp: () => Boolean(this.runtime.hasLightWisp?.()),
        castSummonLightWisp: () => this.runtime.castSummonLightWisp?.() ?? { magnitude: 0 },
        getSpellStatusTicks: (statusId) => this.runtime.getSpellStatusTicks?.(statusId) ?? 0,
      }),
    }).cast(spellId);

    if (!result.ok) return { ok: false, reason: this.describeSpellFailure(result) };

    if (this.getRank('spellweaver') > 0) {
      this.spellweaverSequence += 1;
      if (this.spellweaverSequence >= 3) {
        this.spellweaverSequence = 0;
        this.manaCurrent = Math.min(this.manaMax, this.manaCurrent + 10);
        this.runtime.setFlag('fortitude.invulnerabilityTicks', 2);
        this.runtime.setFlag('ui.spellweaver', { manaRefund: 10, wardTicks: 2 });
        this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
      }
    }
    if (result.overcastSegments >= 2 && this.getRank('astralNova') > 0) {
      this.runtime.onAstralNova?.();
      this.runtime.setFlag('ui.astralNova', { segments: result.overcastSegments, spellId });
    }
    return { ok: true, label: result.label };
  }

  tick(): void {
    this.syncLearnedMana();
    this.drainManaCredits();
    const wispRegen = this.runtime.getLightWispManaRegen?.() ?? 0;
    if (!this.manaEnabled || (this.manaRegen <= 0 && wispRegen <= 0)) {
      return;
    }
    const before = this.manaCurrent;
    this.manaCurrent = Math.min(this.manaMax, this.manaCurrent + this.manaRegen + wispRegen);
    if (Math.abs(this.manaCurrent - before) >= 0.01) {
      this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
    }
  }

  restoreMana(amount: number): void {
    const value = Math.max(0, Math.floor(Number(amount) || 0));
    if (value <= 0) {
      return;
    }
    this.syncLearnedMana();
    if (!this.manaEnabled) {
      this.enableMana({ max: Math.max(30, value), regen: 0.5 });
      return;
    }
    this.manaCurrent = Math.min(this.manaMax, this.manaCurrent + value);
    this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
  }

  private drainManaCredits(): void {
    const pendingRestore = Number(this.runtime.getFlag<number>('mana.pendingRestore') ?? 0);
    if (pendingRestore > 0) {
      this.runtime.setFlag('mana.pendingRestore', undefined);
      this.restoreMana(pendingRestore);
    }
    const pendingUpgrades =
      this.runtime.getFlag<Array<{ max: number; regen: number }>>('mana.pendingUpgrades');
    if (Array.isArray(pendingUpgrades) && pendingUpgrades.length > 0) {
      this.runtime.setFlag('mana.pendingUpgrades', undefined);
      const base = Math.max(
        0,
        Math.floor(Number(this.runtime.getFlag<number>('mana.creditIndex') ?? 0)),
      );
      pendingUpgrades.forEach((credit, index) => {
        this.applyManaUpgradeCredit(base + index, credit.max, credit.regen);
      });
      this.runtime.setFlag('mana.creditIndex', base + pendingUpgrades.length);
    }
  }

  private applyManaUpgradeCredit(index: number, maxBonus: number, regenBonus: number): void {
    const sourceId = `mana.credit.${index}`;
    const modifiers: import('../stats/derivedStats.js').DerivedStatModifier[] = [];
    if (maxBonus > 0) {
      modifiers.push({ stat: 'manaMax', operation: 'add', value: maxBonus });
    }
    if (regenBonus > 0) {
      modifiers.push({ stat: 'manaRegen', operation: 'add', value: regenBonus });
    }
    if (modifiers.length === 0) {
      return;
    }
    this.setDerivedStatSource({ id: sourceId, category: 'status', modifiers });
    this.manaEnabled = true;
    this.syncDerivedStats();
    this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
  }

  getStats(): SkillTreeStats {
    return {
      extraLives: this.extraLifeCharges,
      scoreMultiplier: this.scoreMultiplier,
      speedRank: this.countRanks(MOMENTUM_PERKS),
      growthRank: this.countRanks(HARVEST_PERKS),
      mana: this.manaCurrent,
      manaMax: this.manaMax,
      manaRegen: this.manaRegen,
      arcanePulseUnlocked: this.arcanePulseUnlocked,
      arcaneVeilUnlocked: this.arcaneVeilUnlocked,
    };
  }

  getManaState(): { mana: number; max: number; regen: number; enabled: boolean } {
    return {
      mana: this.manaCurrent,
      max: this.manaMax,
      regen: this.manaRegen,
      enabled: this.manaEnabled,
    };
  }

  reset(): void {
    for (const effect of this.flagEffects.values()) {
      if (Object.prototype.hasOwnProperty.call(effect, 'resetValue')) {
        this.runtime.setFlag(effect.key, this.cloneEffectValue(effect.resetValue));
      } else {
        this.runtime.setFlag(effect.key, undefined);
      }
    }
    this.flagEffects.clear();
    this.derivedStats.clear();
    this.derivedModifierSources.clear();
    this.perkRanks.clear();
    this.perkOwnership.clear();
    this.lastMigration = null;
    this.actionStepIntervalSources.clear();
    this.extraLifeCharges = 0;
    this.scoreMultiplierBase = 1;
    this.scoreMultiplierBonus = 1;
    this.scoreMultiplier = 1;

    this.manaEnabled = false;
    this.manaMax = 0;
    this.manaCurrent = 0;
    this.manaRegen = 0;
    this.arcanePulseUnlocked = false;
    this.arcaneVeilUnlocked = false;
    this.spellweaverSequence = 0;

    this.runtime.setActionStepIntervalMs(this.baseActionStepIntervalMs);
    this.runtime.notifyExtraLifeReset();
    this.updateScoreMultiplier();
    this.runtime.notifyManaChanged(0, 0, 0);
    this.syncDerivedStats();
  }

  isPerkAvailable(perkId: string): boolean {
    try {
      return this.getPurchaseState(perkId).status !== 'locked';
    } catch {
      return false;
    }
  }

  private recalculateActionStepInterval(): void {
    const combined = Array.from(this.actionStepIntervalSources.values()).reduce(
      (acc, value) => acc * value,
      1,
    );
    const intervalMs = Math.max(30, Math.round(this.baseActionStepIntervalMs * combined));
    this.runtime.setActionStepIntervalMs(intervalMs);
  }

  private countRanks(ids: readonly string[]): number {
    let total = 0;
    for (const id of ids) {
      total += this.getRank(id);
    }
    return total;
  }

  private trySpendMana(amount: number): boolean {
    if (!this.manaEnabled || this.manaCurrent < amount) {
      return false;
    }
    this.manaCurrent -= amount;
    this.runtime.notifyManaChanged(this.manaCurrent, this.manaMax, this.manaRegen);
    return true;
  }

  private describeSpellFailure(
    result: Extract<ReturnType<SpellCastService['cast']>, { ok: false }>,
  ): string {
    const label = result.label ?? result.spellId;
    switch (result.reason) {
      case 'unknown-spell':
        return 'Unknown spell.';
      case 'not-known':
        return `Learn ${label} before casting it.`;
      case 'not-loaded':
        return `Add ${label} to your Spell Loadout first.`;
      case 'insufficient-mana': {
        const missing = Math.max(1, Math.ceil(result.manaMissing ?? 1));
        return `${label} needs ${missing} more mana. Let mana regenerate, use a Mana Potion, or increase capacity with Mana Bloom.`;
      }
      case 'summon-limit':
        return 'Your rat familiar is already out there.';
      case 'invalid-target':
        return `${label} has no valid target.`;
      case 'blocked-state':
        return `${label} cannot be cast right now.`;
      default: {
        const exhaustive: never = result.reason;
        return exhaustive;
      }
    }
  }
}

export interface SkillTreeClientState {
  ranks: Record<string, number>;
  ownership: Record<string, OwnedSkillState>;
  stats: SkillTreeStats;
  sources: DerivedStatSource[];
}
