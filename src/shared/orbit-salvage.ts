import type { RailPoint } from './model.ts';

export const SALVAGE_POINTS = 24;
export const SALVAGE_GOLD = '#ffd069';

export interface OrbitSalvage extends RailPoint {
  id: number;
}
