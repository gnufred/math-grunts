import { CAMPAIGN_FAST_MATH_POINTS } from './fast-math.ts';
import { MAGNETIC_CRUISE_SPEED, MAGNETIC_FINISH, MAGNETIC_START } from './magnetic-track.ts';
import type { Difficulty, FlightMode, Route } from './model.ts';

const SPRINT_CRUISE_POINTS = 400;
const SPRINT_CRUISE_SECONDS = (MAGNETIC_FINISH - MAGNETIC_START) / MAGNETIC_CRUISE_SPEED;
const GRADE_MULTIPLIER_STEP = 0.25;

export type ScoreBasis =
  | { readonly kind: 'damage'; readonly dealt: number; readonly taken: number; readonly salvage?: number }
  | { readonly kind: 'sprint'; readonly firstFinishSeconds: number | null }
  | { readonly kind: 'fast-math'; readonly cleared: number };

export interface RoomScore {
  readonly number: number;
  readonly id: string;
  readonly label: string;
  readonly mode: FlightMode;
  readonly grade: Difficulty;
  readonly baseGrade?: Difficulty;
  readonly route?: Route;
  readonly startedAt: number;
  readonly basis: ScoreBasis;
  readonly points: number;
}

export interface ScoredRoom extends RoomScore {
  readonly endedAt: number;
  readonly cleared: boolean;
}

export interface ScoreProgress {
  readonly total: number;
  readonly completed: number;
  readonly roomCount: number;
  readonly current: RoomScore | null;
}

export interface CourseScoreReport {
  readonly total: number;
  readonly completed: number;
  readonly roomCount: number;
  readonly rooms: readonly ScoredRoom[];
}

export function scoreMultiplier(grade: Difficulty): number {
  return 1 + (grade - 1) * GRADE_MULTIPLIER_STEP;
}

export function baseRoomPoints(basis: ScoreBasis): number {
  if (basis.kind === 'damage') return basis.dealt - basis.taken + (basis.salvage ?? 0);
  if (basis.kind === 'fast-math') return basis.cleared * CAMPAIGN_FAST_MATH_POINTS;
  const seconds = basis.firstFinishSeconds;
  return seconds !== null && seconds > 0 ? SPRINT_CRUISE_POINTS * SPRINT_CRUISE_SECONDS / seconds : 0;
}

export function roomPoints(basis: ScoreBasis, grade: Difficulty): number {
  const weighted = baseRoomPoints(basis) * scoreMultiplier(grade);
  const whole = Math.round(Math.abs(weighted));
  return whole === 0 ? 0 : whole * Math.sign(weighted);
}
