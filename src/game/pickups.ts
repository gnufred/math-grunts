import { BOMB, WEAPONS } from './math.ts';

export const SHIELD_CHARGE = { name: 'Shield Charge', color: '#73eaff', amount: 30 } as const;
export const PICKUP_DETAILS = { ...WEAPONS, bomb: BOMB, shield: SHIELD_CHARGE } as const;
