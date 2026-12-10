export const SPIDER_LEG_HALF_DEPTH = 0.88;
export const SPIDER_LEG_INNER_RADIUS = 4.85;

export interface SpiderLeg {
  readonly distance: number;
  readonly angle: number;
  readonly swing: number;
  readonly halfArc: number;
  readonly offset: number;
}

export interface SprintSpider {
  readonly kind: 'spider';
  readonly distance: number;
  readonly angle: number;
  readonly legs: readonly SpiderLeg[];
}

export function spiderLegAngle(leg: SpiderLeg, elapsed: number): number {
  return leg.angle + leg.swing * Math.sin(elapsed * 2.9 + leg.offset);
}
