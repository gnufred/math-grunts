import { clamp } from '../shared/model.ts';
import type { MathCorrection, QuestionView, WeaponRank } from '../shared/model.ts';
import { currentLesson, reviewProblems } from './math-curriculum.ts';
import type { MathPractice } from './math-curriculum.ts';
import type { Random } from './random.ts';

export const WEAPONS = {
  1: { name: 'Staple Gun', color: '#caeb77', skill: 'Add or subtract two numbers', damage: 18, recharge: 24 },
  2: { name: 'Overdraft Cannon', color: '#ffac74', skill: 'Three numbers, then multiplication', damage: 33, recharge: 24 },
  3: { name: 'Compound Interest', color: '#c8a9ff', skill: 'Multiply first, then parentheses', damage: 54, recharge: 27 },
} as const;

export const BOMB = { name: 'Math Bomb', color: '#ff7584', time: 18, damage: 70, backblast: 25, recharge: 24 } as const;
const EXAMPLE_SECONDS = 5;
const CORRECT_SHOT_SHIELD = 8;

export interface Question extends QuestionView {
  answers: number[];
  correction?: MathCorrection;
}

export function makeQuestion(
  id: number,
  targetId: number,
  rank: WeaponRank,
  time: number,
  random: Random,
  practice: MathPractice,
  useBomb = false,
): Question {
  if (useBomb) {
    const review = reviewProblems(rank, practice, random);
    return {
      id, targetId, weapon: 'bomb', openedAt: time, deadline: time + BOMB.time, lesson: null,
      expressions: review.map(problem => problem.expression),
      answers: review.map(problem => problem.answer),
      hint: `Get all three right. A wrong or late answer costs each active pilot up to ${BOMB.backblast} shield.`,
    };
  }

  const { lesson, next } = currentLesson(rank, practice);
  const correct = practice[lesson.skill] ?? 0;
  const learning = correct < lesson.correctToAdvance;
  const problem = lesson.generate(random, correct);
  const firstStep = problem.simplified ? ` → ${problem.simplified}` : '';
  return {
    id, targetId, weapon: rank, openedAt: time,
    // These are still live deadlines. Give pilots time to read the worked
    // example before switching this skill to routine timed practice.
    deadline: time + lesson.practiceSeconds + (learning ? EXAMPLE_SECONDS : 0),
    expressions: [problem.expression], answers: [problem.answer], hint: problem.hint,
    lesson: {
      skill: lesson.skill,
      label: lesson.label,
      example: learning ? problem.example : undefined,
      next: next && learning ? { label: next.label, correctNeeded: lesson.correctToAdvance - correct } : undefined,
    },
    correction: { expression: problem.expression, solution: `${problem.expression}${firstStep} = ${problem.answer}` },
  };
}

export function publicQuestion(question: Question | null): QuestionView | null {
  if (!question) return null;
  const { answers: _answers, correction: _correction, ...view } = question;
  return view;
}

export function correctAnswer(question: Question, values: string[]): boolean {
  return values.length === question.answers.length && values.every((value, index) => {
    const trimmed = value.trim();
    return /^[+-]?\d{1,9}$/.test(trimmed) && Number(trimmed) === question.answers[index];
  });
}

export function shieldReward(question: Question, time: number): number {
  const max = question.weapon === 'bomb' ? BOMB.recharge : WEAPONS[question.weapon].recharge;
  const remaining = clamp((question.deadline - time) / (question.deadline - question.openedAt), 0, 1);
  if (!remaining) return 0;
  // Accuracy keeps a pilot in the fight. Speed still earns the rest of the
  // recharge, which matters on the harder route and in a timed run.
  const base = question.weapon === 'bomb' ? 0 : CORRECT_SHOT_SHIELD;
  return Math.round(base + (max - base) * remaining);
}
