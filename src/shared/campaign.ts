import type { ContractFormat } from './contract-format.ts';

export const LEVEL_ONE = { number: 1, format: 'mixed', title: 'campaign.salvage' } as const;
export const LEVEL_TWO = { number: 2, format: 'earth-orbit', title: 'campaign.earth' } as const;
export const CAMPAIGN_LEVELS = [LEVEL_ONE, LEVEL_TWO, { number: 3 }] as const;
export const PLAYABLE_LEVELS = CAMPAIGN_LEVELS.filter(level => 'format' in level);
export type CampaignLevelNumber = typeof PLAYABLE_LEVELS[number]['number'];
export const LEVEL_ONE_OPENING_SECONDS = 5.2;

export function isEarthContract(format: ContractFormat): boolean {
  return format === LEVEL_TWO.format;
}

export interface OpeningView {
  readonly level: typeof LEVEL_ONE.number;
  readonly age: number;
  readonly duration: number;
}
