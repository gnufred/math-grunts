import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { clamp } from '../shared/model.ts';
import type { DebrisPlacement, EnemyKind, Steering } from '../shared/model.ts';
import { BLASTER_SPEED, HOSTILE_BOLT_SPEED, SIDE_PATROL_SPEED, SIDE_SECONDS, SIDE_TURN_SECONDS, sideTurnBlend } from '../shared/side-shooter.ts';
import type { SideBoltView, SideEnemyView, SidePoint, SideShooterView } from '../shared/side-shooter.ts';
import { closestContact } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import type { Difficulty } from './difficulty.ts';
import { ENEMIES, hitEnemy } from './encounter.ts';

const FIRE_INTERVAL = 0.21;
const BLASTER_DAMAGE = 18;
const PILOT_REACH = { x: 1.36, y: 0.5, distance: 0.98 };
const FIRING_END = SIDE_SECONDS - SIDE_TURN_SECONDS;

type PatrolKind = Exclude<EnemyKind, 'moon'>;

const PATROL_HULL: Record<PatrolKind, { centerY: number; height: number; depth: number }> = {
  auditor: { centerY: 0.28, height: 0.78, depth: 1.2 },
  printer: { centerY: 0.12, height: 0.82, depth: 1.65 },
  goose: { centerY: 0.5, height: 0.95, depth: 1.3 },
  cutlet: { centerY: 0.12, height: 0.7, depth: 1.25 },
};

interface PatrolPlan {
  at: number;
  kind: PatrolKind;
  y: number;
  spacing?: number;
}

const PATROL: readonly PatrolPlan[] = [
  { at: 1.5, kind: 'cutlet', y: 0.2 },
  { at: 2.85, kind: 'goose', y: 2.35 },
  { at: 4.35, kind: 'auditor', y: -1.3 },
  { at: 6.15, kind: 'printer', y: 0.8 },
  { at: 8.5, kind: 'goose', y: 3.35 },
  { at: 9.95, kind: 'auditor', y: 0.3 },
];

export interface PilotSweep {
  from: FlightPoint;
  to: FlightPoint;
}

interface SidePilot {
  id: string;
  entryX: number;
  offset: number;
  lead: number;
  held: boolean;
  queued: boolean;
  fireAt: number;
}

interface Patrol extends PatrolPlan {
  id: number;
  entryStation: number;
  shield: number;
  maxShield: number;
  attackAt: number;
  fired: boolean;
}

interface Bolt {
  id: number;
  owner: string | number;
  bornAt: number;
  origin: SidePoint;
  speed: number;
}

interface SideEvents {
  fire(pilotId: string): void;
  impact(pilotId: string, enemyId: number, damage: number): void;
  hit(enemyId: number, actorId: string, point: SidePoint): void;
  destroy(enemy: Pick<Patrol, 'id' | 'kind'>, actorId: string, point: SidePoint): void;
}

export function sideShooterDebris(difficulty: Difficulty): DebrisPlacement[] {
  const obstacles: DebrisPlacement[] = [];
  if (difficulty >= 2) obstacles.push({ kind: 'scrap', x: 0, y: -1.4, at: 5.2, radius: 0.81 });
  if (difficulty >= 3) obstacles.push({ kind: 'canister', x: 0, y: 2.2, at: 8.15, radius: 0.93 });
  if (difficulty >= 4) obstacles.push({ kind: 'beam', x: 0, y: -1.7, at: 11.5, halfSize: { x: 9.5, y: 0.95, z: 0.66 } });
  if (difficulty >= 5) obstacles.push({ kind: 'beam', x: 0, y: 3.7, at: 13.2, halfSize: { x: 9.5, y: 1.4, z: 0.66 } });
  return obstacles;
}

function patrolPoint(enemy: Patrol, age: number): SidePoint {
  const elapsed = Math.max(0, age - enemy.at);
  return { station: enemy.entryStation + elapsed * SIDE_PATROL_SPEED, y: enemy.y + 0.34 * Math.sin(elapsed * 2.6) };
}

function boltPoint(bolt: Bolt, age: number): SidePoint {
  return { station: bolt.origin.station + Math.max(0, age - bolt.bornAt) * bolt.speed, y: bolt.origin.y };
}

function onFlightPlane(point: SidePoint, centerY = 0): FlightPoint {
  return { x: 0, y: point.y + centerY, distance: point.station };
}

// This mode owns physical fire and its clock. A shared forward rail carries
// the squad, while arrows let each pilot move independently in the camera plane.
export class SideShooter {
  private readonly pilots = new Map<string, SidePilot>();
  private readonly schedule: PatrolPlan[];
  private readonly station: number;
  private readonly difficulty: Difficulty;
  private readonly nextId: () => number;
  private enemies: Patrol[] = [];
  private bolts: Bolt[] = [];
  private age = 0;
  private kills = 0;

  constructor(station: number, pilots: { id: string; x: number }[], difficulty: Difficulty, nextId: () => number) {
    this.station = station;
    this.difficulty = difficulty;
    this.nextId = nextId;
    for (const [index, pilot] of pilots.entries()) {
      this.pilots.set(pilot.id, { id: pilot.id, entryX: pilot.x, offset: [0, -2.0, 1.7, -3.8][index],
        lead: 0, held: false, queued: false, fireAt: SIDE_TURN_SECONDS });
    }
    this.schedule = PATROL.slice();
    if (difficulty >= 3) this.schedule.push({ at: 11.2, kind: 'cutlet', y: -1.6 });
    if (difficulty >= 5) this.schedule.push({ at: 11.65, kind: 'printer', y: 2.8 });
    for (let index = 1; index < pilots.length; index++) {
      this.schedule.push({ at: 2.4 + index * 1.6, kind: index === 3 ? 'auditor' : 'cutlet', y: [0, 3.6, -0.65, 2.1][index], spacing: 2 });
      this.schedule.push({ at: 7.8 + index * 1.05, kind: 'goose', y: [0, -1.55, 1.3, 3.8][index], spacing: 2 });
    }
    this.schedule.sort((a, b) => a.at - b.at);
  }

  setFiring(id: string, firing: boolean): void {
    const pilot = this.pilots.get(id);
    if (!pilot) return;
    // Keep a press that arrived between ticks, even if its keyup arrives too.
    if (firing && !pilot.held) pilot.queued = true;
    pilot.held = firing;
  }

  releaseFire(id: string): void {
    const pilot = this.pilots.get(id);
    if (pilot) pilot.held = pilot.queued = false;
  }

  move(id: string, position: Steering, axes: Steering, delta: number, age: number) {
    const pilot = this.pilots.get(id)!;
    const activeSeconds = Math.max(0, Math.min(age, FIRING_END) - Math.max(age - delta, SIDE_TURN_SECONDS));
    const turn = sideTurnBlend(age);
    const previousLead = pilot.lead;
    pilot.offset = clamp(pilot.offset + axes.x * activeSeconds * 8.5, -6.1, 6.9);
    pilot.lead = pilot.offset * turn;
    return {
      previousLead, lead: pilot.lead,
      desired: { x: pilot.entryX * (1 - turn), y: position.y + axes.y * delta * 6.3 },
    };
  }

  advance(age: number, pilots: ReadonlyMap<string, PilotSweep>, events: SideEvents): void {
    const previousAge = this.age;
    this.age = age;
    const rail = this.station + age * FORWARD_SPEED;
    if (age >= FIRING_END) {
      this.enemies = [];
      this.bolts = [];
      return;
    }
    while (this.schedule[0] && this.schedule[0].at <= age) {
      const plan = this.schedule.shift()!;
      const health = Math.round(ENEMIES[plan.kind].shield * (1 + (this.difficulty - 1) * 0.08));
      this.enemies.push({ ...plan, id: this.nextId(), entryStation: this.station + plan.at * FORWARD_SPEED + 17 + (plan.spacing ?? 0),
        shield: health, maxShield: health, attackAt: plan.at + 0.86, fired: false });
    }
    for (const [id, sweep] of pilots) {
      const pilot = this.pilots.get(id)!;
      if ((!pilot.held && !pilot.queued) || age < pilot.fireAt) continue;
      pilot.queued = false;
      pilot.fireAt = age + FIRE_INTERVAL;
      this.bolts.push({ id: this.nextId(), owner: id, bornAt: age, speed: BLASTER_SPEED, origin: { station: sweep.to.distance + 0.98, y: sweep.to.y } });
      events.fire(id);
    }

    // The swept test is shared with debris and shield drops. A bolt can cross
    // an entire enemy between packets, so point-in-time overlap loses hits.
    this.bolts = this.bolts.filter(bolt => {
      const before = onFlightPlane(boltPoint(bolt, previousAge));
      const after = onFlightPlane(boltPoint(bolt, age));
      if (after.distance < rail - 12 || after.distance > rail + 31) return false;
      return typeof bolt.owner === 'string'
        ? !this.hitPatrol(bolt.owner, before, after, Math.max(previousAge, bolt.bornAt), events)
        : !this.hitPilot(bolt.owner, before, after, pilots, events);
    });

    this.enemies = this.enemies.filter(enemy => enemy.shield > 0 && patrolPoint(enemy, age).station >= rail - 12);
    for (const enemy of this.enemies) {
      if (enemy.fired || age < enemy.attackAt) continue;
      enemy.fired = true;
      const origin = patrolPoint(enemy, age);
      this.bolts.push({ id: this.nextId(), owner: enemy.id, bornAt: age, speed: HOSTILE_BOLT_SPEED, origin: { ...origin, station: origin.station - 0.8 } });
    }
  }

  view(): SideShooterView {
    return {
      pilots: [...this.pilots.values()].map(({ id, lead }) => ({ id, lead })),
      enemies: this.enemies.map<SideEnemyView>(enemy => ({
        ...patrolPoint(enemy, this.age), id: enemy.id, kind: enemy.kind, shield: enemy.shield, maxShield: enemy.maxShield,
        windup: !enemy.fired && enemy.attackAt - this.age < 0.4,
      })),
      bolts: this.bolts.map<SideBoltView>(bolt => ({
        ...boltPoint(bolt, this.age), id: bolt.id, hostile: typeof bolt.owner === 'number', age: this.age - bolt.bornAt,
      })),
      kills: this.kills,
    };
  }

  private hitPatrol(pilotId: string, from: FlightPoint, to: FlightPoint, previousAge: number, events: SideEvents): boolean {
    let first: Patrol | undefined;
    let firstContact = Infinity;
    for (const enemy of this.enemies) {
      if (enemy.shield <= 0) continue;
      const { centerY, height, depth } = PATROL_HULL[enemy.kind];
      const before = onFlightPlane(patrolPoint(enemy, previousAge), centerY);
      const after = onFlightPlane(patrolPoint(enemy, this.age), centerY);
      if (from.distance >= before.distance + depth) continue;
      const contact = closestContact(from, to, before, after, { x: 1.3, y: height, distance: depth });
      if (contact !== null && contact < firstContact) {
        first = enemy;
        firstContact = contact;
      }
    }
    if (!first) return false;
    hitEnemy(first, BLASTER_DAMAGE);
    if (first.shield === 0) {
      this.kills++;
      events.destroy(first, pilotId, patrolPoint(first, this.age));
    } else {
      events.hit(first.id, pilotId, { station: from.distance + (to.distance - from.distance) * firstContact, y: to.y });
    }
    return true;
  }

  private hitPilot(enemyId: number, from: FlightPoint, to: FlightPoint, pilots: ReadonlyMap<string, PilotSweep>, events: SideEvents): boolean {
    let victim: string | undefined;
    let firstContact = Infinity;
    for (const [id, sweep] of pilots) {
      const contact = closestContact(from, to, sweep.from, sweep.to, PILOT_REACH);
      if (contact !== null && contact < firstContact) {
        victim = id;
        firstContact = contact;
      }
    }
    if (!victim) return false;
    events.impact(victim, enemyId, this.difficulty >= 3 ? 9 : 6);
    return true;
  }
}
