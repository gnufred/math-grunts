import type { RailPoint } from './model.ts';

export const EARTH_VICTORY_LINE_SECONDS = 1.9;
export const EARTH_DEPARTURE_SECONDS = 3.75;

export type VictoryWreck = RailPoint & { readonly id: number };

export interface EarthVictoryView {
  readonly age: number;
  readonly wreck: VictoryWreck;
  readonly departureAt?: number;
}
