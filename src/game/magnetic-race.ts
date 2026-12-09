import { FORWARD_SPEED } from '../shared/flight-path.ts';
import {
  angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_FINISH, MAGNETIC_LENGTH, MAGNETIC_PLATE_HALF_DEPTH, MAGNETIC_RESULTS_SECONDS,
  MAGNETIC_SPEED, MAGNETIC_START, magneticPlateArcs, magneticSlotHullArc,
} from '../shared/magnetic-track.ts';
import type {
  MagneticControls, MagneticObstacle, MagneticRacerView, MagneticRaceView, MagneticStanding,
} from '../shared/magnetic-track.ts';
import { clamp } from '../shared/model.ts';
import type { PlayerView } from '../shared/model.ts';
import { advanceRoll, FLIGHT_HULL, hullRadius, ROLL_GATE_HULL } from '../shared/ship-roll.ts';
import type { RollDirection } from '../shared/ship-roll.ts';
import type { Difficulty } from './difficulty.ts';
import type { Random } from './random.ts';

const GRID_ANGLES = [0, -0.51, 0.51, 1.02];
const FORMATION_X = [0, -1.7, 1.7, 3.4];
const MAX_STEP = 1 / 60;
const HULL_HALF_ARC = 0.16;
const IMPACT_SECONDS = 0.67;
const FINISH_EPSILON = 1e-6;

const HAZARDS: readonly (MagneticObstacle & { grade: Difficulty })[] = [
  { grade: 1, distance: 45, angle: -1.95, halfArc: 0.45 },
  { grade: 2, distance: 81, angle: 0.22, halfArc: 0.49 },
  { grade: 3, distance: 122, angle: -0.94, halfArc: 0.81 },
  { grade: 1, distance: 163, angle: 1.87, halfArc: 0.49 },
  { grade: 4, distance: 203, angle: 0.17, halfArc: 1.03, slotHalfArc: 0.348 },
  { grade: 3, distance: 245, angle: 2.74, halfArc: 0.85 },
  { grade: 5, distance: 281, angle: -0.78, halfArc: 1.35, slotHalfArc: 0.326 },
];

export function magneticObstacles(difficulty: Difficulty, random: Random): MagneticObstacle[] {
  // Mirror the whole layout. All pilots see the same course and higher
  // grades keep earlier hazards while adding rows and widening the plates.
  const side = random() < 0.5 ? -1 : 1;
  return HAZARDS.filter(hazard => hazard.grade <= difficulty).map(({ distance, angle, halfArc, grade, slotHalfArc }) => ({
    distance: MAGNETIC_START + distance,
    angle: angle * side,
    halfArc: halfArc + (difficulty - grade) * 0.10,
    ...(slotHalfArc === undefined ? {} : { slotHalfArc: slotHalfArc - (difficulty - grade) * 0.014 }),
  }));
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
  penaltyUntil: number;
  readonly impacts: Set<number>;
  turnout?: Pace & { angle: number; turn: number; roll: number };
}

interface RaceSweep {
  angle: number;
  turn: number;
  distance: number;
  forward: number;
  roll: number;
  rollDirection: RollDirection | undefined;
  delta: number;
  fraction: number;
}

function clipsPlate(obstacle: MagneticObstacle, sweep: RaceSweep): boolean {
  const slotted = obstacle.slotHalfArc !== undefined;
  // Test the whole opening while the ship overlaps it, including nose and
  // tail. The original solid plates keep their center-crossing grace.
  const depth = slotted ? MAGNETIC_PLATE_HALF_DEPTH + ROLL_GATE_HULL.z : 0;
  const from = Math.max(0, (obstacle.distance - depth - sweep.distance) / sweep.forward);
  const to = Math.min(sweep.fraction, (obstacle.distance + depth - sweep.distance) / sweep.forward);
  if (from > to) return false;

  const nearRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * from);
  const farRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * to);
  const centerRoll = advanceRoll(sweep.roll, sweep.rollDirection, sweep.delta * ((from + to) / 2));
  const arc = slotted ? magneticSlotHullArc :
    (roll: number) => HULL_HALF_ARC * hullRadius(FLIGHT_HULL, roll, 1, 0) / FLIGHT_HULL.x;
  const footprint = Math.max(arc(nearRoll), arc(farRoll), arc(centerRoll));
  const center = sweep.angle + sweep.turn * ((from + to) / 2);
  const reach = footprint + Math.abs(sweep.turn * (to - from)) / 2;
  return magneticPlateArcs(obstacle).some(panel => Math.abs(angleBetween(panel.angle, center)) <= panel.halfArc + reach);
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
  private readonly obstacles: readonly MagneticObstacle[];
  private readonly racers: Racer[];
  private age = 0;
  private phaseAge = 0;
  private elapsed = 0;
  private standings: MagneticStanding[] = [];
  phase: MagneticRaceView['phase'] = 'entry';

  constructor(pilots: readonly Pick<PlayerView, 'id' | 'roll'>[], obstacles: readonly MagneticObstacle[]) {
    this.obstacles = obstacles;
    this.racers = pilots.map(({ id, roll }, slot) => ({
      id, slot, roll, angle: GRID_ANGLES[slot], distance: 0, speed: FORWARD_SPEED, penaltyUntil: 0, impacts: new Set(),
    }));
  }

  get done(): boolean {
    return this.phase === 'regroup' && this.phaseAge >= MAGNETIC_RESULTS_SECONDS;
  }

  view(): MagneticRaceView {
    const racers: MagneticRacerView[] = this.racers.map(({ id, distance, speed, angle, roll, penaltyUntil }) => ({
      id, distance, speed, angle, roll, penalty: this.phase === 'racing' ? Math.max(0, penaltyUntil - this.elapsed) : 0,
    }));
    return {
      phase: this.phase, age: this.age, phaseAge: this.phaseAge, elapsed: this.elapsed,
      racers, standings: this.standings,
    };
  }

  formation(): { id: string; x: number }[] {
    return this.racers.map(({ id, slot }) => ({ id, x: FORMATION_X[slot] }));
  }

  advance(delta: number, drivers: ReadonlyMap<string, MagneticControls>, hit: (id: string) => void): number {
    let remaining = delta;
    while (remaining > 0 && !this.done) {
      const phase = this.phase;
      const boundary = phase === 'entry' ? MAGNETIC_ENTRY_SECONDS : phase === 'regroup' ? MAGNETIC_RESULTS_SECONDS : Infinity;
      const step = Math.min(remaining, boundary - this.phaseAge, phase === 'racing' ? MAX_STEP : Infinity);
      let advanced = step;
      let finished = false;
      if (phase === 'racing') {
        ({ advanced, finished } = this.flyTogether(step, drivers, hit));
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
          racer.roll = advanceRoll(racer.roll, drivers.get(racer.id)?.roll, advanced);
        }
        if (this.phaseAge >= MAGNETIC_ENTRY_SECONDS) {
          this.phase = 'racing';
          this.phaseAge = 0;
        }
      } else if (finished) this.beginRegroup(drivers);
      else if (phase === 'regroup') this.regroup();
    }
    return delta - remaining;
  }

  private flyTogether(delta: number, drivers: ReadonlyMap<string, MagneticControls>, hit: (id: string) => void) {
    const moves = this.racers.flatMap(racer => {
      const controls = drivers.get(racer.id);
      if (!controls) return [];
      const { turn, throttle } = controls;
      const { boost, cruise, brake } = MAGNETIC_SPEED;
      const target = cruise + throttle * (throttle < 0 ? cruise - brake : boost - cruise);
      const capped = this.elapsed < racer.penaltyUntil ? Math.min(target, brake + 2) : target;
      const speed = racer.speed + clamp(capped - racer.speed, -62 * delta, 48 * delta);
      const average = (racer.speed + speed) / 2;
      return [{ racer, speed, distance: average * delta, turn: turn * (3.03 - 0.025 * average) * delta, rollDirection: controls.roll }];
    });

    // Sample every ship at the same instant, including the ones that would
    // have crossed later in this tick. Packet order cannot choose a winner.
    let fraction = 1;
    let finished = false;
    for (const move of moves) {
      const toFinish = (MAGNETIC_FINISH - move.racer.distance) / move.distance;
      if (toFinish <= fraction) {
        fraction = toFinish;
        finished = true;
      }
    }
    const advanced = delta * fraction;
    for (const { racer, speed, distance, turn, rollDirection } of moves) {
      const before = racer.distance;
      racer.distance = Math.min(MAGNETIC_FINISH, before + distance * fraction);
      racer.speed += (speed - racer.speed) * fraction;
      const sweep = { distance: before, forward: distance, angle: racer.angle, turn, roll: racer.roll, rollDirection, delta, fraction };
      const obstacle = this.obstacles.find(candidate => !racer.impacts.has(candidate.distance) && clipsPlate(candidate, sweep));
      if (obstacle) {
        racer.impacts.add(obstacle.distance);
        racer.speed = Math.min(racer.speed * 0.60, MAGNETIC_SPEED.brake);
        racer.penaltyUntil = this.elapsed + advanced + IMPACT_SECONDS;
        hit(racer.id);
      }
      racer.angle += turn * fraction;
      racer.roll = advanceRoll(racer.roll, rollDirection, advanced);
    }
    return { advanced, finished };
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
      racer.turnout = {
        distance: racer.distance, speed: racer.speed, angle: racer.angle, roll: racer.roll,
        turn: angleBetween(racer.angle, GRID_ANGLES[racer.slot] * 0.31),
      };
    }
  }

  private regroup(): void {
    const t = this.phaseAge / MAGNETIC_RESULTS_SECONDS;
    const turn = t * t * (3 - 2 * t);
    for (const racer of this.racers) {
      const start = racer.turnout!;
      Object.assign(racer, glide(start, { distance: MAGNETIC_LENGTH, speed: FORWARD_SPEED }, this.phaseAge, MAGNETIC_RESULTS_SECONDS));
      racer.angle = start.angle + start.turn * turn;
      racer.roll = advanceRoll(start.roll, 0, this.phaseAge);
    }
  }
}
