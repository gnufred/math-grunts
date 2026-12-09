import type { ContractFormat } from './contract-format.ts';

export const LEVEL_ONE = { number: 1, format: 'mixed' } as const satisfies { number: number; format: ContractFormat };
export const CAMPAIGN_LEVELS = [LEVEL_ONE, { number: 2 }, { number: 3 }] as const;
export const LEVEL_ONE_OPENING_SECONDS = 5.2;

export interface OpeningView {
  readonly level: typeof LEVEL_ONE.number;
  readonly age: number;
  readonly duration: number;
}
