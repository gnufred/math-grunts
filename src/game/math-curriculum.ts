import type { MathSkill, WeaponRank, WorkedSolution } from '../shared/model.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import { explainArithmetic, operation } from './math-solution.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export type MathPractice = Partial<Record<MathSkill, number>>;

interface Problem {
  solution: WorkedSolution;
  hint: string;
  example: string;
}

interface Lesson {
  skill: MathSkill;
  label: string;
  rank: WeaponRank;
  correctToAdvance: number;
  practiceSeconds: number;
  generate: (random: Random, correct: number) => Problem;
}

function practiceProblem(expression: ReturnType<typeof operation>, hint: string, example: string): Problem {
  return { solution: explainArithmetic(expression), hint, example };
}

function twoNumbers(random: Random, correct: number): Problem {
  const limit = correct < 2 ? 10 : 20;
  if (correct % 2 === 0) {
    const a = integer(random, 1, limit - 2);
    const b = integer(random, 2, Math.min(9, limit - a));
    return practiceProblem(operation(a, '+', b), 'Add the two numbers.', '1 + 1 = 2');
  }
  const a = integer(random, 3, limit);
  const b = integer(random, 2, Math.min(9, a));
  return practiceProblem(operation(a, '−', b), 'Take the second number away.', '5 − 1 = 4');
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
    'Work from left to right. Find the first total, then use the last number.',
    `4 ${first} 1 ${second} 2 → ${exampleSubtotal} ${second} 2 = ${exampleAnswer}`);
}

function multiplication(random: Random, correct: number): Problem {
  const a = pick(random, correct < 2 ? [2, 5, 10] : [2, 3, 4, 5, 10]);
  const b = integer(random, 2, correct < 2 ? 5 : 9);
  return practiceProblem(operation(a, '×', b),
    'Multiply to find the total in equal groups.', '3 × 6 → 6 + 6 + 6 = 18');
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
    'Multiply the pair next to × first. Then add or subtract.',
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
    'Work out what is inside ( ) first. Then multiply.',
    add ? '(1 + 3) × 2 → 4 × 2 = 8' : '(5 − 1) × 2 → 4 × 2 = 8');
}

function distribute(random: Random, correct: number): Problem {
  const factor = integer(random, 2, 5);
  const left = integer(random, 3, 7);
  const right = integer(random, 2, correct % 2 ? left - 1 : 5);
  const sign = correct % 2 ? '−' : '+';
  return practiceProblem(operation(factor, '×', operation(left, sign, right)),
    'Multiply each number inside the brackets by the number outside, then combine the results.',
    sign === '+' ? '3 × (2 + 4) = 6 + 12 = 18' : '2 × (9 − 3) = 18 − 6 = 12');
}

function differenceOfSquares(random: Random): Problem {
  const a = integer(random, 4, 9);
  const b = integer(random, 2, a - 1);
  return practiceProblem(operation(operation(a, '+', b), '×', operation(a, '−', b)),
    'The sum times the difference equals the difference of the squares. You can also solve both groups first.',
    '(3 + 1) × (3 − 1) = 9 − 1 = 8');
}

const DISTRIBUTION: Lesson = {
  skill: 'distribution', label: 'Distributive property', rank: 3, correctToAdvance: 2, practiceSeconds: 17, generate: distribute,
};
const DIFFERENCE_OF_SQUARES: Lesson = {
  skill: 'difference-of-squares', label: 'Difference of squares', rank: 3, correctToAdvance: 2, practiceSeconds: 19,
  generate: differenceOfSquares,
};

// Each tier keeps the earlier steps available and raises the limit on how far
// a pilot can advance. Two correct shots fit the opening fight. The number
// is a pacing choice for the game, and can be tuned per lesson.
export const LESSONS: readonly [Lesson, ...Lesson[]] = [
  { skill: 'two-numbers', label: 'Add or subtract two numbers', rank: 1, correctToAdvance: 2, practiceSeconds: 12, generate: twoNumbers },
  { skill: 'three-numbers', label: 'Add or subtract three numbers', rank: 2, correctToAdvance: 2, practiceSeconds: 12, generate: threeNumbers },
  { skill: 'multiply', label: 'Multiply two numbers', rank: 2, correctToAdvance: 2, practiceSeconds: 12, generate: multiplication },
  { skill: 'multiply-first', label: 'Multiply first', rank: 3, correctToAdvance: 2, practiceSeconds: 14, generate: multiplyFirst },
  { skill: 'parentheses', label: 'Parentheses first', rank: 3, correctToAdvance: 2, practiceSeconds: 16, generate: parentheses },
];

export function currentLesson(rank: WeaponRank, practice: MathPractice, boss?: MathBossKind): { lesson: Lesson; next?: Lesson } {
  const eligible = LESSONS.filter(lesson => lesson.rank <= rank);
  const pending = eligible.findIndex(lesson => (practice[lesson.skill] ?? 0) < lesson.correctToAdvance);
  const index = pending < 0 ? eligible.length - 1 : pending;
  // Keep the weapon's earlier work in order. The late bosses give a new
  // way to read a grouped expression once the pilot is ready for brackets.
  if (eligible[index].skill === 'parentheses') {
    if (boss === 'compound') return { lesson: DISTRIBUTION };
    if (boss === 'moon' && Math.max(practice.parentheses ?? 0, practice.distribution ?? 0) >= 2) {
      return { lesson: DIFFERENCE_OF_SQUARES };
    }
  }
  return { lesson: eligible[index], next: eligible[index + 1] };
}

export function drawProblem(lesson: Lesson, correct: number, random: Random, previous: readonly string[]): Problem {
  let problem = lesson.generate(random, correct);
  for (let retry = 0; retry < 6 && previous.includes(problem.solution.expression); retry++) {
    problem = lesson.generate(random, correct);
  }
  return problem;
}

export function reviewProblems(rank: WeaponRank, practice: MathPractice, random: Random, previous: readonly string[] = []): Problem[] {
  // Use the most recently completed skills, with basic arithmetic to fill
  // any spare slots. A bomb pickup should only ask for familiar work.
  const reviewed = LESSONS.filter(lesson => lesson.rank <= rank &&
    (practice[lesson.skill] ?? 0) >= lesson.correctToAdvance).slice(-3);
  const seen = [...previous];
  return Array.from({ length: 3 }, (_, index) => {
    const lesson = reviewed[index + reviewed.length - 3] ?? LESSONS[0];
    const problem = drawProblem(lesson, (practice[lesson.skill] ?? 0) + index, random, seen);
    seen.push(problem.solution.expression);
    return problem;
  });
}
