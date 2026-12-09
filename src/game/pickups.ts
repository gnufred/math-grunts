import { BOMB, WEAPONS } from './math.ts';

export const PICKUP_DETAILS = { ...WEAPONS, bomb: BOMB } as const;

export function isInPickupLane(gateX: number, pilotX: number): boolean {
  return Math.abs(pilotX - gateX) <= (gateX === 0 ? 1.28 : 1.65);
}
