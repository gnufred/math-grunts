import { wireText } from '../shared/i18n/wire-text.ts';
import type { MathSkill, WorkedSolution } from '../shared/model.ts';
import { explainArithmetic, operation } from './math-solution.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export interface Problem {
  solution: WorkedSolution;
  hint: string;
  example: string;
}

export interface Lesson {
  skill: MathSkill;
  label: string;
  generate: (random: Random, correct: number) => Problem;
}

export function practiceProblem(expression: ReturnType<typeof operation>, hint: string, example: string): Problem {
  return { solution: explainArithmetic(expression), hint, example };
}

function twoNumbers(random: Random, correct: number): Problem {
  const limit = correct < 2 ? 10 : 20;
  if (correct % 2 === 0) {
    const a = integer(random, 1, limit - 2);
    const b = integer(random, 2, Math.min(9, limit - a));
    return practiceProblem(operation(a, '+', b), wireText('lesson.hint.add'), '1 + 1 = 2');
  }
  const a = integer(random, 3, limit);
  const b = integer(random, 2, Math.min(9, a));
  return practiceProblem(operation(a, '−', b), wireText('lesson.hint.subtract'), '5 − 1 = 4');
}

function threeNumbers(random: Random, correct: number): Problem {
  // Teach a second addition before mixing signs. A subtraction always
  // fits the running total, so the first encounter with two steps stays easy.
  const first = correct % 4 < 2 ? '+' : '−';
  const second = correct % 2 === 0 ? '+' : '−';
  const a = integer(random, 4, 8);
  const b = integer(random, 2, first === '+' ? 6 : a - 1);
  const subtotal = first === '+' ? a + b : a - b;
  const c = integer(random, 1, second === '+' ? 6 : Math.min(subtotal, 6));
  const exampleSubtotal = first === '+' ? 5 : 3;
  const exampleAnswer = second === '+' ? exampleSubtotal + 2 : exampleSubtotal - 2;
  return practiceProblem(operation(operation(a, first, b), second, c),
    wireText('lesson.hint.threeNumbers'),
    `4 ${first} 1 ${second} 2 → ${exampleSubtotal} ${second} 2 = ${exampleAnswer}`);
}

function multiplication(random: Random, correct: number): Problem {
  const a = pick(random, correct < 2 ? [2, 5, 10] : [2, 3, 4, 5, 10]);
  const b = integer(random, 2, correct < 2 ? 5 : 9);
  return practiceProblem(operation(a, '×', b),
    wireText('lesson.hint.multiply'), '3 × 6 → 6 + 6 + 6 = 18');
}

function multiplyFirst(random: Random, correct: number): Problem {
  const a = integer(random, 2, 5);
  const b = integer(random, 2, 5);
  const product = a * b;
  const extra = integer(random, 3, 9);
  const add = correct % 2 === 0;
  const base = add ? extra : product + extra;
  const sign = add ? '+' : '−';
  return practiceProblem(operation(base, sign, operation(a, '×', b)),
    wireText('lesson.hint.multiplyFirst'),
    add ? '2 + 3 × 4 → 2 + 12 = 14' : '14 − 3 × 4 → 14 − 12 = 2');
}

function parentheses(random: Random, correct: number): Problem {
  const add = correct % 2 === 0;
  const a = integer(random, 3, 7);
  const b = integer(random, 2, add ? 10 - a : a - 1);
  const c = integer(random, 2, 5);
  const group = operation(a, add ? '+' : '−', b);
  const factorFirst = correct % 4 >= 2;
  return practiceProblem(factorFirst ? operation(c, '×', group) : operation(group, '×', c),
    wireText('lesson.hint.parentheses'),
    add ? '(1 + 3) × 2 → 4 × 2 = 8' : '(5 − 1) × 2 → 4 × 2 = 8');
}

function distribute(random: Random, correct: number): Problem {
  const factor = integer(random, 2, 5);
  const left = integer(random, 3, 7);
  const right = integer(random, 2, correct % 2 ? left - 1 : 5);
  const sign = correct % 2 ? '−' : '+';
  return practiceProblem(operation(factor, '×', operation(left, sign, right)),
    wireText('lesson.hint.distribution'),
    sign === '+' ? '3 × (2 + 4) = 6 + 12 = 18' : '2 × (9 − 3) = 18 − 6 = 12');
}

function differenceOfSquares(random: Random): Problem {
  const a = integer(random, 4, 9);
  const b = integer(random, 2, a - 1);
  return practiceProblem(operation(operation(a, '+', b), '×', operation(a, '−', b)),
    wireText('lesson.hint.differenceOfSquares'),
    '(3 + 1) × (3 − 1) = 9 − 1 = 8');
}

export const DISTRIBUTION: Lesson = {
  skill: 'distribution', label: wireText('lesson.title.distribution'), generate: distribute,
};
export const DIFFERENCE_OF_SQUARES: Lesson = {
  skill: 'difference-of-squares', label: wireText('lesson.title.differenceOfSquares'),
  generate: differenceOfSquares,
};

// This curriculum is used by the independent Fast Math boards.
export const LESSONS: readonly [Lesson, ...Lesson[]] = [
  { skill: 'two-numbers', label: wireText('lesson.title.twoNumbers'), generate: twoNumbers },
  { skill: 'three-numbers', label: wireText('lesson.title.threeNumbers'), generate: threeNumbers },
  { skill: 'multiply', label: wireText('lesson.title.multiply'), generate: multiplication },
  { skill: 'multiply-first', label: wireText('lesson.title.multiplyFirst'), generate: multiplyFirst },
  { skill: 'parentheses', label: wireText('lesson.title.parentheses'), generate: parentheses },
];

export function drawProblem(lesson: Pick<Lesson, 'generate'>, correct: number, random: Random, previous: readonly string[]): Problem {
  let problem = lesson.generate(random, correct);
  for (let retry = 0; retry < 6 && previous.includes(problem.solution.expression); retry++) {
    problem = lesson.generate(random, correct);
  }
  return problem;
}
