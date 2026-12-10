import type { EnemyKind, FlightMode, RailPoint } from './model.ts';

export const BOMB = { nameKey: 'weapon.name.bomb', color: '#ff7584', problems: 2, time: 12, damage: 70 } as const;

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
