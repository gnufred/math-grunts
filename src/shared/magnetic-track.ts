import { clamp } from './model.ts';

export const MAGNETIC_CENTER_Y = 1.55;
export const MAGNETIC_RADIUS = 7.25;
export const MAGNETIC_SHIP_RADIUS = 5.94;
export const MAGNETIC_START = 40;
export const MAGNETIC_FINISH = MAGNETIC_START + 320;
export const MAGNETIC_LENGTH = MAGNETIC_FINISH + 80;
export const MAGNETIC_ENTRY_SECONDS = 1.6;
export const MAGNETIC_RESULTS_SECONDS = 3;
export const MAGNETIC_SPEED = { brake: 23, cruise: 38, boost: 59 } as const;
export const MAGNETIC_ACCENT = '#76ecdc';

export interface MagneticSection {
  readonly startAt: number;
  readonly station: number;
  readonly exitAt: number | null;
  readonly obstacles: readonly MagneticObstacle[];
}

export interface MagneticControls {
  turn: number;
  throttle: number;
}

export interface MagneticObstacle {
  readonly distance: number;
  readonly angle: number;
  readonly halfArc: number;
}

export interface MagneticRacerView {
  readonly id: string;
  readonly distance: number;
  readonly angle: number;
  readonly speed: number;
  readonly penalty: number;
}

export interface MagneticStanding {
  readonly id: string;
  readonly place: number | null;
  readonly distance: number;
}

export interface MagneticRaceView {
  readonly phase: 'entry' | 'racing' | 'regroup';
  readonly age: number;
  readonly phaseAge: number;
  readonly elapsed: number;
  readonly racers: readonly MagneticRacerView[];
  readonly standings: readonly MagneticStanding[];
}

export function angleBetween(from: number, to: number): number {
  const difference = to - from;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

export function magneticProgress(distance: number): number {
  return clamp((distance - MAGNETIC_START) / (MAGNETIC_FINISH - MAGNETIC_START), 0, 1);
}

function smooth(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function magneticRoundness(distance: number): number {
  // Give the branch merge room to finish widening before the trunk bends
  // inward. The last stretch is flat again before controls return.
  return smooth((distance - 14) / (MAGNETIC_START - 14)) *
    smooth((MAGNETIC_LENGTH - 12 - distance) / 48);
}

export function magneticPoint(angle: number, radius: number): { x: number; y: number } {
  return { x: Math.sin(angle) * radius, y: MAGNETIC_CENTER_Y - Math.cos(angle) * radius };
}
