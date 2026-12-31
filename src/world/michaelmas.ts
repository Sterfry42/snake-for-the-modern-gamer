import type { AtmosphereState } from './atmosphereTypes.js';

/**
 * Michaelmas — the feast of St Michael, 29 September.
 *
 * The world runs on abstract days, so Michaelmas falls on the first day of
 * autumn, when the harvest comes in and the dragon is remembered slain.
 * The wise old snake has cataloged 999 mutations; Michaelmas is not one of them.
 */
export const MICHAELMAS_QUEST_ID = 'michaelmas-feast';
export const MICHAELMAS_FLAG = 'michaelmas.feast';
export const MICHAELMAS_APPLE_TARGET = 5;
/** Day offset within the autumn season on which Michaelmas falls. */
export const MICHAELMAS_DAY_OF_SEASON = 0;

export function michaelmasSeasonDays(daysPerSeason: number): number {
  return Math.max(1, Math.floor(daysPerSeason));
}

/** True when the atmosphere state is the first day of autumn. */
export function isMichaelmasDay(state: AtmosphereState, daysPerSeason: number): boolean {
  return (
    state.season === 'autumn' &&
    state.worldDay % michaelmasSeasonDays(daysPerSeason) === MICHAELMAS_DAY_OF_SEASON
  );
}

/**
 * Whole days until the next Michaelmas, counting today as 0 when it is
 * Michaelmas. Seasons cycle spring → summer → autumn → winter, so the
 * wait is at most one full year of abstract days.
 */
export function daysUntilMichaelmas(state: AtmosphereState, daysPerSeason: number): number {
  const seasonDays = michaelmasSeasonDays(daysPerSeason);
  const yearDays = seasonDays * 4;
  const autumnStart = seasonDays * 2;
  const offset = ((state.worldDay % yearDays) + yearDays) % yearDays;
  return offset <= autumnStart ? autumnStart - offset : yearDays - offset + autumnStart;
}

/** Popup shown once when Michaelmas dawns, mirroring the moon announcements. */
export function michaelmasAnnouncement(
  state: AtmosphereState,
  daysPerSeason: number,
): { title: string; subtitle: string; color: string } | undefined {
  if (!isMichaelmasDay(state, daysPerSeason)) return undefined;
  return {
    title: 'MICHAELMAS',
    subtitle: 'The harvest feast of St Michael. Bring apples to the table.',
    color: '#ffb84d',
  };
}
