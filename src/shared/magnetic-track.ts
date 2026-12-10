import { clamp } from './model.ts';
import type { Difficulty } from './model.ts';
import type { RoomConnections } from './flight-path.ts';
import { hullRadius, pilotHull, ROLL_GATE_HULL } from './ship-roll.ts';
import type { RollDirection } from './ship-roll.ts';
import type { SprintBoss } from './sprint-boss.ts';
import type { SprintMathCue, SprintMathGate } from './sprint-math.ts';

export const MAGNETIC_CENTER_Y = 1.55;
export const MAGNETIC_RADIUS = 7.25;
export const MAGNETIC_SHIP_RADIUS = 5.94;
export const MAGNETIC_PLATE_HALF_DEPTH = 1.25;
export const MAGNETIC_START = 40;
export const MAGNETIC_FINISH = MAGNETIC_START + 480;
export const MAGNETIC_LENGTH = MAGNETIC_FINISH + 80;
export const MAGNETIC_ENTRY_SECONDS = 1.6;
export const MAGNETIC_RESULTS_SECONDS = 3;
export const MAGNETIC_CRUISE_SPEED = 38;
export const MAGNETIC_ACCENT = '#76ecdc';

export type MagneticBend = readonly [start: number, apex: number, end: number, offset: number];

export interface MagneticLayout {
  readonly station: number;
  readonly grade: Difficulty;
  readonly connections?: RoomConnections;
  readonly bends: readonly MagneticBend[];
  readonly obstacles: readonly MagneticObstacle[];
  readonly mathGates: readonly SprintMathGate[];
  readonly boss?: SprintBoss;
}

export interface MagneticSection extends MagneticLayout {
  readonly startAt: number;
  readonly exitAt: number | null;
}

export interface MagneticControls {
  turn: number;
  roll?: RollDirection;
}

interface MagneticArc {
  readonly angle: number;
  readonly halfArc: number;
}

export interface MagneticObstacle extends MagneticArc {
  readonly distance: number;
  readonly kind?: 'mine';
  readonly slotHalfArc?: number;
}

export interface MagneticRacerView {
  readonly id: string;
  readonly distance: number;
  readonly angle: number;
  readonly speed: number;
  readonly roll: number;
  readonly penalty: number;
  readonly mathBoost: number;
  readonly mathBoosts: number;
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
  readonly mathCue: SprintMathCue | null;
}

export function angleBetween(from: number, to: number): number {
  const difference = to - from;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

export function magneticPlateArcs(obstacle: MagneticObstacle): readonly MagneticArc[] {
  const { angle, halfArc, slotHalfArc } = obstacle;
  if (slotHalfArc === undefined) return [obstacle];
  const panel = (halfArc - slotHalfArc) / 2;
  const offset = slotHalfArc + panel;
  return [{ angle: angle - offset, halfArc: panel }, { angle: angle + offset, halfArc: panel }];
}

export function magneticHullRadius(roll: number, inSpacesuit = false): number {
  const radialReach = hullRadius(pilotHull(inSpacesuit, ROLL_GATE_HULL), roll, 0, 1);
  return Math.min(MAGNETIC_SHIP_RADIUS, MAGNETIC_RADIUS - radialReach - 0.15);
}

export function magneticSlotHullArc(roll: number, inSpacesuit = false): number {
  return Math.atan2(hullRadius(pilotHull(inSpacesuit, ROLL_GATE_HULL), roll, 1, 0), magneticHullRadius(roll, inSpacesuit));
}

export function magneticProgress(distance: number): number {
  return clamp((distance - MAGNETIC_START) / (MAGNETIC_FINISH - MAGNETIC_START), 0, 1);
}

export function magneticTurnRate(speed: number): number {
  return 3.03 - 0.025 * speed;
}

function smooth(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function magneticBendX(bends: readonly MagneticBend[], distance: number): number {
  const bend = bends.find(([start, , end]) => distance > start && distance < end);
  if (!bend) return 0;
  const [start, apex, end, offset] = bend;
  const progress = distance < apex ? (distance - start) / (apex - start) : (end - distance) / (end - apex);
  return offset * smooth(progress);
}

export function magneticRoundness(distance: number, connections?: RoomConnections): number {
  // Blend the cylinder into the main rail where the flight mode changes.
  // Adjacent Sprint rooms keep their common wall fully round.
  const entry = connections?.fromPrevious ? 1 : smooth((distance - 14) / (MAGNETIC_START - 14));
  const exit = connections?.toNext ? 1 : smooth((MAGNETIC_LENGTH - 12 - distance) / 48);
  return entry * exit;
}

export function magneticPoint(angle: number, radius: number): { x: number; y: number } {
  return { x: Math.sin(angle) * radius, y: MAGNETIC_CENTER_Y - Math.cos(angle) * radius };
}
