import { sprintBossCellDistance } from '../shared/sprint-boss.ts';
import type { SprintBoss } from '../shared/sprint-boss.ts';
import type { SprintMathGate } from '../shared/sprint-math.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export interface SprintMathPlan {
  readonly gate: SprintMathGate;
  readonly expression: string;
  readonly answer: number;
}

// Every answer row has its own strip of track between the authored hazards.
const ROWS = [
  { previewFrom: 4, previewUntil: 37, distance: 76, lanes: [-0.27, 0.25, 0.77] },
  { previewFrom: 156, previewUntil: 216, distance: 266, lanes: [-0.83, -0.31, 0.57] },
  { previewFrom: 334, previewUntil: 367, distance: 404, lanes: [-0.89, -0.33, 0.48] },
] as const;

// Include decoys on the same side so the median number can't give away the answer.
const NEIGHBORS = [[-2, -1], [-2, 1], [-1, 2], [1, 2]] as const;

export function planSprintMath(random: Random, orbit = false, boss?: SprintBoss): SprintMathPlan[] {
  const startWithAddition = random() < 0.5;
  return ROWS.map(({ lanes, ...row }, index) => {
    const addition = index % 2 === 0 ? startWithAddition : !startWithAddition;
    const left = orbit ? integer(random, 9, 18) : addition ? integer(random, 2, 7) : integer(random, 4, 9);
    const right = integer(random, 1, addition ? (orbit ? 8 : 5) : left - 2);
    const answer = addition ? left + right : left - right;
    const decoys = pick(random, NEIGHBORS);
    const values = decoys.map(offset => answer + offset);
    values.splice(integer(random, 0, values.length), 0, answer);
    if (random() < 0.5) values.reverse();
    const previewFrom = index === 1 && boss?.kind === 'gate-snake' ?
      Math.max(row.previewFrom, sprintBossCellDistance(boss) + 5) : row.previewFrom;
    return {
      gate: { ...row, previewFrom, lanes: lanes.map((angle, lane) => ({ angle, value: values[lane] })) },
      expression: `${left} ${addition ? '+' : '−'} ${right}`,
      answer,
    };
  });
}
