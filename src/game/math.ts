import { clamp } from '../shared/model.ts';
import type { QuestionView, WeaponRank } from '../shared/model.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export const WEAPONS = {
  1: { name: 'Staple Gun', color: '#caeb77', skill: 'Add / subtract', damage: 18, time: 8, recharge: 24 },
  2: { name: 'Overdraft Cannon', color: '#ffac74', skill: 'Multiply / remainder', damage: 33, time: 8, recharge: 24 },
  3: { name: 'Compound Interest', color: '#c8a9ff', skill: 'Two steps / equations', damage: 54, time: 10, recharge: 27 },
} as const;

export const BOMB = { name: 'Math Bomb', color: '#ff7584', time: 11, damage: 70, backblast: 25, recharge: 24 } as const;

interface Problem {
  expression: string;
  answer: number;
  hint: string;
}

export interface Question extends QuestionView {
  answers: number[];
}

type Generator = (random: Random) => Problem;

const sum: Generator = (random) => {
  const a = integer(random, 3, 18);
  const b = integer(random, 2, 12);
  return { expression: `${a} + ${b}`, answer: a + b, hint: 'Add the two numbers.' };
};

const subtract: Generator = (random) => {
  const a = integer(random, 9, 29);
  const b = integer(random, 2, a - 1);
  return { expression: `${a} − ${b}`, answer: a - b, hint: 'Subtract the second number.' };
};

const multiply: Generator = (random) => {
  const a = integer(random, 3, 9);
  const b = integer(random, 2, 9);
  return { expression: `${a} × ${b}`, answer: a * b, hint: 'Multiply the two numbers.' };
};

const remainder: Generator = (random) => {
  const divisor = integer(random, 3, 8);
  const quotient = integer(random, 2, 6);
  const rest = integer(random, 0, divisor - 1);
  return { expression: `${divisor * quotient + rest} mod ${divisor}`, answer: rest, hint: 'Give the remainder after dividing.' };
};

const equation: Generator = (random) => {
  const x = integer(random, 2, 12);
  const a = integer(random, 2, 5);
  const b = integer(random, 2, 9);
  return { expression: `${a}x + ${b} = ${a * x + b}`, answer: x, hint: 'Solve for x.' };
};

const percent: Generator = (random) => {
  const p = pick(random, [10, 20, 25, 50]);
  const n = integer(random, 2, 10) * 20;
  const a = integer(random, 2, 9);
  return { expression: `${p}% of ${n} + ${a}`, answer: p * n / 100 + a, hint: 'Find the percentage first, then add.' };
};

const order: Generator = (random) => {
  const a = integer(random, 3, 9);
  const b = integer(random, 2, 7);
  const c = integer(random, 2, 6);
  return { expression: `(${a} + ${b}) × ${c}`, answer: (a + b) * c, hint: 'Do the parentheses before multiplying.' };
};

const moonCycles: Generator = (random) => {
  const [a, b, answer] = pick(random, [[2, 3, 6], [3, 4, 12], [4, 6, 12], [3, 5, 15], [4, 5, 20]]);
  return { expression: `LCM(${a}, ${b})`, answer, hint: 'First beat where both shields open. Use the smallest common multiple.' };
};

function chooseProblem(random: Random, weapon: WeaponRank, linked: boolean): Problem {
  if (linked && weapon >= 2 && random() < 0.6) return moonCycles(random);
  if (weapon === 1) return pick(random, [sum, subtract])(random);
  if (weapon === 2) return pick(random, [multiply, remainder])(random);
  return pick(random, [equation, percent, order])(random);
}

// Independent weapon ranks carry their own deadlines. World time governs both
// enemy fire and these deadlines, so opening the HUD never buys extra flight time.
export function makeQuestion(id: number, targetId: number, rank: WeaponRank | 'bomb', time: number, random: Random, linked = false): Question {
  const info = rank === 'bomb' ? BOMB : WEAPONS[rank];
  const problems = rank === 'bomb'
    ? [chooseProblem(random, 1, false), chooseProblem(random, 2, false), chooseProblem(random, 3, linked)]
    : [chooseProblem(random, rank, linked)];
  return {
    id, targetId, weapon: rank, openedAt: time, deadline: time + info.time,
    expressions: problems.map(problem => problem.expression),
    answers: problems.map(problem => problem.answer),
    hint: rank === 'bomb' ? `Get all three right in time. A miss or timeout costs up to ${BOMB.backblast} shield per active pilot.` : problems[0].hint,
  };
}

export function publicQuestion(question: Question | null): QuestionView | null {
  if (!question) return null;
  const { answers: _answers, ...view } = question;
  return view;
}

export function correctAnswer(question: Question, values: string[]): boolean {
  return values.length === question.answers.length && values.every((value, index) => {
    const trimmed = value.trim();
    return /^[+-]?\d{1,9}$/.test(trimmed) && Number(trimmed) === question.answers[index];
  });
}

export function shieldReward(question: Question, time: number): number {
  const max = question.weapon === 'bomb' ? BOMB.recharge : WEAPONS[question.weapon].recharge;
  return Math.round(max * clamp((question.deadline - time) / (question.deadline - question.openedAt), 0, 1));
}
