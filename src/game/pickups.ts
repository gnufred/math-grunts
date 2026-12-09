import { BOMB } from '../shared/math-bomb.ts';
import type { PickupView } from '../shared/model.ts';
import { WEAPONS } from './math.ts';

export const PICKUP_DETAILS = { ...WEAPONS, bomb: BOMB } as const;
export const CENTER_GATE_REACH = 2;

export function weaponGateFor(row: readonly PickupView[], pilotX: number): PickupView | undefined {
  // Give the center lane priority where its widened edge overlaps an outer gate.
  const center = Math.abs(pilotX) <= CENTER_GATE_REACH ? row.find(gate => gate.x === 0) : undefined;
  return center ?? row.find(gate => gate.x !== 0 && Math.abs(pilotX - gate.x) <= 1.65);
}
