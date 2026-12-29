export type GameplayFlags = Record<string, unknown>;

export interface CollisionProtection {
  cheatImmortal: boolean;
  invulnerabilityTicks: number;
  phaseTicks: number;
}

function numericFlag(flags: GameplayFlags, key: string): number {
  const value = Number(flags[key] ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function booleanFlag(flags: GameplayFlags, key: string): boolean {
  return Boolean(flags[key]);
}

export function getUnifiedInvulnerabilityTicks(flags: GameplayFlags): number {
  return Math.max(
    0,
    numericFlag(flags, 'fortitude.invulnerabilityTicks'),
    numericFlag(flags, 'player.bulletInvulnTicks'),
  );
}

/** The cheat-only immortality flag; distinct from timed invulnerability. */
export function hasCheatImmortality(flags: GameplayFlags): boolean {
  return booleanFlag(flags, 'cheat.immortal');
}

export function getCollisionProtection(flags: GameplayFlags): CollisionProtection {
  return {
    cheatImmortal: hasCheatImmortality(flags),
    invulnerabilityTicks: getUnifiedInvulnerabilityTicks(flags),
    phaseTicks: Math.max(0, numericFlag(flags, 'traversal.phaseTicks')),
  };
}

export function hasCollisionInvulnerability(flags: GameplayFlags): boolean {
  const protection = getCollisionProtection(flags);
  return (
    protection.cheatImmortal || protection.invulnerabilityTicks > 0 || protection.phaseTicks > 0
  );
}

export function canPhaseThroughBody(flags: GameplayFlags): boolean {
  return hasCollisionInvulnerability(flags);
}

export function canPhaseThroughWalls(
  flags: GameplayFlags,
  safeZonePhaseThroughWalls = false,
): boolean {
  return hasCollisionInvulnerability(flags) || safeZonePhaseThroughWalls;
}

export function canSwimWithoutBreath(flags: GameplayFlags): boolean {
  return booleanFlag(flags, 'equipment.swimmingEnabled') || hasCollisionInvulnerability(flags);
}

/**
 * Lethal-hit ordering (documented, not re-implemented by call sites):
 * 1. Cheat immortality (`hasCheatImmortality`) — callers re-handle instead of dying.
 * 2. Collision protection (`hasCollisionInvulnerability`: timed invulnerability or phase) — no damage.
 * 3. Wards (`tryConsumeWardForDeath`) for ward-eligible reasons.
 * 4. Phoenix charges (`tryFortitudePhoenix`, skill charges before equipment charges).
 * New survival mechanics must slot into this ordering, not intercept death independently.
 */
export interface PhoenixCharges {
  skill: number;
  equipment: number;
  total: number;
}

export type PhoenixChargeSource = 'skill-phoenix' | 'equipment-phoenix';

function chargeCount(value: unknown): number {
  const count = Math.floor(Number(value ?? 0));
  return Number.isFinite(count) ? Math.max(0, count) : 0;
}

/** Phoenix revival charges split by source: `fortitude.phoenix` (skill) and `equipment.phoenixCharges`. */
export function getPhoenixCharges(flags: GameplayFlags): PhoenixCharges {
  const skill = chargeCount(
    (flags['fortitude.phoenix'] as { charges?: unknown } | undefined)?.charges,
  );
  const equipment = chargeCount(flags['equipment.phoenixCharges']);
  return { skill, equipment, total: skill + equipment };
}

/**
 * Consume one Phoenix charge, skill charges before equipment charges (the policy
 * `SnakeGame.tryFortitudePhoenix` previously applied inline). Returns post-consumption
 * counts; `consumedType` is null when there is no charge to consume.
 */
export function consumePhoenixCharge(
  flags: GameplayFlags,
): PhoenixCharges & { consumedType: PhoenixChargeSource | null } {
  const charges = getPhoenixCharges(flags);
  if (charges.skill > 0) {
    return {
      ...charges,
      skill: charges.skill - 1,
      total: charges.total - 1,
      consumedType: 'skill-phoenix',
    };
  }
  if (charges.equipment > 0) {
    return {
      ...charges,
      equipment: charges.equipment - 1,
      total: charges.total - 1,
      consumedType: 'equipment-phoenix',
    };
  }
  return { ...charges, consumedType: null };
}

export function getPositiveChargeCount(flags: GameplayFlags, key: string): number {
  const value = flags[key] as { charges?: unknown } | undefined;
  const charges = Number(value?.charges ?? 0);
  return Number.isFinite(charges) ? Math.max(0, charges) : 0;
}
