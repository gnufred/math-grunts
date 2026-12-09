import { angleBetween } from './magnetic-track.ts';

export const SPRINT_MATH_SPEED = 73;
export const SPRINT_MATH_SECONDS = 1.2;
export const SPRINT_MATH_LANE_HALF_ARC = 0.22;
export const SPRINT_MATH_ACCENT = '#ffd17c';

export interface SprintMathLane {
  readonly angle: number;
  readonly value: number;
}

export interface SprintMathGate {
  readonly distance: number;
  readonly previewFrom: number;
  readonly previewUntil: number;
  readonly lanes: readonly SprintMathLane[];
}

export type SprintMathCue =
  | { kind: 'remember'; distance: number; expression: string }
  | { kind: 'choose'; distance: number }
  | { kind: 'missed'; answer: number };

export function sprintMathLane(gate: SprintMathGate, angle: number): SprintMathLane | undefined {
  return gate.lanes.find(lane => Math.abs(angleBetween(lane.angle, angle)) <= SPRINT_MATH_LANE_HALF_ARC);
}
