import { clamp } from './model.ts';
import type { EnemyView } from './model.ts';
import { FLIGHT_CENTER_Y } from './track-layout.ts';

type EnemyPosition = Pick<EnemyView, 'kind' | 'x' | 'depth' | 'spawnedAt'>;

const FLIGHT = {
  auditor: { sway: 0.52, speed: 1.45, altitude: 0.70, lift: 0.3 },
  printer: { sway: 1.30, speed: 0.91, altitude: 0.88, lift: 0.24 },
  goose: { sway: 1.03, speed: 2.10, altitude: 1.22, lift: 0.94 },
  cutlet: { sway: 0.78, speed: 2.75, altitude: 0.42, lift: 0.48 },
  moon: { sway: 0.23, speed: 0.83, altitude: 0.86, lift: 0.39 },
} as const;

export function enemyFlightOffset(enemy: EnemyPosition, time: number) {
  const { sway, speed, altitude, lift } = FLIGHT[enemy.kind];
  const age = Math.max(0, time - enemy.spawnedAt);
  const phase = enemy.x * 0.73 + enemy.depth * 0.61;
  const arrival = clamp(age / 0.82, 0, 1);
  return {
    x: enemy.x + Math.sin(age * speed + phase) * sway,
    y: altitude + Math.cos(age * 1.61 + phase) * lift - FLIGHT_CENTER_Y,
    depth: enemy.depth + (1 - arrival) ** 2 * 11,
    arrival,
  };
}
