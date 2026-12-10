import { FORWARD_SPEED, trackDistance, trackSpeed } from '../shared/flight-path.ts';
import { GATE_SNAKE_NOTICE_DISTANCE, gateSnakeIntercept } from '../shared/gate-snake.ts';
import { angleBetween, magneticTurnRate } from '../shared/magnetic-track.ts';
import type { MagneticControls, MagneticObstacle } from '../shared/magnetic-track.ts';
import { clamp, MAX_SHIELD, REPO_CLAMP_KIND } from '../shared/model.ts';
import type { DebrisView, PilotId, PlayerView, Snapshot, Steering } from '../shared/model.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';
import type { FlightControls } from '../shared/protocol.ts';
import { RECALL_LANES, RECALL_MISSILE_REACH, RECALL_MISSILE_SPEED, recallMissileAltitude } from '../shared/recall-relay.ts';
import { shieldOrbPosition } from '../shared/shield-orbs.ts';
import type { SideBoltView } from '../shared/side-shooter.ts';
import { sprintBossCellDistance } from '../shared/sprint-boss.ts';
import { spiderLegAngle } from '../shared/sprint-spider.ts';
import { trackLandmarks } from '../shared/track-layout.ts';
import { constrainToOrbit, constrainToTunnel } from './collision.ts';
import type { FlightProfile } from './autopilot-profile.ts';

const LOOK_AHEAD = 2.2;
const CLEAR_AFTER = 0.4;
const FORMATION = {
  vesper: { x: -0.75, y: 0.15, angle: -0.82 },
  tali: { x: 2.4, y: 0.45, angle: 1.52 },
  molt: { x: -2.35, y: -0.48, angle: -1.6 },
  general: { x: 0.65, y: 1.25, angle: 0.91 },
} satisfies Record<PilotId, Steering & { angle: number }>;

function axis(current: number, desired: number, gain: number): number {
  return clamp((desired - current) * gain, -1, 1);
}

function nearestObstacle(base: Steering, station: number, obstacles: readonly DebrisView[], speed: number,
  lookAhead: number): DebrisView | undefined {
  let nearest: DebrisView | undefined;
  for (const obstacle of obstacles) {
    const ahead = (obstacle.station - station) / speed;
    if (ahead < -CLEAR_AFTER || ahead > lookAhead) continue;
    const size = obstacleHalfSize(obstacle);
    if (Math.abs(base.x - obstacle.x) > size.x + 1.32 || Math.abs(base.y - obstacle.y) > size.y + 0.55) continue;
    if (!nearest || obstacle.station < nearest.station) nearest = obstacle;
  }
  return nearest;
}

export function avoidObstacle(base: Steering, station: number, obstacle: DebrisView, speed: number, lookAhead = LOOK_AHEAD): Steering {
  const ahead = (obstacle.station - station) / speed;
  const blend = Math.min(clamp((lookAhead - ahead) / (lookAhead - 0.58), 0, 1), clamp((ahead + CLEAR_AFTER) / 0.26, 0, 1));
  const size = obstacleHalfSize(obstacle);
  const ease = blend * blend * (3 - 2 * blend);
  if (obstacle.kind === 'pillar') {
    const safeX = obstacle.x - Math.sign(obstacle.x || 1) * (size.x + 1.5);
    return { x: base.x + (safeX - base.x) * ease, y: base.y };
  }
  const goUnder = obstacle.kind === REPO_CLAMP_KIND || ((obstacle.kind === 'beam' || obstacle.kind === 'mine') && obstacle.y > 1.3);
  const height = obstacle.y + (goUnder ? -1 : 1) * (size.y + 1.05);
  return { x: base.x, y: base.y + (height - base.y) * ease };
}

function steerAroundDebris(state: Snapshot, pilot: PlayerView, aim: Steering, station: number, speed: number,
  profile: FlightProfile, sideView = false): FlightControls {
  const obstacle = nearestObstacle(aim, station, state.debris, speed, profile.lookAhead);
  const gate = obstacle?.kind === 'roll-gate' ? obstacle : undefined;
  const roll = gate ? Math.sign(FORMATION[pilot.pilot].x) < 0 ? -1 : 1 : 0;
  const preferred = gate ? { x: 0, y: 0 } : obstacle ? avoidObstacle(aim, station, obstacle, speed, profile.lookAhead) : aim;
  const { position } = state.track.orbit && !sideView ? constrainToOrbit(preferred) :
    constrainToTunnel(preferred, station, trackLandmarks(state.track), pilot.roll, pilot.inSpacesuit);
  return {
    x: sideView ? 0 : axis(pilot.x, position.x, profile.steeringGain),
    y: axis(pilot.y, position.y, profile.steeringGain),
    roll,
  };
}

export function tunnelAutopilot(state: Snapshot, pilot: PlayerView, profile: FlightProfile): FlightControls {
  const { stage, track, time } = state;
  const station = trackDistance(time, track);
  const speed = trackSpeed(time, track);
  let aim: Steering = FORMATION[pilot.pilot];
  if ((stage?.kind === 'combat' || stage?.kind === 'recovery') && pilot.shield > 0 && pilot.shield < MAX_SHIELD - 8) {
    const recoveryAt = stage.kind === 'recovery' ? time - stage.age : null;
    const nearby = state.shieldOrbs.filter(orb => orb.anchor !== undefined || recoveryAt !== null)
      .map(orb => shieldOrbPosition(orb, time + 0.5, track, recoveryAt))
      .filter(orb => orb.station >= station && orb.station - station < 32)
      .sort((a, b) => a.station - b.station).at(0);
    if (nearby) aim = nearby;
  }
  // Choose a steady lane even when the nearest repair orb changes sides.
  const scrap = pilot.shield > 74 && state.orbitalSalvage?.find(target => target.station > station &&
    target.station - station < 27 && Math.abs(target.x - aim.x) < 2.25);
  if (scrap) aim = scrap;
  return steerAroundDebris(state, pilot, aim, station, speed, profile);
}

export function galleryAutopilot(state: Snapshot, pilot: PlayerView, profile: FlightProfile) {
  const gallery = state.sideShooter;
  const lead = gallery?.pilots.find(pose => pose.id === pilot.id)?.lead ?? 0;
  const station = trackDistance(state.time, state.track) + lead;
  const lane = FORMATION[pilot.pilot].y;
  const target = gallery?.enemies.filter(enemy => enemy.station > station)
    .sort((a, b) => Math.abs(a.y - lane) + (a.station - station) * 0.07 -
      Math.abs(b.y - lane) - (b.station - station) * 0.07).at(0);
  const cell = pilot.shield > 0 && pilot.shield < 55 ?
    state.shieldOrbs.map(orb => shieldOrbPosition(orb, state.time + 0.3, state.track, null))
      .find(orb => orb.station > station && orb.station - station < 18) : undefined;
  const firing = Boolean(target && Math.abs(target.y - pilot.y) < 0.8);
  const y = avoidRecallMissiles(cell?.y ?? target?.y ?? lane, pilot.y, station, gallery?.bolts ?? [], profile.lookAhead * 0.55);
  const drive = steerAroundDebris(state, pilot, { x: 0, y },
    station, FORWARD_SPEED, profile, true);
  return { drive, firing };
}

function avoidRecallMissiles(aim: number, current: number, station: number, bolts: readonly SideBoltView[], lookAhead: number): number {
  const threatened: number[] = [];
  for (const bolt of bolts) {
    if (!bolt.missile) continue;
    const crossing = (bolt.station - station) / (FORWARD_SPEED - RECALL_MISSILE_SPEED);
    if (crossing < -0.16 || crossing > lookAhead) continue;
    threatened.push(recallMissileAltitude(bolt.missile, bolt.age + Math.max(0, crossing)));
  }
  const clear = (y: number): boolean => threatened.every(lane => Math.abs(y - lane) >= RECALL_MISSILE_REACH.y + 0.66);
  if (clear(aim)) return aim;
  return RECALL_LANES.filter(clear).sort((a, b) => Math.abs(a - current) - Math.abs(b - current)).at(0) ?? aim;
}

export function sprintAutopilot(state: Snapshot, pilot: PlayerView, profile: FlightProfile, equationAngle?: number): MagneticControls {
  const race = state.magneticRace;
  const track = state.track.magneticSections?.at(-1);
  const racer = race?.racers.find(candidate => candidate.id === pilot.id);
  if (!race || !racer || !track || race.phase !== 'racing') return { turn: 0 };
  const nativeAngle = FORMATION[pilot.pilot].angle;
  const look = racer.speed * profile.lookAhead;
  const boss = track.boss;
  if (boss?.kind === 'gate-snake' && equationAngle === undefined && racer.distance < sprintBossCellDistance(boss) &&
      boss.distance - racer.distance < Math.min(GATE_SNAKE_NOTICE_DISTANCE, Math.max(72, look))) {
    const opening = gateSnakeIntercept(boss, race.elapsed, racer.distance, racer.speed);
    const followRotation = boss.radiansPerSecond / magneticTurnRate(racer.speed);
    return { turn: clamp(angleBetween(racer.angle, opening) * (2 + profile.steeringGain) + followRotation, -1, 1) };
  }
  const approaching = ({ distance }: MagneticObstacle) => distance >= racer.distance - 2 && distance - racer.distance < look;
  const legs: MagneticObstacle[] = (boss?.kind === 'spider' ? boss.legs : []).filter(approaching).map(leg => ({
    distance: leg.distance, halfArc: leg.halfArc,
    angle: spiderLegAngle(leg, race.elapsed + (leg.distance - racer.distance) / Math.max(20, racer.speed)),
  }));
  const hazards = [...track.obstacles.filter(approaching), ...legs].sort((a, b) => a.distance - b.distance);
  const next = hazards.at(0);
  const slot = next?.slotHalfArc !== undefined && profile.lookAhead >= 1.7 && equationAngle === undefined &&
    Math.abs(angleBetween(racer.angle, next.angle)) < 0.68 ? next : undefined;
  const clear = (lane: number): boolean => hazards.every(hazard => hazard === slot ||
    Math.abs(angleBetween(lane, hazard.angle)) > hazard.halfArc + (hazard.kind === 'mine' ? 0.36 : 0.24));
  const preferred = slot?.angle ?? equationAngle ?? nativeAngle;
  const lanes = [preferred, nativeAngle, -0.82, 0.82, -1.55, 1.55, -2.25, 2.25, Math.PI];
  const target = lanes.find(clear) ?? racer.angle;
  return { turn: clamp(angleBetween(racer.angle, target) * (2 + profile.steeringGain), -1, 1),
    roll: target === slot?.angle ? 1 : 0 };
}
