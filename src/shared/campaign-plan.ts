import type { Difficulty, Route } from './model.ts';

// Level three has a grade policy ahead of having a playable campaign.
export type PlannedCampaignLevel = 1 | 2 | 3;

export const CAMPAIGN_ROOMS = [
  { slot: 'intake', grade: 1 },
  { slot: 'opening-patrol', grade: 1, repairAfter: true },
  { slot: 'fork-a', grade: 1 },
  { slot: 'flight-a', grade: 1, pressureFrom: 'fork-a' },
  { slot: 'fork-b', grade: 2, repairAfter: true },
  { slot: 'flight-b', grade: 2, pressureFrom: 'fork-b' },
  { slot: 'miniboss', grade: 2, repairAfter: true },
  { slot: 'fork-c', grade: 2 },
  { slot: 'math-a', grade: 2, pressureFrom: 'fork-c' },
  { slot: 'math-b', grade: 2 },
  { slot: 'fork-d', grade: 3, repairAfter: true },
  { slot: 'final', grade: 3, pressureFrom: 'fork-d' },
] as const;

export type CampaignSlot = typeof CAMPAIGN_ROOMS[number]['slot'];

export interface CampaignRoom {
  readonly slot: CampaignSlot;
  readonly number: number;
  readonly baseGrade: Difficulty;
  readonly pressureFrom?: string;
}

export function campaignGrade(level: PlannedCampaignLevel, gradeAtLevelOne: Difficulty): Difficulty {
  return Math.min(5, gradeAtLevelOne + level - 1) as Difficulty;
}

export function campaignPassageGrade(baseGrade: Difficulty, route: Route | null): Difficulty {
  return route === 'pressure' ? Math.min(5, baseGrade + 1) as Difficulty : baseGrade;
}
