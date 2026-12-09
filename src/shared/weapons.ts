export const LEVEL_ONE_WEAPONS = ['addition', 'subtraction', 'multiplication', 'division', 'compound', 'priority'] as const;
export const WEAPON_ORDER = [...LEVEL_ONE_WEAPONS] as const;
export type WeaponKind = typeof WEAPON_ORDER[number];

export const WEAPON_LEVELS = [1, 2, 3, 4, 5] as const;
export type WeaponLevel = typeof WEAPON_LEVELS[number];
export type ByWeaponLevel<T> = Readonly<Record<WeaponLevel, T>>;

export interface EquippedWeapon {
  readonly kind: WeaponKind;
  readonly level: WeaponLevel;
}

export type WeaponLoadout = Readonly<{ addition: WeaponLevel } & Partial<Record<WeaponKind, WeaponLevel>>>;

export const STARTING_WEAPON = { kind: 'addition', level: 1 } as const satisfies EquippedWeapon;
export const STARTING_LOADOUT = { addition: STARTING_WEAPON.level } as const satisfies WeaponLoadout;
export const ORBIT_LOADOUT = { addition: 3 } as const satisfies WeaponLoadout;
export const SKIP_GATE_COLOR = '#a4b7c7';

export const WEAPON_DETAILS = {
  addition: { nameKey: 'weapon.name.addition', detailKey: 'weapon.detail.addition', color: '#caeb77', damage: { 1: 18, 2: 23, 3: 28, 4: 34, 5: 41 } },
  subtraction: { nameKey: 'weapon.name.subtraction', detailKey: 'weapon.detail.subtraction', color: '#ffd576', damage: { 1: 20, 2: 25, 3: 30, 4: 37, 5: 43 } },
  multiplication: { nameKey: 'weapon.name.multiplication', detailKey: 'weapon.detail.multiplication', color: '#ffac74', damage: { 1: 22, 2: 27, 3: 32, 4: 39, 5: 45 } },
  division: { nameKey: 'weapon.name.division', detailKey: 'weapon.detail.division', color: '#7eeddb', damage: { 1: 22, 2: 27, 3: 32, 4: 39, 5: 45 } },
  compound: { nameKey: 'weapon.name.compound', detailKey: 'weapon.detail.compound', color: '#f5a6c9', damage: { 1: 24, 2: 29, 3: 34, 4: 41, 5: 47 } },
  priority: { nameKey: 'weapon.name.priority', detailKey: 'weapon.detail.priority', color: '#c8a9ff', damage: { 1: 26, 2: 31, 3: 36, 4: 43, 5: 50 } },
} as const satisfies Record<WeaponKind, { nameKey: string; detailKey: string; color: string; damage: ByWeaponLevel<number> }>;

const DAMAGE_PER_UPGRADE = 14;

export function equippedWeapons(loadout: WeaponLoadout): EquippedWeapon[] {
  return WEAPON_ORDER.flatMap(kind => {
    const level = loadout[kind];
    return level === undefined ? [] : [{ kind, level }];
  });
}

export function withUpgrade(loadout: WeaponLoadout, { kind, level }: EquippedWeapon): WeaponLoadout {
  return { ...loadout, [kind]: level };
}

export function weaponDamage({ kind, level }: EquippedWeapon, loadout: WeaponLoadout): number {
  // Every pickup helps the full rotation. Unlocking a weapon should add firepower even if it opens at level 1.
  const upgrades = WEAPON_ORDER.reduce((total, type) => total + (loadout[type] ?? 0), -STARTING_WEAPON.level);
  return WEAPON_DETAILS[kind].damage[level] + upgrades * DAMAGE_PER_UPGRADE;
}
