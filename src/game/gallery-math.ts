import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { GALLERY_MATH_REACH } from '../shared/gallery-math.ts';
import type { GalleryEquation, GalleryMathRow } from '../shared/gallery-math.ts';
import { closestContact } from './collision.ts';
import type { FlightPoint } from './collision.ts';
import { drawProblem, LESSONS } from './math-curriculum.ts';
import { pick } from './random.ts';
import type { Random } from './random.ts';

export interface GalleryMathPlan {
  readonly row: GalleryMathRow;
  readonly correct: GalleryEquation;
}

// Clear strips ahead of the scrap and canister leave time to use the power
// against the tug. Both rows leave the center open for a flyby.
const ROW_TIMES = [4.35, 7.15];
const HEIGHTS = [2.28, -1.64] as const;

export function planGalleryMath(station: number, random: Random, nextId: () => number): GalleryMathPlan[] {
  return ROW_TIMES.map((age, index) => {
    const { solution } = drawProblem(LESSONS[0], index, random, []);
    const { expression, answer } = solution;
    const wrong = answer + pick(random, answer >= 2 ? [-2, -1, 1, 2] : [1, 2]);
    const trueLane = random() < 0.5 ? 0 : 1;
    const correct = { id: nextId(), y: HEIGHTS[trueLane], text: `${expression} = ${answer}` };
    const decoy = { id: nextId(), y: HEIGHTS[1 - trueLane], text: `${expression} = ${wrong}` };
    return { row: { station: station + age * FORWARD_SPEED, cells: trueLane === 0 ? [correct, decoy] : [decoy, correct] }, correct };
  });
}

export function sweepGalleryMath(row: GalleryMathRow, from: FlightPoint, to: FlightPoint): GalleryEquation | undefined {
  let choice: GalleryEquation | undefined;
  let earliest = Infinity;
  for (const cell of row.cells) {
    const center = { x: 0, y: cell.y, distance: row.station };
    const contact = closestContact(from, to, center, center, GALLERY_MATH_REACH);
    if (contact !== null && contact < earliest) {
      choice = cell;
      earliest = contact;
    }
  }
  return choice;
}
