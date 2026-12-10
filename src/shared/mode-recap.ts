import type { ModeTotals, PilotStats } from './run-report.ts';

export const MODE_RECAP_SECONDS = 2;

export interface SectionStats extends Readonly<ModeTotals> {
  readonly seconds: number;
  readonly pilots: readonly PilotStats[];
  readonly points: number;
}

export interface ModeRecapView {
  readonly mode: 'math-tunnel' | 'side-shooter' | 'fast-math';
  readonly endedAt: number;
  readonly stats: SectionStats;
}
