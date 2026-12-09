import type { DebrisPlacement, ObstacleHalfSize } from './model.ts';

export function obstacleHalfSize(obstacle: DebrisPlacement): ObstacleHalfSize {
  if ('radius' in obstacle) return { x: obstacle.radius, y: obstacle.radius, z: obstacle.radius };
  return obstacle.halfSize;
}
