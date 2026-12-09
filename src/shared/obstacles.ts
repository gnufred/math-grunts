import { clamp } from './model.ts';
import type { DebrisPlacement, ObstacleHalfSize } from './model.ts';

export const MINE_RADIUS = 1.04;
export const SAW_RADIUS = 1.28;
export const REPO_CLAMP_HALF_SIZE = { x: 1.34, y: 1.27, z: 0.79 };

export function isLooseDebris(obstacle: DebrisPlacement): obstacle is Extract<DebrisPlacement, { kind: 'scrap' | 'canister' | 'satellite-wreck' }> {
  return obstacle.kind === 'scrap' || obstacle.kind === 'canister' || obstacle.kind === 'satellite-wreck';
}

export function obstacleHalfSize(obstacle: DebrisPlacement): ObstacleHalfSize {
  if (obstacle.kind === 'saw') return { x: obstacle.radius, y: obstacle.radius, z: 0.30 };
  if ('radius' in obstacle) return { x: obstacle.radius, y: obstacle.radius, z: obstacle.radius };
  return obstacle.halfSize;
}

export function hazardSweepProgress(gap: number): number {
  // The crossing pose settles before the ship's hull can reach the hazard.
  const approach = clamp((28 - gap) / 23, 0, 1);
  return approach * approach * (3 - 2 * approach);
}

export function rollGatePanels(gate: Extract<DebrisPlacement, { kind: 'roll-gate' }>) {
  const x = (gate.halfSize.x - gate.halfGap) / 2;
  const halfSize = { ...gate.halfSize, x };
  return [-1, 1].map(side => ({ offset: side * (gate.halfGap + x), halfSize }));
}
