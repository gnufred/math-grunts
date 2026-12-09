import { FORWARD_SPEED } from './flight-path.ts';
import type { RoomConnections } from './flight-path.ts';
import { clamp } from './model.ts';
import type { Difficulty, EnemyKind, WeaponPlatform } from './model.ts';
import type { GalleryMathRow, GalleryPower } from './gallery-math.ts';

export const SIDE_SECONDS = 18;
export const SIDE_TURN_SECONDS = 1.25;
export const SIDE_LEAD_LIMITS = { min: -6.1, max: 6.9 } as const;
export const BLASTER_SPEED = 47;
export const HOSTILE_BOLT_SPEED = -9.5;
// Patrols fly along the rail. The speed difference is how fast they close on a cruising pilot.
export const SIDE_PATROL_SPEED = FORWARD_SPEED - 4.2;

export interface SideGallery {
  readonly startAt: number;
  readonly station: number;
  readonly grade: Difficulty;
  readonly connections?: RoomConnections;
}

export interface SidePoint {
  station: number;
  y: number;
}

export interface SideEnemyView extends SidePoint {
  id: number;
  kind: EnemyKind;
  shield: number;
  maxShield: number;
  charge: number;
}

export interface SideBoltView extends SidePoint {
  id: number;
  platform: WeaponPlatform;
  age: number;
  power?: GalleryPower;
}

export interface SideShooterView {
  pilots: { id: string; lead: number; power: GalleryPower }[];
  enemies: SideEnemyView[];
  bolts: SideBoltView[];
  mathRows: GalleryMathRow[];
  kills: number;
}

export function sideTurnBlend(age: number, connections?: RoomConnections): number {
  const entry = connections?.fromPrevious ? SIDE_TURN_SECONDS : age;
  const exit = connections?.toNext ? SIDE_TURN_SECONDS : SIDE_SECONDS - age;
  const amount = clamp(Math.min(entry, exit) / SIDE_TURN_SECONDS, 0, 1);
  return amount * amount * (3 - 2 * amount);
}
