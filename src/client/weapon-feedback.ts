import type { MathFailureReason } from '../shared/model.ts';
import { t } from './locale.ts';

export const MATH_FAILURE_LABELS: Record<MathFailureReason, string> = {
  'wrong-answer': t('review.wrongAnswer'),
  timeout: t('review.timeout'),
};

// Rejoining a room restores the loadout from the snapshot. Old gates should
// stay quiet instead of playing their feedback from the retained event list.
export const PICKUP_CUE_MAX_AGE = 0.65;
