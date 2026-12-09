import { wireText } from '../shared/i18n/wire-text.ts';
import type { Difficulty, PassageView, Route } from '../shared/model.ts';

export type { Difficulty } from '../shared/model.ts';
export type Hazard = 'scrap' | 'pillar' | 'canister' | 'floor-beam' | 'ceiling-beam' | 'roll-gate' | 'mines';

export interface CombatTuning {
  shield: number;
  damage: number;
  interval: number;
  escort: boolean;
}

export const STARTING_DIFFICULTY: Difficulty = 1;

export const DIFFICULTIES: Record<Difficulty, PassageView & { hazards: readonly Hazard[]; combat: CombatTuning }> = {
  1: {
    mouthWidth: 1, width: 1, hazardLabel: wireText('passage.hazard.clear'), hazards: [],
    combat: { shield: 0.72, damage: 0.42, interval: 1.35, escort: false },
  },
  2: {
    mouthWidth: 0.78, width: 0.87, hazardLabel: wireText('passage.hazard.looseDebris'), hazards: ['scrap'],
    combat: { shield: 0.92, damage: 0.68, interval: 1.18, escort: false },
  },
  3: {
    mouthWidth: 0.64, width: 0.77, hazardLabel: wireText('passage.hazard.pillars'), hazards: ['scrap', 'pillar', 'canister'],
    combat: { shield: 1, damage: 0.86, interval: 1.06, escort: true },
  },
  4: {
    mouthWidth: 0.53, width: 0.68, hazardLabel: wireText('passage.hazard.rollGates'),
    hazards: ['scrap', 'pillar', 'canister', 'floor-beam', 'roll-gate'],
    combat: { shield: 1.1, damage: 1, interval: 1, escort: true },
  },
  5: {
    mouthWidth: 0.43, width: 0.60, hazardLabel: wireText('passage.hazard.mines'),
    hazards: ['scrap', 'pillar', 'canister', 'floor-beam', 'roll-gate', 'ceiling-beam', 'mines'],
    combat: { shield: 1.22, damage: 1.12, interval: 0.94, escort: true },
  },
};

export function difficultyAfterChoice(current: Difficulty, route: Route): Difficulty {
  const step = route === 'pressure' ? 1 : -1;
  return Math.min(5, Math.max(1, current + step)) as Difficulty;
}
