import { clamp } from './model.ts';

export const SPIDER_LEG_HALF_DEPTH = 0.88;
export const SPIDER_LEG_INNER_RADIUS = 4.85;
export const SPIDER_CELL_READY_AT = 1.48;
export const SPIDER_CELL_ID = -1;

export interface SpiderLeg {
  readonly distance: number;
  readonly angle: number;
  readonly swing: number;
  readonly halfArc: number;
  readonly offset: number;
}

export interface SprintSpider {
  readonly distance: number;
  readonly angle: number;
  readonly legs: readonly SpiderLeg[];
  readonly cell: { readonly distance: number; readonly angle: number };
}

export function spiderLegAngle(leg: SpiderLeg, elapsed: number): number {
  return leg.angle + leg.swing * Math.sin(elapsed * 2.9 + leg.offset);
}

export function spiderCellTravel(elapsed: number): number {
  const amount = clamp((elapsed - 0.70) / (SPIDER_CELL_READY_AT - 0.70), 0, 1);
  return amount * amount * (3 - 2 * amount);
}
