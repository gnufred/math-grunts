import { enemyFlightOffset } from '../shared/enemy-flight.ts';
import { isMathBoss } from '../shared/boss-encounters.ts';
import { clamp } from '../shared/model.ts';
import type { EnemyKind, ShieldOrb, ShieldOrbPosition, TrackView } from '../shared/model.ts';
import { ORBS_PER_PILOT, shieldOrbPosition } from '../shared/shield-orbs.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { closestContact, flightPoint } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import type { Enemy } from './encounter.ts';
import { integer } from './random.ts';
import type { Random } from './random.ts';

const LANDINGS = [
  { x: 2.85, y: 1.65, depth: 12.5 },
  { x: -2.55, y: -1.5, depth: 21.8 },
  { x: 2.55, y: 2.55, depth: 31 },
];

// Pick up with the edge of a wing or a near pass. Vertical reach still
// leaves each drop outside the path of a ship cruising at its default height.
const ORB_REACH = { x: 1.55, y: 1.05, distance: 1.9 };

export function scatterShieldOrbs(enemy: Enemy, time: number, anchor: number, pilots: number,
  random: Random, nextId: () => number): ShieldOrb[] {
  const { x, y, depth } = enemyFlightOffset(enemy, time);
  const side = Math.sign(enemy.x) || (random() < 0.5 ? 1 : -1);
  const count = isMathBoss(enemy.kind) ? ORBS_PER_PILOT : enemy.kind === 'cutlet' ? 1 : Math.ceil(ORBS_PER_PILOT / pilots);
  const first = count === ORBS_PER_PILOT ? 0 : integer(random, 0, LANDINGS.length - 1);
  const stagger = (random() - 0.5) * 2.3;
  return Array.from({ length: count }, (_, index) => {
    const landing = LANDINGS[(first + index) % LANDINGS.length];
    return {
      id: nextId(), enemyId: enemy.id, releasedAt: time, anchor, origin: { x, y, depth },
      landing: { x: clamp(enemy.x * 0.63 + side * landing.x, -5.7, 5.7), y: landing.y, depth: landing.depth + stagger },
    };
  });
}

export function ventBossShield(enemy: Enemy, phase: 2 | 3, time: number, anchor: number, id: number, centerLane: boolean): ShieldOrb {
  const { x, y, depth } = enemyFlightOffset(enemy, time);
  // An anchored cell flies back from the boss and can be collected while the
  // squad is still shooting. The later layer puts its cell on the other side.
  return {
    id, enemyId: enemy.id, releasedAt: time, anchor, origin: { x, y, depth },
    landing: phase === 2 ? { x: centerLane ? 0.55 : 1.8, y: 0.48, depth: 14.1 } : { x: -1.85, y: 0.86, depth: 19.2 },
  };
}

export function scatterSideShieldOrb(enemy: { id: number; kind: EnemyKind }, wreck: ShieldOrbPosition, time: number, id: number, random: Random): ShieldOrb {
  const scatter = random() < 0.5 ? 0.55 : -0.5;
  return {
    id, enemyId: enemy.id, releasedAt: time, anchor: wreck.station,
    origin: { x: 0, y: wreck.y, depth: 0 },
    landing: { x: 0, y: clamp(wreck.y + scatter, -1.6, 4), depth: 1.8 },
  };
}

export function shieldOrbContact(orb: ShieldOrb, from: FlightPoint, to: FlightPoint, previousTime: number, time: number,
  recoveryAt: number | null, track: TrackView, marks: Landmarks): number | null {
  const before = shieldOrbPosition(orb, previousTime, track, recoveryAt);
  const after = shieldOrbPosition(orb, time, track, recoveryAt);
  if (to.distance < Math.min(before.station, after.station) - ORB_REACH.distance ||
      from.distance > Math.max(before.station, after.station) + ORB_REACH.distance) return null;
  const targetFrom = flightPoint(before, before.station, marks);
  const targetTo = flightPoint(after, after.station, marks);
  return closestContact(from, to, targetFrom, targetTo, ORB_REACH);
}
