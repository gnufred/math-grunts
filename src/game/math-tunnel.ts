import type { MathReview, PilotId, Steering } from '../shared/model.ts';
import type { Enemy } from './encounter.ts';
import { NumberNerdDeck } from './earth/number-nerd.ts';
import { createMathReview, gradeShot, makeQuestion } from './math.ts';
import type { FailedAnswer, Question } from './math.ts';
import { nextWeaponRank } from '../shared/weapons.ts';
import type { WeaponKind, WeaponLevel, WeaponLoadout } from '../shared/weapons.ts';
import { recordPractice } from './weapon-curriculum.ts';
import type { WeaponPractice } from './weapon-curriculum.ts';
import { randomFor } from './random.ts';
import type { Random } from './random.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';

export const LATERAL_SPEED = 8.5;
const VERTICAL_SPEED = 6.3;

const REARM_AFTER_HIT = 0.85;
const REARM_AFTER_MISS = 1.05;

export type WeaponCycle =
  | { mode: 'rearming'; readyAt: number; downshift?: WeaponLevel }
  | { mode: 'answering'; question: Question }
  | { mode: 'reviewing'; review: MathReview; readyAt: number };

export interface QuestionSource {
  readonly random: Random;
  readonly trivia: NumberNerdDeck;
  previous: readonly string[];
}

export function createQuestionSource(seed: number, pilot: PilotId): QuestionSource {
  return { random: randomFor(seed, `math:${pilot}`), trivia: new NumberNerdDeck(randomFor(seed, `trivia:${pilot}`)), previous: [] };
}

interface MathLoadout {
  weapons: WeaponLoadout;
  nextWeapon: WeaponKind;
  practice: WeaponPractice;
  weaponCycle: WeaponCycle;
}

type MathShot =
  | { kind: 'solved'; question: Question }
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
  const { families, rank } = loadout.weapons;
  const cycle = loadout.weaponCycle;
  const index = Math.max(0, families.indexOf(loadout.nextWeapon));
  const weapon = { kind: families[index], level: cycle.mode === 'rearming' ? cycle.downshift ?? rank : rank };
  if (boss === 'number-nerd') {
    // Keep the rank for shot damage without consuming arithmetic practice or rotating families.
    loadout.weaponCycle = { mode: 'answering', question: source.trivia.question(id, targetId, weapon, now) };
    return;
  }
  const question = makeQuestion(id, targetId, weapon, now, source.random, loadout.practice, source.previous, boss);
  loadout.nextWeapon = families[(index + 1) % families.length];
  recordPractice(loadout.practice, weapon, 'offered');
  source.previous = question.prompt.expressions;
  loadout.weaponCycle = { mode: 'answering', question };
}

export function stepWeaponRank(loadout: MathLoadout, step: -1 | 1, now: number): void {
  const rank = nextWeaponRank(loadout.weapons.rank, step);
  if (rank === loadout.weapons.rank) return;
  loadout.weapons = { ...loadout.weapons, rank };
  if (step === 1) return;
  const cycle = loadout.weaponCycle;
  if (cycle.mode === 'answering') {
    const { weapon, quiz } = cycle.question.prompt;
    if (!quiz && typeof weapon === 'object' && rank < weapon.level) {
      loadout.nextWeapon = weapon.kind;
      loadout.weaponCycle = { mode: 'rearming', readyAt: now + REARM_AFTER_MISS, downshift: rank };
    }
  } else if (cycle.mode === 'rearming' && cycle.downshift && rank < cycle.downshift) {
    // Let the player lower several ranks during rearm. An increase can only
    // affect a later shot after the promised easier shot has been offered.
    loadout.weaponCycle = { ...cycle, downshift: rank };
  }
}

export function resolveMathShot(cycle: WeaponCycle, questionId: number, values: string[], now: number): MathShot | null {
  if (cycle.mode !== 'answering' || cycle.question.prompt.id !== questionId) return null;
  const { question } = cycle;
  if (now >= question.prompt.deadline) return { kind: 'review', question, failure: { reason: 'timeout' } };
  const grade = gradeShot(question, values);
  if (grade.reason === 'correct') return { kind: 'solved', question };
  return { kind: 'review', question, failure: grade };
}

export function rearmSolvedShot(loadout: MathLoadout, question: Question, now: number): void {
  loadout.weaponCycle = { mode: 'rearming', readyAt: now + REARM_AFTER_HIT };
  if (question.practicedWeapon) recordPractice(loadout.practice, question.practicedWeapon, 'correct');
}

export function mathReviewCycle(question: Question, failure: FailedAnswer, now: number): Extract<WeaponCycle, { mode: 'reviewing' }> {
  return { mode: 'reviewing', review: createMathReview(question, failure, 0), readyAt: now + REARM_AFTER_MISS };
}
