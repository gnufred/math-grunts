import { FORWARD_SPEED } from '../shared/flight-path.ts';
import {
  angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_FINISH, MAGNETIC_LENGTH, MAGNETIC_PLATE_HALF_DEPTH, MAGNETIC_RESULTS_SECONDS,
  MAGNETIC_SHIP_RADIUS, MAGNETIC_SPEED, MAGNETIC_START, magneticPlateArcs, magneticSlotHullArc,
} from '../shared/magnetic-track.ts';
import type {
  MagneticControls, MagneticObstacle, MagneticRacerView, MagneticRaceView, MagneticStanding,
} from '../shared/magnetic-track.ts';
import { clamp } from '../shared/model.ts';
import type { PlayerView } from '../shared/model.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import { advanceRoll, FLIGHT_HULL, hullRadius, pilotHull, ROLL_GATE_HULL, sweptHull } from '../shared/ship-roll.ts';
import type { RollDirection } from '../shared/ship-roll.ts';
import { SPRINT_MATH_SECONDS, SPRINT_MATH_SPEED, sprintMathLane } from '../shared/sprint-math.ts';
import type { SprintMathCue } from '../shared/sprint-math.ts';
import { SPIDER_CELL_READY_AT, SPIDER_LEG_HALF_DEPTH, spiderLegAngle } from '../shared/sprint-spider.ts';
import type { SpiderLeg, SprintSpider } from '../shared/sprint-spider.ts';
import type { Difficulty } from './difficulty.ts';
import { integer } from './random.ts';
import type { Random } from './random.ts';
import type { SprintMathPlan } from './sprint-math.ts';

const GRID_ANGLES = [0, -0.51, 0.51, 1.02];
const FORMATION_X = [0, -1.7, 1.7, 3.4];
const MAX_STEP = 1 / 60;
const HULL_HALF_ARC = 0.16;
const IMPACT_SECONDS = 0.67;
const FINISH_EPSILON = 1e-6;
const RACER_HALF_ARC = 0.22;
const RACER_CONTACT_DEPTH = 3.65;
const RACER_IMPACT_SECONDS = 0.52;
const SEPARATION_SQUARED = 1.15 ** 2;
const REBOUND = 1.38;
const REBOUND_DECAY = 7.6;
const CONTACT_EPSILON = 1e-8;
const WRONG_LANE_CUE_SECONDS = 0.9;

type ReportImpact = (pilot: string, opponent?: string, boss?: 'spider') => void;
// Returning true keeps the racer on the cylinder in their jetpack suit.
type ReportMine = (pilot: string, raceAge: number) => boolean;
type ReportSpiderCell = (pilot: string, raceAge: number) => void;
type SpiderProgress = 'reached' | 'passed';
type ReportSpider = (progress: SpiderProgress, raceAge: number) => void;

type PlatePosition = readonly [fromStart: number, angle: number];
interface SprintPlate {
  grade: Difficulty;
  halfArc: number;
  slotHalfArc?: number;
  positions: readonly [PlatePosition, PlatePosition, PlatePosition];
}

// Each column is a complete line through the cylinder. Keep recovery room
// between plates and leave the floor open on the easiest routes.
const HAZARDS: readonly SprintPlate[] = [
  { grade: 1, halfArc: 0.45, positions: [[45, -1.95], [51, 2.45], [42, -2.52]] },
  { grade: 2, halfArc: 0.49, positions: [[81, 0.22], [96, -0.27], [79, 1.05]] },
  { grade: 3, halfArc: 0.81, positions: [[122, -0.94], [129, 1.82], [118, -0.18]] },
  { grade: 1, halfArc: 0.49, positions: [[163, 1.87], [170, -1.58], [158, -2.25]] },
  { grade: 4, halfArc: 1.03, slotHalfArc: 0.348, positions: [[203, 0.17], [211, -0.4], [197, -0.92]] },
  { grade: 3, halfArc: 0.85, positions: [[245, 2.74], [246, 2.89], [237, 1.64]] },
  { grade: 5, halfArc: 1.35, slotHalfArc: 0.326, positions: [[281, -0.78], [287, 0.53], [278, 0.7]] },
];

const MINE_ROWS = [
  { fromStart: 65, angles: [0.09, -0.15, 0.18] },
  { fromStart: 146, angles: [-1.46, 1.03, -1.85] },
  { fromStart: 264, angles: [2.26, 3.04, 0.76] },
] as const;

export function magneticObstacles(difficulty: Difficulty, random: Random): MagneticObstacle[] {
  const layout = integer(random, 0, HAZARDS[0].positions.length - 1);
  const side = random() < 0.5 ? -1 : 1;
  const plates = HAZARDS.flatMap(({ positions, halfArc, grade, slotHalfArc }) => {
    const [fromStart, lane] = positions[layout];
    // Sample all rows before filtering. The same seed keeps the lower-grade
    // plates in place when a higher grade adds more of them.
    const distance = MAGNETIC_START + fromStart + (random() - 0.5) * 4.8;
    const angle = side * (lane + (random() - 0.5) * 0.24);
    if (grade > difficulty) return [];
    return [{
      distance, angle, halfArc: halfArc + (difficulty - grade) * 0.10,
      ...(slotHalfArc === undefined ? {} : { slotHalfArc: slotHalfArc - (difficulty - grade) * 0.014 }),
    }];
  });
  if (difficulty < 5) return plates;
  const mines = MINE_ROWS.map(({ fromStart, angles }): MagneticObstacle => ({
    kind: 'mine', distance: MAGNETIC_START + fromStart + (random() - 0.5) * 3.2,
    angle: side * (angles[layout] + (random() - 0.5) * 0.18), halfArc: MINE_RADIUS / MAGNETIC_SHIP_RADIUS,
  }));
  return [...plates, ...mines].sort((a, b) => a.distance - b.distance);
}

export function planSprintSpider(difficulty: Difficulty, random: Random): SprintSpider {
  const mirror = random() < 0.5 ? -1 : 1;
  const offset = (random() - 0.5) * 3.2;
  const legs: SpiderLeg[] = [122, 134, 148, 161].flatMap((distance, index) => [-1, 1].map(side => {
    const inward = side === mirror * (index % 2 === 0 ? 1 : -1);
    // Both feet stay clear of the default floor line on the easiest routes.
    // On stronger routes the alternating front claw can rake across it.
    const base = difficulty <= 2 ? (inward ? 1.52 : 1.86) :
      (inward ? 0.83 - (difficulty - 3) * 0.13 : 1.48 + index * 0.09);
    return {
      distance: distance + offset, angle: side * base,
      swing: side * (0.18 + difficulty * 0.041), halfArc: 0.17 + difficulty * 0.038,
      offset: index * 1.22 + (side < 0 ? 2.14 : 0),
    };
  }));
  return { distance: 141 + offset, angle: Math.PI + mirror * 0.16, legs,
    cell: { distance: 175 + offset, angle: mirror * 0.46 } };
}

interface Pace {
  distance: number;
  speed: number;
}

interface Racer extends Pace {
  readonly id: string;
  readonly slot: number;
  angle: number;
  roll: number;
  inSpacesuit: boolean;
  orbitRebound: number;
  penaltyUntil: number;
  mathBoostUntil: number;
  mathBoosts: number;
  mathMiss?: { answer: number; until: number };
  readonly impacts: Set<number>;
  turnout?: Pace & { angle: number; turn: number; roll: number };
}

interface RaceSweep {
  angle: number;
  turn: number;
  distance: number;
  forward: number;
  roll: number;
  inSpacesuit: boolean;
  rollDirection: RollDirection | undefined;
  delta: number;
  fraction: number;
}

interface RaceMove {
  racer: Racer;
  speed: number;
  distance: number;
  turn: number;
  rollDirection: RollDirection | undefined;
}

interface CrewContact {
  key: number;
  first: Racer;
  second: Racer;
  side: number;
}

// A pair moves through one shared angular and longitudinal footprint. Solve
// for entry into that footprint so a last-moment ram can still affect a finish.
function contactFraction(x: number, z: number, turn: number, travel: number): number | null {
  const gap = x * x + z * z - 1;
  if (gap <= 0) return 0;
  const closing = x * turn + z * travel;
  const speedSquared = turn * turn + travel * travel;
  const discriminant = closing * closing - speedSquared * gap;
  if (closing >= 0 || discriminant < 0) return null;
  return gap / (-closing + Math.sqrt(discriminant));
}

function clipsPlate(obstacle: MagneticObstacle, sweep: RaceSweep): boolean {
  const slotted = obstacle.slotHalfArc !== undefined;
  // Test the whole opening while the ship overlaps it, including nose and
  // tail. The original solid plates keep their center-crossing grace.
  const depth = slotted ? MAGNETIC_PLATE_HALF_DEPTH + pilotHull(sweep.inSpacesuit, ROLL_GATE_HULL).z : 0;
  const from = Math.max(0, (obstacle.distance - depth - sweep.distance) / sweep.forward);
  const to = Math.min(sweep.fraction, (obstacle.distance + depth - sweep.distance) / sweep.forward);
  if (from > to) return false;

  const nearRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * from);
  const farRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * to);
  const centerRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * ((from + to) / 2));
  const hull = pilotHull(sweep.inSpacesuit);
  const arc = (roll: number) => slotted ? magneticSlotHullArc(roll, sweep.inSpacesuit) :
    HULL_HALF_ARC * hullRadius(hull, roll, 1, 0) / FLIGHT_HULL.x;
  const footprint = Math.max(arc(nearRoll), arc(farRoll), arc(centerRoll));
  const center = sweep.angle + sweep.turn * ((from + to) / 2);
  const reach = footprint + Math.abs(sweep.turn * (to - from)) / 2;
  return magneticPlateArcs(obstacle).some(panel => Math.abs(angleBetween(panel.angle, center)) <= panel.halfArc + reach);
}

function clipsSpiderLeg(leg: SpiderLeg, sweep: RaceSweep, elapsed: number): boolean {
  const body = pilotHull(sweep.inSpacesuit);
  const depth = SPIDER_LEG_HALF_DEPTH + body.z;
  const from = Math.max(0, (leg.distance - depth - sweep.distance) / sweep.forward);
  const to = Math.min(sweep.fraction, (leg.distance + depth - sweep.distance) / sweep.forward);
  if (from > to) return false;
  const relative = (at: number) => angleBetween(spiderLegAngle(leg, elapsed + sweep.delta * at), sweep.angle + sweep.turn * at);
  const near = relative(from);
  const mid = near + angleBetween(near, relative((from + to) / 2));
  const far = near + angleBetween(near, relative(to));
  const span = sweptHull(body, sweep.roll, advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * sweep.fraction));
  const reach = leg.halfArc + span.x / MAGNETIC_SHIP_RADIUS;
  return Math.min(near, mid, far) <= reach && Math.max(near, mid, far) >= -reach;
}

// Match the speed at both ends of a guided stretch so the tunnel keeps
// scrolling through the launch and the pack can merge without a cut.
function glide(start: Pace, end: Pace, age: number, duration: number): Pace {
  const t = clamp(age / duration, 0, 1);
  const gap = end.distance - start.distance;
  const distance = start.distance + gap * t * t * (3 - 2 * t) +
    duration * t * (1 - t) * (start.speed * (1 - t) - end.speed * t);
  const speed = gap * 6 * t * (1 - t) / duration +
    start.speed * (1 - t) * (1 - 3 * t) + end.speed * t * (3 * t - 2);
  return { distance, speed };
}

export class MagneticRace {
  private readonly plates: readonly MagneticObstacle[];
  private readonly mines: readonly MagneticObstacle[];
  private readonly racers: Racer[];
  private readonly spider?: SprintSpider;
  private readonly reportSpider?: ReportSpider;
  private readonly spiderGates: { distance: number; progress: SpiderProgress }[];
  private readonly mathGates: readonly SprintMathPlan[];
  private readonly connectsToNextRoom: boolean;
  private readonly mineLosses = new Set<string>();
  private touching = new Set<number>();
  private age = 0;
  private phaseAge = 0;
  private elapsed = 0;
  private standings: MagneticStanding[] = [];
  phase: MagneticRaceView['phase'] = 'entry';

  constructor(pilots: readonly Pick<PlayerView, 'id' | 'roll' | 'inSpacesuit'>[], obstacles: readonly MagneticObstacle[],
    spider?: SprintSpider, reportSpider?: ReportSpider, mathGates: readonly SprintMathPlan[] = [], connectsToNextRoom = false) {
    this.plates = obstacles.filter(obstacle => obstacle.kind !== 'mine');
    this.mines = obstacles.filter(obstacle => obstacle.kind === 'mine');
    this.spider = spider;
    this.reportSpider = reportSpider;
    this.mathGates = mathGates;
    this.connectsToNextRoom = connectsToNextRoom;
    const legs = spider?.legs.map(leg => leg.distance) ?? [];
    this.spiderGates = reportSpider && legs.length ? [
      { distance: Math.min(...legs) - SPIDER_LEG_HALF_DEPTH, progress: 'reached' },
      { distance: Math.max(...legs) + SPIDER_LEG_HALF_DEPTH, progress: 'passed' },
    ] : [];
    this.racers = pilots.map(({ id, roll, inSpacesuit }, slot) => ({
      id, slot, roll, inSpacesuit, angle: GRID_ANGLES[slot], distance: 0, speed: FORWARD_SPEED,
      penaltyUntil: 0, mathBoostUntil: 0, mathBoosts: 0, orbitRebound: 0, impacts: new Set(),
    }));
  }

  get done(): boolean {
    return this.phase === 'regroup' && this.phaseAge >= MAGNETIC_RESULTS_SECONDS;
  }

  view(observer?: string): MagneticRaceView {
    const racing = this.phase === 'racing';
    const racers: MagneticRacerView[] = this.racers.map(({ id, distance, speed, angle, roll, penaltyUntil, mathBoostUntil, mathBoosts }) => ({
      id, distance, speed, angle, roll, penalty: racing ? Math.max(0, penaltyUntil - this.elapsed) : 0,
      mathBoost: racing ? Math.max(0, mathBoostUntil - this.elapsed) : 0, mathBoosts,
    }));
    return {
      phase: this.phase, age: this.age, phaseAge: this.phaseAge, elapsed: this.elapsed,
      racers, standings: this.standings, mathCue: this.mathCue(observer),
    };
  }

  private mathCue(observer: string | undefined): SprintMathCue | null {
    if (this.phase === 'regroup' || observer === undefined) return null;
    const racer = this.racers.find(candidate => candidate.id === observer);
    if (!racer || this.mineLosses.has(racer.id)) return null;
    const plan = this.mathGates.find(({ gate }) => racer.distance >= gate.previewFrom && racer.distance < gate.distance);
    if (plan) {
      const { distance, previewUntil } = plan.gate;
      return racer.distance < previewUntil ? { kind: 'remember', distance, expression: plan.expression } : { kind: 'choose', distance };
    }
    const miss = racer.mathMiss;
    return miss && miss.until > this.elapsed ? { kind: 'missed', answer: miss.answer } : null;
  }

  formation(): { id: string; x: number }[] {
    return this.racers.map(({ id, slot }) => ({ id, x: FORMATION_X[slot] }));
  }

  advance(delta: number, drivers: ReadonlyMap<string, MagneticControls>, hit: ReportImpact, hitMine?: ReportMine,
    catchSpiderCell?: ReportSpiderCell): number {
    const active = new Map([...drivers].filter(([id]) => !this.mineLosses.has(id)));
    let remaining = delta;
    while (remaining > 0 && !this.done) {
      const phase = this.phase;
      const boundary = phase === 'entry' ? MAGNETIC_ENTRY_SECONDS : phase === 'regroup' ? MAGNETIC_RESULTS_SECONDS : Infinity;
      const step = Math.min(remaining, boundary - this.phaseAge, phase === 'racing' ? MAX_STEP : Infinity);
      let advanced = step;
      let finished = false;
      const hadDrivers = active.size > 0;
      const hadShips = this.racers.some(racer => !racer.inSpacesuit && active.has(racer.id));
      if (phase === 'racing') {
        ({ advanced, finished } = this.flyTogether(step, active, hit, hitMine, catchSpiderCell));
        this.elapsed += advanced;
      }
      this.age += advanced;
      this.phaseAge += advanced;
      remaining -= advanced;

      if (phase === 'entry') {
        const pace = glide({ distance: 0, speed: FORWARD_SPEED }, { distance: MAGNETIC_START, speed: MAGNETIC_SPEED.cruise },
          this.phaseAge, MAGNETIC_ENTRY_SECONDS);
        for (const racer of this.racers) {
          Object.assign(racer, pace);
          racer.roll = advanceRoll(racer.roll, active.get(racer.id)?.roll, advanced);
        }
        if (this.phaseAge >= MAGNETIC_ENTRY_SECONDS) {
          this.phase = 'racing';
          this.phaseAge = 0;
        }
      } else if ((hadDrivers && active.size === 0) ||
        (hadShips && !this.racers.some(racer => !racer.inSpacesuit && active.has(racer.id)))) break;
      else if (finished) this.beginRegroup(active);
      else if (phase === 'regroup') this.regroup();
    }
    return delta - remaining;
  }

  private flyTogether(delta: number, drivers: Map<string, MagneticControls>, hit: ReportImpact, hitMine?: ReportMine,
    catchSpiderCell?: ReportSpiderCell) {
    const reboundTime = -Math.expm1(-REBOUND_DECAY * delta) / REBOUND_DECAY;
    const moves: RaceMove[] = this.racers.flatMap(racer => {
      const controls = drivers.get(racer.id);
      if (!controls) {
        racer.orbitRebound = 0;
        return [];
      }
      const { turn, throttle } = controls;
      const { boost, cruise, brake } = MAGNETIC_SPEED;
      const target = throttle >= 0 && this.elapsed < racer.mathBoostUntil ? SPRINT_MATH_SPEED :
        cruise + throttle * (throttle < 0 ? cruise - brake : boost - cruise);
      const capped = this.elapsed < racer.penaltyUntil ? Math.min(target, brake + 2) : target;
      const speed = racer.speed + clamp(capped - racer.speed, -62 * delta, 48 * delta);
      const average = (racer.speed + speed) / 2;
      const orbit = turn * (3.03 - 0.025 * average) * delta + racer.orbitRebound * reboundTime;
      return [{ racer, speed, distance: average * delta, turn: orbit, rollDirection: controls.roll }];
    });

    // Sample every ship at the same instant, including the ones that would
    // have crossed later in this tick. Packet order cannot choose a winner.
    let finish = Infinity;
    for (const move of moves) {
      finish = Math.min(finish, (MAGNETIC_FINISH - move.racer.distance) / move.distance);
    }
    const crew = this.sweepCrew(moves, delta, Math.min(1, finish));
    const { fraction, strikes } = this.sweepMines(moves, delta, crew.fraction);
    const advanced = delta * fraction;
    this.recordSpiderCrossings(moves, delta, fraction);
    const reboundRemaining = Math.exp(-REBOUND_DECAY * advanced);
    for (const { racer, speed, distance, turn, rollDirection } of moves) {
      const before = racer.distance;
      racer.distance = Math.min(MAGNETIC_FINISH, before + distance * fraction);
      racer.speed += (speed - racer.speed) * fraction;
      const sweep = {
        distance: before, forward: distance, angle: racer.angle, turn, roll: racer.roll, inSpacesuit: racer.inSpacesuit, rollDirection, delta, fraction,
      };
      const plate = this.plates.find(candidate => !racer.impacts.has(candidate.distance) && clipsPlate(candidate, sweep));
      const leg = plate ? undefined :
        this.spider?.legs.find(leg => !racer.impacts.has(leg.distance) && clipsSpiderLeg(leg, sweep, this.elapsed));
      const obstacle = plate ?? leg;
      if (obstacle) {
        racer.impacts.add(obstacle.distance);
        racer.speed = Math.min(racer.speed * 0.60, MAGNETIC_SPEED.brake);
        racer.penaltyUntil = this.elapsed + advanced + IMPACT_SECONDS;
        hit(racer.id, undefined, leg ? 'spider' : undefined);
      }
      const cell = this.spider?.cell;
      if (cell && !racer.inSpacesuit && !strikes.has(racer) && before < cell.distance && racer.distance >= cell.distance) {
        const crossing = (cell.distance - before) / distance;
        const angle = racer.angle + turn * crossing;
        if (this.elapsed + delta * crossing >= SPIDER_CELL_READY_AT && Math.abs(angleBetween(cell.angle, angle)) < 0.31) {
          catchSpiderCell?.(racer.id, this.age + delta * crossing);
        }
      }
      if (!strikes.has(racer)) this.crossMathGate(racer, sweep);
      racer.angle += turn * fraction;
      racer.orbitRebound *= reboundRemaining;
      racer.roll = advanceRoll(racer.roll, rollDirection, advanced);
    }
    for (const [racer, mine] of strikes) {
      // The spacesuit starts at the same station. Latch this mine for the
      // racer so its trailing face can't immediately hit the new flight body.
      racer.impacts.add(mine.distance);
      if (hitMine?.(racer.id, this.age + advanced) === true) racer.inSpacesuit = true;
      else {
        this.mineLosses.add(racer.id);
        drivers.delete(racer.id);
      }
    }
    if (crew.fraction <= fraction + CONTACT_EPSILON) {
      const contacts = strikes.size ? crew.contacts.filter(({ first, second }) => drivers.has(first.id) && drivers.has(second.id)) :
        crew.contacts;
      this.bumpCrew(contacts, this.elapsed + advanced, hit);
    }
    const finished = finish <= fraction && moves.some(({ racer }) =>
      drivers.has(racer.id) && racer.distance >= MAGNETIC_FINISH - FINISH_EPSILON);
    return { advanced, finished };
  }

  private crossMathGate(racer: Racer, sweep: RaceSweep): void {
    const plan = this.mathGates.find(({ gate }) => sweep.distance < gate.distance && racer.distance >= gate.distance);
    if (!plan) return;
    // Sample the angular sweep at the gate plane so a late turn in the same
    // tick can't change the selected digit, even across the circular seam.
    const crossing = (plan.gate.distance - sweep.distance) / sweep.forward;
    const lane = sprintMathLane(plan.gate, sweep.angle + sweep.turn * crossing);
    if (!lane) return;
    const at = this.elapsed + sweep.delta * crossing;
    if (lane.value === plan.answer) {
      racer.mathBoosts++;
      racer.mathBoostUntil = at + SPRINT_MATH_SECONDS;
      racer.mathMiss = undefined;
    } else racer.mathMiss = { answer: plan.answer, until: at + WRONG_LANE_CUE_SECONDS };
  }

  private recordSpiderCrossings(moves: readonly RaceMove[], delta: number, fraction: number): void {
    // Sample the active sweep, so a wipe before the legs never records an encounter.
    while (this.spiderGates.length) {
      const gate = this.spiderGates[0];
      const crossing = Math.min(...moves.map(({ racer, distance }) => (gate.distance - racer.distance) / distance));
      if (crossing > fraction) return;
      this.spiderGates.shift();
      this.reportSpider?.(gate.progress, this.age + delta * Math.max(0, crossing));
    }
  }

  private sweepMines(moves: readonly RaceMove[], delta: number, limit: number) {
    const strikes = new Map<Racer, MagneticObstacle>();
    let fraction = limit;
    if (!this.mines.length) return { fraction, strikes };
    for (const { racer, distance, turn, rollDirection } of moves) {
      const hull = sweptHull(pilotHull(racer.inSpacesuit), racer.roll, advanceRoll(racer.roll, rollDirection, delta * limit));
      const depth = MINE_RADIUS + hull.z;
      for (const mine of this.mines) {
        if (racer.impacts.has(mine.distance)) continue;
        const arc = mine.halfArc + hull.x / MAGNETIC_SHIP_RADIUS;
        const angle = angleBetween(mine.angle, racer.angle);
        const when = contactFraction(angle / arc, (racer.distance - mine.distance) / depth, turn / arc, distance / depth);
        if (when === null || when > limit || when > fraction + CONTACT_EPSILON) continue;
        // Freeze all ships at the first contact so the removed pilot cannot
        // bump another ship or win later in the same server tick.
        if (when < fraction - CONTACT_EPSILON) strikes.clear();
        fraction = Math.min(fraction, when);
        strikes.set(racer, mine);
      }
    }
    return { fraction, strikes };
  }

  private sweepCrew(moves: readonly RaceMove[], delta: number, limit: number): { fraction: number; contacts: CrewContact[] } {
    if (moves.length < 2) {
      this.touching.clear();
      return { fraction: limit, contacts: [] };
    }

    const widths = moves.map(({ racer, rollDirection }) => {
      const endRoll = advanceRoll(racer.roll, rollDirection, delta * limit);
      return RACER_HALF_ARC * sweptHull(pilotHull(racer.inSpacesuit), racer.roll, endRoll).x / FLIGHT_HULL.x;
    });
    const held = new Set<number>();
    const contacts: CrewContact[] = [];
    let fraction = limit;
    for (const [index, a] of moves.entries()) {
      for (let other = index + 1; other < moves.length; other++) {
        const b = moves[other];
        const key = a.racer.slot * GRID_ANGLES.length + b.racer.slot;
        const angle = angleBetween(a.racer.angle, b.racer.angle);
        const arc = widths[index] + widths[other];
        const x = angle / arc;
        const z = (b.racer.distance - a.racer.distance) / RACER_CONTACT_DEPTH;
        // Give the pair a little room to separate so scraping hulls cannot
        // repeatedly rearm the same slowdown on consecutive ticks.
        if (this.touching.has(key) && x * x + z * z <= SEPARATION_SQUARED) {
          held.add(key);
          continue;
        }
        const turn = b.turn - a.turn;
        const when = contactFraction(x, z, turn / arc, (b.distance - a.distance) / RACER_CONTACT_DEPTH);
        if (when === null || when > limit || when > fraction + CONTACT_EPSILON) continue;
        if (when < fraction - CONTACT_EPSILON) contacts.length = 0;
        fraction = Math.min(fraction, when);
        contacts.push({ key, first: a.racer, second: b.racer, side: Math.sign(angle + turn * when) || 1 });
      }
    }
    this.touching = held;
    return { fraction, contacts };
  }

  private bumpCrew(contacts: readonly CrewContact[], time: number, hit: ReportImpact): void {
    const affected = new Set<Racer>();
    for (const { key, first, second, side } of contacts) {
      this.touching.add(key);
      affected.add(first);
      affected.add(second);
      first.orbitRebound -= side * REBOUND;
      second.orbitRebound += side * REBOUND;
    }
    for (const racer of affected) {
      racer.speed = Math.min(racer.speed * 0.70, MAGNETIC_SPEED.brake + 4);
      racer.penaltyUntil = Math.max(racer.penaltyUntil, time + RACER_IMPACT_SECONDS);
      racer.orbitRebound = clamp(racer.orbitRebound, -2 * REBOUND, 2 * REBOUND);
    }
    for (const { first, second } of contacts) hit(first.id, second.id);
  }

  private beginRegroup(drivers: ReadonlyMap<string, MagneticControls>): void {
    this.phase = 'regroup';
    this.phaseAge = 0;
    const finishOrder = this.racers.toSorted((a, b) =>
      Number(drivers.has(b.id)) - Number(drivers.has(a.id)) || b.distance - a.distance);
    this.standings = finishOrder.map(racer => {
      const place = !drivers.has(racer.id) ? null :
        1 + finishOrder.findIndex(other => Math.abs(racer.distance - other.distance) < FINISH_EPSILON);
      return { id: racer.id, place, distance: racer.distance };
    });
    for (const racer of this.racers) {
      const lineup = GRID_ANGLES[racer.slot] * (this.connectsToNextRoom ? 1 : 0.31);
      racer.turnout = {
        distance: racer.distance, speed: racer.speed, angle: racer.angle, roll: racer.roll,
        turn: angleBetween(racer.angle, lineup),
      };
    }
  }

  private regroup(): void {
    const t = this.phaseAge / MAGNETIC_RESULTS_SECONDS;
    const turn = t * t * (3 - 2 * t);
    for (const racer of this.racers) {
      const start = racer.turnout;
      if (!start) throw new Error(`Missing turnout for sprint pilot ${racer.id}`);
      Object.assign(racer, glide(start, { distance: MAGNETIC_LENGTH, speed: FORWARD_SPEED }, this.phaseAge, MAGNETIC_RESULTS_SECONDS));
      racer.angle = start.angle + start.turn * turn;
      racer.roll = advanceRoll(start.roll, 0, this.phaseAge);
    }
  }
}
