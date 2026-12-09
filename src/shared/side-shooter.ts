import { clamp } from './model.ts';
import type { EnemyKind, WeaponPlatform } from './model.ts';

export const SIDE_SECONDS = 18;
export const SIDE_TURN_SECONDS = 1.25;
export const BLASTER_SPEED = 47;
export const HOSTILE_BOLT_SPEED = -9.5;
export const SIDE_PATROL_SPEED = 4.6;

export interface SideGallery {
  station: number;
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
}

export interface SideShooterView {
  pilots: { id: string; lead: number }[];
  enemies: SideEnemyView[];
  bolts: SideBoltView[];
  kills: number;
}

export function sideTurnBlend(age: number): number {
  const amount = clamp(Math.min(age, SIDE_SECONDS - age) / SIDE_TURN_SECONDS, 0, 1);
  return amount * amount * (3 - 2 * amount);
}
