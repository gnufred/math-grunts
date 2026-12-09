import type { MathReview, QuestionView, WeaponRank, WorkedSolution } from '../shared/model.ts';
import { currentLesson, drawProblem, reviewProblems } from './math-curriculum.ts';
import type { MathPractice } from './math-curriculum.ts';
import type { Random } from './random.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import { en } from '../shared/i18n/en.ts';
import { createTranslator } from '../shared/i18n/translate.ts';
import { BOMB } from '../shared/math-bomb.ts';

export const WEAPONS = {
  1: { nameKey: 'weapon.name.stapleGun', color: '#caeb77', skillKey: 'lesson.title.twoNumbers', damage: 18 },
  2: { nameKey: 'weapon.name.overdraftCannon', color: '#ffac74', skillKey: 'weapon.skill.overdraftCannon', damage: 33 },
  3: { nameKey: 'weapon.name.compoundInterest', color: '#c8a9ff', skillKey: 'weapon.skill.compoundInterest', damage: 54 },
} as const;

const EXAMPLE_SECONDS = 5;
const english = createTranslator(en);

export interface Question {
  prompt: QuestionView;
  solutions: WorkedSolution[];
}

interface WrongAnswer { reason: 'wrong-answer'; submitted: (number | null)[] }
export type FailedAnswer = WrongAnswer | { reason: 'timeout' };
export type GradedAnswer = { reason: 'correct' } | WrongAnswer;

export function makeQuestion(
  id: number,
  targetId: number,
  rank: WeaponRank,
  time: number,
  random: Random,
  practice: MathPractice,
  previous: readonly string[] = [],
  boss?: MathBossKind,
): Question {
  const { lesson, next } = currentLesson(rank, practice, boss);
  const correct = practice[lesson.skill] ?? 0;
  const learning = correct < lesson.correctToAdvance;
  const problem = drawProblem(lesson, correct, random, previous);
  return {
    prompt: {
      id, targetId, weapon: rank, openedAt: time,
      deadline: time + lesson.practiceSeconds + (learning ? EXAMPLE_SECONDS : 0),
      expressions: [problem.solution.expression], hint: problem.hint,
      lesson: {
        skill: lesson.skill,
        label: lesson.label,
        example: learning ? problem.example : undefined,
        next: next && learning ? { label: next.label, correctNeeded: lesson.correctToAdvance - correct } : undefined,
      },
    },
    solutions: [problem.solution],
  };
}

export function makeBombQuestion(id: number, rank: WeaponRank, time: number, random: Random, practice: MathPractice,
  previous: readonly string[]): Question {
  const solutions = reviewProblems(rank, practice, random, previous).map(problem => problem.solution);
  return {
    prompt: {
      id, targetId: null, weapon: 'bomb', openedAt: time, deadline: time + BOMB.time, lesson: null,
      expressions: solutions.map(solution => solution.expression),
      hint: english('math.bombHint', { points: BOMB.backblast }),
    },
    solutions,
  };
}

function submittedInteger(value?: string): number | null {
  const trimmed = value?.trim() ?? '';
  return /^[+-]?\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

export function gradeShot(question: Question, values: string[]): GradedAnswer {
  const submitted = question.solutions.map((_, index) => submittedInteger(values[index]));
  const correct = values.length === submitted.length && question.solutions.every((solution, index) => solution.answer === submitted[index]);
  return correct ? { reason: 'correct' } : { reason: 'wrong-answer', submitted };
}

export function createMathReview(question: Question, failure: FailedAnswer, shieldLost: number): MathReview {
  return {
    questionId: question.prompt.id, weapon: question.prompt.weapon, reason: failure.reason, shieldLost,
    ...(question.prompt.numberTarget ? { numberTarget: true } : {}),
    problems: question.solutions.map((solution, index) => ({
      solution, submitted: failure.reason === 'wrong-answer' ? failure.submitted[index] ?? null : null,
    })),
  };
}
