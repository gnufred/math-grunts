import type { MathSkill, WeaponRank } from '../shared/model.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export type MathPractice = Partial<Record<MathSkill, number>>;

interface Problem {
  expression: string;
  answer: number;
  hint: string;
  example: string;
  simplified?: string;
}

interface Lesson {
  skill: MathSkill;
  label: string;
  rank: WeaponRank;
  correctToAdvance: number;
  practiceSeconds: number;
  generate: (random: Random, correct: number) => Problem;
}

function twoNumbers(random: Random, correct: number): Problem {
  const limit = correct < 2 ? 10 : 20;
  if (correct % 2 === 0) {
    const a = integer(random, 1, limit - 2);
    const b = integer(random, 2, Math.min(9, limit - a));
    return { expression: `${a} + ${b}`, answer: a + b, hint: 'Add the two numbers.', example: '1 + 1 = 2' };
  }
  const a = integer(random, 3, limit);
  const b = integer(random, 2, Math.min(9, a));
  return { expression: `${a} − ${b}`, answer: a - b, hint: 'Take the second number away.', example: '5 − 1 = 4' };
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
  return {
    expression: `${a} ${first} ${b} ${second} ${c}`,
    simplified: `${subtotal} ${second} ${c}`,
    answer: second === '+' ? subtotal + c : subtotal - c,
    hint: 'Work from left to right. Find the first total, then use the last number.',
    example: `4 ${first} 1 ${second} 2 → ${exampleSubtotal} ${second} 2 = ${exampleAnswer}`,
  };
}

function multiplication(random: Random, correct: number): Problem {
  const a = pick(random, correct < 2 ? [2, 5, 10] : [2, 3, 4, 5, 10]);
  const b = integer(random, 2, correct < 2 ? 5 : 9);
  return {
    expression: `${a} × ${b}`,
    answer: a * b,
    hint: 'Multiply to find the total in equal groups.',
    example: '3 × 6 → 6 + 6 + 6 = 18',
  };
}

function multiplyFirst(random: Random, correct: number): Problem {
  const a = integer(random, 2, 5);
  const b = integer(random, 2, 5);
  const product = a * b;
  const extra = integer(random, 3, 9);
  const add = correct % 2 === 0;
  const base = add ? extra : product + extra;
  const sign = add ? '+' : '−';
  return {
    expression: `${base} ${sign} ${a} × ${b}`,
    simplified: `${base} ${sign} ${product}`,
    answer: add ? base + product : base - product,
    hint: 'Multiply the pair next to × first. Then add or subtract.',
    example: add ? '2 + 3 × 4 → 2 + 12 = 14' : '14 − 3 × 4 → 14 − 12 = 2',
  };
}

function parentheses(random: Random, correct: number): Problem {
  const add = correct % 2 === 0;
  const a = integer(random, 3, 7);
  const b = integer(random, 2, add ? 10 - a : a - 1);
  const c = integer(random, 2, 5);
  const inside = add ? a + b : a - b;
  const group = `(${a} ${add ? '+' : '−'} ${b})`;
  const factorFirst = correct % 4 >= 2;
  return {
    expression: factorFirst ? `${c} × ${group}` : `${group} × ${c}`,
    simplified: factorFirst ? `${c} × ${inside}` : `${inside} × ${c}`,
    answer: inside * c,
    hint: 'Work out what is inside ( ) first. Then multiply.',
    example: add ? '(1 + 3) × 2 → 4 × 2 = 8' : '(5 − 1) × 2 → 4 × 2 = 8',
  };
}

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

export function currentLesson(rank: WeaponRank, practice: MathPractice): { lesson: Lesson; next?: Lesson } {
  const eligible = LESSONS.filter(lesson => lesson.rank <= rank);
  const pending = eligible.findIndex(lesson => (practice[lesson.skill] ?? 0) < lesson.correctToAdvance);
  const index = pending < 0 ? eligible.length - 1 : pending;
  return { lesson: eligible[index], next: eligible[index + 1] };
}

export function reviewProblems(rank: WeaponRank, practice: MathPractice, random: Random): Problem[] {
  // Use the most recently completed skills, with basic arithmetic to fill
  // any spare slots. A bomb pickup should only ask for familiar work.
  const reviewed = LESSONS.filter(lesson => lesson.rank <= rank &&
    (practice[lesson.skill] ?? 0) >= lesson.correctToAdvance).slice(-3);
  return Array.from({ length: 3 }, (_, index) => {
    const lesson = reviewed[index + reviewed.length - 3] ?? LESSONS[0];
    return lesson.generate(random, (practice[lesson.skill] ?? 0) + index);
  });
}
