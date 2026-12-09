import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { galleryMathStation, GALLERY_MATH_DRIFT_SHARE, GALLERY_MATH_REACH } from '../shared/gallery-math.ts';
import type { GalleryEquation, GalleryMathRow } from '../shared/gallery-math.ts';
import { clamp } from '../shared/model.ts';
import type { DebrisPlacement } from '../shared/model.ts';
import { SIDE_LEAD_LIMITS } from '../shared/side-shooter.ts';
import { closestContact } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import { drawProblem, LESSONS } from './math-curriculum.ts';
import { operation, explainArithmetic } from './math-solution.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export interface GalleryMathPlan {
  readonly row: GalleryMathRow;
  readonly correct: GalleryEquation;
}

// Clear strips ahead of the scrap and canister leave time to use the power
// against the tug. Both rows leave the center open for a flyby.
const ROW_TIMES = [4.35, 7.15];
const HEIGHTS = [2.28, -1.64] as const;
const ROW_CLEARANCE = 3.8;

function rowPassAge(age: number, debris: readonly DebrisPlacement[]): number {
  const relativeSpeed = FORWARD_SPEED * (1 - GALLERY_MATH_DRIFT_SHARE);
  const previous = debris.findLast(obstacle => obstacle.at < age)?.at ?? -Infinity;
  const next = debris.find(obstacle => obstacle.at >= age)?.at ?? Infinity;
  // A row's clearance is smallest when an early pilot meets the previous obstacle
  // or a trailing pilot meets the next one.
  const earliest = previous + (ROW_CLEARANCE + SIDE_LEAD_LIMITS.max * GALLERY_MATH_DRIFT_SHARE) / relativeSpeed;
  const latest = next - (ROW_CLEARANCE - SIDE_LEAD_LIMITS.min * GALLERY_MATH_DRIFT_SHARE) / relativeSpeed;
  return clamp(age, earliest, latest);
}

function orbitGalleryProblem(index: number, random: Random) {
  const factor = integer(random, 3, 8);
  const quotient = integer(random, 2, 7);
  const expression = index === 0 ? operation(factor, '×', quotient) : operation(factor * quotient, '÷', factor);
  return explainArithmetic(expression);
}

export function planGalleryMath(station: number, debris: readonly DebrisPlacement[], random: Random, nextId: () => number, orbit = false): GalleryMathPlan[] {
  return ROW_TIMES.map((age, index) => {
    const solution = orbit ? orbitGalleryProblem(index, random) : drawProblem(LESSONS[0], index, random, []).solution;
    const { expression, answer } = solution;
    const wrong = answer + pick(random, answer >= 2 ? [-2, -1, 1, 2] : [1, 2]);
    const trueLane = random() < 0.5 ? 0 : 1;
    const correct = { id: nextId(), y: HEIGHTS[trueLane], text: `${expression} = ${answer}` };
    const decoy = { id: nextId(), y: HEIGHTS[1 - trueLane], text: `${expression} = ${wrong}` };
    return { row: { station: station + rowPassAge(age, debris) * FORWARD_SPEED, cells: trueLane === 0 ? [correct, decoy] : [decoy, correct] }, correct };
  });
}

export function sweepGalleryMath(row: GalleryMathRow, from: FlightPoint, to: FlightPoint, previousRail: number, rail: number) {
  const previousStation = galleryMathStation(row.station, previousRail);
  const station = galleryMathStation(row.station, rail);
  let choice: { cell: GalleryEquation; station: number } | undefined;
  let earliest = Infinity;
  for (const cell of row.cells) {
    const before = { x: 0, y: cell.y, distance: previousStation };
    const after = { ...before, distance: station };
    const contact = closestContact(from, to, before, after, GALLERY_MATH_REACH);
    if (contact !== null && contact < earliest) {
      choice = { cell, station: previousStation + (station - previousStation) * contact };
      earliest = contact;
    }
  }
  return choice;
}
