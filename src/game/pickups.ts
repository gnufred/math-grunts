import { BOMB, WEAPONS } from './math.ts';

export const PICKUP_DETAILS = { ...WEAPONS, bomb: BOMB } as const;
