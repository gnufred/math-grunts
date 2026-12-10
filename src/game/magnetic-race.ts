import type { SprintBossKind } from '../shared/boss-encounters.ts';
import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { GATE_SNAKE_HALF_DEPTH, gateSnakeAngle } from '../shared/gate-snake.ts';
import type { GateSnake } from '../shared/gate-snake.ts';
import {
  angleBetween, MAGNETIC_CRUISE_SPEED, MAGNETIC_ENTRY_SECONDS, MAGNETIC_FINISH, MAGNETIC_LENGTH, MAGNETIC_PLATE_HALF_DEPTH,
  MAGNETIC_RESULTS_SECONDS, MAGNETIC_SHIP_RADIUS, MAGNETIC_START, magneticPlateArcs, magneticSlotHullArc, magneticTurnRate,
} from '../shared/magnetic-track.ts';
import type {
  MagneticControls, MagneticObstacle, MagneticRacerView, MagneticRaceView, MagneticStanding,
} from '../shared/magnetic-track.ts';
import { clamp } from '../shared/model.ts';
import type { PlayerView } from '../shared/model.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import { advanceRoll, FLIGHT_HULL, hullRadius, pilotHull, ROLL_GATE_HULL, sweptHull } from '../shared/ship-roll.ts';
import type { RollDirection } from '../shared/ship-roll.ts';
import { sprintBossCellAngle, sprintBossCellDistance, sprintBossSpan } from '../shared/sprint-boss.ts';
import type { SprintBoss } from '../shared/sprint-boss.ts';
import { SPRINT_MATH_SECONDS, SPRINT_MATH_SPEED, sprintMathLane } from '../shared/sprint-math.ts';
import type { SprintMathCue } from '../shared/sprint-math.ts';
import { SPIDER_LEG_HALF_DEPTH, spiderLegAngle } from '../shared/sprint-spider.ts';
import type { SpiderLeg } from '../shared/sprint-spider.ts';
import type { SprintMathPlan } from './sprint-math.ts';

const GRID_ANGLES = [0, -0.51, 0.51, 1.02];
const FORMATION_X = [0, -1.7, 1.7, 3.4];
const MAX_STEP = 1 / 60;
const HULL_HALF_ARC = 0.16;
const IMPACT_SPEED = 23;
const IMPACT_SECONDS = 0.67;
const SNAKE_IMPACT_SECONDS = 1.05;
const FINISH_EPSILON = 1e-6;
const CONTACT_EPSILON = 1e-8;
const WRONG_LANE_CUE_SECONDS = 0.9;

type ReportImpact = (pilot: string, boss?: SprintBossKind) => void;
// Returning true keeps the racer on the cylinder in their jetpack suit.
type ReportMine = (pilot: string, raceAge: number) => boolean;
type ReportBossCell = (pilot: string, raceAge: number, distance: number, angle: number) => void;
type BossProgress = 'reached' | 'passed';
type ReportBoss = (progress: BossProgress, raceAge: number) => void;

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

// Solve for entry into the mine's combined angular and longitudinal footprint.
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

function clipsGateSnake(snake: GateSnake, sweep: RaceSweep, elapsed: number): boolean {
  const depth = GATE_SNAKE_HALF_DEPTH + pilotHull(sweep.inSpacesuit, ROLL_GATE_HULL).z;
  const from = Math.max(0, (snake.distance - depth - sweep.distance) / sweep.forward);
  const to = Math.min(sweep.fraction, (snake.distance + depth - sweep.distance) / sweep.forward);
  if (from > to) return false;

  // Follow the moving gap for the entire nose-to-tail crossing. Unwrap the
  // second sample against the first via the actual ship and gate velocities.
  const gap = gateSnakeAngle(snake, elapsed + sweep.delta * from);
  const near = angleBetween(gap, sweep.angle + sweep.turn * from);
  const far = near + (sweep.turn - snake.radiansPerSecond * sweep.delta) * (to - from);
  const nearRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * from);
  const farRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * to);
  const widestRoll = nearRoll * farRoll <= 0 ? 0 : Math.min(Math.abs(nearRoll), Math.abs(farRoll));
  const reach = magneticSlotHullArc(widestRoll, sweep.inSpacesuit);
  return Math.max(Math.abs(near), Math.abs(far)) + reach >= snake.gapHalfArc;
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
  private readonly boss?: SprintBoss;
  private readonly reportBoss?: ReportBoss;
  private readonly bossGates: { distance: number; progress: BossProgress }[] = [];
  private readonly mathGates: readonly SprintMathPlan[];
  private readonly connectsToNextRoom: boolean;
  private readonly mineLosses = new Set<string>();
  private age = 0;
  private phaseAge = 0;
  private elapsed = 0;
  private standings: MagneticStanding[] = [];
  phase: MagneticRaceView['phase'] = 'entry';

  constructor(pilots: readonly Pick<PlayerView, 'id' | 'roll' | 'inSpacesuit'>[], obstacles: readonly MagneticObstacle[],
    boss?: SprintBoss, reportBoss?: ReportBoss, mathGates: readonly SprintMathPlan[] = [], connectsToNextRoom = false) {
    this.plates = obstacles.filter(obstacle => obstacle.kind !== 'mine');
    this.mines = obstacles.filter(obstacle => obstacle.kind === 'mine');
    this.boss = boss;
    this.reportBoss = reportBoss;
    this.mathGates = mathGates;
    this.connectsToNextRoom = connectsToNextRoom;
    if (boss && reportBoss && (boss.kind === 'gate-snake' || boss.legs.length > 0)) {
      const [start, end] = sprintBossSpan(boss);
      this.bossGates.push({ distance: start, progress: 'reached' }, { distance: end, progress: 'passed' });
    }
    this.racers = pilots.map(({ id, roll, inSpacesuit }, slot) => ({
      id, slot, roll, inSpacesuit, angle: GRID_ANGLES[slot], distance: 0, speed: FORWARD_SPEED,
      penaltyUntil: 0, mathBoostUntil: 0, mathBoosts: 0, impacts: new Set(),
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
    catchBossCell?: ReportBossCell): number {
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
        ({ advanced, finished } = this.flyTogether(step, active, hit, hitMine, catchBossCell));
        this.elapsed += advanced;
      }
      this.age += advanced;
      this.phaseAge += advanced;
      remaining -= advanced;

      if (phase === 'entry') {
        const pace = glide({ distance: 0, speed: FORWARD_SPEED }, { distance: MAGNETIC_START, speed: MAGNETIC_CRUISE_SPEED },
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
    catchBossCell?: ReportBossCell) {
    const moves: RaceMove[] = this.racers.flatMap(racer => {
      const controls = drivers.get(racer.id);
      if (!controls) return [];
      const targetSpeed = this.elapsed < racer.penaltyUntil ? IMPACT_SPEED + 2 :
        this.elapsed < racer.mathBoostUntil ? SPRINT_MATH_SPEED : MAGNETIC_CRUISE_SPEED;
      const speed = racer.speed + clamp(targetSpeed - racer.speed, -62 * delta, 48 * delta);
      const average = (racer.speed + speed) / 2;
      const turn = controls.turn * magneticTurnRate(average) * delta;
      return [{ racer, speed, distance: average * delta, turn, rollDirection: controls.roll }];
    });

    // Sample every ship at the same instant, including the ones that would
    // have crossed later in this tick. Packet order cannot choose a winner.
    let finish = Infinity;
    for (const move of moves) {
      finish = Math.min(finish, (MAGNETIC_FINISH - move.racer.distance) / move.distance);
    }
    const { fraction, strikes } = this.sweepMines(moves, delta, Math.min(1, finish));
    const advanced = delta * fraction;
    this.recordBossCrossings(moves, delta, fraction);
    for (const { racer, speed, distance, turn, rollDirection } of moves) {
      const before = racer.distance;
      racer.distance = Math.min(MAGNETIC_FINISH, before + distance * fraction);
      racer.speed += (speed - racer.speed) * fraction;
      const sweep = {
        distance: before, forward: distance, angle: racer.angle, turn, roll: racer.roll, inSpacesuit: racer.inSpacesuit, rollDirection, delta, fraction,
      };
      const plate = this.plates.find(candidate => !racer.impacts.has(candidate.distance) && clipsPlate(candidate, sweep));
      const bossContact = plate ? undefined : this.bossContact(racer.impacts, sweep);
      const contactDistance = plate?.distance ?? bossContact;
      if (contactDistance !== undefined) {
        const boss = bossContact === undefined ? undefined : this.boss?.kind;
        racer.impacts.add(contactDistance);
        racer.speed = Math.min(racer.speed * 0.60, IMPACT_SPEED);
        racer.penaltyUntil = this.elapsed + advanced + (boss === 'gate-snake' ? SNAKE_IMPACT_SECONDS : IMPACT_SECONDS);
        hit(racer.id, boss);
      }
      if (!strikes.has(racer)) {
        if (catchBossCell && !racer.inSpacesuit) this.crossBossCell(racer, sweep, catchBossCell);
        this.crossMathGate(racer, sweep);
      }
      racer.angle += turn * fraction;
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
    const finished = finish <= fraction && moves.some(({ racer }) =>
      drivers.has(racer.id) && racer.distance >= MAGNETIC_FINISH - FINISH_EPSILON);
    return { advanced, finished };
  }

  private bossContact(impacts: ReadonlySet<number>, sweep: RaceSweep): number | undefined {
    const boss = this.boss;
    if (!boss) return undefined;
    if (boss.kind === 'spider') {
      return boss.legs.find(leg => !impacts.has(leg.distance) && clipsSpiderLeg(leg, sweep, this.elapsed))?.distance;
    }
    return !impacts.has(boss.distance) && clipsGateSnake(boss, sweep, this.elapsed) ? boss.distance : undefined;
  }

  private crossBossCell(racer: Racer, sweep: RaceSweep, collect: ReportBossCell): void {
    if (!this.boss) return;
    const cell = sprintBossCellDistance(this.boss);
    if (cell <= sweep.distance || cell > racer.distance) return;
    const crossing = (cell - sweep.distance) / sweep.forward;
    const offset = sweep.delta * crossing;
    const angle = sprintBossCellAngle(this.boss, this.elapsed + offset);
    if (angle !== undefined && Math.abs(angleBetween(angle, sweep.angle + sweep.turn * crossing)) < 0.31) {
      collect(racer.id, this.age + offset, cell, angle);
    }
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

  private recordBossCrossings(moves: readonly RaceMove[], delta: number, fraction: number): void {
    // Sample the active sweep so a wipe before the encounter doesn't record it.
    while (this.bossGates.length) {
      const gate = this.bossGates[0];
      const crossing = Math.min(...moves.map(({ racer, distance }) => (gate.distance - racer.distance) / distance));
      if (crossing > fraction) return;
      this.bossGates.shift();
      this.reportBoss?.(gate.progress, this.age + delta * Math.max(0, crossing));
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
        // Stop the sweep at first contact so a destroyed racer cannot win later in the tick.
        if (when < fraction - CONTACT_EPSILON) strikes.clear();
        fraction = Math.min(fraction, when);
        strikes.set(racer, mine);
      }
    }
    return { fraction, strikes };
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
