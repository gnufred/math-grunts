export const MODE_RECAP_SECONDS = 2;

export interface ModeTotals {
  kills: number;
  correct: number;
  attempted: number;
  shieldRestored: number;
  shipsLost: number;
}

export interface SectionStats extends Readonly<ModeTotals> {
  readonly seconds: number;
}

export type ModeRecapView = { readonly remaining: number } & (
  | { readonly mode: 'math-tunnel' | 'side-shooter'; readonly stats: SectionStats }
  | { readonly mode: 'fast-math' }
);
