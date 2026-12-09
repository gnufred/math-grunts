import { trackDistance } from './flight-path.ts';
import { clamp } from './model.ts';
import type { ShieldOrb, ShieldOrbPosition, TrackView } from './model.ts';

export const SHIELD_ORB_COLOR = '#73eaff';
export const SHIELD_PER_ORB = 10;
export const ORBS_PER_PILOT = 3;
export const RECOVERY_SECONDS = 3.25;

const SCATTER_SECONDS = 0.56;

export function shieldOrbPosition(orb: ShieldOrb, time: number, track: TrackView, recoveryAt: number | null): ShieldOrbPosition {
  const age = clamp((time - orb.releasedAt) / SCATTER_SECONDS, 0, 1);
  const scatter = age ** 2 * (3 - 2 * age);
  const { origin, landing } = orb;
  // Anchored drops approach as the squad advances. Older tunnel drops
  // without a station follow the squad until recovery begins.
  const railAt = orb.anchor ?? trackDistance(Math.min(time, recoveryAt ?? time), track);
  return {
    x: origin.x + (landing.x - origin.x) * scatter,
    y: origin.y + (landing.y - origin.y) * scatter + 0.6 * Math.sin(Math.PI * age),
    station: railAt + origin.depth + (landing.depth - origin.depth) * scatter,
  };
}
