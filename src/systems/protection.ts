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

export function getCollisionProtection(flags: GameplayFlags): CollisionProtection {
  return {
    cheatImmortal: booleanFlag(flags, 'cheat.immortal'),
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
 * Canonical lethal-hit ordering. Do not add a new death-prevention source
 * without placing it here first.
 *
 * 1. In-step, before the step result is finalized, `SnakeGame.tryFortitudePhoenix`
 *    consumes a phoenix charge — but only when no ward covers the death reason,
 *    because the ward must get its own chance below.
 * 2. Execution deaths (insulted angel / killed by the angel) bypass every
 *    source and clear charges.
 * 3. Ward, then fellowship rescue, then growth (too-big-to-fail /
 *    ablative-mass), then extra-life, then arcane-veil.
 *
 * AuthoritativeDeaths and the scene-local death fallback both follow this
 * order; the ward/fellowship/growth attempts are side-effecting, so each
 * caller tries them in sequence and stops at the first that succeeds.
 */
export const DEATH_PREVENTION_ORDER = [
  'ward',
  'fellowship',
  'growth',
  'extra-life',
  'arcane-veil',
] as const;

export type DeathPreventionSource = (typeof DEATH_PREVENTION_ORDER)[number];

/** First source in canonical order that is currently available, or undefined. */
export function nextAvailableDeathPrevention(
  available: ReadonlySet<DeathPreventionSource>,
): DeathPreventionSource | undefined {
  return DEATH_PREVENTION_ORDER.find((source) => available.has(source));
}

export function getPositiveChargeCount(flags: GameplayFlags, key: string): number {
  const value = flags[key] as { charges?: unknown } | undefined;
  const charges = Number(value?.charges ?? 0);
  return Number.isFinite(charges) ? Math.max(0, charges) : 0;
}
