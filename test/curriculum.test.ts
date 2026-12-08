import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LESSONS } from '../src/game/math-curriculum.ts';
import type { MathPractice } from '../src/game/math-curriculum.ts';
import { BOMB, correctAnswer, makeQuestion, publicQuestion, shieldReward } from '../src/game/math.ts';
import { seededRandom } from '../src/game/random.ts';
import { solve } from './solve.ts';

test('every lesson produces valid whole-number work and a separate worked example', () => {
  const random = seededRandom(726);
  for (const lesson of LESSONS) {
    for (let trial = 0; trial < 80; trial++) {
      const correct = trial % 4;
      const problem = lesson.generate(random, correct);
      assert.equal(solve(problem.expression), String(problem.answer));
      assert.ok(Number.isInteger(problem.answer) && problem.answer >= 0);
      if (problem.simplified) assert.equal(solve(problem.simplified), String(problem.answer));
      const exampleSteps = problem.example.split(/ → | = /u);
      assert.ok(exampleSteps.every(step => solve(step) === exampleSteps.at(-1)));
      if (correct < lesson.correctToAdvance) assert.notEqual(problem.expression, exampleSteps[0]);
    }
  }
});

test('an advanced weapon starts at the first unpracticed skill, within its tier', () => {
  const practice: MathPractice = {};
  const random = seededRandom(517);
  for (const [index, lesson] of LESSONS.entries()) {
    for (let attempts = 0; attempts < lesson.correctToAdvance; attempts++) {
      const question = makeQuestion(index, 1, 3, 10, random, practice);
      assert.equal(question.lesson?.skill, lesson.skill);
      assert.ok(question.lesson?.example);
      assert.equal(question.deadline - question.openedAt, lesson.practiceSeconds + 5);
      assert.equal(question.lesson.next?.label, LESSONS[index + 1]?.label);
      assert.ok(correctAnswer(question, question.expressions.map(solve)));
      assert.equal(correctAnswer(question, ['']), false);
      const publicView = publicQuestion(question)!;
      assert.ok(!Object.hasOwn(publicView, 'answers') && !Object.hasOwn(publicView, 'correction'));
      practice[lesson.skill] = attempts + 1;
    }
  }
  const regular = makeQuestion(9, 1, 3, 10, random, practice);
  assert.equal(regular.lesson?.skill, 'parentheses');
  assert.equal(regular.lesson?.example, undefined);
  assert.equal(regular.deadline - regular.openedAt, LESSONS[4].practiceSeconds);
  assert.equal(makeQuestion(10, 1, 1, 10, random, practice).lesson?.skill, 'two-numbers');
  assert.equal(makeQuestion(11, 1, 2, 10, random, practice).lesson?.skill, 'multiply');
});

test('the Math Bomb reviews three familiar problems and faster answers restore more shield', () => {
  const random = seededRandom(517);
  const starter = makeQuestion(1, 1, 3, 0, random, {}, true);
  assert.equal(starter.lesson, null);
  assert.equal(starter.deadline - starter.openedAt, BOMB.time);
  assert.equal(starter.expressions.length, 3);
  assert.ok(starter.expressions.every(expression => /^\d+ [+−] \d+$/u.test(expression)));

  const review = makeQuestion(2, 1, 3, 0, random, {
    'two-numbers': 2, 'three-numbers': 2, multiply: 2, 'multiply-first': 2,
  }, true);
  assert.match(review.expressions[0], /^\d+ [+−] \d+ [+−] \d+$/u);
  assert.match(review.expressions[1], /^\d+ × \d+$/u);
  assert.match(review.expressions[2], /^\d+ [+−] \d+ × \d+$/u);
  assert.ok(correctAnswer(review, review.expressions.map(solve)));

  const practice = makeQuestion(3, 1, 1, 0, random, {});
  assert.equal(shieldReward(practice, practice.deadline * 0.25), 20);
  assert.equal(shieldReward(practice, practice.deadline * 0.75), 12);
  assert.equal(shieldReward(practice, practice.deadline - 0.001), 8);
  assert.equal(shieldReward(practice, practice.deadline), 0);
});
