import { trackDistance } from './flight-path.ts';
import { scatteredDropPosition } from './flight-drops.ts';
import type { ShieldOrb, ShieldOrbPosition, TrackView } from './model.ts';

export const SHIELD_ORB_COLOR = '#73eaff';
export const SHIELD_PER_ORB = 10;
export const ORBS_PER_PILOT = 3;
export const RECOVERY_SECONDS = 3.25;

export function shieldOrbPosition(orb: ShieldOrb, time: number, track: TrackView, recoveryAt: number | null): ShieldOrbPosition {
  // Anchored drops approach as the squad advances. Older tunnel drops
  // without a station follow the squad until recovery begins.
  const railAt = orb.anchor ?? trackDistance(Math.min(time, recoveryAt ?? time), track);
  return scatteredDropPosition(orb, time, railAt);
}
