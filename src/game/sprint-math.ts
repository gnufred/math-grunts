import type { SprintMathGate } from '../shared/sprint-math.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export interface SprintMathPlan {
  readonly gate: SprintMathGate;
  readonly expression: string;
  readonly answer: number;
}

// The first row follows magnetic lock and precedes the first plate. The second
// leaves room after the roll gate and before the next plate on every layout.
const ROWS = [
  { previewFrom: 4, previewUntil: 37, distance: 76, lanes: [-0.27, 0.25, 0.77] },
  { previewFrom: 156, previewUntil: 216, distance: 266, lanes: [-0.83, -0.31, 0.57] },
] as const;

// Include decoys on the same side so the median number can't give away the answer.
const NEIGHBORS = [[-2, -1], [-2, 1], [-1, 2], [1, 2]] as const;

export function planSprintMath(random: Random): SprintMathPlan[] {
  const startWithAddition = random() < 0.5;
  return ROWS.map(({ lanes, ...row }, index) => {
    const addition = index === 0 ? startWithAddition : !startWithAddition;
    const left = addition ? integer(random, 2, 7) : integer(random, 4, 9);
    const right = integer(random, 1, addition ? 5 : left - 2);
    const answer = addition ? left + right : left - right;
    const decoys = pick(random, NEIGHBORS);
    const values = decoys.map(offset => answer + offset);
    values.splice(integer(random, 0, values.length), 0, answer);
    if (random() < 0.5) values.reverse();
    return {
      gate: { ...row, lanes: lanes.map((angle, lane) => ({ angle, value: values[lane] })) },
      expression: `${left} ${addition ? '+' : '−'} ${right}`,
      answer,
    };
  });
}
