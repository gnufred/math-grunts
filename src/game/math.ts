import type { MathReview, QuestionView, WorkedSolution } from '../shared/model.ts';
import { drawProblem } from './math-curriculum.ts';
import { bombProblems, INTRO_SHOTS, PRACTICED_SHOTS, weaponLesson, weaponProgress } from './weapon-curriculum.ts';
import type { WeaponPractice } from './weapon-curriculum.ts';
import { nextWeaponRank } from '../shared/weapons.ts';
import type { EquippedWeapon, WeaponLoadout } from '../shared/weapons.ts';
import type { Random } from './random.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import { BOMB } from '../shared/math-bomb.ts';
import { wireText } from '../shared/i18n/wire-text.ts';

const EXAMPLE_SECONDS = 8;

export interface Question {
  prompt: QuestionView;
  solutions: WorkedSolution[];
  practicedWeapon?: EquippedWeapon;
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
  boss?: Exclude<MathBossKind, 'number-nerd'>,
): Question {
  const { offered, correct } = weaponProgress(practice, weapon);
  const learning = correct < PRACTICED_SHOTS;
  const current = weaponLesson(weapon, boss);
  const review = weapon.level > 1 && offered >= INTRO_SHOTS && (offered - INTRO_SHOTS) % 4 === 3;
  const lesson = review ? weaponLesson({ ...weapon, level: nextWeaponRank(weapon.level, -1) }, boss) : current;
  const problem = drawProblem(lesson, offered, random, previous);
  return {
    prompt: {
      id, targetId, weapon, openedAt: time,
      deadline: time + current.practiceSeconds + (learning ? EXAMPLE_SECONDS : 0),
      expressions: [problem.solution.expression], hint: problem.hint,
      lesson: {
        skill: lesson.skill,
        label: lesson.label,
        example: learning ? problem.example : undefined,
      },
    },
    solutions: [problem.solution],
    ...(review ? {} : { practicedWeapon: weapon }),
  };
}

export function makeBombQuestion(id: number, loadout: WeaponLoadout, time: number, random: Random, practice: WeaponPractice,
  previous: readonly string[]): Question {
  const solutions = bombProblems(loadout, practice, random, previous).map(problem => problem.solution);
  return {
    prompt: {
      id, targetId: null, weapon: 'bomb', openedAt: time, deadline: time + BOMB.time, lesson: null,
      expressions: solutions.map(solution => solution.expression),
      hint: wireText('math.bombHint'),
    },
    solutions,
  };
}

function submittedInteger(value?: string): number | null {
  const trimmed = value?.trim().replace(/^−/u, '-') ?? '';
  return /^[+-]?\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

export function gradeShot(question: Question, values: string[]): GradedAnswer {
  const quiz = question.prompt.quiz;
  const submitted = question.solutions.map((_, index) => {
    const input = submittedInteger(values[index]);
    return quiz && input !== null ? quiz.choices[input - 1] ?? null : input;
  });
  const correct = values.length === submitted.length && question.solutions.every((solution, index) => solution.answer === submitted[index]);
  return correct ? { reason: 'correct' } : { reason: 'wrong-answer', submitted };
}

export function createMathReview(question: Question, failure: FailedAnswer, shieldLost: number): MathReview {
  return {
    questionId: question.prompt.id, weapon: question.prompt.weapon, reason: failure.reason, shieldLost,
    ...(question.prompt.numberTarget ? { numberTarget: true } : {}),
    ...(question.prompt.quiz ? { quiz: true } : {}),
    problems: question.solutions.map((solution, index) => ({
      solution, submitted: failure.reason === 'wrong-answer' ? failure.submitted[index] ?? null : null,
    })),
  };
}
