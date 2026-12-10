export const WEAPON_ORDER = ['addition', 'subtraction', 'multiplication', 'division', 'compound', 'priority'] as const;
export type WeaponKind = typeof WEAPON_ORDER[number];

export const WEAPON_LEVELS = [1, 2, 3, 4, 5] as const;
export type WeaponLevel = typeof WEAPON_LEVELS[number];
export type ByWeaponLevel<T> = Readonly<Record<WeaponLevel, T>>;

export interface EquippedWeapon {
  readonly kind: WeaponKind;
  readonly level: WeaponLevel;
}

export type WeaponFamilies = readonly [WeaponKind, ...WeaponKind[]];

export interface WeaponLoadout {
  readonly families: WeaponFamilies;
  readonly rank: WeaponLevel;
}

export const STARTING_LOADOUT = { families: ['addition'], rank: 1 } as const satisfies WeaponLoadout;
export const STARTING_WEAPON = { kind: STARTING_LOADOUT.families[0], level: STARTING_LOADOUT.rank } as const satisfies EquippedWeapon;

export const WEAPON_DETAILS = {
  addition: {
    nameKey: 'weapon.name.addition', color: '#caeb77',
    examples: { 1: ['3 + 4', '= 7'], 2: ['12 + 5', '→ 10 + 7 = 17'], 3: ['18 + 7', '→ 20 + 5 = 25'],
      4: ['47 + 28', '→ 67 + 8 = 75'], 5: ['276 + 158', '→ 426 + 8 = 434'] },
  },
  subtraction: {
    nameKey: 'weapon.name.subtraction', color: '#ffd576',
    examples: { 1: ['9 − 3', '= 6'], 2: ['17 − 4', '→ 10 + 3 = 13'], 3: ['23 − 6', '→ 20 − 3 = 17'],
      4: ['52 − 18', '→ 42 − 8 = 34'], 5: ['431 − 168', '→ 271 − 8 = 263'] },
  },
  multiplication: {
    nameKey: 'weapon.name.multiplication', color: '#ffac74',
    examples: { 1: ['2 × 4', '→ 4 + 4 = 8'], 2: ['3 × 4', '→ 4 + 4 + 4 = 12'], 3: ['6 × 7', '→ 35 + 7 = 42'],
      4: ['14 × 3', '→ 30 + 12 = 42'], 5: ['23 × 14', '→ 230 + 92 = 322'] },
  },
  division: {
    nameKey: 'weapon.name.division', color: '#7eeddb',
    examples: { 1: ['20 ÷ 5', '= 4'], 2: ['24 ÷ 4', '= 6'],
      3: ['42 ÷ 6', '= 7'], 4: ['72 ÷ 6', '→ 10 + 2 = 12'], 5: ['252 ÷ 12', '→ 20 + 1 = 21'] },
  },
  compound: {
    nameKey: 'weapon.name.compound', color: '#f5a6c9',
    examples: { 1: ['3 + 4 + 2', '→ 7 + 2 = 9'], 2: ['9 + 4 − 2', '→ 13 − 2 = 11'], 3: ['6 + 4 − 3 + 2', '→ 7 + 2 = 9'],
      4: ['12 + 5 − 3 + 4', '→ 14 + 4 = 18'], 5: ['14 + 5 − 3 + 8 − 2', '→ 24 − 2 = 22'] },
  },
  priority: {
    nameKey: 'weapon.name.priority', color: '#c8a9ff',
    examples: { 1: ['(2 + 3) × 2', '→ 5 × 2 = 10'], 2: ['(7 − 3) × 2', '→ 4 × 2 = 8'], 3: ['2 + 3 × 4', '→ 2 + 12 = 14'],
      4: ['(2 + 4) × (6 − 3)', '→ 6 × 3 = 18'], 5: ['3 × (2 + (4 − 1))', '→ 3 × (2 + 3) = 15'] },
  },
} as const satisfies Record<WeaponKind, {
  nameKey: string;
  color: string;
  examples: ByWeaponLevel<readonly [question: string, work: string]>;
}>;

const SHOT_DAMAGE: ByWeaponLevel<number> = { 1: 20, 2: 24, 3: 28, 4: 32, 5: 36 };

export function isWeaponLevel(value: unknown): value is WeaponLevel {
  return WEAPON_LEVELS.some(level => level === value);
}

export function weaponFamilies(values: unknown): WeaponFamilies | undefined {
  if (!Array.isArray(values) || !values.length || values.length > WEAPON_ORDER.length) return;
  const selected = WEAPON_ORDER.filter(kind => values.includes(kind));
  if (selected.length !== values.length) return;
  const [first, ...rest] = selected;
  return [first, ...rest];
}

export function nextWeaponRank(rank: WeaponLevel, step: -1 | 1): WeaponLevel {
  return WEAPON_LEVELS[rank - 1 + step] ?? rank;
}

export function weaponDamage(rank: WeaponLevel): number {
  return SHOT_DAMAGE[rank];
}
