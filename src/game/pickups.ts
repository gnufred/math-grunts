import { BOMB } from '../shared/math-bomb.ts';
import type { PickupView, WeaponRank } from '../shared/model.ts';
import { WEAPONS } from './math.ts';

export const PICKUP_DETAILS = { ...WEAPONS, bomb: BOMB } as const;
export const WEAPON_GATE_REACH = 1.65;
export const INTAKE_WEAPON_LANE = 3.4;

export interface WeaponRow {
  readonly at: number;
  readonly upgradeX: number;
  readonly downgradeX?: number;
}

// Keep the inner lanes open for shield orbs during this flight.
export const WARDEN_WEAPON_ROW: WeaponRow = { at: 1.8, upgradeX: 4.2, downgradeX: -4.2 };

export function weaponGatesFor({ at, upgradeX, downgradeX }: WeaponRow, rank: WeaponRank): PickupView[] {
  const gates: PickupView[] = [];
  if (downgradeX !== undefined && rank !== 1) gates.push({ at, x: downgradeX, item: rank === 2 ? 1 : 2 });
  if (rank !== 3) gates.push({ at, x: upgradeX, item: rank === 1 ? 2 : 3 });
  return gates;
}

export function weaponGateFor(row: readonly PickupView[], pilotX: number): PickupView | undefined {
  return row.find(gate => Math.abs(pilotX - gate.x) <= WEAPON_GATE_REACH);
}
