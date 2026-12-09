import type { ModeTotals, PilotStats } from './run-report.ts';

export const MODE_RECAP_SECONDS = 2;

export interface SectionStats extends Readonly<ModeTotals> {
  readonly seconds: number;
  readonly pilots: readonly PilotStats[];
}

export type ModeRecapView = { readonly remaining: number } & (
  | { readonly mode: 'math-tunnel' | 'side-shooter'; readonly stats: SectionStats }
  | { readonly mode: 'fast-math' }
);
