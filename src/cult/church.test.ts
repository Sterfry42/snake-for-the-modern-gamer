import { drainAchievementEvents } from '../session/AuthoritativeAchievements.js';
import { describe, expect, it } from 'vitest';
import { SnakeGame } from '../game/snakeGame.js';
import { defaultGameConfig } from '../config/gameConfig.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import leftBehind from '../quests/definitions/leftBehind.js';
import { AuthoritativeGameSession } from '../session/AuthoritativeGameSession.js';
import { SceneReadReplica } from '../session/SceneReadReplica.js';
import { createBaseActor } from '../actors/actorFactory.js';
import { createActorPresence } from '../actors/actorPresence.js';
import { parseRoomId } from '../world/roomAddress.js';
import { clearRuinSite } from '../world/ruins.js';
import { isClientCommand } from '../session/gameProtocol.js';
import { churchLine, altar, destination, founders, founding, questId, symbols } from './church.js';
import { beginSermon, speak, growth, statement, seconds } from './sermon.js';

function makeGame() {
  const registry = new QuestRegistry();
  registry.register(leftBehind);
  const game = new SnakeGame({ ...defaultGameConfig, rng: { seed: 'bell' } }, registry);
  game.reset();
  return game;
}
describe('church', () => {
  it('assigns a repeatable destination five to seven rooms away and validates founding commands', () => {
    for (let i = 0; i < 100; i++) {
      const room = destination(String(i), '-8,4,0');
      expect(destination(String(i), '-8,4,0')).toBe(room);
      const { x, y } = parseRoomId(room);
      expect([5, 6, 7]).toContain(Math.abs(x + 8) + Math.abs(y - 4));
    }
    for (const s of symbols)
      expect(founding('found:' + s + ':The Choir')).toEqual({ symbol: s, name: 'The Choir' });
    for (const optionId of [
      'found:eye:   ',
      'found:bad:X',
      'found:eye:<b>',
      'say:0:9',
      'say:1:2:3',
      'invite:',
    ])
      expect(
        isClientCommand({
          type: 'worldInteraction',
          action: 'church',
          playerId: 'alice',
          optionId,
        }),
      ).toBe(false);
  });
  it('rewards a coherent build, reacts to contradiction, and grants a breather', () => {
    let s = beginSermon('bell', 2, 3);
    expect(speak(s, 3).vibe).toBeLessThan(0);
    for (let i = 0; i < 4; i++) s = speak(s, 0);
    expect(speak(s, 3).vibe).toBeGreaterThan(s.vibe);
    expect(seconds(speak(s, 1))).toBe(10);
    expect(speak(s, 2).vibe).toBeGreaterThan(speak(s, 1).vibe);
    expect(speak(s, 4).reaction).toBe('silence');
    for (let i = 4; i < 10; i++) s = speak(s, 0);
    expect(seconds(s)).toBe(5);
    expect(growth(s)).toBe(1.4);
    expect(beginSermon('bell', 2, 60).attendance).toBeGreaterThan(s.attendance);
    expect(statement(s).opening).not.toContain('cult_');
  });
  it('restores a generated church, persists the quest and seats three real actors, then locks the daily sermon', () => {
    const game = makeGame();
    const id = '419,18,0';
    const room = game.getRoom(id);
    const site = room.ruins!.find((r) => r.kind === 'church')!;
    const p = altar(site);
    expect(game.churchAction('found:eye:Choir').ok).toBe(false);
    game.placeSnakeBodyAtLocal(id, p, { x: 0, y: -1 });
    expect(game.churchAction('loot').ok).toBe(true);
    expect(game.churchAction('loot').ok).toBe(false);
    expect(game.churchAction('found:eye:Choir')).toMatchObject({ ok: true });
    expect(game.churchAction('found:sun:Other').ok).toBe(false);
    expect(game.churchAction('preach').ok).toBe(false);
    expect(Object.values(room.ruinDecorations!).filter((r) => r.variant === 'eye')).toHaveLength(2);
    expect(clearRuinSite(room, site.id)).toBe(false);
    const next = makeGame();
    expect(next.loadFromSaveData(game.getSaveData())).toBe(true);
    expect(next.getRoom(id).ruins?.[0].condition).toBe('intact');
    const target = next.getQuestObjectiveSummaries(questId)[0].roomId;
    expect(target).toBe('416,21,0');
    const elias = next.getActorSystem().getActor(founders[0])!;
    expect(elias.presence?.roomId).toBe(target);
    const invite = 'invite:' + elias.id;
    expect(next.churchAction(invite).ok).toBe(false);
    next.placeSnakeBodyAtLocal(target, elias.presence!.position, { x: 0, y: 1 });
    expect(next.churchAction(invite)).toMatchObject({ ok: true });
    expect(next.getCompletedQuestIds()).toContain(questId);
    expect(next.churchAction(invite).ok).toBe(false);
    next.placeSnakeBodyAtLocal(id, p, { x: 0, y: -1 });
    for (const actor of founders)
      expect(next.getActorsInCurrentRoom().some((a) => a.id === actor)).toBe(true);
    expect(next.getNearbyChurch()?.home?.popularity).toBe(3);
    expect(next.churchAction('preach').sermon?.turn).toBe(0);
    expect(next.churchAction('say:2:0').ok).toBe(false);
    for (let i = 0; i < 10; i++) expect(next.churchAction('say:' + i + ':0').ok).toBe(true);
    expect(next.getNearbyChurch()?.home?.popularity).toBeCloseTo(4.2);
    expect(drainAchievementEvents(next)).not.toContainEqual({ type: 'cult:flock' });
    const after = makeGame();
    expect(after.loadFromSaveData(next.getSaveData())).toBe(true);
    after.placeSnakeBodyAtLocal(id, p, { x: 0, y: -1 });
    expect(after.getNearbyChurch()?.home?.members).toEqual(founders);
    expect(after.churchAction('preach').ok).toBe(false);
    const actor = createBaseActor({
      id: 'visitor',
      displayName: 'Bea',
      kind: 'civilian',
      role: 'resident',
      personality: ['religious'],
      species: 'human',
      thickness: 'medium',
      currentRoomId: id,
    });
    after.getActorSystem().registry.upsert(actor);
    after
      .getActorSystem()
      .setPresence(
        actor.id,
        createActorPresence({ roomId: id, position: { x: p.x + 1, y: p.y } }),
        'visit',
      );
    expect(after.churchAction('invite:visitor').ok).toBe(true);
    expect(after.churchAction('invite:visitor').ok).toBe(false);
    expect(after.getNearbyChurch()?.home?.popularity).toBeCloseTo(5.2);
    const skeptic = createBaseActor({
      id: 'skeptic',
      displayName: 'Lou',
      kind: 'civilian',
      role: 'resident',
      species: 'human',
      thickness: 'medium',
      personality: ['paranoid'],
      currentRoomId: id,
    });
    after.getActorSystem().registry.upsert(skeptic);
    after
      .getActorSystem()
      .setPresence(
        skeptic.id,
        createActorPresence({ roomId: id, position: { x: p.x - 1, y: p.y } }),
        'visit',
      );
    expect(after.churchAction('invite:skeptic').ok).toBe(false);
    expect(after.getNearbyChurch()!.home!.declined?.['npc:skeptic']).toBe(
      after.getAtmosphereState().worldDay + 3,
    );
    expect(after.churchAction('invite:skeptic').ok).toBe(false);
    expect(after.getNearbyChurch()!.home!.popularity).toBeCloseTo(5.2);
    const home = after.getNearbyChurch()!.home!;
    home.popularity = 16;
    delete home.sermonDay;
    expect(after.churchAction('preach').sermon?.attendance).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < 10; i++) expect(after.churchAction('say:' + i + ':0').ok).toBe(true);
    expect(drainAchievementEvents(after)).toContainEqual({ type: 'cult:flock' });
  }, 15000);
  it('lets a long snake reverse through the restored door one step at a time', async () => {
    const game = makeGame();
    const session = new AuthoritativeGameSession({ game });
    const playerId = session.registerConnection('church-trail', 'Ada');
    const id = '419,18,0';
    const site = game.getRoom(id).ruins!.find((r) => r.kind === 'church')!;
    const p = altar(site);
    game.growSnake(31);
    game.placeSnakeBodyAtLocal(id, p, { x: 0, y: -1 });
    expect(game.churchAction('found:sun:Choir').ok).toBe(true);
    const length = game.getSnakeBody().length;
    expect(length).toBeGreaterThan(30);
    const health = game.getPlayerHealth().current;
    const start = game.getSnakeBody()[0].y;
    for (let dy = 1; dy <= site.bounds.top + site.bounds.height - p.y; dy++) {
      if (dy % 3 === 0) await new Promise((resolve) => setTimeout(resolve, 380));
      expect(
        await session.executeCommand({ type: 'manualStep', playerId, direction: { x: 0, y: 1 } }),
      ).toMatchObject({ ok: true });
      expect(game.getSnakeBody()[0].y).toBe(start + dy);
    }
    expect(game.getSnakeBody()).toHaveLength(length);
    expect(game.getPlayerHealth().current).toBe(health);
  }, 15000);
  it('publishes the repaired church to a read replica and restricts invitations to its founder', async () => {
    const game = makeGame();
    const session = new AuthoritativeGameSession({ game });
    const alice = session.registerConnection('church-a', 'Alice');
    const bob = session.registerConnection('church-b', 'Bob');
    const roomId = '419,18,0';
    game.placeSnakeBodyAtLocal(roomId, { x: 11, y: 9 }, { x: 0, y: -1 });
    const command = {
      type: 'worldInteraction',
      action: 'church',
      playerId: alice,
      optionId: 'found:coil:Coil Chorus',
    } as const;
    expect(isClientCommand(command)).toBe(true);
    expect(await session.executeCommand(command)).toMatchObject({ ok: true });
    const registry = new QuestRegistry();
    registry.register(leftBehind);
    const replica = new SceneReadReplica(defaultGameConfig, registry, session.getSnapshot(alice));
    expect(replica.game.getNearbyChurch()?.home?.name).toBe('Coil Chorus');
    expect(replica.game.getChurchInvite(founders[0])).toBe('disciple');
    expect(replica.game.getQuestSubtasks(questId)[0]).toContain('416,21,0');
    const at = game.getActorSystem().getActor(founders[0])!.presence!;
    game.runForPlayer(bob, () =>
      game.placeSnakeBodyAtLocal(at.roomId, at.position, { x: 0, y: 1 }),
    );
    expect(
      await session.executeCommand({
        ...command,
        playerId: bob,
        optionId: 'invite:' + founders[0],
      }),
    ).toMatchObject({ ok: false });
    game.placeSnakeBodyAtLocal(
      at.roomId,
      { ...at.position, y: at.position.y + 1 },
      { x: 0, y: -1 },
    );
    session.refreshSnapshot();
    replica.hydrate(session.getSnapshot(alice));
    expect(replica.game.getPresentActorRenderProfilesForRoom().map((p) => p.actorId)).toContain(
      founders[0],
    );
    expect(
      await session.executeCommand({ ...command, optionId: 'invite:' + founders[0] }),
    ).toMatchObject({ ok: true });
    replica.hydrate(session.getSnapshot(alice));
    expect(replica.game.getPresentActorRenderProfilesForRoom().map((p) => p.actorId)).not.toContain(
      founders[0],
    );
    game.placeSnakeBodyAtLocal(roomId, { x: 11, y: 9 }, { x: 0, y: -1 });
    expect(game.getNpcBark('resident', founders[0]).id).toBe('church-greeting');
    const cult = game.getNearbyChurch()!.home!;
    for (const kind of ['talk', 'bark'] as const) {
      expect(churchLine(cult, 'visitor', kind, 0)).toBeUndefined();
      const lines = [3, 5, 10].map((popularity) =>
        churchLine({ ...cult, popularity }, founders[0], kind, 0),
      );
      expect(new Set(lines).size).toBe(3);
      expect(lines).not.toContain(undefined);
    }
  }, 15000);
});
