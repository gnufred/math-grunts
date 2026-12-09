import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameSession } from '../src/game/session.ts';
import { FAST_MATH_MISS_DAMAGE, FAST_MATH_SECONDS, FAST_MATH_TARGETS } from '../src/shared/fast-math.ts';
import type { FastMathTier } from '../src/shared/fast-math.ts';
import type { NumberTarget } from '../src/shared/number-target.ts';
import { parseClientMessage } from '../src/shared/protocol.ts';
import { targetRoll } from '../src/shared/ship-roll.ts';
import { expectPresent } from './expect-present.ts';
import { solve } from './solve.ts';

const ids = ['one', 'two', 'three', 'four'];

function open(...tiers: FastMathTier[]): GameSession {
  const game = new GameSession({ code: tiers.length > 1 ? 'ABC234' : undefined, seed: () => 517 });
  for (const id of ids.slice(0, tiers.length)) assert.ok(game.addPlayer(id));
  assert.equal(game.command(ids[0], { type: 'match-mode', mode: 'fast-math' }), undefined);
  for (const [index, tier] of tiers.entries()) {
    game.command(ids[index], { type: 'fast-math-tier', tier });
    if (index !== 0) game.command(ids[index], { type: 'ready' });
  }
  assert.equal(game.command(ids[0], { type: 'start' }), undefined);
  return game;
}

function tileRows(target: NumberTarget, row: number[] = []): number[][] {
  if (row.length === target.operators.length + 1) return [row];
  return target.tiles.filter(tile => !row.includes(tile)).flatMap(tile => tileRows(target, [...row, tile]));
}

function tileExpression(target: NumberTarget, row: number[]): string {
  const [first, second, third] = row;
  const pair = `${first} ${target.operators[0]} ${second}`;
  return target.operators[1] ? `${pair} ${target.operators[1]} ${third}` : pair;
}

function clear(game: GameSession, id: string, count = 1): void {
  for (let shot = 0; shot < count; shot++) {
    const question = expectPresent(game.snapshot(id).question);
    const target = question.numberTarget;
    const values = target ? expectPresent(tileRows(target).find(row =>
      solve(tileExpression(target, row)) === String(target.goal))).map(String) : question.expressions.map(solve);
    game.command(id, { type: 'answer', question: question.id, values });
  }
}

function score(game: GameSession, id: string) {
  return expectPresent(game.snapshot(id).fastMath?.scores.find(pilot => pilot.id === id));
}

void test('Fast Math launch authority and per-pilot targets survive invalid or stale submissions', () => {
  assert.deepEqual(parseClientMessage('{"type":"match-mode","mode":"fast-math"}'), { type: 'match-mode', mode: 'fast-math' });
  assert.equal(parseClientMessage('{"type":"fast-math-tier","tier":"max"}'), null);
  const game = new GameSession({ code: 'ABC234', seed: () => 517 });
  for (const id of ids.slice(0, 2)) assert.ok(game.addPlayer(id));
  assert.equal(game.command(ids[1], { type: 'match-mode', mode: 'fast-math' }), 'room.error.hostSetsMode');
  game.command(ids[0], { type: 'pilot', pilot: 'molt' });
  game.command(ids[1], { type: 'ready' });
  game.command(ids[0], { type: 'match-mode', mode: 'fast-math' });
  assert.equal(game.command(ids[0], { type: 'start' }), 'room.error.crewNotReady');
  for (const id of ids.slice(0, 2)) game.command(id, { type: 'fast-math-tier', tier: 'standard' });
  game.command(ids[1], { type: 'ready' });
  assert.equal(game.command(ids[0], { type: 'start' }), undefined);

  const first = game.snapshot(ids[0]);
  const second = game.snapshot(ids[1]);
  const own = expectPresent(first.question);
  const other = expectPresent(second.question);
  assert.equal(first.flightMode, 'fast-math');
  assert.equal(first.enemies.length, 6);
  assert.deepEqual(own.expressions, other.expressions);
  assert.ok(first.enemies.every(enemy => second.enemies.every(target => target.id !== enemy.id)));
  game.command(ids[0], { type: 'answer', question: other.id, values: other.expressions.map(solve) });
  assert.equal(score(game, ids[0]).points, 0);
  clear(game, ids[0]);
  game.command(ids[0], { type: 'answer', question: own.id, values: own.expressions.map(solve) });
  assert.equal(score(game, ids[0]).points, 2);
  assert.deepEqual(game.snapshot(ids[1]).question, other);
  assert.deepEqual(game.snapshot(ids[1]).enemies, second.enemies);
  const shot = expectPresent(game.snapshot(ids[0]).events.find(event => event.type === 'shot'));
  assert.equal(shot.enemyId, own.targetId);
  assert.deepEqual(game.snapshot(ids[1]).events, [{ id: shot.id, type: 'shot', actorId: ids[0], fire: shot.fire }]);
  clear(game, ids[0], 5);
  assert.equal(game.snapshot(ids[0]).enemies.length, 6);
  assert.ok(game.snapshot(ids[0]).enemies.every(enemy => first.enemies.every(target => target.id !== enemy.id)));
});

void test('Fast Math shares real crew poses while shield and math progress belong to each board', () => {
  const [pilot, wingmate] = ids;
  const game = open('basic', 'standard');
  const launch = game.snapshot(pilot);
  assert.equal(launch.players.length, 4);
  assert.equal(new Set(launch.players.map(member => member.x)).size, 4);
  const crew = (id: string) => expectPresent(game.snapshot(wingmate).players.find(member => member.id === id));
  const initialWingmate = crew(wingmate);
  game.command(pilot, { type: 'drive', x: 1, y: 0 });
  game.command(wingmate, { type: 'drive', x: 0, y: 1, roll: -1 });
  game.tick(3);
  assert.ok(crew(pilot).x > 5 && crew(pilot).x < 9);
  assert.ok(crew(wingmate).y > initialWingmate.y);
  assert.equal(crew(wingmate).roll, targetRoll(-1));
  assert.deepEqual(game.snapshot(pilot).players, game.snapshot(wingmate).players);
  assert.deepEqual(game.snapshot(pilot).question, launch.question);
  assert.equal(crew(pilot).shield, 100);
  assert.equal(score(game, pilot).attempted, 0);

  clear(game, wingmate, FAST_MATH_TARGETS);
  assert.equal(score(game, wingmate).status, 'cleared');
  const top = crew(wingmate).y;
  game.command(wingmate, { type: 'drive', x: 0, y: -1 });
  for (let miss = 0; miss < 4; miss++) {
    const question = expectPresent(game.snapshot(pilot).question);
    game.command(pilot, { type: 'answer', question: question.id, values: ['-9999'] });
  }
  const stopped = crew(pilot);
  assert.equal(stopped.shield, 0);
  game.command(pilot, { type: 'drive', x: -1, y: 0 });
  game.tick(0.25);
  assert.deepEqual(crew(pilot), stopped);
  assert.ok(crew(wingmate).y < top);
});

void test('advanced points can beat an earlier clear and an idle pilot cannot prolong a round', () => {
  const game = open('basic', 'expert', 'basic', 'basic');
  game.tick(2);
  clear(game, ids[0], FAST_MATH_TARGETS);
  assert.equal(score(game, ids[0]).status, 'cleared');
  assert.equal(score(game, ids[0]).points, 18);
  assert.equal(game.snapshot(ids[0]).phase, 'flying');
  assert.equal(game.snapshot(ids[0]).question, null);
  game.tick(1);
  const skills = new Set<string>();
  for (let shot = 0; shot < 7; shot++) {
    const question = expectPresent(game.snapshot(ids[1]).question);
    if (shot === 5) assert.deepEqual(question.numberTarget?.operators, ['×', '+']);
    else skills.add(expectPresent(question.lesson).skill);
    clear(game, ids[1]);
  }
  assert.deepEqual([...skills], ['parentheses', 'distribution', 'difference-of-squares']);
  game.tick(48.00001);
  const result = game.snapshot(ids[0]);
  assert.equal(result.phase, 'won');
  assert.equal(result.question, null);
  assert.ok(Math.abs(result.time - 51) < 1e-8);
  assert.equal(result.modeRecap, undefined);
  assert.deepEqual(result.fastMath?.scores, game.snapshot(ids[1]).fastMath?.scores);
  game.tick(1);
  assert.deepEqual(game.snapshot(ids[0]), result);
  assert.deepEqual(expectPresent(result.fastMath).scores.map(pilot => [pilot.id, pilot.points, pilot.place]),
    [[ids[1], 21, 1], [ids[0], 18, 2], [ids[2], 0, null], [ids[3], 0, null]]);
});

void test('a depleted shield ends only that board and the common cutoff preserves the surviving pilot’s shield', () => {
  const game = open('basic', 'standard');
  assert.equal(game.command(ids[0], { type: 'set-paused', paused: true }), 'room.error.fastMathLive');
  for (let miss = 1; miss <= 4; miss++) {
    const question = expectPresent(game.snapshot(ids[0]).question);
    game.command(ids[0], { type: 'answer', question: question.id, values: ['-9999'] });
    const state = game.snapshot(ids[0]);
    assert.equal(state.fastMath?.miss?.shieldLost, FAST_MATH_MISS_DAMAGE);
    assert.equal(state.fastMath.miss.answer, Number(solve(question.expressions[0])));
    assert.equal(state.mathReview, null);
    assert.equal(score(game, ids[0]).shield, 100 - miss * FAST_MATH_MISS_DAMAGE);
    assert.equal(score(game, ids[1]).shield, 100);
  }
  assert.equal(score(game, ids[0]).status, 'shield-lost');
  for (let second = 10; second < FAST_MATH_SECONDS; second += 10) {
    game.tick(10);
    clear(game, ids[1]);
  }
  const last = expectPresent(game.snapshot(ids[1]).question);
  game.tick(20);
  game.command(ids[1], { type: 'answer', question: last.id, values: last.expressions.map(solve) });
  assert.equal(game.snapshot(ids[1]).time, FAST_MATH_SECONDS);
  assert.equal(score(game, ids[1]).shield, 100);
  assert.equal(score(game, ids[1]).status, 'time-up');
  assert.equal(score(game, ids[1]).points, 10);
  const review = expectPresent(game.snapshot(ids[0]).mathReview);
  game.command(ids[0], { type: 'continue-math-review', question: review.questionId });
  assert.equal(game.snapshot(ids[0]).mathReview, null);
  game.command(ids[0], { type: 'lobby' });
  assert.equal(game.snapshot(ids[0]).fastMath, null);
  assert.equal(game.snapshot(ids[0]).matchMode, 'fast-math');
});

void test('wave finishers keep tile solutions private and grade distinct tiles in order', () => {
  const game = open('expert', 'expert', 'basic', 'basic');
  const [pilot, partner] = ids;
  clear(game, pilot, 5);
  clear(game, partner, 5);
  const own = expectPresent(game.snapshot(pilot).question);
  const other = expectPresent(game.snapshot(partner).question);
  const puzzle = expectPresent(own.numberTarget);
  assert.deepEqual(other.numberTarget, puzzle);
  assert.deepEqual(own.expressions, []);
  const [first, second, third] = puzzle.tiles.map(String);
  for (const values of [[first, first, second], ['99', second, third], [first, second]]) {
    game.command(pilot, { type: 'answer', question: own.id, values });
  }
  assert.deepEqual(game.snapshot(pilot).question, own);
  assert.equal(score(game, pilot).shield, 100);

  const wrongRow = expectPresent(tileRows(puzzle).find(row => solve(tileExpression(puzzle, row)) !== String(puzzle.goal)));
  game.command(pilot, { type: 'answer', question: own.id, values: wrongRow.map(String) });
  const miss = expectPresent(game.snapshot(pilot).fastMath?.miss);
  assert.equal(miss.tileTotal, Number(solve(tileExpression(puzzle, wrongRow))));
  assert.equal(miss.shieldLost, FAST_MATH_MISS_DAMAGE);
  assert.equal(miss.answer, puzzle.goal);
  assert.equal(score(game, pilot).cleared, 5);
  assert.notEqual(game.snapshot(pilot).question?.id, own.id);
  assert.deepEqual(game.snapshot(partner).question, other);
  assert.equal(game.snapshot(partner).fastMath?.miss, null);
  assert.equal(score(game, partner).shield, 100);

  const [left, right, addend] = expectPresent(miss.expression.match(/\d/g));
  game.command(partner, { type: 'answer', question: other.id, values: [right, left, addend] });
  assert.equal(score(game, partner).points, 18);
  assert.equal(game.snapshot(partner).enemies.length, 6);
  clear(game, pilot, 13);
  clear(game, partner, 12);
  clear(game, ids[2], FAST_MATH_TARGETS);
  clear(game, ids[3], FAST_MATH_TARGETS);
  assert.equal(game.snapshot(pilot).phase, 'won');
  const review = expectPresent(game.snapshot(pilot).mathReview);
  assert.equal(review.numberTarget, true);
  assert.equal(review.problems[0].submitted, miss.tileTotal);
  assert.equal(review.problems[0].solution.steps[0].rule, 'multiply-first');
  assert.equal(game.snapshot(partner).mathReview, null);
});

void test('Fast Math breaks score ties by time and a departed pilot’s autopilot keeps the same board', () => {
  const game = open('basic', 'basic', 'standard', 'expert');
  game.tick(1);
  clear(game, ids[2], 3);
  clear(game, ids[3], 3);
  const before = game.snapshot(ids[3]).question;
  assert.ok(game.setConnected(ids[3], false));
  assert.ok(game.setConnected(ids[3], true));
  assert.deepEqual(game.snapshot(ids[3]).question, before);
  game.leavePlayer(ids[3]);
  assert.equal(score(game, ids[3]).points, 9);
  assert.deepEqual(game.snapshot(ids[3]).question, before);
  assert.equal(game.setConnected(ids[3], true), false);
  game.tick(1);
  clear(game, ids[0], 6);
  clear(game, ids[1], 6);
  game.tick(99);
  const match = expectPresent(game.snapshot(ids[0]).fastMath);
  assert.ok(match.finished);
  assert.equal(match.scores[0].id, ids[3]);
  assert.ok(match.scores[0].points > 9);
  assert.deepEqual(match.scores.slice(1).map(pilot => [pilot.id, pilot.points, pilot.place]),
    [[ids[2], 6, 2], [ids[0], 6, 3], [ids[1], 6, 3]]);
});
