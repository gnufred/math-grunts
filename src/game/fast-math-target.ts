import type { FastMathTier } from '../shared/fast-math.ts';
import type { NumberTarget } from '../shared/number-target.ts';
import type { GradedAnswer } from './math.ts';
import { explainArithmetic, operation } from './math-solution.ts';
import { integer } from './random.ts';
import type { Random } from './random.ts';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const RULES = {
  basic: { operators: ['+'], count: 4, lowest: 1 },
  standard: { operators: ['×'], count: 4, lowest: 2 },
  expert: { operators: ['×', '+'], count: 5, lowest: 2 },
} as const satisfies Record<FastMathTier, { operators: NumberTarget['operators']; count: number; lowest: number }>;

function drawTiles(pool: readonly number[], count: number, random: Random): number[] {
  const available = [...pool];
  return Array.from({ length: count }, () => available.splice(integer(random, 0, available.length - 1), 1)[0]);
}

function tileExpression(operators: NumberTarget['operators'], [first, second, third]: readonly number[]) {
  const pair = operation(first, operators[0], second);
  return operators[1] ? operation(pair, operators[1], third) : pair;
}

export function drawNumberTarget(tier: FastMathTier, random: Random) {
  const { operators, count, lowest } = RULES[tier];
  const tiles = drawTiles(DIGITS.filter(digit => digit >= lowest), count, random);
  // Build a reachable goal, then shuffle the row so the example does not dictate tile order.
  const example = explainArithmetic(tileExpression(operators, tiles));
  const target: NumberTarget = { goal: example.answer, operators, tiles: drawTiles(tiles, count, random) };
  return { target, example };
}

export function gradeNumberTarget(target: NumberTarget, values: readonly string[]): GradedAnswer | null {
  const choices = values.map(value => Number(value));
  if (choices.length !== target.operators.length + 1 || new Set(choices).size !== choices.length ||
      choices.some((tile, index) => !target.tiles.includes(tile) || String(tile) !== values[index])) return null;
  const total = explainArithmetic(tileExpression(target.operators, choices)).answer;
  return total === target.goal ? { reason: 'correct' } : { reason: 'wrong-answer', submitted: [total] };
}
