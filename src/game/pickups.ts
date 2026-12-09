import { BOMB } from '../shared/math-bomb.ts';
import type { PickupView } from '../shared/model.ts';
import { LEVEL_ONE_WEAPONS, SKIP_GATE_COLOR, WEAPON_DETAILS, WEAPON_LEVELS } from '../shared/weapons.ts';
import type { EquippedWeapon, WeaponKind, WeaponLevel, WeaponLoadout } from '../shared/weapons.ts';
import { integer, randomFor } from './random.ts';

export const PICKUP_DETAILS = { ...WEAPON_DETAILS, bomb: BOMB, skip: { color: SKIP_GATE_COLOR } } as const;
export const WEAPON_GATE_REACH = 1.65;
const SIDE_LANE = WEAPON_GATE_REACH * 2;

interface UpgradeStop {
  at: number;
  cap: WeaponLevel;
  unlock?: WeaponLevel;
}

const WEAPON_UPGRADES: Readonly<Record<string, UpgradeStop | undefined>> = {
  intake: { at: 2.1, cap: 3 },
  'recovery-canteen': { at: 1.8, cap: 3 },
  'recovery-arbitration': { at: 1.8, cap: 3 },
  'earth-arrival': { at: 2.45, cap: 4, unlock: 2 },
  'earth-station-pass': { at: 2.75, cap: 5, unlock: 2 },
  'recovery-earth-nerd': { at: 1.8, cap: 5, unlock: 2 },
};

export interface WeaponRow extends UpgradeStop {
  readonly order: readonly WeaponKind[];
}

export function weaponRowFor(seed: number, stageId: string): WeaponRow | undefined {
  const stop = WEAPON_UPGRADES[stageId];
  if (!stop) return;
  const random = randomFor(seed, `weapon-row:${stageId}`);
  const remaining = [...LEVEL_ONE_WEAPONS];
  const order = LEVEL_ONE_WEAPONS.map(() => remaining.splice(integer(random, 0, remaining.length - 1), 1)[0]);
  return { ...stop, order };
}

export function weaponGatesFor(row: WeaponRow, loadout: WeaponLoadout): PickupView[] {
  const upgrades: EquippedWeapon[] = [];
  for (const kind of row.order) {
    const level = WEAPON_LEVELS.at(loadout[kind] ?? ((row.unlock ?? 1) - 1));
    if (level && level <= row.cap) upgrades.push({ kind, level });
    if (upgrades.length === 2) break;
  }
  const gates: PickupView[] = [{ at: row.at, x: 0, item: null }];
  if (upgrades[0]) gates.unshift({ at: row.at, x: -SIDE_LANE, item: upgrades[0] });
  if (upgrades[1]) gates.push({ at: row.at, x: SIDE_LANE, item: upgrades[1] });
  return gates;
}

export function weaponGateFor(row: readonly PickupView[], pilotX: number): PickupView | undefined {
  // At either shared edge, keeping the loadout wins over an upgrade.
  if (Math.abs(pilotX) <= WEAPON_GATE_REACH) return row.find(gate => gate.item === null);
  return row.find(gate => gate.item !== null && Math.abs(pilotX - gate.x) <= WEAPON_GATE_REACH);
}
