import type { MathFailureReason, PilotId } from './model.ts';

export type MatchMode = 'salvage' | 'fast-math';

export const FAST_MATH_TIERS = {
  basic: { points: 1 },
  standard: { points: 2 },
  expert: { points: 3 },
} as const;
export type FastMathTier = keyof typeof FAST_MATH_TIERS;

export const FAST_MATH_SECONDS = 60;
export const FAST_MATH_TARGETS = 18;
export const FAST_MATH_MISS_DAMAGE = 25;
export const CAMPAIGN_FAST_MATH_SECONDS = 20;
export const CAMPAIGN_FAST_MATH_TARGETS = 6;
export const CAMPAIGN_FAST_MATH_POINTS = 12;

export type FastMathStatus = 'solving' | 'cleared' | 'shield-lost' | 'time-up';

export interface FastMathScore {
  id: string;
  pilot: PilotId;
  tier: FastMathTier;
  points: number;
  cleared: number;
  attempted: number;
  shield: number;
  status: FastMathStatus;
  place: number | null;
}

export interface FastMathMiss {
  reason: MathFailureReason;
  tileTotal?: number;
  expression: string;
  answer: number;
  shieldLost: number;
}

export interface FastMathView {
  scores: FastMathScore[];
  finished: boolean;
  miss: FastMathMiss | null;
  endsAt: number;
  targetCount: number;
}

export function isMatchMode(value: unknown): value is MatchMode {
  return value === 'salvage' || value === 'fast-math';
}

export function isFastMathTier(value: unknown): value is FastMathTier {
  return typeof value === 'string' && Object.hasOwn(FAST_MATH_TIERS, value);
}
