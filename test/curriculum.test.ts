import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LESSONS } from '../src/game/math-curriculum.ts';
import { weaponLesson } from '../src/game/weapon-curriculum.ts';
import { STARTING_LOADOUT, STARTING_WEAPON, WEAPON_LEVELS, WEAPON_ORDER, weaponDamage } from '../src/shared/weapons.ts';
import type { EquippedWeapon } from '../src/shared/weapons.ts';
import { gradeShot, makeBombQuestion, makeQuestion } from '../src/game/math.ts';
import { BOMB } from '../src/shared/math-bomb.ts';
import { explainArithmetic, operation } from '../src/game/math-solution.ts';
import { seededRandom } from '../src/game/random.ts';
import { solve } from './solve.ts';

void test('every lesson produces valid whole-number work and a separate worked example', () => {
  const random = seededRandom(726);
  const weapons = WEAPON_ORDER.flatMap(kind => WEAPON_LEVELS.map(level => weaponLesson({ kind, level })));
  const bosses = (['compound', 'moon'] as const).map(boss => weaponLesson({ kind: 'priority', level: boss === 'moon' ? 4 : 2 }, boss));
  for (const lesson of [...LESSONS, ...weapons, ...bosses]) {
    for (let trial = 0; trial < 80; trial++) {
      const correct = trial % 4;
      const { solution, example } = lesson.generate(random, correct);
      const answer = String(solution.answer);
      assert.equal(solve(solution.expression), answer);
      assert.ok(Number.isSafeInteger(solution.answer));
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
      const exampleAnswer = solve(exampleSteps.at(-1) ?? '');
      assert.ok(exampleSteps.every(step => solve(step) === exampleAnswer));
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

void test('each rank adds the intended math constraint and damage increases by one step', () => {
  const random = seededRandom(517);
  for (const level of WEAPON_LEVELS) {
    for (let trial = 0; trial < 120; trial++) {
      const problem = (kind: EquippedWeapon['kind']) => weaponLesson({ kind, level }).generate(random, trial).solution;
      const add = problem('addition');
      const [a, b] = add.expression.split(' + ').map(Number);
      const carry = a % 10 + b % 10 >= 10;
      if (level === 1) assert.ok(a < 10 && b < 10);
      if (level === 2 || level === 3) assert.ok(a >= 10 && a <= 29 && b < 10 && carry === (level === 3));
      if (level === 4) assert.ok(a >= 12 && b >= 12 && carry && add.answer < 100);
      if (level === 5) assert.ok(a >= 100 && b >= 100 && carry && Math.floor(a / 10) % 10 + Math.floor(b / 10) % 10 >= 9);

      const difference = problem('subtraction');
      const [left, right] = difference.expression.split(' − ').map(Number);
      const borrow = left % 10 < right % 10;
      assert.ok(difference.answer >= 0);
      if (level === 2) assert.ok(left >= 10 && left <= 29 && right < 10 && !borrow);
      if (level === 3 || level === 4 || level === 5) assert.ok(borrow);
      if (level === 5) assert.ok(Math.floor(left / 10) % 10 - 1 < Math.floor(right / 10) % 10);

      const product = problem('multiplication');
      const quotient = problem('division');
      assert.match(product.expression, /^\d+ × \d+$/u);
      assert.match(quotient.expression, /^\d+ ÷ \d+$/u);
      assert.ok(Number.isInteger(quotient.answer));
      assert.equal(product.steps[0].operation.right >= 10, level === 5);
      if (level === 4) assert.ok(quotient.answer >= 11 && quotient.answer <= 24);

      const compound = problem('compound');
      assert.equal(compound.steps.length, level <= 2 ? 2 : level === 5 ? 4 : 3);
      assert.ok(compound.steps.every(step => step.operation.result >= 0 && step.operation.result <= (level <= 3 ? 20 : 35)));
      assert.doesNotMatch(compound.expression, /[()×÷]/u);
      const priority = problem('priority');
      assert.equal(priority.steps[0].rule, level === 3 ? 'multiply-first' : 'parentheses');
      assert.equal(priority.steps.length, level >= 4 ? 3 : 2);
    }
  }
  assert.deepEqual(WEAPON_LEVELS.map(weaponDamage), [20, 24, 28, 32, 36]);
});

void test('a new family or level gets its own examples and timer', () => {
  const random = seededRandom(517);
  const practice = { addition: { 1: { offered: 3, correct: 3 } } };
  const regular = makeQuestion(1, 1, STARTING_WEAPON, 10, random, practice).prompt;
  assert.equal(regular.lesson?.example, undefined);
  for (const weapon of [{ kind: 'addition', level: 2 }, { kind: 'subtraction', level: 1 }] as const) {
    const lesson = weaponLesson(weapon);
    const question = makeQuestion(2, 1, weapon, 10, random, practice);
    const { prompt } = question;
    assert.deepEqual(prompt.weapon, weapon);
    assert.ok(prompt.lesson?.example);
    assert.equal(prompt.deadline - prompt.openedAt, lesson.practiceSeconds + 8);
    assert.equal(gradeShot(question, prompt.expressions.map(solve)).reason, 'correct');
    assert.deepEqual(gradeShot(question, ['']), { reason: 'wrong-answer', submitted: [null] });
    assert.ok(!Object.hasOwn(prompt, 'solutions'));
  }
});

void test('familiar review draws keep the equipped rank and only new patterns credit practice', () => {
  const random = seededRandom(517);
  const weapon = { kind: 'addition', level: 2 } as const;
  const previous = makeQuestion(1, 1, weapon, 0, random, { addition: { 2: { offered: 5, correct: 2 } } });
  assert.match(previous.prompt.expressions[0], /^\d \+ \d$/u);
  assert.deepEqual(previous.prompt.weapon, weapon);
  assert.equal(previous.prompt.deadline, 28);
  assert.equal(previous.practicedWeapon, undefined);
  const current = makeQuestion(2, 1, weapon, 0, random, { addition: { 2: { offered: 6, correct: 3 } } });
  assert.match(current.prompt.expressions[0], /^\d{2} \+ \d$/u);
  assert.deepEqual(current.practicedWeapon, weapon);
  assert.equal(current.prompt.deadline, 20);
});

void test('the Math Bomb uses basic questions from the selected families', () => {
  const random = seededRandom(517);
  const starter = makeBombQuestion(1, STARTING_LOADOUT, 0, random, {}, []).prompt;
  assert.equal(starter.lesson, null);
  assert.equal(starter.deadline - starter.openedAt, BOMB.time);
  assert.equal(starter.expressions.length, 3);
  assert.ok(starter.expressions.every(expression => /^\d \+ \d$/u.test(expression)));

  const review = makeBombQuestion(2, { families: ['subtraction', 'division'], rank: 5 }, 0, random, {}, []);
  assert.match(review.prompt.expressions[0], /^\d{1,2} − \d$/u);
  assert.match(review.prompt.expressions[1], /^\d{1,2} ÷ \d{1,2}$/u);
  assert.match(review.prompt.expressions[2], /^\d{1,2} − \d$/u);
  assert.equal(gradeShot(review, review.prompt.expressions.map(solve)).reason, 'correct');
});

void test('boss proofs preserve Priority and use the same grader as other shots', () => {
  const random = seededRandom(726);
  const beginner: EquippedWeapon = { kind: 'priority', level: 1 };
  assert.equal(makeQuestion(1, 1, STARTING_WEAPON, 0, random, {}, [], 'compound').prompt.lesson?.skill, 'addition');
  assert.equal(makeQuestion(1, 1, beginner, 0, random, {}, [], 'moon').prompt.lesson?.skill, 'parentheses');
  for (const [boss, skill] of [['compound', 'distribution'], ['moon', 'difference-of-squares']] as const) {
    const question = makeQuestion(1, 1, { kind: 'priority', level: boss === 'moon' ? 4 : 2 }, 0, random, {}, [], boss);
    assert.equal(question.prompt.lesson?.skill, skill);
    assert.equal(gradeShot(question, question.prompt.expressions.map(solve)).reason, 'correct');
  }
});
void test('a repeated draw retries within the same lesson and keeps the worked answer', () => {
  const previous = makeQuestion(1, 1, STARTING_WEAPON, 0, () => 0.1, {});
  const rolls = [0.1, 0.1, 0.7, 0.6];
  const next = makeQuestion(2, 1, STARTING_WEAPON, 1, () => rolls.shift() ?? 0.9, {}, previous.prompt.expressions);
  assert.equal(next.prompt.lesson?.skill, previous.prompt.lesson?.skill);
  assert.notDeepEqual(next.prompt.expressions, previous.prompt.expressions);
  assert.equal(next.solutions[0].expression, next.prompt.expressions[0]);
  assert.deepEqual(gradeShot(next, [solve(next.prompt.expressions[0])]), { reason: 'correct' });
});
