import type { ObstacleHalfSize, Steering } from './model.ts';

export type RollDirection = -1 | 0 | 1;

const QUARTER_TURN = Math.PI / 2;
const ROLL_RATE = QUARTER_TURN / 0.18;

export const FLIGHT_HULL = { x: 1.36, y: 0.43, z: 0.98 };
// The cyan openings use the largest crew silhouette. Ordinary contact
// keeps its more forgiving hull so a wingtip can skim scenery.
export const ROLL_GATE_HULL = { x: 2.26, y: 1.27, z: 2.64 };
export const SPACESUIT_HULL = { x: 0.65, y: 0.58, z: 1.04 };

export function pilotHull(inSpacesuit: boolean, shipHull: ObstacleHalfSize = FLIGHT_HULL): ObstacleHalfSize {
  return inSpacesuit ? SPACESUIT_HULL : shipHull;
}

export function targetRoll(direction: RollDirection = 0): number {
  return direction === 0 ? 0 : -direction * QUARTER_TURN;
}

export function advanceRoll(angle: number, direction: RollDirection | undefined, seconds: number): number {
  const target = targetRoll(direction);
  const step = ROLL_RATE * seconds;
  return Math.abs(target - angle) <= step ? target : angle + Math.sign(target - angle) * step;
}

export function hullRadius(hull: Steering, roll: number, normalX: number, normalY: number): number {
  const cos = Math.cos(roll);
  const sin = Math.sin(roll);
  return Math.hypot(hull.x * (normalX * cos + normalY * sin), hull.y * (normalY * cos - normalX * sin));
}

export function sweptHull(hull: ObstacleHalfSize, before: number, after: number): ObstacleHalfSize {
  const leastRoll = before * after <= 0 ? 0 : Math.min(Math.abs(before), Math.abs(after));
  const mostRoll = Math.max(Math.abs(before), Math.abs(after));
  return { x: hullRadius(hull, leastRoll, 1, 0), y: hullRadius(hull, mostRoll, 0, 1), z: hull.z };
}
