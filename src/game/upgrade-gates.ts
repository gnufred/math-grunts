import type { UpgradeLimits } from '../shared/upgrades.ts';
import type { PlannedCampaignLevel } from '../shared/campaign-plan.ts';

export interface UpgradeGate extends UpgradeLimits {
  /** Seconds into the room when the shared flight rail reaches the gate. */
  readonly at: number;
}

const GATES: Readonly<Record<string, UpgradeGate | undefined>> = {
  intake: { at: 2.1, cap: 3, initialLevel: 1 },
  'recovery-canteen': { at: 1.8, cap: 3, initialLevel: 1 },
  'recovery-arbitration': { at: 1.8, cap: 3, initialLevel: 1 },
};

export function upgradeGateFor(stageId: string): UpgradeGate | undefined {
  return GATES[stageId];
}

export function campaignUpgradeLimits(level: PlannedCampaignLevel, gate: 1 | 2 | 3 | 4): UpgradeLimits {
  const cap = level === 1 ? 3 : gate === 1 ? 4 : 5;
  return { cap, initialLevel: level === 1 ? 1 : 2 };
}
