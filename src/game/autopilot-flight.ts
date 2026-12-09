import { FORWARD_SPEED, trackDistance, trackSpeed } from '../shared/flight-path.ts';
import { angleBetween } from '../shared/magnetic-track.ts';
import type { MagneticControls } from '../shared/magnetic-track.ts';
import { clamp, MAX_SHIELD } from '../shared/model.ts';
import type { DebrisView, PilotId, PlayerView, Snapshot, Steering } from '../shared/model.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';
import type { FlightControls } from '../shared/protocol.ts';
import { shieldOrbPosition } from '../shared/shield-orbs.ts';
import { trackLandmarks } from '../shared/track-layout.ts';
import { constrainToTunnel } from './collision.ts';

const LOOK_AHEAD = 2.2;
const CLEAR_AFTER = 0.4;
const FORMATION = {
  vesper: { x: -0.75, y: 0.15, angle: -0.82, throttle: 0.32 },
  tali: { x: 2.4, y: 0.45, angle: 1.52, throttle: 0.48 },
  molt: { x: -2.35, y: -0.48, angle: -1.6, throttle: 0.2 },
  general: { x: 0.65, y: 1.25, angle: 0.91, throttle: 0.39 },
} satisfies Record<PilotId, { x: number; y: number; angle: number; throttle: number }>;

function axis(current: number, desired: number): number {
  return clamp((desired - current) * 1.45, -1, 1);
}

function nearestObstacle(base: Steering, station: number, obstacles: readonly DebrisView[], speed: number): DebrisView | undefined {
  let nearest: DebrisView | undefined;
  for (const obstacle of obstacles) {
    const ahead = (obstacle.station - station) / speed;
    if (ahead < -CLEAR_AFTER || ahead > LOOK_AHEAD) continue;
    const size = obstacleHalfSize(obstacle);
    if (Math.abs(base.x - obstacle.x) > size.x + 1.32 || Math.abs(base.y - obstacle.y) > size.y + 0.55) continue;
    if (!nearest || obstacle.station < nearest.station) nearest = obstacle;
  }
  return nearest;
}

export function avoidObstacle(base: Steering, station: number, obstacle: DebrisView, speed: number): Steering {
  const ahead = (obstacle.station - station) / speed;
  const blend = Math.min(clamp((LOOK_AHEAD - ahead) / 1.62, 0, 1), clamp((ahead + CLEAR_AFTER) / 0.26, 0, 1));
  const size = obstacleHalfSize(obstacle);
  const ease = blend * blend * (3 - 2 * blend);
  if (obstacle.kind === 'pillar') {
    const safeX = obstacle.x - Math.sign(obstacle.x || 1) * (size.x + 1.5);
    return { x: base.x + (safeX - base.x) * ease, y: base.y };
  }
  const goUnder = (obstacle.kind === 'beam' || obstacle.kind === 'mine') && obstacle.y > 1.3;
  const height = obstacle.y + (goUnder ? -1 : 1) * (size.y + 1.05);
  return { x: base.x, y: base.y + (height - base.y) * ease };
}

function steerAroundDebris(state: Snapshot, pilot: PlayerView, aim: Steering, station: number, speed: number,
  sideView = false): FlightControls {
  const obstacle = nearestObstacle(aim, station, state.debris, speed);
  const gate = obstacle?.kind === 'roll-gate' ? obstacle : undefined;
  const roll = gate ? Math.sign(FORMATION[pilot.pilot].x) < 0 ? -1 : 1 : 0;
  const preferred = gate ? { x: 0, y: 0 } : obstacle ? avoidObstacle(aim, station, obstacle, speed) : aim;
  const { position } = constrainToTunnel(preferred, station, trackLandmarks(state.track), pilot.roll, pilot.inSpacesuit);
  return { x: sideView ? 0 : axis(pilot.x, position.x), y: axis(pilot.y, position.y), roll };
}

export function tunnelAutopilot(state: Snapshot, pilot: PlayerView): FlightControls {
  const { stage, track, time } = state;
  const station = trackDistance(time, track);
  const speed = trackSpeed(time, track);
  let aim: Steering = FORMATION[pilot.pilot];
  const pickup = stage?.pickups.find(gate => typeof gate.item === 'number' && gate.item > pilot.weapon &&
    gate.at > stage.age && gate.at - stage.age <= 1.45);
  if (pickup) aim = { x: pickup.x, y: 0 };
  if ((stage?.kind === 'combat' || stage?.kind === 'recovery') && pilot.shield > 0 && pilot.shield < MAX_SHIELD - 8) {
    const recoveryAt = stage.kind === 'recovery' ? time - stage.age : null;
    const nearby = state.shieldOrbs.filter(orb => orb.anchor !== undefined || recoveryAt !== null)
      .map(orb => shieldOrbPosition(orb, time + 0.5, track, recoveryAt))
      .filter(orb => orb.station >= station && orb.station - station < 32)
      .sort((a, b) => a.station - b.station).at(0);
    if (nearby) aim = nearby;
  }
  return steerAroundDebris(state, pilot, aim, station, speed);
}

export function galleryAutopilot(state: Snapshot, pilot: PlayerView): FlightControls {
  const gallery = state.sideShooter;
  const lead = gallery?.pilots.find(pose => pose.id === pilot.id)?.lead ?? 0;
  const station = trackDistance(state.time, state.track) + lead;
  const lane = FORMATION[pilot.pilot].y;
  const target = gallery?.enemies.filter(enemy => enemy.station > station && Math.abs(enemy.y - lane) < 1.45)
    .sort((a, b) => a.station - b.station).at(0);
  const cell = pilot.shield > 0 && pilot.shield < 55 ?
    state.shieldOrbs.map(orb => shieldOrbPosition(orb, state.time + 0.3, state.track, null))
      .find(orb => orb.station > station && orb.station - station < 18) : undefined;
  return steerAroundDebris(state, pilot, { x: 0, y: cell?.y ?? target?.y ?? lane }, station, FORWARD_SPEED, true);
}

export function sprintAutopilot(state: Snapshot, pilot: PlayerView): MagneticControls {
  const racer = state.magneticRace?.racers.find(candidate => candidate.id === pilot.id);
  if (!racer || state.magneticRace?.phase !== 'racing') return { turn: 0, throttle: 0 };
  const { angle, throttle } = FORMATION[pilot.pilot];
  const mines = state.track.magnetic?.obstacles.filter(item =>
    item.kind === 'mine' && item.distance > racer.distance - 3 && item.distance - racer.distance < 72) ?? [];
  const lanes = [angle, -0.82, 0.82, -1.55, 1.55, -2.25, 2.25, Math.PI];
  const clear = lanes.find(lane => mines.every(mine => Math.abs(angleBetween(lane, mine.angle)) > mine.halfArc + 0.32));
  return { turn: clamp(angleBetween(racer.angle, clear ?? angle) * 4, -1, 1), throttle };
}
