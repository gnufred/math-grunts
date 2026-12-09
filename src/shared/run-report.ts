import type { BossId } from './boss-encounters.ts';
import type { Difficulty, FlightMode, Route } from './model.ts';

export interface BossResolution {
  readonly outcome: 'defeated' | 'passed';
  readonly at: number;
}

export type RunWaypoint = { readonly at: number; readonly grade: Difficulty } & (
  | { readonly kind: 'mode'; readonly mode: FlightMode }
  | { readonly kind: 'junction'; readonly junction: string; readonly choice: Route }
  | { readonly kind: 'boss'; readonly boss: BossId; readonly resolution?: BossResolution }
);

export interface RunReport {
  readonly waypoints: readonly RunWaypoint[];
  readonly shieldRestored: number;
  readonly shipsLost: number;
}
