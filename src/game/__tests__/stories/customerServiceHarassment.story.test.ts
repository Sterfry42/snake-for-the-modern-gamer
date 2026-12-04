/**
 * Story: pesky big-corp customer-service agents in the wild.
 *
 * They come up to you unprompted, they never help, and the only thing they
 * want is a few minutes of your time for a survey on how they did. The wise
 * old snake's tests are never wrong.
 */
import { describe, expect, it } from 'vitest';
import { createHeadlessScenario } from '../../../test/headless/headlessScenario.js';
import { DEFAULT_CUSTOMER_SERVICE_CONFIG } from '../../../npcs/customerService/customerServiceHarassment.js';

function firstWildRoomId(scenario: ReturnType<typeof createHeadlessScenario>): string {
  const current = scenario.currentRoom();
  if (!current.town && !current.village) {
    return current.id;
  }
  for (let x = -6; x <= 6; x += 1) {
    for (let y = -6; y <= 6; y += 1) {
      const roomId = `${x},0,0`;
      const room = scenario.game.getRoom(roomId);
      if (!room.town && !room.village) {
        return roomId;
      }
    }
  }
  throw new Error('No wild room found near spawn for the customer-service story.');
}

describe('Customer-service harassment story', () => {
  it('a big-corp agent spawns in the wild, walks at the player, and only ever wants a survey', async () => {
    const scenario = createHeadlessScenario({ seed: 'story-customer-service-agent' });
    const roomId = firstWildRoomId(scenario);

    const agent = scenario.game.forceSpawnCustomerServiceAgent(roomId);
    expect(agent).not.toBeNull();
    expect(agent?.corporation.length).toBeGreaterThan(0);

    // The agent exists as a persistent Actor heading straight for the player.
    const actorId = `customer-service:${agent!.id}:1`;
    const actor = scenario.actor(actorId);
    expect(actor.presence?.roomId).toBe(roomId);
    expect(actor.goal).toMatchObject({ kind: 'seekPlayer' });

    // Before the agent reaches the player, it is wandering but not yet prompting.
    const approaching = scenario.game.getCustomerServiceEncounterView();
    expect(approaching).not.toBeNull();
    expect(approaching?.prompted).toBe(false);
    expect(approaching?.agent.id).toBe(agent?.id);

    // Walk the agent up to the player's head: now it comes up unprompted.
    const head = scenario.game.getSnakeBody()[0]!;
    const [roomX, roomY] = roomId.split(',').map(Number);
    const { cols, rows } = scenario.game.config.grid;
    const localHead = {
      x: head.x - (roomX ?? 0) * cols,
      y: head.y - (roomY ?? 0) * rows,
    };
    scenario.placeActor(
      actorId,
      {
        roomId,
        position: { x: localHead.x + 1, y: localHead.y },
        anchor: { x: localHead.x + 1, y: localHead.y },
        materialized: true,
      },
      'story-place-customer-service-agent',
    );

    const view = scenario.game.getCustomerServiceEncounterView();
    expect(view).not.toBeNull();
    expect(view?.prompted).toBe(true);
    expect(view?.line.length).toBeGreaterThan(0);
    // Big corporation, explicitly not mom & pop.
    expect(view?.line).toMatch(/not|never|acquired|litigated|metered|merged|meter/i);

    // Idle players get spammed with semi-random dialogue and a higher bar.
    const beforeTick = scenario.game.getCustomerServiceEncounterView()!;
    const idleTick = scenario.game.tickCustomerServiceHarassment(
      Date.now() + DEFAULT_CUSTOMER_SERVICE_CONFIG.idleInterjectionMs + 1,
    );
    expect(idleTick.interjected).toBe(true);
    const afterTick = scenario.game.getCustomerServiceEncounterView()!;
    expect(afterTick.line).not.toBe(beforeTick.line);

    // Spam clicking Next eventually frees the player... right into a survey.
    const startedAt = Date.now();
    let outcome = scenario.game.pressCustomerServiceNext(startedAt);
    let clicks = 1;
    while (outcome.status === 'advance') {
      outcome = scenario.game.pressCustomerServiceNext(startedAt + clicks * 10);
      clicks += 1;
      expect(clicks).toBeLessThanOrEqual(64);
    }
    expect(outcome.status).toBe('escaped');
    if (outcome.status !== 'escaped') {
      throw new Error('Expected the spam-clicking player to escape into the survey.');
    }
    expect(outcome.encounter.surveyLines.join(' ')).toMatch(/survey/i);
    expect(outcome.encounter.agent.corporation).toMatch(
      /consortium|holdings|conglomerate|megacorp|worldwide|PLC|telecom|airways|group|network/i,
    );

    // After escaping there is no more harassment dialog, only the survey tail.
    expect(scenario.game.getCustomerServiceEncounterView()).toBeNull();
    scenario.game.finishCustomerServiceSurvey();
    expect(scenario.game.getCustomerServiceEncounterView()).toBeNull();

    scenario.assertWorldIntegrity();
  });

  it('never spawns customer-service agents in towns or villages', () => {
    const scenario = createHeadlessScenario({ seed: 'story-customer-service-no-towns' });
    const current = scenario.currentRoom();
    if (current.town || current.village) {
      expect(scenario.game.forceSpawnCustomerServiceAgent(current.id)).toBeNull();
    } else {
      // Find any generated town room and verify the bouncer at the door.
      let townRoomId: string | null = null;
      for (let x = -20; x <= 20 && townRoomId === null; x += 1) {
        for (let y = -20; y <= 20; y += 1) {
          const candidate = `${x},${y},0`;
          const room = scenario.game.getRoom(candidate);
          if (room.town || room.village) {
            townRoomId = candidate;
            break;
          }
        }
      }
      if (townRoomId) {
        expect(scenario.game.forceSpawnCustomerServiceAgent(townRoomId)).toBeNull();
      }
    }
    scenario.assertWorldIntegrity();
  });
});
