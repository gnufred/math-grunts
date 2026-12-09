import type { MathReview, QuestionView, WeaponRank, WorkedSolution } from '../shared/model.ts';
import { currentLesson, drawProblem, reviewProblems } from './math-curriculum.ts';
import type { MathPractice } from './math-curriculum.ts';
import type { Random } from './random.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';

export const WEAPONS = {
  1: { name: 'Staple Gun', color: '#caeb77', skill: 'Add or subtract two numbers', damage: 18 },
  2: { name: 'Overdraft Cannon', color: '#ffac74', skill: 'Three numbers, then multiplication', damage: 33 },
  3: { name: 'Compound Interest', color: '#c8a9ff', skill: 'Multiply first, then parentheses', damage: 54 },
} as const;

export const BOMB = { name: 'Math Bomb', color: '#ff7584', time: 18, damage: 70, backblast: 25 } as const;
const EXAMPLE_SECONDS = 5;

export interface Question {
  prompt: QuestionView;
  solutions: WorkedSolution[];
}

interface WrongAnswer { reason: 'wrong-answer'; submitted: (number | null)[] }
export type FailedAnswer = WrongAnswer | { reason: 'timeout' };

export function makeQuestion(
  id: number,
  targetId: number,
  rank: WeaponRank,
  time: number,
  random: Random,
  practice: MathPractice,
  useBomb = false,
  previous: readonly string[] = [],
  boss?: MathBossKind,
): Question {
  if (useBomb) {
    const solutions = reviewProblems(rank, practice, random, previous).map(problem => problem.solution);
    return {
      prompt: {
        id, targetId, weapon: 'bomb', openedAt: time, deadline: time + BOMB.time, lesson: null,
        expressions: solutions.map(solution => solution.expression),
        hint: `Get all three right. A wrong or late answer costs each ship up to ${BOMB.backblast} shield.`,
      },
      solutions,
    };
  }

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

function submittedInteger(value?: string): number | null {
  const trimmed = value?.trim() ?? '';
  return /^[+-]?\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

export function gradeShot(question: Question, values: string[]): { reason: 'correct' } | WrongAnswer {
  const submitted = question.solutions.map((_, index) => submittedInteger(values[index]));
  const correct = values.length === submitted.length && question.solutions.every((solution, index) => solution.answer === submitted[index]);
  return correct ? { reason: 'correct' } : { reason: 'wrong-answer', submitted };
}

export function createMathReview(question: Question, failure: FailedAnswer, shieldLost: number): MathReview {
  return {
    questionId: question.prompt.id, weapon: question.prompt.weapon, reason: failure.reason, shieldLost,
    problems: question.solutions.map((solution, index) => ({
      solution, submitted: failure.reason === 'wrong-answer' ? failure.submitted[index] ?? null : null,
    })),
  };
}
