import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LESSONS } from '../src/game/math-curriculum.ts';
import type { MathPractice } from '../src/game/math-curriculum.ts';
import { gradeShot, makeBombQuestion, makeQuestion } from '../src/game/math.ts';
import { BOMB } from '../src/shared/math-bomb.ts';
import { explainArithmetic, operation } from '../src/game/math-solution.ts';
import { seededRandom } from '../src/game/random.ts';
import { solve } from './solve.ts';

void test('every lesson produces valid whole-number work and a separate worked example', () => {
  const random = seededRandom(726);
  for (const lesson of LESSONS) {
    for (let trial = 0; trial < 80; trial++) {
      const correct = trial % 4;
      const { solution, example } = lesson.generate(random, correct);
      const answer = String(solution.answer);
      assert.equal(solve(solution.expression), answer);
      assert.ok(Number.isInteger(solution.answer) && solution.answer >= 0);
      let expression = solution.expression;
      for (const step of solution.steps) {
        assert.equal(step.expression.map(part => part.text).join(''), expression);
        const selected = step.expression.filter(part => part.selected);
        assert.equal(selected.length, 1);
        assert.equal(solve(selected[0].text), String(step.operation.result));
        assert.equal(solve(step.nextExpression), answer);
        expression = step.nextExpression;
      }
      assert.equal(expression, answer);
      const exampleSteps = example.split(/ → | = /u);
      assert.ok(exampleSteps.every(step => solve(step) === exampleSteps.at(-1)));
      if (correct < lesson.correctToAdvance) assert.notEqual(solution.expression, exampleSteps[0]);
    }
  }
});

void test('worked solutions choose parentheses, multiplication, and then addition or subtraction from the left', () => {
  const expression = operation(operation(4, '+', 1), '−', operation(2, '×', operation(7, '−', 5)));
  const solution = explainArithmetic(expression);
  assert.equal(solution.expression, '4 + 1 − 2 × (7 − 5)');
  assert.equal(solution.answer, 1);
  assert.deepEqual(solution.steps.map(step => [step.rule, step.expression.find(part => part.selected)?.text, step.nextExpression]), [
    ['parentheses', '7 − 5', '4 + 1 − 2 × 2'],
    ['multiply-first', '2 × 2', '4 + 1 − 4'],
    ['left-to-right', '4 + 1', '5 − 4'],
    [null, '5 − 4', '1'],
  ]);
});

void test('an advanced weapon starts at the first unpracticed skill, within its tier', () => {
  const practice: MathPractice = {};
  const random = seededRandom(517);
  for (const [index, lesson] of LESSONS.entries()) {
    for (let attempts = 0; attempts < lesson.correctToAdvance; attempts++) {
      const question = makeQuestion(index, 1, 3, 10, random, practice);
      const { prompt } = question;
      assert.equal(prompt.lesson?.skill, lesson.skill);
      assert.ok(prompt.lesson.example);
      assert.equal(prompt.deadline - prompt.openedAt, lesson.practiceSeconds + 5);
      assert.equal(prompt.lesson.next?.label, LESSONS[index + 1]?.label);
      assert.equal(gradeShot(question, prompt.expressions.map(solve)).reason, 'correct');
      assert.deepEqual(gradeShot(question, ['']), { reason: 'wrong-answer', submitted: [null] });
      assert.ok(!Object.hasOwn(prompt, 'solutions'));
      practice[lesson.skill] = attempts + 1;
    }
  }
  const regular = makeQuestion(9, 1, 3, 10, random, practice).prompt;
  assert.equal(regular.lesson?.skill, 'parentheses');
  assert.equal(regular.lesson.example, undefined);
  assert.equal(regular.deadline - regular.openedAt, LESSONS[4].practiceSeconds);
  assert.equal(makeQuestion(10, 1, 1, 10, random, practice).prompt.lesson?.skill, 'two-numbers');
  assert.equal(makeQuestion(11, 1, 2, 10, random, practice).prompt.lesson?.skill, 'multiply');
});

void test('the Math Bomb reviews three familiar problems', () => {
  const random = seededRandom(517);
  const starter = makeBombQuestion(1, 3, 0, random, {}, []).prompt;
  assert.equal(starter.lesson, null);
  assert.equal(starter.deadline - starter.openedAt, BOMB.time);
  assert.equal(starter.expressions.length, 3);
  assert.ok(starter.expressions.every(expression => /^\d+ [+−] \d+$/u.test(expression)));

  const review = makeBombQuestion(2, 3, 0, random, {
    'two-numbers': 2, 'three-numbers': 2, multiply: 2, 'multiply-first': 2,
  }, []);
  assert.match(review.prompt.expressions[0], /^\d+ [+−] \d+ [+−] \d+$/u);
  assert.match(review.prompt.expressions[1], /^\d+ × \d+$/u);
  assert.match(review.prompt.expressions[2], /^\d+ [+−] \d+ × \d+$/u);
  assert.equal(gradeShot(review, review.prompt.expressions.map(solve)).reason, 'correct');
});

void test('boss proofs use the same grader and wait for the earlier weapon lessons', () => {
  const random = seededRandom(726);
  const practice: MathPractice = { 'two-numbers': 2, 'three-numbers': 2, multiply: 2, 'multiply-first': 2, distribution: 1 };
  assert.equal(makeQuestion(1, 1, 1, 0, random, practice, [], 'compound').prompt.lesson?.skill, 'two-numbers');
  assert.equal(makeQuestion(1, 1, 3, 0, random, {}, [], 'compound').prompt.lesson?.skill, 'two-numbers');
  assert.equal(makeQuestion(1, 1, 3, 0, random, practice, [], 'moon').prompt.lesson?.skill, 'parentheses');
  for (const [boss, skill] of [['compound', 'distribution'], ['moon', 'difference-of-squares']] as const) {
    for (let index = 0; index < 24; index++) {
      const question = makeQuestion(index, 1, 3, 0, random, { ...practice, parentheses: 2 }, [], boss);
      assert.equal(question.prompt.lesson?.skill, skill);
      const solution = question.solutions[0];
      assert.equal(solve(solution.expression), String(solution.answer));
      assert.equal(gradeShot(question, [String(solution.answer)]).reason, 'correct');
      assert.equal(solution.steps.at(-1)?.nextExpression, String(solution.answer));
    }
  }
});
void test('a repeated draw retries within the same lesson and keeps the worked answer', () => {
  const previous = makeQuestion(1, 1, 1, 0, () => 0.1, {});
  const rolls = [0.1, 0.1, 0.7, 0.6];
  const next = makeQuestion(2, 1, 1, 1, () => rolls.shift() ?? 0.9, {}, previous.prompt.expressions);
  assert.equal(next.prompt.lesson?.skill, previous.prompt.lesson?.skill);
  assert.notDeepEqual(next.prompt.expressions, previous.prompt.expressions);
  assert.equal(next.solutions[0].expression, next.prompt.expressions[0]);
  assert.deepEqual(gradeShot(next, [solve(next.prompt.expressions[0])]), { reason: 'correct' });
});
