import { wireText } from '../shared/i18n/wire-text.ts';
import type { WireTextKey } from '../shared/i18n/wire-text.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import type { MathSkill } from '../shared/model.ts';
import { equippedWeapons, STARTING_WEAPON, WEAPON_LEVELS } from '../shared/weapons.ts';
import type { ByWeaponLevel, EquippedWeapon, WeaponKind, WeaponLevel, WeaponLoadout } from '../shared/weapons.ts';
import { drawProblem, practiceProblem } from './math-curriculum.ts';
import type { Lesson, Problem } from './math-curriculum.ts';
import { operation } from './math-solution.ts';
import { integer } from './random.ts';
import type { Random } from './random.ts';

export const INTRO_SHOTS = 2;
export type WeaponPractice = Partial<Record<WeaponKind, Partial<Record<WeaponLevel, number>>>>;

type Expression = ReturnType<typeof operation>;
type Range = readonly [min: number, max: number];
type Operands = readonly [Range, Range];

interface WeaponLesson extends Lesson {
  practiceSeconds: number;
}

interface WeaponFamily {
  skill: MathSkill;
  label: WireTextKey;
  hint: WireTextKey;
  seconds: ByWeaponLevel<number>;
  examples: ByWeaponLevel<string>;
  expression: (random: Random, level: WeaponLevel, correct: number) => Expression;
}

const ADDENDS: ByWeaponLevel<Operands> = {
  1: [[1, 9], [1, 9]], 2: [[12, 89], [10, 79]], 3: [[102, 649], [104, 549]],
};
const DIFFERENCES: ByWeaponLevel<Operands> = {
  1: [[4, 20], [1, 9]], 2: [[24, 92], [10, 82]], 3: [[145, 910], [108, 885]],
};
const FACTORS: ByWeaponLevel<Operands> = {
  1: [[2, 5], [2, 9]], 2: [[11, 25], [2, 9]], 3: [[12, 29], [11, 19]],
};
const COMPOUND_TERMS: ByWeaponLevel<Range> = { 1: [1, 8], 2: [5, 28], 3: [10, 75] };
const PRIORITY_GROUP: ByWeaponLevel<Operands> = {
  1: [[3, 7], [1, 3]], 2: [[6, 14], [4, 9]], 3: [[12, 29], [10, 24]],
};
const PRIORITY_FACTOR: ByWeaponLevel<Range> = { 1: [2, 5], 2: [3, 9], 3: [5, 12] };

function pair(random: Random, [first, second]: Operands): [number, number] {
  return [integer(random, ...first), integer(random, ...second)];
}

function compoundExpression(random: Random, level: WeaponLevel, correct: number): Expression {
  const [min, max] = COMPOUND_TERMS[level];
  const initial = integer(random, max, max * 2);
  const firstTerm = integer(random, min, max);
  let total = initial + firstTerm;
  let expression = operation(initial, '+', firstTerm);
  for (let index = 1; index <= level; index++) {
    const subtract = (index + correct) % 2 === 1 && total >= min;
    const term = integer(random, min, subtract ? Math.min(total, max) : max);
    expression = operation(expression, subtract ? '−' : '+', term);
    total += subtract ? -term : term;
  }
  return expression;
}

function priorityExpression(random: Random, level: WeaponLevel, correct: number): Expression {
  const [a, b] = pair(random, PRIORITY_GROUP[level]);
  const factor = integer(random, ...PRIORITY_FACTOR[level]);
  const group = correct % 2 === 0 ? operation(a, '+', b) : operation(Math.max(a, b), '−', Math.min(a, b));
  return correct % 4 < 2 ? operation(group, '×', factor) : operation(factor, '×', group);
}

const FAMILIES: Readonly<Record<WeaponKind, WeaponFamily>> = {
  addition: {
    skill: 'addition', label: 'lesson.title.addition', hint: 'lesson.hint.add', seconds: { 1: 12, 2: 14, 3: 16 },
    examples: { 1: '3 + 4 = 7', 2: '45 + 23 → 45 + 20 + 3 = 68', 3: '145 + 236 → 345 + 36 = 381' },
    expression(random, level) {
      const [a, b] = pair(random, ADDENDS[level]);
      return operation(a, '+', b);
    },
  },
  subtraction: {
    skill: 'subtraction', label: 'lesson.title.subtraction', hint: 'lesson.hint.subtract', seconds: { 1: 12, 2: 15, 3: 17 },
    examples: { 1: '9 − 3 = 6', 2: '52 − 18 → 42 − 8 = 34', 3: '431 − 168 → 331 − 68 = 263' },
    expression(random, level) {
      const [a, b] = pair(random, DIFFERENCES[level]);
      return operation(Math.max(a, b), '−', Math.min(a, b));
    },
  },
  multiplication: {
    skill: 'multiply', label: 'lesson.title.multiply', hint: 'lesson.hint.multiply', seconds: { 1: 12, 2: 16, 3: 20 },
    examples: { 1: '3 × 6 → 6 + 6 + 6 = 18', 2: '14 × 3 → 30 + 12 = 42', 3: '23 × 14 → 280 + 42 = 322' },
    expression(random, level) {
      const [a, b] = pair(random, FACTORS[level]);
      return operation(a, '×', b);
    },
  },
  division: {
    skill: 'division', label: 'lesson.title.division', hint: 'lesson.hint.divide', seconds: { 1: 13, 2: 17, 3: 21 },
    examples: { 1: '18 ÷ 3 = 6', 2: '84 ÷ 4 → 80 ÷ 4 + 4 ÷ 4 = 21', 3: '252 ÷ 12 → 240 ÷ 12 + 12 ÷ 12 = 21' },
    expression(random, level) {
      const [quotient, divisor] = pair(random, FACTORS[level]);
      return operation(quotient * divisor, '÷', divisor);
    },
  },
  compound: {
    skill: 'compound', label: 'lesson.title.compound', hint: 'lesson.hint.compound', seconds: { 1: 13, 2: 17, 3: 21 },
    examples: { 1: '8 + 4 − 2 → 12 − 2 = 10', 2: '15 + 8 − 4 + 12 → 23 − 4 + 12 = 31',
      3: '70 + 25 − 12 + 30 − 6 → 95 − 12 + 30 − 6 = 107' },
    expression: compoundExpression,
  },
  priority: {
    skill: 'parentheses', label: 'lesson.title.parentheses', hint: 'lesson.hint.parentheses', seconds: { 1: 14, 2: 17, 3: 21 },
    examples: { 1: '(2 + 3) × 4 → 5 × 4 = 20', 2: '5 × (11 − 4) → 5 × 7 = 35', 3: '(23 + 16) × 8 → 39 × 8 = 312' },
    expression: priorityExpression,
  },
};

function bossPriorityLesson(level: WeaponLevel, practiceSeconds: number, boss?: MathBossKind): WeaponLesson | undefined {
  if (level < 2) return;
  // Both boss variants keep the Priority weapon's number ranges and timer.
  if (boss === 'compound') return {
    skill: 'distribution', label: wireText('lesson.title.distribution'), practiceSeconds,
    generate: (random, correct) => practiceProblem(priorityExpression(random, level, correct),
      wireText('lesson.hint.distribution'),
      level === 2 ? '6 × (10 + 4) = 60 + 24 = 84' : '7 × (22 + 15) = 154 + 105 = 259'),
  };
  if (boss === 'moon') return {
    skill: 'difference-of-squares', label: wireText('lesson.title.differenceOfSquares'), practiceSeconds,
    generate: random => {
      const [a, b] = pair(random, PRIORITY_GROUP[level]);
      const larger = Math.max(a, b);
      const smaller = Math.min(a, b);
      return practiceProblem(operation(operation(larger, '+', smaller), '×', operation(larger, '−', smaller)),
        wireText('lesson.hint.differenceOfSquares'),
        level === 2 ? '(9 + 4) × (9 − 4) = 81 − 16 = 65' : '(16 + 12) × (16 − 12) = 256 − 144 = 112');
    },
  };
}

export function weaponLesson({ kind, level }: EquippedWeapon, boss?: MathBossKind): WeaponLesson {
  const family = FAMILIES[kind];
  const practiceSeconds = family.seconds[level];
  const bossLesson = kind === 'priority' ? bossPriorityLesson(level, practiceSeconds, boss) : undefined;
  if (bossLesson) return bossLesson;
  return {
    skill: family.skill, label: wireText(family.label), practiceSeconds,
    generate: (random, correct) => practiceProblem(family.expression(random, level, correct),
      wireText(family.hint), family.examples[level]),
  };
}

export function practicedShots(practice: WeaponPractice, { kind, level }: EquippedWeapon): number {
  return practice[kind]?.[level] ?? 0;
}

export function bombProblems(loadout: WeaponLoadout, practice: WeaponPractice, random: Random,
  previous: readonly string[]): Problem[] {
  const familiar = equippedWeapons(loadout).flatMap(({ kind, level }) => {
    const practiced = WEAPON_LEVELS.findLast(rank => rank <= level && practicedShots(practice, { kind, level: rank }) >= INTRO_SHOTS);
    return practiced === undefined ? [] : [{ kind, level: practiced }];
  }).slice(-3);
  const seen = [...previous];
  return Array.from({ length: 3 }, (_, index) => {
    const weapon = familiar[index + familiar.length - 3] ?? STARTING_WEAPON;
    const problem = drawProblem(weaponLesson(weapon), practicedShots(practice, weapon) + index, random, seen);
    seen.push(problem.solution.expression);
    return problem;
  });
}
