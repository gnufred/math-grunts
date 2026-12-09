import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { galleryMathStation, GALLERY_MATH_REACH, GALLERY_MAX_POWER, GALLERY_POWER_DAMAGE, GALLERY_START_POWER } from '../shared/gallery-math.ts';
import type { GalleryMathPickup, GalleryPower } from '../shared/gallery-math.ts';
import { clamp, pilotDamageScale } from '../shared/model.ts';
import type { DebrisPlacement, EnemyKind, Steering, WeaponPlatform } from '../shared/model.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import { BLASTER_SPEED, HOSTILE_BOLT_SPEED, SIDE_LEAD_LIMITS, SIDE_PATROL_SPEED, SIDE_SECONDS, SIDE_TURN_SECONDS, sideTurnBlend } from '../shared/side-shooter.ts';
import type { SideBoltView, SideEnemyView, SidePoint, SideShooterView } from '../shared/side-shooter.ts';
import { SPACESUIT_HULL } from '../shared/ship-roll.ts';
import { closestContact } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import type { BombHit } from '../shared/math-bomb.ts';
import type { Difficulty } from './difficulty.ts';
import { ENEMIES, hitEnemy, startingEnemyShield } from './encounter.ts';
import { sweepGalleryMath } from './gallery-math.ts';
import type { GalleryMathPlan } from './gallery-math.ts';
import { pick } from './random.ts';
import type { Random } from './random.ts';

const FIRE_INTERVAL = 0.21;
const PILOT_REACH = { x: 1.36, y: 0.5, distance: 0.98 };
const SUIT_REACH = { x: SPACESUIT_HULL.x, y: SPACESUIT_HULL.y, distance: SPACESUIT_HULL.z };
const FIRING_END = SIDE_SECONDS - SIDE_TURN_SECONDS;

type PatrolKind = Exclude<EnemyKind, MathBossKind>;

const PATROL_HULL: Record<PatrolKind, { centerY: number; height: number; depth: number }> = {
  auditor: { centerY: 0.28, height: 0.78, depth: 1.2 },
  printer: { centerY: 0.12, height: 0.82, depth: 1.65 },
  goose: { centerY: 0.5, height: 0.95, depth: 1.3 },
  cutlet: { centerY: 0.12, height: 0.7, depth: 1.25 },
  'repo-tug': { centerY: 0.04, height: 1.31, depth: 2.85 },
};

interface PatrolPlan {
  at: number;
  kind: PatrolKind;
  y: number;
  spacing?: number;
  maneuver?: 'climb' | 'dive';
}

const GALLERY_LAYOUTS: readonly { scrapHigh: boolean; shift: number; patrols: readonly PatrolPlan[] }[] = [
  { scrapHigh: false, shift: 0, patrols: [
    { at: 2.85, kind: 'goose', y: 3.25, maneuver: 'dive' },
    { at: 4.35, kind: 'auditor', y: -1.35 },
    { at: 6.15, kind: 'printer', y: 0.6 },
    { at: 8.50, kind: 'goose', y: 3.35 },
    { at: 9.95, kind: 'auditor', y: 3.15, maneuver: 'dive' },
  ] },
  { scrapHigh: true, shift: 0.38, patrols: [
    { at: 2.95, kind: 'auditor', y: -1.6 },
    { at: 3.37, kind: 'goose', y: 3.65, maneuver: 'dive', spacing: -2 },
    { at: 5.85, kind: 'printer', y: 2.35 },
    { at: 8.02, kind: 'auditor', y: 2.85, maneuver: 'dive' },
    { at: 9.38, kind: 'goose', y: -1.65, maneuver: 'climb' },
  ] },
  { scrapHigh: false, shift: -0.44, patrols: [
    { at: 2.65, kind: 'auditor', y: 2.95 },
    { at: 4.06, kind: 'printer', y: -1.45 },
    { at: 5.70, kind: 'goose', y: 0.35, maneuver: 'climb' },
    { at: 8.62, kind: 'goose', y: 3.4, maneuver: 'dive' },
    { at: 9.05, kind: 'auditor', y: -1.1, spacing: -3 },
  ] },
];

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
  power: GalleryPower;
  readonly mathTaken: Set<number>;
}

interface Patrol extends PatrolPlan {
  id: number;
  entryStation: number;
  shield: number;
  maxShield: number;
  attackAt: number;
  fired: boolean;
}

interface BoltMotion {
  id: number;
  bornAt: number;
  origin: SidePoint;
  speed: number;
  damage: number;
}

type FriendlyBolt = BoltMotion & { owner: string; platform: 'ship' | 'spacesuit'; power: GalleryPower };
type HostileBolt = BoltMotion & { owner: number; platform: 'enemy' };
type Bolt = FriendlyBolt | HostileBolt;

export interface GalleryDamageEvents {
  damageDealt(pilotId: string, amount: number): void;
  destroy(enemy: Pick<Patrol, 'id' | 'kind'>, actorId: string, point: SidePoint): void;
  bossVent?(id: number, point: SidePoint): void;
}

interface SideEvents extends GalleryDamageEvents {
  fire(pilotId: string, platform: FriendlyBolt['platform'], origin: SidePoint, power: GalleryPower): void;
  patrolFire(boltId: number, enemyId: number, origin: SidePoint): void;
  impact(pilotId: string, enemyId: number, damage: number, point: SidePoint): void;
  hit(enemyId: number, actorId: string, platform: WeaponPlatform, point: SidePoint, power: GalleryPower): void;
  bossArrival?(id: number): void;
  mathPickup?(pilotId: string, pickup: Omit<GalleryMathPickup, 'at'>): void;
}

export function planGallery(difficulty: Difficulty, crewSize: number, random: Random): GalleryPlan {
  const { scrapHigh, shift, patrols: base } = pick(random, GALLERY_LAYOUTS);
  // Give every crew the same brief aiming window at the start of a room.
  const patrols: PatrolPlan[] = [{ at: 1.5, kind: 'cutlet', y: 0.2 }, ...base];
  if (difficulty >= 3) patrols.push({ at: 11.2, kind: 'cutlet', y: -1.6, maneuver: 'climb' });
  if (difficulty >= 5) patrols.push({ at: 11.65, kind: 'printer', y: 2.8 });
  for (let index = 1; index < crewSize; index++) {
    patrols.push({ at: 2.4 + index * 1.6, kind: index === 3 ? 'auditor' : 'cutlet',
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
  patrols.push({ at: 8.68, kind: 'repo-tug', y: difficulty === 1 ? 2.44 : scrapHigh ? 1.68 : 1.12 });
  return {
    patrols: patrols.map((row, index) => index === 0 ? row : { ...row,
      at: row.at + (random() - 0.5) * 0.28, y: row.y + (random() - 0.5) * 0.20,
    }).sort((a, b) => a.at - b.at),
    debris,
  };
}

function patrolPoint(enemy: Patrol, age: number): SidePoint {
  const elapsed = Math.max(0, age - enemy.at);
  if (enemy.kind === 'repo-tug') {
    return { station: enemy.entryStation + elapsed * FORWARD_SPEED - 2.4 * Math.min(elapsed, 1),
      y: enemy.y + 0.72 * Math.sin(elapsed * 1.28) };
  }
  const progress = clamp(elapsed / 1.65, 0, 1);
  const maneuver = enemy.maneuver === 'climb' ? 1.72 : enemy.maneuver === 'dive' ? -1.72 : 0;
  const y = enemy.y + maneuver * progress * progress * (3 - 2 * progress) + 0.26 * Math.sin(elapsed * 2.6);
  return { station: enemy.entryStation + elapsed * SIDE_PATROL_SPEED, y };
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
  private readonly math: readonly GalleryMathPlan[];
  private enemies: Patrol[] = [];
  private bolts: Bolt[] = [];
  private age = 0;
  private kills = 0;

  constructor(station: number, pilots: { id: string; x: number }[], difficulty: Difficulty, plan: GalleryPlan,
    nextId: () => number, math: readonly GalleryMathPlan[] = []) {
    this.station = station;
    this.difficulty = difficulty;
    this.nextId = nextId;
    this.math = math;
    for (const [index, pilot] of pilots.entries()) {
      this.pilots.set(pilot.id, { id: pilot.id, entryX: pilot.x, offset: [0, -2.0, 1.7, -3.8][index],
        lead: 0, held: false, queued: false, fireAt: SIDE_TURN_SECONDS, power: GALLERY_START_POWER, mathTaken: new Set() });
    }
    this.schedule = plan.patrols.slice();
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
    const previousRail = this.station + previousAge * FORWARD_SPEED;
    this.age = age;
    const rail = this.station + age * FORWARD_SPEED;
    if (age >= FIRING_END) {
      this.enemies = [];
      this.bolts = [];
      return;
    }
    for (let plan = this.schedule.at(0); plan && plan.at <= age; plan = this.schedule.at(0)) {
      this.schedule.shift();
      const tug = plan.kind === 'repo-tug';
      const crewScale = tug ? 1 + (this.pilots.size - 1) * 0.30 : 1;
      const health = startingEnemyShield(plan.kind, 1 + (this.difficulty - 1) * 0.08, crewScale);
      const id = this.nextId();
      this.enemies.push({ ...plan, id, entryStation: this.station + plan.at * FORWARD_SPEED + 17 + (plan.spacing ?? 0),
        shield: health, maxShield: health, attackAt: plan.at + (tug ? ENEMIES['repo-tug'].first : 0.86), fired: false });
      if (tug) events.bossArrival?.(id);
    }
    for (const [id, sweep] of pilots) {
      const pilot = this.pilots.get(id);
      if (!pilot) continue;
      this.collectMath(pilot, sweep, previousRail, rail, events);
      if ((!pilot.held && !pilot.queued) || age < pilot.fireAt) continue;
      pilot.queued = false;
      pilot.fireAt = age + FIRE_INTERVAL;
      const muzzle = sweep.inSpacesuit ? SPACESUIT_HULL.z : PILOT_REACH.distance;
      const bolt: FriendlyBolt = {
        id: this.nextId(), owner: id, bornAt: age, speed: BLASTER_SPEED,
        platform: sweep.inSpacesuit ? 'spacesuit' : 'ship', power: pilot.power,
        damage: GALLERY_POWER_DAMAGE[pilot.power] * pilotDamageScale(sweep.inSpacesuit),
        origin: { station: sweep.to.distance + muzzle, y: sweep.to.y },
      };
      this.bolts.push(bolt);
      events.fire(id, bolt.platform, bolt.origin, bolt.power);
    }

    // The swept test is shared with debris and shield drops. A bolt can cross
    // an entire enemy between packets, so point-in-time overlap loses hits.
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
      const tug = enemy.kind === 'repo-tug';
      if ((!tug && enemy.fired) || age < enemy.attackAt) continue;
      enemy.fired = true;
      const at = patrolPoint(enemy, age);
      if (tug) enemy.attackAt = age + ENEMIES['repo-tug'].interval - (enemy.shield <= enemy.maxShield / 2 ? 0.48 : 0);
      const lanes = tug ? (this.difficulty >= 4 ? [-1.12, 0, 1.12] : [-1.08, 1.08]) : [0];
      for (const offset of lanes) {
        const origin = { y: at.y + offset, station: at.station - (tug ? 2.4 : 0.8) };
        const id = this.nextId();
        this.bolts.push({
          id, owner: enemy.id, platform: 'enemy', bornAt: age, speed: HOSTILE_BOLT_SPEED,
          damage: this.difficulty >= 3 ? 9 : 6, origin,
        });
        events.patrolFire(id, enemy.id, origin);
      }
    }
  }

  view(observer?: string): SideShooterView {
    const self = observer === undefined ? undefined : this.pilots.get(observer);
    const rail = this.station + this.age * FORWARD_SPEED;
    const station = rail + (self?.lead ?? 0);
    return {
      pilots: [...this.pilots.values()].map(({ id, lead, power }) => ({ id, lead, power })),
      enemies: this.enemies.map<SideEnemyView>(enemy => ({
        ...patrolPoint(enemy, this.age), id: enemy.id, kind: enemy.kind, shield: enemy.shield, maxShield: enemy.maxShield,
        charge: enemy.fired && enemy.kind !== 'repo-tug' ? 0 :
          clamp(1 - (enemy.attackAt - this.age) / (enemy.kind === 'repo-tug' ? 0.88 : 0.52), 0, 1),
      })),
      bolts: this.bolts.map<SideBoltView>(bolt => ({
        ...boltPoint(bolt, this.age), id: bolt.id, platform: bolt.platform, age: this.age - bolt.bornAt,
        ...('power' in bolt ? { power: bolt.power } : {}),
      })),
      mathRows: this.age >= FIRING_END ? [] : this.math.flatMap(({ row }) =>
        galleryMathStation(row.station, rail) + GALLERY_MATH_REACH.distance >= station &&
        !self?.mathTaken.has(row.station) ? [row] : []),
      kills: this.kills,
    };
  }

  private collectMath(pilot: SidePilot, sweep: PilotSweep, previousRail: number, rail: number, events: SideEvents): void {
    for (const { row, correct } of this.math) {
      if (pilot.mathTaken.has(row.station)) continue;
      const chosen = sweepGalleryMath(row, sweep.from, sweep.to, previousRail, rail);
      if (!chosen) continue;
      pilot.mathTaken.add(row.station);
      const upgrade = chosen.cell === correct;
      pilot.power = clamp(pilot.power + (upgrade ? 1 : -1), 1, GALLERY_MAX_POWER) as GalleryPower;
      events.mathPickup?.(pilot.id, { upgrade, power: pilot.power, equality: correct.text, station: chosen.station, y: chosen.cell.y });
    }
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
      events.hit(first.id, bolt.owner, bolt.platform, { station: from.distance + (to.distance - from.distance) * firstContact, y: to.y }, bolt.power);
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
    } else if (enemy.kind === 'repo-tug' && armor > enemy.maxShield / 2 && enemy.shield <= enemy.maxShield / 2) {
      events.bossVent?.(enemy.id, patrolPoint(enemy, this.age));
    }
    return damage;
  }

  private hitPilot(bolt: HostileBolt, from: FlightPoint, to: FlightPoint, pilots: ReadonlyMap<string, PilotSweep>,
    events: SideEvents): boolean {
    let victim: string | undefined;
    let firstContact = Infinity;
    for (const [id, sweep] of pilots) {
      const contact = closestContact(from, to, sweep.from, sweep.to, sweep.inSpacesuit ? SUIT_REACH : PILOT_REACH);
      if (contact !== null && contact < firstContact) {
        victim = id;
        firstContact = contact;
      }
    }
    if (!victim) return false;
    events.impact(victim, bolt.owner, bolt.damage, { station: from.distance + (to.distance - from.distance) * firstContact, y: to.y });
    return true;
  }
}
