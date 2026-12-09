import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameSession } from '../src/game/session.ts';
import { SessionLoop } from '../src/game/session-loop.ts';
import { SessionPlaytest } from '../scripts/playtest/session.ts';
import type { ContractFormat } from '../src/shared/contract-format.ts';
import { clamp, MAX_SHIELD, PILOTS } from '../src/shared/model.ts';
import { SIDE_SECONDS } from '../src/shared/side-shooter.ts';
import { expectPresent } from './expect-present.ts';

const ids = ['host', 'guest', 'third', 'fourth'];
const [host, guest, reserved] = ids;
const seed = () => 517;

function prepare(game: GameSession, humans: number, format: ContractFormat): void {
  for (const id of ids.slice(0, humans)) assert.ok(game.addPlayer(id));
  game.command(host, { type: 'contract-format', format });
  for (const id of ids.slice(1, humans)) game.command(id, { type: 'ready' });
}

void test('one to four humans launch the same four cockpit slots and a seeded competency per wingmate', () => {
  const layouts = [1, 2, 3, 4].map(count => {
    const game = new GameSession({ code: count > 1 ? 'ABC234' : undefined, seed });
    prepare(game, count, 'side-shooter');
    assert.equal(game.snapshot(host).players.length, count);
    assert.equal(game.command(host, { type: 'start' }), undefined);

    const launch = game.snapshot(host);
    const bots = launch.players.filter(player => player.autopilot !== undefined);
    assert.equal(bots.length, 4 - count);
    assert.ok(bots.every(player => !player.connected && player.shield === MAX_SHIELD));
    assert.equal(launch.leaderId, host);
    assert.deepEqual(launch.players.map(player => player.pilot), Object.keys(PILOTS));
    assert.deepEqual(launch.players.map(player => player.x), [0, -0.75, 0.75, 1.5]);
    assert.ok(bots.every(bot => game.command(bot.id, { type: 'set-paused', paused: true }) === 'room.error.pilotDisconnected'));
    return launch;
  });
  const ratings = layouts.map(launch => launch.players.at(-1)?.autopilot);
  assert.ok(ratings[0] && ratings[0] >= 1 && ratings[0] <= 5);
  assert.deepEqual(ratings, [ratings[0], ratings[0], ratings[0], undefined]);
  for (const layout of layouts) {
    assert.deepEqual(layout.track, layouts[0].track);
    assert.deepEqual(layout.sideShooter?.enemies, layouts[0].sideShooter?.enemies);
    assert.deepEqual(layout.sideShooter?.mathRows, layouts[0].sideShooter?.mathRows);
  }
  const differentRatings = new Set(Array.from({ length: 10 }, (_, index) => {
    const game = new GameSession({ seed: () => 517 + index });
    prepare(game, 1, 'side-shooter');
    game.command(host, { type: 'start' });
    return game.snapshot(host).players.at(-1)?.autopilot;
  }));
  assert.ok(differentRatings.size >= 3);
});

void test('a reserved pilot flies on autopilot through launch, reconnects in place and keeps earned stats', () => {
  const game = new GameSession({ code: 'ABC234', seed });
  prepare(game, 3, 'side-shooter');
  game.command(reserved, { type: 'ready' });
  assert.equal(game.command(host, { type: 'start' }), 'room.error.crewNotReady');
  assert.ok(game.setConnected(reserved, false));
  assert.equal(game.command(host, { type: 'start' }), undefined);

  const seat = () => expectPresent(game.snapshot(host).players.find(player => player.id === reserved));
  assert.equal(seat().connected, false);
  assert.ok(seat().autopilot);
  const rating = seat().autopilot;
  game.tick(7);
  const automated = seat();
  assert.ok(automated.y !== 0);
  assert.ok(game.setConnected(reserved, true));
  assert.equal(seat().autopilot, undefined);
  assert.equal(seat().shield, automated.shield);
  assert.equal(seat().y, automated.y);

  game.setConnected(reserved, false);
  assert.equal(seat().autopilot, rating);
  game.setConnected(reserved, true);
  game.leavePlayer(guest);
  assert.ok(game.snapshot(host).players.find(player => player.id === guest)?.autopilot);
  assert.equal(game.setConnected(guest, true), false);

  game.tick(SIDE_SECONDS * 5);
  const report = expectPresent(game.snapshot(host).result?.report);
  assert.equal(report.pilots.length, 4);
  assert.ok(report.pilots.some(pilot => pilot.id === reserved && pilot.kills > 0));
  assert.ok(report.pilots.some(pilot => pilot.id === guest));
  assert.equal(report.pilots.reduce((sum, pilot) => sum + pilot.kills, 0), game.snapshot(host).result?.kills);
  game.command(host, { type: 'lobby' });
  assert.deepEqual(game.snapshot(host).players.map(player => player.id), [host, reserved]);
  assert.ok(game.addPlayer('new-human'));
});

void test('local and socket-style loops share combat and comms when a human flies without Vesper', () => {
  const create = (code?: string) => {
    const session = new GameSession({ code, seed });
    session.addPlayer(host);
    session.command(host, { type: 'pilot', pilot: 'tali' });
    session.command(host, { type: 'contract-format', format: 'math-challenges' });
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
  const checkParity = () => {
    const flight = (loop: SessionLoop) => ({ ...loop.session.snapshot(host), code: null, runId: null });
    assert.deepEqual(flight(remote), flight(local));
  };
  advance(340);
  const waiting = local.session.snapshot(host);
  assert.equal(waiting.hostId, host);
  assert.equal(waiting.leaderId, host);
  const opening = expectPresent(waiting.dialogue);
  assert.equal(opening.ready, 0);
  assert.equal(opening.total, 1);
  assert.equal(opening.index, 0);
  advance(22);
  assert.equal(local.session.snapshot(host).dialogue?.index, 1);
  checkParity();

  for (let step = 0; step < 1000; step++) {
    for (const { session } of [local, remote]) {
      const dialogue = session.snapshot(host).dialogue;
      if (dialogue) session.command(host, { type: 'advance', dialogue: dialogue.id });
    }
    advance(1);
    if (local.session.snapshot(host).question) break;
  }
  const combat = local.session.snapshot(host);
  const botIds = combat.players.filter(player => player.autopilot).map(player => player.id);
  assert.equal(combat.enemies.length, 4);
  assert.ok(botIds.every(id => combat.enemies.some(enemy => enemy.targetIds.includes(id))));
  assert.ok(combat.question);
  advance(140);
  const fired = local.session.snapshot(host);
  assert.ok(fired.events.some(event => event.type === 'shot' && event.actorId && botIds.includes(event.actorId)));
  assert.ok(fired.events.some(event => event.type === 'impact' && event.targetId && botIds.includes(event.targetId)));
  checkParity();

  local.session.setConnected(host, false);
  local.advance(now + 45000);
  assert.equal(local.session.snapshot(host).time, fired.time);
  local.session.setConnected(host, true);
  local.advance(now + 45050);
  assert.ok(Math.abs(local.session.snapshot(host).time - fired.time - 0.05) < 1e-8);
});

void test('an unplugged racer follows the same track and comes back to the same race position', () => {
  const game = new GameSession({ code: 'ABC234', seed });
  prepare(game, 2, 'race');
  game.command(host, { type: 'start' });
  game.tick(2);
  const racer = () => expectPresent(game.snapshot(host).magneticRace?.racers.find(row => row.id === guest));
  const before = racer().distance;
  assert.ok(game.setConnected(guest, false));
  game.tick(2);
  assert.ok(racer().distance > before + 30);
  const driving = racer();
  assert.ok(game.setConnected(guest, true));
  assert.deepEqual(racer(), driving);
  game.tick(120);
  const rows = expectPresent(game.snapshot(guest).result?.report?.pilots);
  assert.ok(rows.every(row => row.sprint?.place));
});

void test('a human can eject in local play when autopilots still have ships', () => {
  const game = new SessionPlaytest({ mode: 'gallery', seed: seed(), humanCount: 1, route: 'bypass' });
  game.go('room:5');
  const opening = game.status();
  const self = opening.selfId;
  const mine = expectPresent(opening.debris.find(obstacle => obstacle.kind === 'mine'));
  const local = () => expectPresent(game.status().players.find(player => player.id === self));
  assert.ok(local().shield > 0);
  while (local().shield > 0 && game.status().time < mine.at + 0.5) {
    game.send({ type: 'drive', x: 0, y: clamp((mine.y - local().y) * 3, -1, 1) });
    game.step(0.05);
  }
  const state = game.status();
  const me = local();
  assert.equal(me.shield, 0);
  assert.equal(me.inSpacesuit, true);
  assert.equal(state.result, null);
  assert.ok(state.players.some(player => player.autopilot && player.shield > 0));
  game.send({ type: 'blaster', firing: true });
  assert.ok(state.events.some(event => event.type === 'down' && event.targetId === self && event.source === 'mine'));
  game.step(0.35);
  assert.ok(game.status().events.some(event => event.type === 'blaster' && event.actorId === self && event.fire?.platform === 'spacesuit'));
});

void test('autopilots fly and play their Fast Math boards with public shots and private targets', () => {
  const game = new GameSession({ seed });
  game.addPlayer(host);
  game.command(host, { type: 'match-mode', mode: 'fast-math' });
  game.command(host, { type: 'start' });
  const start = game.snapshot(host);
  assert.equal(start.fastMath?.scores.length, 4);
  for (const pilot of start.players.filter(player => player.autopilot)) {
    const board = game.snapshot(pilot.id);
    assert.ok(board.question);
    assert.ok(board.enemies.every(enemy => start.enemies.every(target => target.id !== enemy.id)));
  }
  game.tick(0.5);
  const flying = game.snapshot(host);
  assert.ok(flying.players.filter(player => player.autopilot).every(player => player.y !== 0));
  game.tick(64);
  const state = game.snapshot(host);
  const match = expectPresent(state.fastMath);
  assert.ok(match.finished);
  assert.equal(match.scores.find(score => score.id === host)?.points, 0);
  assert.equal(match.scores.find(score => score.id === host)?.attempted, 4);
  assert.ok(match.scores.some(score => score.id !== host && score.cleared > 6));
  assert.ok(match.scores.every(score => score.attempted >= score.cleared));
  assert.ok(state.events.length > 0);
  assert.ok(state.events.every(event => event.type === 'shot' && event.enemyId === undefined && event.fire));
});
