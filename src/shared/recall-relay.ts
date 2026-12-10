import { clamp } from './model.ts';

export const RECALL_MISSILE_SPEED = 2.7;
export const RECALL_MUZZLE_DEPTH = 2.72;
export const RECALL_SPREAD_SECONDS = 0.72;
export const RECALL_WINDUP_SECONDS = 0.96;
export const RECALL_DAMAGED_INTERVAL = 2.02;
export const RECALL_MISSILE_REACH = { y: 0.23, distance: 0.67 } as const;

export const RECALL_LANES = [-3.04, -1.47, 0.10, 1.67, 3.24, 4.81] as const;
export const RECALL_PORTS = RECALL_LANES.map((lane, index) => ({
  x: index % 2 ? 0.88 : -0.88,
  y: (index - 2.5) * 0.50,
  lane,
}));

export type RecallPort = typeof RECALL_PORTS[number];

export interface RecallMissilePath {
  readonly launchY: number;
  readonly lane: number;
}

const WIDE_GAPS = [2, 0, 4, 1, 3];
const NARROW_GAPS = [3, 1, 4, 2, 0, 5];

export function recallSalvo(volley: number, damaged: boolean): RecallPort[] {
  const gaps = damaged ? NARROW_GAPS : WIDE_GAPS;
  const start = gaps[volley % gaps.length];
  const end = start + (damaged ? 1 : 2);
  return RECALL_PORTS.filter((_, index) => index < start || index >= end);
}

export function recallMissileAltitude(path: RecallMissilePath, age: number): number {
  const t = clamp(age / RECALL_SPREAD_SECONDS, 0, 1);
  return path.launchY + (path.lane - path.launchY) * t * t * (3 - 2 * t);
}
