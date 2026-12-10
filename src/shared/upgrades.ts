import { WEAPON_LEVELS, WEAPON_ORDER } from './weapons.ts';
import type { EquippedWeapon, WeaponKind, WeaponLevel, WeaponLoadout } from './weapons.ts';

export const UPGRADE_SECONDS = 5;
export const UPGRADE_GATE_COLOR = '#d3ef83';
export const UPGRADE_CHOICES = [...WEAPON_ORDER, 'bomb', 'skip'] as const;
export type UpgradeChoice = typeof UPGRADE_CHOICES[number];

export interface UpgradeLimits {
  readonly cap: WeaponLevel;
  readonly initialLevel: WeaponLevel;
}

export interface UpgradeView extends UpgradeLimits {
  readonly id: number;
  readonly remaining: number;
  readonly canChoose: boolean;
  readonly canStockBomb: boolean;
  readonly choice: UpgradeChoice | null;
  readonly ready: number;
  readonly total: number;
}

export interface UpgradeResult {
  readonly at: number;
  readonly item: EquippedWeapon | 'bomb';
}

export function isUpgradeChoice(value: unknown): value is UpgradeChoice {
  return UPGRADE_CHOICES.some(choice => choice === value);
}

export function nextWeaponUpgrade(loadout: WeaponLoadout, kind: WeaponKind,
  { cap, initialLevel }: UpgradeLimits): EquippedWeapon | undefined {
  const current = loadout[kind];
  const level = current === undefined ? initialLevel : WEAPON_LEVELS.at(current);
  return level !== undefined && level <= cap ? { kind, level } : undefined;
}
