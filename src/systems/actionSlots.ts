import { spellCost } from './spells/spellCastService.js';
import { spellRegistry } from './spells/spellRegistry.js';
import type { SkillTreeStats } from './skillTypes.js';
import { getPrimaryBindingLabelForDisplay } from '../input/controlActions.js';

export type ActionSlotId = 'q';
export type ActionAbilityKind = 'spell' | 'command' | 'summon';

export interface ActionAbilityView {
  id: string;
  label: string;
  kind: ActionAbilityKind;
  description: string;
  bound: boolean;
  canBind: boolean;
  disabledReason?: string;
  manaCost?: number;
}

export interface ActionSlotState {
  q?: string;
}

interface ActionAbilityDefinition {
  id: string;
  label: string;
  kind: ActionAbilityKind;
  description: string;
  getManaCost?: () => number;
  getDisabledReason?: (stats: SkillTreeStats) => string | undefined;
  canBind: (stats: SkillTreeStats) => boolean;
  use: (stats: SkillTreeStats) => ActionSlotUseResult;
}

export type ActionSlotUseResult = { ok: true; label: string } | { ok: false; reason: string };

export interface ActionSlotRuntime {
  getStats(): SkillTreeStats;
  getFlag<T = unknown>(key: string): T | undefined;
  setFlag(key: string, value: unknown): void;
  knowsSpell(spellId: string): boolean;
  isSpellLoaded(spellId: string): boolean;
  getFirstLoadedSpellId(): string | undefined;
  selectSpellForCasting?(spellId: string): boolean;
  tryCastSpell(spellId: string): ActionSlotUseResult;
  tryCastArcanePulse(): boolean;
  getArcanePulseCost(): number;
  tryActivateManualSurge(): { ok: boolean; message: string };
  hasRatFamiliar(): boolean;
  getSummonFamiliarCost(): number;
  tryCastSummonFamiliar(): boolean;
  hasFollowers(): boolean;
  commandFollowers(): { ok: boolean; message: string };
  recallFollowers(): { ok: boolean; message: string };
}

export const ACTION_SLOT_FLAG = 'actions.slots';

/** Normalize the raw 'actions.slots' flag into an ActionSlotState. */
export function readActionSlotState(
  getFlag: <T = unknown>(key: string) => T | undefined,
): ActionSlotState {
  const value = getFlag<ActionSlotState>(ACTION_SLOT_FLAG);
  if (!value || typeof value !== 'object') {
    return {};
  }
  return { q: typeof value.q === 'string' ? value.q : undefined };
}

export class ActionSlotController {
  private readonly abilities: ActionAbilityDefinition[];

  constructor(private readonly runtime: ActionSlotRuntime) {
    this.abilities = [
      {
        id: 'arcane-pulse',
        label: 'Arcane Pulse',
        kind: 'spell',
        description: 'Spend mana to detonate a short burst around the snake.',
        getManaCost: () => this.runtime.getArcanePulseCost(),
        getDisabledReason: (stats) =>
          this.getSpellDisabledReason(
            'arcane-pulse',
            stats,
            'Unlock Arcane Pulse in the skill tree.',
          ),
        canBind: (stats) => this.canBindSpell('arcane-pulse', stats.arcanePulseUnlocked),
        use: () => this.runtime.tryCastSpell('arcane-pulse'),
      },
      {
        id: 'manual-surge',
        label: 'Manual Surge',
        kind: 'command',
        description: 'Spend 3 Momentum to start an Impact Surge.',
        getDisabledReason: () =>
          this.runtime.getFlag('momentum.config.overclock')
            ? undefined
            : 'Unlock Swift Scales in the skill tree.',
        canBind: () => Boolean(this.runtime.getFlag('momentum.config.overclock')),
        use: () => {
          const result = this.runtime.tryActivateManualSurge();
          return result.ok
            ? { ok: true, label: 'Manual Surge' }
            : { ok: false, reason: result.message };
        },
      },
      {
        id: 'arcane-veil',
        label: 'Starlight Veil',
        kind: 'spell',
        description: 'A passive fatal-hit ward. It cannot be manually bound yet.',
        getDisabledReason: (stats) =>
          stats.arcaneVeilUnlocked
            ? 'Passive spell - triggers on fatal hits.'
            : 'Unlock Starlight Veil in the skill tree.',
        canBind: () => false,
        use: () => ({ ok: false, reason: 'Starlight Veil is passive and triggers on fatal hits.' }),
      },
      {
        id: 'summon-rat-familiar',
        label: 'Summon Rat Familiar',
        kind: 'spell',
        description: 'Call a rat familiar that hunts nearby enemies for a short time.',
        getManaCost: () => this.runtime.getSummonFamiliarCost(),
        getDisabledReason: () =>
          this.getSpellDisabledReason(
            'summon-rat-familiar',
            this.runtime.getStats(),
            'Unlock Familiar Rite in the skill tree.',
          ),
        canBind: () => this.canBindSpell('summon-rat-familiar', this.familiarRiteUnlocked()),
        use: () => this.runtime.tryCastSpell('summon-rat-familiar'),
      },
      {
        id: 'command-follower',
        label: 'Command Follower',
        kind: 'command',
        description: 'Toggle a hired follower between follow and guard behavior.',
        getDisabledReason: () =>
          this.runtime.hasFollowers() ? undefined : 'Hire a mercenary from a goblin camp.',
        canBind: () => this.runtime.hasFollowers(),
        use: () => {
          const result = this.runtime.commandFollowers();
          return result.ok
            ? { ok: true, label: 'Command Follower' }
            : { ok: false, reason: result.message };
        },
      },
      {
        id: 'recall-follower',
        label: 'Recall Follower',
        kind: 'command',
        description: 'Pull a hired follower back beside the snake.',
        getDisabledReason: () =>
          this.runtime.hasFollowers() ? undefined : 'Hire a mercenary from a goblin camp.',
        canBind: () => this.runtime.hasFollowers(),
        use: () => {
          const result = this.runtime.recallFollowers();
          return result.ok
            ? { ok: true, label: 'Recall Follower' }
            : { ok: false, reason: result.message };
        },
      },
      ...spellRegistry
        .list()
        .filter((spell) => spell.id !== 'arcane-pulse' && spell.id !== 'summon-rat-familiar')
        .map(
          (spell): ActionAbilityDefinition => ({
            id: spell.id,
            label: spell.label,
            kind: 'spell',
            description: spell.description,
            getManaCost: () => spell.manaCost,
            canBind: () => this.canBindSpell(spell.id, false),
            getDisabledReason: () =>
              this.runtime.knowsSpell(spell.id)
                ? 'No spell slot available.'
                : 'Discover this spell first.',
            use: () => this.runtime.tryCastSpell(spell.id),
          }),
        ),
    ];
  }

  private familiarRiteUnlocked(): boolean {
    return Boolean(this.runtime.getFlag<{ enabled?: boolean }>('arcane.familiarRite')?.enabled);
  }

  private canBindSpell(spellId: string, legacyUnlocked: boolean): boolean {
    return (
      (legacyUnlocked || this.runtime.knowsSpell(spellId)) &&
      (this.runtime.isSpellLoaded(spellId) ||
        Boolean(this.runtime.selectSpellForCasting && this.runtime.knowsSpell(spellId)))
    );
  }

  private getSpellDisabledReason(
    spellId: string,
    stats: SkillTreeStats,
    lockedReason: string,
  ): string | undefined {
    if (
      !stats.arcanePulseUnlocked &&
      spellId === 'arcane-pulse' &&
      !this.runtime.knowsSpell(spellId)
    ) {
      return lockedReason;
    }
    if (
      spellId === 'summon-rat-familiar' &&
      !this.familiarRiteUnlocked() &&
      !this.runtime.knowsSpell(spellId)
    ) {
      return lockedReason;
    }
    if (!this.runtime.isSpellLoaded(spellId)) return 'Add this spell to your Spell Loadout first.';
    return undefined;
  }

  getBound(slot: ActionSlotId = 'q'): string | undefined {
    return this.getState()[slot];
  }

  ensureDefaultBinding(): void {
    const state = this.getState();
    const stats = this.runtime.getStats();
    const current = state.q ? this.abilities.find((ability) => ability.id === state.q) : undefined;
    if (current?.canBind(stats)) {
      return;
    }
    const firstLoadedSpellId = this.runtime.getFirstLoadedSpellId();
    if (firstLoadedSpellId) {
      this.saveState({ ...state, q: firstLoadedSpellId });
    }
  }

  getAbilityViews(): readonly ActionAbilityView[] {
    const stats = this.runtime.getStats();
    const boundId = this.getBound('q');
    return this.abilities.map((ability) => {
      const canBind = ability.canBind(stats);
      return {
        id: ability.id,
        label: ability.label,
        kind: ability.kind,
        description: ability.description,
        bound: ability.id === boundId,
        canBind,
        disabledReason: canBind ? undefined : ability.getDisabledReason?.(stats),
        manaCost: ability.getManaCost
          ? spellCost(ability.getManaCost(), Boolean(this.runtime.getFlag('build.efficient')))
          : undefined,
      };
    });
  }

  getSpellAbilityViews(): readonly ActionAbilityView[] {
    return this.getAbilityViews().filter(
      (ability) =>
        ability.kind === 'spell' &&
        (ability.id === 'arcane-pulse' ||
          ability.id === 'arcane-veil' ||
          ability.id === 'summon-rat-familiar' ||
          this.runtime.knowsSpell(ability.id)),
    );
  }

  bind(slot: ActionSlotId, abilityId: string): ActionSlotUseResult {
    const ability = this.abilities.find((candidate) => candidate.id === abilityId);
    if (!ability) {
      return { ok: false, reason: 'Unknown ability.' };
    }
    const stats = this.runtime.getStats();
    if (!ability.canBind(stats)) {
      return {
        ok: false,
        reason: ability.getDisabledReason?.(stats) ?? 'That ability cannot be bound yet.',
      };
    }
    if (
      ability.kind === 'spell' &&
      !this.runtime.isSpellLoaded(ability.id) &&
      !this.runtime.selectSpellForCasting?.(ability.id)
    ) {
      return { ok: false, reason: 'No spell slot available.' };
    }
    this.saveState({ ...this.getState(), [slot]: ability.id });
    return { ok: true, label: ability.label };
  }

  use(slot: ActionSlotId): ActionSlotUseResult {
    this.ensureDefaultBinding();
    const abilityId = this.getBound(slot);
    if (!abilityId) {
      return {
        ok: false,
        reason: `No ${getPrimaryBindingLabelForDisplay('ability.primary')} ability bound. Open Spells to bind one.`,
      };
    }
    const ability = this.abilities.find((candidate) => candidate.id === abilityId);
    if (!ability) {
      return {
        ok: false,
        reason: `Bound ${getPrimaryBindingLabelForDisplay('ability.primary')} ability is missing.`,
      };
    }
    return ability.use(this.runtime.getStats());
  }

  private getState(): ActionSlotState {
    return readActionSlotState((key) => this.runtime.getFlag(key));
  }

  private saveState(state: ActionSlotState): void {
    this.runtime.setFlag(ACTION_SLOT_FLAG, state);
  }
}
