import { trackDistance } from '../shared/flight-path.ts';
import { MAX_SHIELD, pilotCanFly } from '../shared/model.ts';
import type { DebrisImpact, DebrisView, Difficulty, TrackView } from '../shared/model.ts';
import { isLooseDebris } from '../shared/obstacles.ts';
import { advanceRoll } from '../shared/ship-roll.ts';
import { trackLandmarks } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import {
  constrainFlight, debrisContact, DEBRIS_DAMAGE, EASY_TUNNEL_DEBRIS_DAMAGE, flightPoint,
  WALL_DAMAGE, WALL_REARM_DISTANCE, WALL_REARM_SECONDS,
} from './collision.ts';
import type { FlightPoint } from './collision.ts';
import type { CrewPilot } from './crew-roster.ts';
import { STARTING_DIFFICULTY } from './difficulty.ts';
import { steerMathTunnel } from './math-tunnel.ts';
import type { PilotSweep, SideShooter } from './side-shooter.ts';

interface RailTick {
  track: TrackView;
  grade: Difficulty;
  time: number;
  previousTime: number;
  seconds: number;
  stageAge: number;
  gallery: SideShooter | null;
  debris: DebrisView[];
  sweeps?: Map<string, PilotSweep>;
}

interface RailContacts {
  damage: (pilot: CrewPilot, amount: number, source: 'wall' | 'debris' | 'mine', impact?: DebrisImpact) => boolean;
  collectSalvage: (pilot: CrewPilot, from: FlightPoint, to: FlightPoint, marks: Landmarks) => void;
}

export function advanceRailCrew(pilots: readonly CrewPilot[], tick: RailTick, contacts?: RailContacts): DebrisView[] {
  const { track, grade, time, previousTime, seconds, stageAge, gallery, sweeps } = tick;
  const advancing = time > previousTime;
  const before = trackDistance(previousTime, track);
  const after = trackDistance(time, track);
  const marks = trackLandmarks(track);
  const debris = advancing ? tick.debris.filter(obstacle => obstacle.at >= previousTime - 2) : tick.debris;
  const shattered = new Set<number>();
  const damage = !gallery && grade === STARTING_DIFFICULTY ? EASY_TUNNEL_DEBRIS_DAMAGE : DEBRIS_DAMAGE;

  for (const pilot of pilots) {
    const sideMove = gallery?.move(pilot.id, pilot, pilot.steering, seconds, stageAge);
    const fromStation = before + (sideMove?.previousLead ?? 0);
    const toStation = after + (sideMove?.lead ?? 0);
    const from = flightPoint(pilot, fromStation, marks);
    const desired = sideMove?.desired ?? steerMathTunnel(pilot, pilot.steering, seconds);
    const beforeRoll = pilot.roll;
    pilot.roll = advanceRoll(beforeRoll, pilot.steering.roll, seconds);
    const holdsHeading = pilot.connected && !sideMove;
    const wall = constrainFlight(pilot, desired, fromStation, toStation, marks, beforeRoll, pilot.roll, pilot.inSpacesuit, holdsHeading, track.orbit);
    pilot.x = wall.position.x;
    pilot.y = wall.position.y;
    if (wall.clearance >= WALL_REARM_DISTANCE) pilot.touchingWall = false;
    // Comms and Fast Math keep steering and wall limits without resolving contacts.
    if (!advancing || !contacts) continue;
    if (wall.hit) {
      if (!pilot.touchingWall && time >= pilot.wallReadyAt) {
        contacts.damage(pilot, WALL_DAMAGE, 'wall');
        pilot.wallReadyAt = time + WALL_REARM_SECONDS;
      }
      pilot.touchingWall = true;
    }

    const to = flightPoint(pilot, toStation, marks);
    for (const obstacle of debris) {
      if (!pilotCanFly(pilot) || (pilot.inSpacesuit && !sideMove)) break;
      if (pilot.debrisHits.has(obstacle.id)) continue;
      const point = debrisContact(from, to, obstacle, marks, beforeRoll, pilot.roll, pilot.inSpacesuit);
      if (!point) continue;
      pilot.debrisHits.add(obstacle.id);
      if (obstacle.kind === 'mine') {
        contacts.damage(pilot, MAX_SHIELD, 'mine');
        break;
      }
      const shatters = isLooseDebris(obstacle) && !shattered.has(obstacle.id);
      const struck = contacts.damage(pilot, damage, 'debris', { obstacle, at: time, point, shatters });
      if (struck && shatters) shattered.add(obstacle.id);
    }
    if (pilotCanFly(pilot)) {
      if (pilot.shield > 0) contacts.collectSalvage(pilot, from, to, marks);
      sweeps?.set(pilot.id, { from, to, inSpacesuit: pilot.inSpacesuit });
    }
  }
  // Every pilot sweeping a loose object on this tick can hit it before it breaks.
  return shattered.size ? debris.filter(obstacle => !shattered.has(obstacle.id)) : debris;
}
