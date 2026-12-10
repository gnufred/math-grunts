import { clamp } from './model.ts';
import type { EnemyView } from './model.ts';
import { FLIGHT_CENTER_Y } from './track-layout.ts';
import { isMathBoss } from './boss-encounters.ts';

type EnemyPosition = Pick<EnemyView, 'kind' | 'x' | 'yOffset' | 'depth' | 'spawnedAt' | 'formationSlot'>;

export function firesOrbitMissiles(kind: EnemyView['kind']): boolean {
  return kind === 'sun-harvester' || kind === 'scrap-tug' || kind === 'grok-drone' || kind === 'array-marshal' || kind === 'elon';
}

const FLIGHT = {
  auditor: { sway: 0.52, speed: 1.45, altitude: 0.70, lift: 0.3 },
  printer: { sway: 1.30, speed: 0.91, altitude: 0.88, lift: 0.24 },
  goose: { sway: 1.03, speed: 2.10, altitude: 1.22, lift: 0.94 },
  cutlet: { sway: 0.78, speed: 2.75, altitude: 0.42, lift: 0.48 },
  warden: { sway: 0.40, speed: 0.74, altitude: 1.18, lift: 0.26 },
  compound: { sway: 0.94, speed: 0.67, altitude: 1.50, lift: 0.54 },
  moon: { sway: 0.23, speed: 0.83, altitude: 0.86, lift: 0.39 },
  'sun-harvester': { sway: 0.79, speed: 0.94, altitude: 1.94, lift: 0.49 },
  'scrap-tug': { sway: 1.12, speed: 1.15, altitude: 1.16, lift: 0.52 },
  'grok-drone': { sway: 0.39, speed: 1.18, altitude: 2.45, lift: 0.42 },
  'relay-skimmer': { sway: 1.21, speed: 1.94, altitude: 1.24, lift: 0.56 },
  'number-nerd': { sway: 0.64, speed: 0.77, altitude: 2.05, lift: 0.32 },
  'array-marshal': { sway: 0.51, speed: 0.63, altitude: 2.38, lift: 0.37 },
  elon: { sway: 0.43, speed: 0.73, altitude: 2.43, lift: 0.25 },
  'repo-tug': { sway: 0.36, speed: 0.63, altitude: 1.30, lift: 0.30 },
  'recall-relay': { sway: 0.25, speed: 0.57, altitude: 1.48, lift: 0.60 },
} as const;

export function enemyFlightOffset(enemy: EnemyPosition, time: number) {
  const { sway, speed, altitude, lift } = FLIGHT[enemy.kind];
  const age = Math.max(0, time - enemy.spawnedAt);
  if (enemy.formationSlot !== undefined) {
    // All four sentries orbit the same point in the same frame as the rocket.
    const angle = age * 0.62 + (enemy.formationSlot % 4) * Math.PI / 2 + 0.35;
    return { x: 5.1 * Math.cos(angle), y: 1.45 * Math.sin(angle) + 2.43 - FLIGHT_CENTER_Y,
      depth: 22.8 + 4.6 * Math.sin(angle), arrival: 1 };
  }
  const phase = enemy.x * 0.73 + enemy.depth * 0.61;
  const arrival = isMathBoss(enemy.kind) ? 1 : clamp(age / 0.82, 0, 1);
  return {
    x: enemy.x + Math.sin(age * speed + phase) * sway,
    y: altitude + (enemy.yOffset ?? 0) + Math.cos(age * 1.61 + phase) * lift - FLIGHT_CENTER_Y,
    depth: enemy.depth + (1 - arrival) ** 2 * 11,
    arrival,
  };
}
