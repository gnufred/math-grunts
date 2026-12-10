import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { isGalleryBoss } from '../shared/boss-encounters.ts';
import type { GalleryBossKind } from '../shared/boss-encounters.ts';
import { clamp, pilotDamageScale } from '../shared/model.ts';
import type { DebrisPlacement, Steering } from '../shared/model.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import {
  RECALL_DAMAGED_INTERVAL, RECALL_MISSILE_REACH, RECALL_MISSILE_SPEED, RECALL_MUZZLE_DEPTH, RECALL_WINDUP_SECONDS,
  recallMissileAltitude, recallSalvo,
} from '../shared/recall-relay.ts';
import type { RecallMissilePath, RecallPort } from '../shared/recall-relay.ts';
import { BLASTER_SPEED, HOSTILE_BOLT_SPEED, SIDE_LEAD_LIMITS, SIDE_PATROL_SPEED, SIDE_SECONDS, SIDE_TURN_SECONDS, sideTurnBlend } from '../shared/side-shooter.ts';
import type { SideBoltView, SideEnemyView, SidePoint, SideShooterView } from '../shared/side-shooter.ts';
import { SPACESUIT_HULL } from '../shared/ship-roll.ts';
import { closestContact } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import type { BombHit } from '../shared/math-bomb.ts';
import type { Difficulty } from './difficulty.ts';
import { ENEMIES, hitEnemy, startingEnemyShield } from './encounter.ts';
import { GALLERY_LAYOUTS } from './gallery-layouts.ts';
import type { GalleryVariant, PatrolKind, PatrolPlan } from './gallery-layouts.ts';
import type { Random } from './random.ts';

const FIRE_INTERVAL = 0.21;
const BLASTER_DAMAGE = 18;
const PILOT_REACH = { x: 1.36, y: 0.5, distance: 0.98 };
const SUIT_REACH = { x: SPACESUIT_HULL.x, y: SPACESUIT_HULL.y, distance: SPACESUIT_HULL.z };
const FIRING_END = SIDE_SECONDS - SIDE_TURN_SECONDS;
const LAST_RECALL_LAUNCH = FIRING_END - 1.65;

const PATROL_HULL: Record<PatrolKind, { centerY: number; height: number; depth: number }> = {
  auditor: { centerY: 0.28, height: 0.78, depth: 1.2 },
  printer: { centerY: 0.12, height: 0.82, depth: 1.65 },
  goose: { centerY: 0.5, height: 0.95, depth: 1.3 },
  cutlet: { centerY: 0.12, height: 0.7, depth: 1.25 },
  'sun-harvester': { centerY: 0.15, height: 0.72, depth: 1.25 },
  'scrap-tug': { centerY: 0.15, height: 0.74, depth: 1.66 },
  'grok-drone': { centerY: 0, height: 0.76, depth: 1.02 },
  'relay-skimmer': { centerY: 0, height: 0.56, depth: 1.12 },
  'repo-tug': { centerY: 0.04, height: 1.31, depth: 2.85 },
  'recall-relay': { centerY: 0, height: 1.58, depth: 3.14 },
};

const ORBIT_PATROLS: Readonly<Partial<Record<PatrolKind, PatrolKind>>> = {
  auditor: 'scrap-tug', printer: 'sun-harvester', goose: 'grok-drone', cutlet: 'relay-skimmer',
};

export interface GalleryPlan {
  readonly patrols: readonly PatrolPlan[];
  readonly debris: readonly DebrisPlacement[];
}

export interface PilotSweep {
  from: FlightPoint;
  to: FlightPoint;
  inSpacesuit: boolean;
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
  recall?: RecallBarrage;
}

interface RecallBarrage {
  volley: number;
  ports?: RecallPort[];
}

interface BoltMotion {
  id: number;
  bornAt: number;
  origin: SidePoint;
  speed: number;
  damage: number;
  missile?: RecallMissilePath;
}

type FriendlyBolt = BoltMotion & { owner: string; platform: 'ship' | 'spacesuit' };
type HostileBolt = BoltMotion & { owner: number; platform: 'enemy' };
type Bolt = FriendlyBolt | HostileBolt;

export interface GalleryDamageEvents {
  damageDealt(pilotId: string, amount: number): void;
  destroy(enemy: Pick<Patrol, 'id' | 'kind'>, actorId: string, point: SidePoint): void;
  bossVent?(kind: GalleryBossKind, id: number, point: SidePoint): void;
}

interface SideEvents extends GalleryDamageEvents {
  fire(pilotId: string, platform: FriendlyBolt['platform'], origin: SidePoint): void;
  patrolFire(boltId: number, enemyId: number, origin: SidePoint, missile: boolean): void;
  impact(pilotId: string, enemyId: number, damage: number, point: SidePoint, missile: boolean): void;
  hit(enemyId: number, actorId: string, platform: FriendlyBolt['platform'], point: SidePoint): void;
  bossArrival?(kind: GalleryBossKind, id: number): void;
}

export function planGallery(difficulty: Difficulty, crewSize: number, random: Random, variant: GalleryVariant, orbit = false): GalleryPlan {
  const { scrapHigh, shift, patrols: base } = GALLERY_LAYOUTS[variant];
  // Earth reserves one Gallery patrol per ship for the Grok escort in the finale.
  const patrols: PatrolPlan[] = [{ at: 1.5, kind: 'cutlet', y: 0.2 }, ...(orbit ? base.slice(0, -1) : base)];
  if (!orbit && difficulty >= 3) patrols.push({ at: 11.2, kind: 'cutlet', y: -1.6, maneuver: 'climb' });
  if (!orbit && difficulty >= 5) patrols.push({ at: 11.65, kind: 'printer', y: 2.8 });
  for (let index = 1; index < crewSize; index++) {
    if (!orbit) patrols.push({ at: 2.4 + index * 1.6, kind: index === 3 ? 'auditor' : 'cutlet',
      y: [0, 3.6, -0.65, 2.1][index], spacing: 2 });
    patrols.push({ at: 7.8 + index * 1.05, kind: 'goose', y: [0, -1.55, 1.3, 3.8][index], spacing: 2,
      maneuver: index === 1 ? 'climb' : 'dive' });
  }

  const debris: DebrisPlacement[] = [];
  if (difficulty >= 2) debris.push({ kind: 'scrap', x: 0, y: scrapHigh ? 2.05 : -1.45, at: 5.2 + shift, radius: 0.81 });
  if (difficulty >= 3) debris.push({ kind: 'canister', x: 0, y: scrapHigh ? -1.4 : 2.2, at: 8.15 + shift, radius: 0.93 });
  if (difficulty >= 4) debris.push({ kind: 'beam', x: 0, y: -1.7, at: 11.5 + shift, halfSize: { x: 9.5, y: 0.95, z: 0.66 } });
  if (difficulty === 5) {
    debris.push(
      { kind: 'beam', x: 0, y: 3.7, at: 13.2 + shift, halfSize: { x: 9.5, y: 1.4, z: 0.66 } },
      { kind: 'mine', x: 0, y: 0.12, at: 3.65 + shift * 0.5, radius: MINE_RADIUS },
      { kind: 'mine', x: 0, y: scrapHigh ? 2.45 : -1.05, at: 9.62 + shift, radius: MINE_RADIUS },
      { kind: 'mine', x: 0, y: 0.62, at: 14.66 - shift * 0.5, radius: MINE_RADIUS },
    );
    debris.sort((a, b) => a.at - b.at);
  }
  patrols.push(orbit ? { at: 8.08, kind: 'recall-relay', y: 1.46 } :
    { at: 8.68, kind: 'repo-tug', y: difficulty === 1 ? 2.44 : scrapHigh ? 1.68 : 1.12 });
  return {
    patrols: patrols.map(patrol => {
      const kind = orbit ? ORBIT_PATROLS[patrol.kind] : undefined;
      return kind ? { ...patrol, kind } : patrol;
    }).map((row, index) => index === 0 ? row : { ...row,
      at: row.at + (random() - 0.5) * 0.28, y: row.y + (random() - 0.5) * 0.20,
    }).sort((a, b) => a.at - b.at),
    debris: orbit ? debris.map(obstacle => obstacle.kind === 'scrap' || obstacle.kind === 'canister' ?
      { ...obstacle, kind: 'satellite-wreck' } : obstacle) : debris,
  };
}

function patrolPoint(enemy: Patrol, age: number): SidePoint {
  const elapsed = Math.max(0, age - enemy.at);
  if (enemy.kind === 'recall-relay') {
    return { station: enemy.entryStation + elapsed * FORWARD_SPEED - 2.3 * Math.min(elapsed, 1),
      y: enemy.y + 0.58 * Math.sin(elapsed * 1.08) };
  }
  if (enemy.kind === 'repo-tug') {
    return { station: enemy.entryStation + elapsed * FORWARD_SPEED - 2.4 * Math.min(elapsed, 1),
      y: enemy.y + 0.72 * Math.sin(elapsed * 1.28) };
  }
  const progress = clamp(elapsed / 1.65, 0, 1);
  const maneuver = enemy.maneuver === 'weave' ? 1.1 * Math.sin(elapsed * 3.1) :
    enemy.maneuver === 'climb' ? 1.72 : enemy.maneuver === 'dive' ? -1.72 : 0;
  const y = enemy.y + maneuver * progress * progress * (3 - 2 * progress) + 0.26 * Math.sin(elapsed * 2.6);
  return { station: enemy.entryStation + elapsed * SIDE_PATROL_SPEED, y };
}

function boltPoint(bolt: Bolt, age: number): SidePoint {
  const elapsed = Math.max(0, age - bolt.bornAt);
  return { station: bolt.origin.station + elapsed * bolt.speed,
    y: bolt.missile ? recallMissileAltitude(bolt.missile, elapsed) : bolt.origin.y };
}

function onFlightPlane(point: SidePoint, centerY = 0): FlightPoint {
  return { x: 0, y: point.y + centerY, distance: point.station };
}

// This mode owns physical fire and its clock. A shared forward rail carries
// the squad, while arrows let each pilot move independently in the camera plane.
export class SideShooter {
  readonly bossKind: GalleryBossKind | undefined;
  private readonly pilots = new Map<string, SidePilot>();
  private readonly schedule: PatrolPlan[];
  private readonly station: number;
  private readonly difficulty: Difficulty;
  private readonly attackPace: number;
  private readonly nextId: () => number;
  private enemies: Patrol[] = [];
  private bolts: Bolt[] = [];
  private age = 0;
  private kills = 0;

  constructor(station: number, pilots: { id: string; x: number }[], difficulty: Difficulty, plan: GalleryPlan,
    nextId: () => number, baseGrade = difficulty) {
    this.station = station;
    this.difficulty = baseGrade;
    this.attackPace = difficulty > baseGrade ? 0.85 : 1;
    this.nextId = nextId;
    for (const [index, pilot] of pilots.entries()) {
      this.pilots.set(pilot.id, { id: pilot.id, entryX: pilot.x, offset: [0, -2.0, 1.7, -3.8][index],
        lead: 0, held: false, queued: false, fireAt: SIDE_TURN_SECONDS });
    }
    this.schedule = plan.patrols.slice();
    this.bossKind = this.schedule.map(({ kind }) => kind).find(isGalleryBoss);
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

  pilotLead(id: string): number { return this.pilots.get(id)?.lead ?? 0; }

  get fightOpen(): boolean {
    return this.age >= SIDE_TURN_SECONDS && this.age < FIRING_END && (this.enemies.length > 0 || this.schedule.length > 0);
  }

  detonateMathBomb(actorId: string, damage: number, events: GalleryDamageEvents): BombHit[] {
    const hits = this.enemies.map(enemy => {
      const position = { x: 0, ...patrolPoint(enemy, this.age) };
      const actual = this.damagePatrol(enemy, actorId, damage, events);
      return { id: enemy.id, kind: enemy.kind, position, damage: actual, destroyed: enemy.shield === 0 };
    });
    this.enemies = this.enemies.filter(enemy => enemy.shield > 0);
    return hits;
  }

  move(id: string, position: Steering, axes: Steering, delta: number, age: number) {
    const pilot = this.pilots.get(id);
    if (!pilot) throw new Error(`Missing gallery pilot ${id}`);
    const activeSeconds = Math.max(0, Math.min(age, FIRING_END) - Math.max(age - delta, SIDE_TURN_SECONDS));
    // Keep the existing lead and steering window when connected rooms share a side view.
    const turn = sideTurnBlend(age);
    const previousLead = pilot.lead;
    pilot.offset = clamp(pilot.offset + axes.x * activeSeconds * 8.5, SIDE_LEAD_LIMITS.min, SIDE_LEAD_LIMITS.max);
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
    for (let plan = this.schedule.at(0); plan && plan.at <= age; plan = this.schedule.at(0)) {
      this.schedule.shift();
      const { kind } = plan;
      const boss = isGalleryBoss(kind);
      const crewScale = boss ? 1 + (this.pilots.size - 1) * 0.30 : 1;
      const health = startingEnemyShield(plan.kind, 1 + (this.difficulty - 1) * 0.08, crewScale);
      const id = this.nextId();
      this.enemies.push({ ...plan, id, entryStation: this.station + plan.at * FORWARD_SPEED + 17 + (plan.spacing ?? 0),
        shield: health, maxShield: health, attackAt: plan.at + (boss ? ENEMIES[kind].first : 0.86) * this.attackPace, fired: false,
        ...(kind === 'recall-relay' ? { recall: { volley: 0 } } : {}) });
      if (boss) events.bossArrival?.(kind, id);
    }
    for (const [id, sweep] of pilots) {
      const pilot = this.pilots.get(id);
      if (!pilot) continue;
      if ((!pilot.held && !pilot.queued) || age < pilot.fireAt) continue;
      pilot.queued = false;
      pilot.fireAt = age + FIRE_INTERVAL;
      const muzzle = sweep.inSpacesuit ? SPACESUIT_HULL.z : PILOT_REACH.distance;
      const bolt: FriendlyBolt = {
        id: this.nextId(), owner: id, bornAt: age, speed: BLASTER_SPEED,
        platform: sweep.inSpacesuit ? 'spacesuit' : 'ship',
        damage: BLASTER_DAMAGE * pilotDamageScale(sweep.inSpacesuit),
        origin: { station: sweep.to.distance + muzzle, y: sweep.to.y },
      };
      this.bolts.push(bolt);
      events.fire(id, bolt.platform, bolt.origin);
    }

    // A bolt can cross an entire enemy between ticks, so point-in-time
    // overlap can miss a hit.
    this.bolts = this.bolts.filter(bolt => {
      const before = onFlightPlane(boltPoint(bolt, previousAge));
      const after = onFlightPlane(boltPoint(bolt, age));
      if (after.distance < rail - 12 || after.distance > rail + 31) return false;
      return bolt.platform === 'enemy'
        ? !this.hitPilot(bolt, before, after, pilots, events)
        : !this.hitPatrol(bolt, before, after, Math.max(previousAge, bolt.bornAt), events);
    });

    this.enemies = this.enemies.filter(enemy => enemy.shield > 0 && patrolPoint(enemy, age).station >= rail - 12);
    for (const enemy of this.enemies) {
      if (enemy.recall) {
        this.fireRecallSalvo(enemy, enemy.recall, age, events);
        continue;
      }
      const tug = enemy.kind === 'repo-tug';
      if ((!tug && enemy.fired) || age < enemy.attackAt) continue;
      enemy.fired = true;
      const at = patrolPoint(enemy, age);
      if (tug) {
        const interval = ENEMIES['repo-tug'].interval - (enemy.shield <= enemy.maxShield / 2 ? 0.48 : 0);
        enemy.attackAt = age + interval * this.attackPace;
      }
      const lanes = tug ? (this.difficulty >= 4 ? [-1.12, 0, 1.12] : [-1.08, 1.08]) : [0];
      for (const offset of lanes) {
        const origin = { y: at.y + offset, station: at.station - (tug ? 2.4 : 0.8) };
        this.addHostileBolt(enemy.id, age, origin, this.difficulty >= 3 ? 9 : 6, events);
      }
    }
  }

  private fireRecallSalvo(enemy: Patrol, barrage: RecallBarrage, age: number, events: SideEvents): void {
    if (enemy.attackAt > LAST_RECALL_LAUNCH || age < enemy.attackAt - RECALL_WINDUP_SECONDS) return;
    const damaged = enemy.shield <= enemy.maxShield / 2;
    // Keep the advertised gap even if the shield cracks during this windup.
    barrage.ports ??= recallSalvo(barrage.volley, damaged);
    if (age < enemy.attackAt) return;
    const point = patrolPoint(enemy, age);
    const damage = ENEMIES['recall-relay'].damage + (this.difficulty >= 3 ? 3 : 0);
    for (const port of barrage.ports) {
      const origin = { y: point.y + port.y, station: point.station - RECALL_MUZZLE_DEPTH };
      this.addHostileBolt(enemy.id, age, origin, damage, events, { launchY: origin.y, lane: port.lane });
    }
    barrage.ports = undefined;
    barrage.volley++;
    enemy.attackAt = age + (damaged ? RECALL_DAMAGED_INTERVAL : ENEMIES['recall-relay'].interval) * this.attackPace;
  }

  private addHostileBolt(owner: number, age: number, origin: SidePoint, damage: number, events: SideEvents, missile?: RecallMissilePath): void {
    const id = this.nextId();
    this.bolts.push({
      id, owner, platform: 'enemy', bornAt: age, speed: missile ? RECALL_MISSILE_SPEED : HOSTILE_BOLT_SPEED, damage, origin, missile,
    });
    events.patrolFire(id, owner, origin, Boolean(missile));
  }

  view(): SideShooterView {
    return {
      pilots: [...this.pilots.values()].map(({ id, lead }) => ({ id, lead })),
      enemies: this.enemies.map<SideEnemyView>(enemy => {
        const missileLanes = enemy.recall?.ports?.map(port => port.lane);
        const windup = enemy.recall ? RECALL_WINDUP_SECONDS : enemy.kind === 'repo-tug' ? 0.88 : 0.52;
        const charging = enemy.recall ? Boolean(missileLanes) : enemy.kind === 'repo-tug' || !enemy.fired;
        return {
          ...patrolPoint(enemy, this.age), id: enemy.id, kind: enemy.kind, shield: enemy.shield, maxShield: enemy.maxShield,
          charge: charging ? clamp(1 - (enemy.attackAt - this.age) / windup, 0, 1) : 0,
          ...(missileLanes ? { missileLanes } : {}),
        };
      }),
      bolts: this.bolts.map<SideBoltView>(bolt => ({
        ...boltPoint(bolt, this.age), id: bolt.id, platform: bolt.platform, age: this.age - bolt.bornAt,
        ...(bolt.missile ? { missile: bolt.missile } : {}),
      })),
      kills: this.kills,
    };
  }

  private hitPatrol(bolt: FriendlyBolt, from: FlightPoint, to: FlightPoint, previousAge: number, events: SideEvents): boolean {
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
    this.damagePatrol(first, bolt.owner, bolt.damage, events);
    if (first.shield > 0) {
      events.hit(first.id, bolt.owner, bolt.platform, { station: from.distance + (to.distance - from.distance) * firstContact, y: to.y });
    }
    return true;
  }

  private damagePatrol(enemy: Patrol, actorId: string, amount: number, events: GalleryDamageEvents): number {
    const armor = enemy.shield;
    const damage = hitEnemy(enemy, amount);
    if (!damage) return 0;
    events.damageDealt(actorId, damage);
    if (enemy.shield === 0) {
      this.kills++;
      events.destroy(enemy, actorId, patrolPoint(enemy, this.age));
    } else if (isGalleryBoss(enemy.kind) && armor > enemy.maxShield / 2 && enemy.shield <= enemy.maxShield / 2) {
      events.bossVent?.(enemy.kind, enemy.id, patrolPoint(enemy, this.age));
    }
    return damage;
  }

  private hitPilot(bolt: HostileBolt, from: FlightPoint, to: FlightPoint, pilots: ReadonlyMap<string, PilotSweep>,
    events: SideEvents): boolean {
    let victim: string | undefined;
    let firstContact = Infinity;
    for (const [id, sweep] of pilots) {
      const hull = sweep.inSpacesuit ? SUIT_REACH : PILOT_REACH;
      const reach = bolt.missile ?
        { x: hull.x, y: hull.y + RECALL_MISSILE_REACH.y, distance: hull.distance + RECALL_MISSILE_REACH.distance } : hull;
      const contact = closestContact(from, to, sweep.from, sweep.to, reach);
      if (contact !== null && contact < firstContact) {
        victim = id;
        firstContact = contact;
      }
    }
    if (!victim) return false;
    events.impact(victim, bolt.owner, bolt.damage, {
      station: from.distance + (to.distance - from.distance) * firstContact,
      y: from.y + (to.y - from.y) * firstContact,
    }, Boolean(bolt.missile));
    return true;
  }
}
