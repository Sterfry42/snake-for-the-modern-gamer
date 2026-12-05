/**
 * Customer-Service Harassment unit tests.
 * The wise old snake's tests are never wrong, and these were measured twice.
 */
import { describe, expect, it } from 'vitest';
import {
  CustomerServiceHarassment,
  DEFAULT_CUSTOMER_SERVICE_CONFIG,
} from '../customerServiceHarassment.js';
import { CUSTOMER_SERVICE_AGENT_CATALOG } from '../customerServiceContent.js';
import type { CustomerServiceAgent } from '../customerServiceTypes.js';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

const agent: CustomerServiceAgent = CUSTOMER_SERVICE_AGENT_CATALOG[0]!;

describe('CustomerServiceHarassment', () => {
  it('starts an encounter with a bounded click requirement and an opening line', () => {
    const harassment = new CustomerServiceHarassment();
    const encounter = harassment.start(agent, 1_000, seededRng(42));

    expect(encounter.clicksRequired).toBeGreaterThanOrEqual(
      DEFAULT_CUSTOMER_SERVICE_CONFIG.baseClicksMin,
    );
    expect(encounter.clicksRequired).toBeLessThanOrEqual(
      DEFAULT_CUSTOMER_SERVICE_CONFIG.baseClicksMax,
    );
    expect(encounter.currentLine.length).toBeGreaterThan(0);
    expect(encounter.escaped).toBe(false);
    expect(harassment.activeEncounter).toBe(encounter);
  });

  it('refuses to stack a second agent on top of an active one', () => {
    const harassment = new CustomerServiceHarassment();
    harassment.start(agent, 0, seededRng(1));
    const second = harassment.start(CUSTOMER_SERVICE_AGENT_CATALOG[1]!, 1, seededRng(2));
    expect(second.agent.id).toBe(CUSTOMER_SERVICE_AGENT_CATALOG[0]!.id);
  });

  it('requires spam clicking Next to escape, and the only reward is a survey', () => {
    const harassment = new CustomerServiceHarassment();
    const encounter = harassment.start(agent, 0, seededRng(7));
    const required = encounter.clicksRequired;

    let outcome = harassment.pressNext(10, seededRng(8));
    let clicks = 1;
    while (outcome.status === 'advance') {
      outcome = harassment.pressNext(10 + clicks * 10, seededRng(9));
      clicks += 1;
    }

    expect(clicks).toBe(required);
    expect(outcome.status).toBe('escaped');
    if (outcome.status !== 'escaped') {
      throw new Error('Expected the spam-clicking player to escape into the survey.');
    }
    expect(outcome.encounter.escaped).toBe(true);
    expect(outcome.encounter.surveyLines.length).toBeGreaterThan(0);
    expect(outcome.encounter.surveyLines.join(' ')).toMatch(/survey/i);
    expect(harassment.pressNext(999, seededRng(3)).status).toBe('no-encounter');
  });

  it('spams semi-random dialogue and raises the bar when the player dawdles', () => {
    const harassment = new CustomerServiceHarassment();
    const encounter = harassment.start(agent, 0, seededRng(11));
    const requiredBefore = encounter.clicksRequired;

    const fresh = harassment.tick(
      DEFAULT_CUSTOMER_SERVICE_CONFIG.idleInterjectionMs - 1,
      seededRng(12),
    );
    expect(fresh.interjected).toBe(false);

    const interrupted = harassment.tick(
      DEFAULT_CUSTOMER_SERVICE_CONFIG.idleInterjectionMs + 1,
      seededRng(13),
    );
    expect(interrupted.interjected).toBe(true);
    expect(interrupted.line).toBe(encounter.currentLine);
    expect(encounter.interjections).toBe(1);
    expect(encounter.clicksRequired).toBe(requiredBefore + 1);

    const second = harassment.tick(
      DEFAULT_CUSTOMER_SERVICE_CONFIG.idleInterjectionMs * 2 + 1,
      seededRng(14),
    );
    expect(second.interjected).toBe(true);
    expect(encounter.interjections).toBe(2);
    expect(encounter.clicksRequired).toBe(requiredBefore + 2);
  });

  it('does not spam an escaped agent', () => {
    const harassment = new CustomerServiceHarassment();
    const encounter = harassment.start(agent, 0, seededRng(21));
    for (let index = 0; index < encounter.clicksRequired + 4; index += 1) {
      harassment.pressNext(index * 10, seededRng(22));
    }
    expect(encounter.escaped).toBe(true);
    const tick = harassment.tick(999_999, seededRng(23));
    expect(tick.interjected).toBe(false);
    expect(tick.line).toBeNull();
  });

  it('abandons the encounter when the player walks away', () => {
    const harassment = new CustomerServiceHarassment();
    harassment.start(agent, 0, seededRng(31));
    const outcome = harassment.tick(10, seededRng(32), { abandoned: true });
    expect(outcome.abandoned).toBe(true);
    expect(harassment.activeEncounter).toBeNull();
  });

  it('clear() removes any encounter', () => {
    const harassment = new CustomerServiceHarassment();
    harassment.start(agent, 0, seededRng(41));
    harassment.clear();
    expect(harassment.activeEncounter).toBeNull();
    expect(harassment.pressNext(0, seededRng(42)).status).toBe('no-encounter');
  });
});
