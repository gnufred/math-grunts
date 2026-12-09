import type { BossId } from './boss-encounters.ts';
import type { CourseScoreReport } from './course-score.ts';
import type { Difficulty, PilotId, Route, SteeringMode } from './model.ts';

export interface BossResolution {
  readonly outcome: 'defeated' | 'passed';
  readonly at: number;
}

export type RunWaypoint = { readonly at: number; readonly grade: Difficulty } & (
  | { readonly kind: 'mode'; readonly mode: SteeringMode }
  | { readonly kind: 'junction'; readonly junction: string; readonly choice: Route }
  | { readonly kind: 'boss'; readonly boss: BossId; readonly resolution?: BossResolution }
);

export interface SprintResult {
  readonly place: number | null;
  readonly distance: number;
  readonly boosts: number;
}

export interface ModeTotals {
  kills: number;
  correct: number;
  attempted: number;
  shieldRestored: number;
  shipsLost: number;
  damageDealt: number;
  damageTaken: number;
}

export interface PilotStats extends Readonly<ModeTotals> {
  readonly id: string;
  readonly pilot: PilotId;
  readonly sprint?: SprintResult;
}

export interface RunReport {
  readonly waypoints: readonly RunWaypoint[];
  readonly pilots: readonly PilotStats[];
  readonly shieldRestored: number;
  readonly shipsLost: number;
  readonly damageDealt: number;
  readonly damageTaken: number;
  readonly score: CourseScoreReport;
}
