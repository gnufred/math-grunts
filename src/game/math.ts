import type { MathReview, QuestionView, WorkedSolution } from '../shared/model.ts';
import { nerdQuestion, orbitEquation } from './earth/math.ts';
import { drawProblem } from './math-curriculum.ts';
import { bombProblems, INTRO_SHOTS, practicedShots, weaponLesson } from './weapon-curriculum.ts';
import type { WeaponPractice } from './weapon-curriculum.ts';
import type { EquippedWeapon, WeaponLoadout } from '../shared/weapons.ts';
import type { Random } from './random.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import { en } from '../shared/i18n/en.ts';
import { createTranslator } from '../shared/i18n/translate.ts';
import { BOMB } from '../shared/math-bomb.ts';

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
  weapon: EquippedWeapon,
  time: number,
  random: Random,
  practice: WeaponPractice,
  previous: readonly string[] = [],
  boss?: MathBossKind,
): Question {
  if (boss === 'number-nerd') return nerdQuestion(id, targetId, weapon, time, random, previous);
  if (boss === 'elon') return orbitEquation(id, targetId, weapon, time, random, previous);
  const lesson = weaponLesson(weapon, boss);
  const correct = practicedShots(practice, weapon);
  const learning = correct < INTRO_SHOTS;
  const problem = drawProblem(lesson, correct, random, previous);
  return {
    prompt: {
      id, targetId, weapon, openedAt: time,
      deadline: time + lesson.practiceSeconds + (learning ? EXAMPLE_SECONDS : 0),
      expressions: [problem.solution.expression], hint: problem.hint,
      lesson: {
        skill: lesson.skill,
        label: lesson.label,
        example: learning ? problem.example : undefined,
      },
    },
    solutions: [problem.solution],
  };
}

export function makeBombQuestion(id: number, loadout: WeaponLoadout, time: number, random: Random, practice: WeaponPractice,
  previous: readonly string[]): Question {
  const solutions = bombProblems(loadout, practice, random, previous).map(problem => problem.solution);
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
  const trimmed = value?.trim().replace(/^−/u, '-') ?? '';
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
