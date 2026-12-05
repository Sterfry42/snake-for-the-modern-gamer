/**
 * Customer-Service Harassment State Machine
 *
 * Headless, Phaser-free, deterministic: the player must spam-click Next to
 * escape, or the agent keeps firing semi-random dialogue at them. The agent
 * never helps with anything; the survey is the whole product.
 * The wise old snake's tests are never wrong, and neither are these.
 */
import {
  buildSurveyLines,
  pickInterjectionLine,
  pickOpeningLine,
} from './customerServiceContent.js';
import type {
  CustomerServiceAgent,
  CustomerServiceEncounter,
  CustomerServiceNextOutcome,
  CustomerServiceTickOutcome,
} from './customerServiceTypes.js';

export interface CustomerServiceHarassmentConfig {
  /** Minimum Next clicks required to escape (before interjection penalties). */
  readonly baseClicksMin: number;
  /** Maximum Next clicks required to escape (before interjection penalties). */
  readonly baseClicksMax: number;
  /** Idle time after which the agent fires another semi-random line. */
  readonly idleInterjectionMs: number;
  /** Extra clicks the agent demands every time it interrupts you. */
  readonly clicksPerInterjection: number;
}

export const DEFAULT_CUSTOMER_SERVICE_CONFIG: CustomerServiceHarassmentConfig = {
  baseClicksMin: 10,
  baseClicksMax: 16,
  idleInterjectionMs: 2_000,
  clicksPerInterjection: 1,
};

export class CustomerServiceHarassment {
  private encounter: CustomerServiceEncounter | null = null;

  private readonly config: CustomerServiceHarassmentConfig;

  constructor(config: Partial<CustomerServiceHarassmentConfig> = {}) {
    this.config = { ...DEFAULT_CUSTOMER_SERVICE_CONFIG, ...config };
  }

  get activeEncounter(): CustomerServiceEncounter | null {
    return this.encounter;
  }

  start(
    agent: CustomerServiceAgent,
    nowMs: number,
    rng: () => number,
    openingLine?: string,
  ): CustomerServiceEncounter {
    if (this.encounter) {
      return this.encounter;
    }
    const { baseClicksMin, baseClicksMax } = this.config;
    const span = Math.max(0, baseClicksMax - baseClicksMin);
    this.encounter = {
      agent,
      startedAtMs: nowMs,
      clicksRequired: baseClicksMin + Math.floor(Math.abs(rng()) * (span + 1)),
      clicksClicked: 0,
      interjections: 0,
      lastInteractionAtMs: nowMs,
      currentLine: openingLine ?? pickOpeningLine(agent, rng),
      surveyLines: buildSurveyLines(),
      escaped: false,
    };
    return this.encounter;
  }

  pressNext(nowMs: number, rng: () => number): CustomerServiceNextOutcome {
    const encounter = this.encounter;
    if (!encounter || encounter.escaped) {
      return { status: 'no-encounter' };
    }
    encounter.clicksClicked += 1;
    encounter.lastInteractionAtMs = nowMs;
    if (encounter.clicksClicked >= encounter.clicksRequired) {
      encounter.escaped = true;
      return { status: 'escaped', encounter };
    }
    encounter.currentLine = pickInterjectionLine(encounter.agent, rng, encounter.currentLine);
    return { status: 'advance', encounter };
  }

  /**
   * Per-frame tick: when the player has been idle too long, the agent fires
   * another semi-random line and demands one extra click. Dawdling makes the
   * escape harder, which is exactly what a real corporation would do.
   */
  tick(
    nowMs: number,
    rng: () => number,
    options: { abandoned?: boolean } = {},
  ): CustomerServiceTickOutcome {
    const encounter = this.encounter;
    if (!encounter || encounter.escaped) {
      return { interjected: false, abandoned: Boolean(options.abandoned), line: null };
    }
    if (options.abandoned) {
      this.encounter = null;
      return { interjected: false, abandoned: true, line: null };
    }
    const idleFor = nowMs - encounter.lastInteractionAtMs;
    if (idleFor < this.config.idleInterjectionMs) {
      return { interjected: false, abandoned: false, line: null };
    }
    encounter.interjections += 1;
    encounter.clicksRequired += this.config.clicksPerInterjection;
    encounter.lastInteractionAtMs = nowMs;
    encounter.currentLine = pickInterjectionLine(encounter.agent, rng, encounter.currentLine);
    return { interjected: true, abandoned: false, line: encounter.currentLine };
  }

  /** The player got away; keep the escaped encounter around for the survey tail. */
  retainEscapedForSurvey(): CustomerServiceEncounter | null {
    return this.encounter?.escaped ? this.encounter : null;
  }

  dismiss(): void {
    this.encounter = null;
  }

  clear(): void {
    this.dismiss();
  }
}
