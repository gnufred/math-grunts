import { enemyFlightOffset } from '../shared/enemy-flight.ts';
import { clamp } from '../shared/model.ts';
import type { Route, ShieldOrb, TrackView } from '../shared/model.ts';
import { ORBS_PER_PILOT, shieldOrbPosition } from '../shared/shield-orbs.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { closestContact, flightPoint } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import type { Enemy } from './encounter.ts';

const LANDINGS = [
  { x: 2.85, y: 1.65, depth: 12.5 },
  { x: -2.55, y: -1.5, depth: 21.8 },
  { x: 2.55, y: 2.55, depth: 31 },
];

// Pick up with the edge of a wing or a near pass. Vertical reach still
// leaves each drop outside the path of a ship cruising at its default height.
const ORB_REACH = { x: 1.55, y: 1.05, distance: 1.9 };

export function scatterShieldOrbs(enemy: Enemy, time: number, pilots: number, nextId: () => number): ShieldOrb[] {
  const { x, y, depth } = enemyFlightOffset(enemy, time);
  const side = Math.sign(enemy.x) || (enemy.id % 2 === 0 ? 1 : -1);
  const count = enemy.kind === 'moon' ? ORBS_PER_PILOT : enemy.kind === 'cutlet' ? 1 : Math.ceil(ORBS_PER_PILOT / pilots);
  const first = count === ORBS_PER_PILOT ? 0 : enemy.id % LANDINGS.length;
  const stagger = ((enemy.id % 3) - 1) * 1.15;
  return Array.from({ length: count }, (_, index) => {
    const landing = LANDINGS[(first + index) % LANDINGS.length];
    return {
      id: nextId(), enemyId: enemy.id, releasedAt: time, origin: { x, y, depth },
      landing: { x: clamp(enemy.x * 0.63 + side * landing.x, -5.7, 5.7), y: landing.y, depth: landing.depth + stagger },
    };
  });
}

export function shieldOrbContact(orb: ShieldOrb, from: FlightPoint, to: FlightPoint, previousTime: number, time: number,
  recoveryAt: number, track: TrackView, route: Route | null, marks: Landmarks): number | null {
  const before = shieldOrbPosition(orb, previousTime, track, recoveryAt);
  const after = shieldOrbPosition(orb, time, track, recoveryAt);
  if (to.distance < Math.min(before.station, after.station) - ORB_REACH.distance ||
      from.distance > Math.max(before.station, after.station) + ORB_REACH.distance) return null;
  const targetFrom = flightPoint(before, before.station, route, marks);
  const targetTo = flightPoint(after, after.station, route, marks);
  return closestContact(from, to, targetFrom, targetTo, ORB_REACH);
}
