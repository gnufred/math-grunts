import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameSession } from '../src/game/session.ts';
import { SessionLoop } from '../src/game/session-loop.ts';
import { parseClientMessage } from '../src/shared/protocol.ts';
import { expectPresent } from './expect-present.ts';

const host = 'host';
const guest = 'guest';
const reserved = 'reserved';
const seed = () => 517;

void test('the host fills open seats only at launch and keeps reconnecting human seats reserved', () => {
  const room = new GameSession({ code: 'ABC234', seed });
  for (const id of [host, guest, reserved]) assert.ok(room.addPlayer(id));
  room.command(host, { type: 'contract-format', format: 'side-shooter' });
  assert.equal(parseClientMessage('{"type":"set-autopilot-crew","enabled":"true"}'), null);
  const fill = { type: 'set-autopilot-crew', enabled: true } as const;
  assert.equal(room.command(guest, fill), 'room.error.hostSetsAutopilots');
  room.command(guest, { type: 'ready' });
  const enable = parseClientMessage(JSON.stringify(fill));
  assert.ok(enable?.type === 'set-autopilot-crew');
  assert.equal(room.command(host, enable), undefined);
  assert.equal(room.command(host, { type: 'start' }), 'room.error.crewNotReady');
  assert.equal(room.snapshot(host).players.length, 3);

  room.setConnected(reserved, false);
  room.command(guest, { type: 'ready' });
  assert.equal(room.command(host, { type: 'start' }), undefined);
  const launch = room.snapshot(host);
  assert.equal(launch.players.length, 4);
  assert.equal(launch.leaderId, host);
  assert.deepEqual(launch.players.filter(player => player.autopilot).map(player => player.pilot), ['general']);
  assert.equal(launch.players.find(player => player.id === reserved)?.connected, false);
  assert.ok(room.setConnected(reserved, true));
  assert.equal(room.snapshot(host).players.find(player => player.id === reserved)?.autopilot, undefined);
  room.command(host, { type: 'set-autopilot-crew', enabled: false });
  assert.equal(room.snapshot(host).autopilotCrew, true);
  room.tick(21);
  const result = expectPresent(room.snapshot(host).result);
  assert.equal(result.crewSize, 3);
  assert.equal(result.autopilotCount, 1);
  room.command(host, { type: 'lobby' });
  assert.equal(room.snapshot(host).players.length, 3);
  assert.ok(room.snapshot(host).players.every(player => !player.autopilot));
  assert.ok(room.addPlayer('new-human'));
});

void test('local and socket-style sessions tick the same four ships and keep route authority with the human', () => {
  const create = (code?: string) => {
    const session = new GameSession({ code, seed, autopilotCrew: true });
    session.addPlayer(host);
    session.command(host, { type: 'pilot', pilot: 'tali' });
    session.command(host, { type: 'start' });
    return new SessionLoop(session, 0);
  };
  const local = create();
  const remote = create('ABC234');
  let now = 0;
  const advance = (steps: number) => {
    for (let step = 0; step < steps; step++) {
      local.advance(now + 19);
      local.advance(now + 50);
      remote.advance(now + 50);
      now += 50;
    }
  };
  advance(400);
  const waiting = local.session.snapshot(host);
  assert.equal(waiting.hostId, host);
  assert.equal(waiting.leaderId, host);
  const opening = expectPresent(waiting.dialogue);
  assert.equal(opening.ready, 3);
  assert.equal(opening.total, 4);
  assert.equal(opening.index, 0);
  assert.equal(remote.session.snapshot(host).dialogue?.index, 0);
  const advanceComms = (cards: number) => {
    for (let remaining = cards; remaining > 0; remaining--) {
      for (const { session } of [local, remote]) {
        const dialogue = expectPresent(session.snapshot(host).dialogue);
        session.command(host, { type: 'advance', dialogue: dialogue.id });
      }
      advance(4);
    }
  };
  advanceComms(opening.length);
  advance(166);
  advanceComms(expectPresent(local.session.snapshot(host).dialogue).length);
  advance(10);
  const combat = local.session.snapshot(host);
  const ids = combat.players.filter(player => player.autopilot).map(player => player.id);
  assert.equal(combat.enemies.length, 4);
  assert.ok(ids.every(id => combat.enemies.some(enemy => enemy.targetIds.includes(id))));
  assert.ok(combat.question);
  advance(140);
  const fired = local.session.snapshot(host);
  assert.ok(fired.events.some(event => event.type === 'shot' && event.actorId && ids.includes(event.actorId)));
  assert.ok(fired.events.some(event => event.type === 'impact' && event.targetId && ids.includes(event.targetId)));
  assert.ok(fired.players.some(player => player.autopilot && player.shield < 100));
  const other = remote.session.snapshot(host);
  assert.equal(other.time, fired.time);
  assert.deepEqual(other.players, fired.players);
  assert.deepEqual(other.enemies, fired.enemies);
  assert.deepEqual(other.events, fired.events);
  assert.equal(local.changedSnapshot(host, fired.revision), undefined);

  remote.advance(now + 45000, false);
  remote.advance(now + 45050);
  assert.ok(Math.abs(remote.session.snapshot(host).time - other.time - 0.05) < 1e-8);
});

void test('a human can eject in local play when autopilots still have ships', () => {
  const game = new GameSession({ autopilotCrew: true, seed });
  game.addPlayer(host);
  game.command(host, { type: 'contract-format', format: 'side-shooter' });
  game.command(host, { type: 'contract-grade', grade: 5 });
  game.command(host, { type: 'start' });
  game.tick(4.5);
  const state = game.snapshot(host);
  const me = expectPresent(state.players.find(player => player.id === host));
  assert.equal(me.shield, 0);
  assert.equal(me.inSpacesuit, true);
  assert.equal(state.result, null);
  assert.ok(state.players.some(player => player.autopilot && player.shield > 0));
  game.command(host, { type: 'blaster', firing: true });
  assert.ok(state.events.some(event => event.type === 'down' && event.targetId === host && event.source === 'mine'));
  game.tick(0.35);
  assert.ok(game.snapshot(host).events.some(event => event.type === 'blaster' && event.actorId === host && event.fire?.platform === 'spacesuit'));
});

void test('opting into Fast Math opponents gives them independent questions and tile finishers', () => {
  const game = new GameSession({ autopilotCrew: true, seed });
  game.addPlayer(host);
  assert.equal(game.snapshot(host).autopilotCrew, true);
  game.command(host, { type: 'match-mode', mode: 'fast-math' });
  assert.equal(game.snapshot(host).autopilotCrew, false);
  game.command(host, { type: 'set-autopilot-crew', enabled: true });
  game.command(host, { type: 'start' });
  const start = game.snapshot(host);
  const autopilots = start.players.filter(player => player.autopilot);
  assert.equal(autopilots.length, 3);
  for (const player of autopilots) {
    const board = game.snapshot(player.id);
    assert.notEqual(board.question?.id, start.question?.id);
    assert.ok(board.enemies.every(enemy => start.enemies.every(target => target.id !== enemy.id)));
  }
  game.tick(31);
  const state = game.snapshot(host);
  const match = expectPresent(state.fastMath);
  assert.equal(match.scores.find(score => score.id === host)?.points, 0);
  assert.ok(match.scores.some(score => score.id !== host && score.cleared > 6));
  assert.ok(state.events.every(event => event.actorId === host));
});
