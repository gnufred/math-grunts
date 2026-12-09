import type { MathReview, Steering, WeaponRank } from '../shared/model.ts';
import type { Enemy } from './encounter.ts';
import { createMathReview, gradeShot, makeQuestion } from './math.ts';
import type { FailedAnswer, Question } from './math.ts';
import type { MathPractice } from './math-curriculum.ts';
import type { Random } from './random.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';

export const LATERAL_SPEED = 8.5;
const VERTICAL_SPEED = 6.3;

const REARM_AFTER_HIT = 0.85;
const REARM_AFTER_MISS = 1.05;

export type WeaponCycle =
  | { mode: 'rearming'; readyAt: number }
  | { mode: 'answering'; question: Question }
  | { mode: 'reviewing'; review: MathReview; readyAt: number };

export interface QuestionSource {
  random: Random;
  previous: readonly string[];
}

interface MathLoadout {
  weapon: WeaponRank;
  practice: MathPractice;
  weaponCycle: WeaponCycle;
}

type MathShot =
  | { kind: 'solved'; prompt: Question['prompt'] }
  | { kind: 'review'; question: Question; failure: FailedAnswer };

export function steerMathTunnel(position: Steering, axes: Steering, delta: number): Steering {
  return { x: position.x + axes.x * delta * LATERAL_SPEED, y: position.y + axes.y * delta * VERTICAL_SPEED };
}

export function mathTarget(enemies: readonly Enemy[], pilotId: string): Enemy | undefined {
  return enemies.find(enemy => enemy.shield > 0 && enemy.assignee === pilotId)
    ?? enemies.find(enemy => enemy.shield > 0);
}

export function openMathShot(loadout: MathLoadout, id: number, targetId: number, now: number, source: QuestionSource,
  boss?: MathBossKind): void {
  const question = makeQuestion(id, targetId, loadout.weapon, now, source.random, loadout.practice, source.previous, boss);
  source.previous = question.prompt.expressions;
  loadout.weaponCycle = { mode: 'answering', question };
}

export function resolveMathShot(cycle: WeaponCycle, questionId: number, values: string[], now: number): MathShot | null {
  if (cycle.mode !== 'answering' || cycle.question.prompt.id !== questionId) return null;
  const { question } = cycle;
  if (now >= question.prompt.deadline) return { kind: 'review', question, failure: { reason: 'timeout' } };
  const grade = gradeShot(question, values);
  if (grade.reason === 'correct') return { kind: 'solved', prompt: question.prompt };
  return { kind: 'review', question, failure: grade };
}

export function rearmSolvedShot(loadout: MathLoadout, prompt: Question['prompt'], now: number): void {
  loadout.weaponCycle = { mode: 'rearming', readyAt: now + REARM_AFTER_HIT };
  if (prompt.weapon !== 'bomb' && prompt.lesson) {
    const skill = prompt.lesson.skill;
    loadout.practice[skill] = (loadout.practice[skill] ?? 0) + 1;
  }
}

export function mathReviewCycle(question: Question, failure: FailedAnswer, shieldLost: number, now: number): Extract<WeaponCycle, { mode: 'reviewing' }> {
  return { mode: 'reviewing', review: createMathReview(question, failure, shieldLost), readyAt: now + REARM_AFTER_MISS };
}
