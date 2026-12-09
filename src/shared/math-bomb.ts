import { scatteredDropPosition } from './flight-drops.ts';
import type { EnemyKind, FlightDrop, FlightMode, RailPoint } from './model.ts';

export const BOMB = { nameKey: 'weapon.name.bomb', color: '#ff7584', time: 18, damage: 70, backblast: 25 } as const;

export interface BombDrop extends FlightDrop {
  readonly anchor: number;
}

export interface BombPickup {
  readonly at: number;
  readonly position: RailPoint;
}

export interface BombChallengeView {
  readonly pilotId: string;
  readonly remaining: number;
}

export interface BombHit {
  readonly id: number;
  readonly kind: EnemyKind;
  readonly position: RailPoint;
  readonly damage: number;
  readonly destroyed: boolean;
}

export interface BombBlast {
  readonly at: number;
  readonly origin: RailPoint;
  readonly hits: readonly BombHit[];
}

export function supportsMathBomb(mode: FlightMode): boolean {
  return mode === 'math-tunnel' || mode === 'side-shooter';
}

export function bombDropPosition(drop: BombDrop, time: number): RailPoint {
  return scatteredDropPosition(drop, time, drop.anchor);
}
