import type { DebrisPlacement, ObstacleHalfSize } from './model.ts';

export const MINE_RADIUS = 1.04;

export function obstacleHalfSize(obstacle: DebrisPlacement): ObstacleHalfSize {
  if ('radius' in obstacle) return { x: obstacle.radius, y: obstacle.radius, z: obstacle.radius };
  return obstacle.halfSize;
}

export function rollGatePanels(gate: Extract<DebrisPlacement, { kind: 'roll-gate' }>) {
  const x = (gate.halfSize.x - gate.halfGap) / 2;
  const halfSize = { ...gate.halfSize, x };
  return [-1, 1].map(side => ({ offset: side * (gate.halfGap + x), halfSize }));
}
