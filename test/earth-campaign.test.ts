import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectPresent } from './expect-present.ts';
import { constrainFlight, flightPoint } from '../src/game/collision.ts';
import { OrbitalField } from '../src/game/earth/debris.ts';
import { quizAnswer } from '../src/game/earth/math.ts';
import { gradeShot, createMathReview, makeQuestion } from '../src/game/math.ts';
import { seededRandom } from '../src/game/random.ts';
import { SessionPlaytest, solvePrompt } from '../scripts/playtest/session.ts';
import { GameSession } from '../src/game/session.ts';
import { SALVAGE_POINTS } from '../src/shared/orbit-salvage.ts';
import { roomPoints } from '../src/shared/course-score.ts';
import { STARTING_WEAPON } from '../src/shared/weapons.ts';

void test('Earth opens the same briefing for both pilots and uses an open flight envelope at grade two', () => {
  const session = new GameSession({ seed: () => 517 });
  session.addPlayer('host');
  session.addPlayer('guest');
  session.command('host', { type: 'contract-format', format: 'earth-orbit' });
  session.command('guest', { type: 'ready' });
  assert.equal(session.command('host', { type: 'start' }), undefined);
  const first = expectPresent(session.snapshot('host').dialogue);
  assert.equal(first.length, 4);
  assert.deepEqual(session.snapshot('guest').dialogue, first);
  session.command('host', { type: 'advance', dialogue: first.id });
  session.tick(0.5);
  assert.equal(expectPresent(session.snapshot('guest').dialogue).index, 0);
  assert.equal(session.snapshot('guest').time, 0);
  session.tick(17);
  const entry = session.snapshot('host');
  assert.equal(entry.stage?.id, 'earth-arrival');
  assert.equal(entry.score?.current?.grade, 2);
  assert.equal(entry.players[0].weapons.addition, 3);
  assert.equal(entry.track.orbit, true);
  assert.deepEqual(entry.orbitalSalvage, session.snapshot('guest').orbitalSalvage);
  assert.equal(constrainFlight({ x: 0, y: 0 }, { x: 20, y: 9 }, 0, 5, [], 0, 0, false, false, true).hit, false);
});

void test('an orbit salvage sweep can bank a drifting tag once for the room', () => {
  let id = 0;
  const field = new OrbitalField(517, 'earth-relay', 5, 0, 20, () => ++id);
  const survey = field.survey(1, { junctions: [], orbit: true });
  assert.ok(survey.some(piece => piece.kind === 'satellite-wreck'));
  assert.ok(survey.some(piece => piece.kind === 'mine'));
  const tag = expectPresent(field.salvage.values().next().value);
  const before = flightPoint(tag, tag.station - 10, []);
  const after = flightPoint(tag, tag.station + 8, []);
  assert.deepEqual(field.collect(before, after, []), [tag]);
  assert.deepEqual(field.collect(before, after, []), []);
  assert.equal(roomPoints({ kind: 'damage', dealt: 36, taken: 4, salvage: SALVAGE_POINTS }, 5), 112);
});

void test('Number Nerd grades only the chosen option and the finale alternates the two worked skills', () => {
  const random = seededRandom(905);
  const popQuiz = makeQuestion(1, 21, STARTING_WEAPON, 0, random, {}, [], 'number-nerd');
  assert.ok(popQuiz.prompt.quiz);
  const correct = expectPresent(quizAnswer(popQuiz.prompt));
  assert.equal(gradeShot(popQuiz, [correct]).reason, 'correct');
  const wrong = gradeShot(popQuiz, [String(Number(correct) % 3 + 1)]);
  assert.equal(wrong.reason, 'wrong-answer');
  assert.ok(!Object.hasOwn(popQuiz.prompt, 'solutions'));
  const clue = createMathReview(popQuiz, wrong, 0).problems[0].solution.annotation;
  assert.equal(clue?.answerText, popQuiz.prompt.quiz.choices[Number(correct) - 1]);

  const remainder = makeQuestion(2, 22, STARTING_WEAPON, 0, random, {}, popQuiz.prompt.expressions, 'elon');
  const equation = makeQuestion(3, 22, STARTING_WEAPON, 0, random, {}, remainder.prompt.expressions, 'elon');
  assert.equal(remainder.prompt.lesson?.skill, 'remainder');
  assert.equal(equation.prompt.lesson?.skill, 'linear-equation');
  for (const problem of [remainder, equation]) {
    const worked = expectPresent(problem.solutions[0].annotation?.working);
    assert.equal(worked.length, 2);
    assert.equal(gradeShot(problem, solvePrompt(problem.prompt)).reason, 'correct');
  }
});

void test('the pressure route runs all twelve rooms, reaches grade five, and banks both new math bosses', () => {
  const orbit = new SessionPlaytest({ mode: 'earth', seed: 517, humanCount: 4, route: 'pressure' });
  orbit.go('result');
  const result = expectPresent(orbit.status().result);
  assert.equal(result.reason, 'complete');
  const report = expectPresent(result.report);
  assert.equal(report.score.completed, 12);
  assert.equal(report.score.rooms.at(-2)?.grade, 5);
  const bosses = report.waypoints.filter(entry => entry.kind === 'boss');
  assert.ok(bosses.some(entry => entry.boss === 'number-nerd' && entry.resolution?.outcome === 'defeated'));
  assert.ok(bosses.some(entry => entry.boss === 'elon' && entry.resolution?.outcome === 'defeated'));
});
