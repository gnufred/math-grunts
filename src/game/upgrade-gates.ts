import type { UpgradeLimits } from '../shared/upgrades.ts';

export interface UpgradeGate extends UpgradeLimits {
  /** Seconds into the room when the shared flight rail reaches the gate. */
  readonly at: number;
}

const GATES: Readonly<Record<string, UpgradeGate | undefined>> = {
  intake: { at: 2.1, cap: 3, initialLevel: 1 },
  'recovery-canteen': { at: 1.8, cap: 3, initialLevel: 1 },
  'recovery-arbitration': { at: 1.8, cap: 3, initialLevel: 1 },
  'earth-arrival': { at: 2.45, cap: 4, initialLevel: 2 },
  'earth-station-pass': { at: 2.75, cap: 5, initialLevel: 2 },
  'recovery-earth-nerd': { at: 1.8, cap: 5, initialLevel: 2 },
};

export function upgradeGateFor(stageId: string): UpgradeGate | undefined {
  return GATES[stageId];
}
