import { clamp } from './model.ts';
import type { EnemyView } from './model.ts';
import { FLIGHT_CENTER_Y } from './track-layout.ts';

type EnemyPosition = Pick<EnemyView, 'id' | 'kind' | 'x' | 'depth' | 'spawnedAt'>;

export function enemyFlightOffset(enemy: EnemyPosition, time: number) {
  const boss = enemy.kind === 'moon';
  const arrival = clamp((time - enemy.spawnedAt) / 0.82, 0, 1);
  return {
    x: enemy.x + Math.sin(time * (boss ? 0.83 : 1.75) + enemy.id) * (boss ? 0.23 : 0.62),
    y: (boss ? 0.86 : 0.62) + Math.cos(time * 1.61 + enemy.id) * 0.39 - FLIGHT_CENTER_Y,
    depth: enemy.depth + (1 - arrival) ** 2 * 11,
    arrival,
  };
}
