import { wireText } from '../shared/i18n/wire-text.ts';
import type { WireTextKey } from '../shared/i18n/wire-text.ts';
import type { MathBossKind } from '../shared/boss-encounters.ts';
import type { MathSkill } from '../shared/model.ts';
import { WEAPON_DETAILS } from '../shared/weapons.ts';
import { BOMB } from '../shared/math-bomb.ts';
import type { ByWeaponLevel, EquippedWeapon, WeaponKind, WeaponLevel, WeaponLoadout } from '../shared/weapons.ts';
import { drawProblem, practiceProblem } from './math-curriculum.ts';
import type { Lesson, Problem } from './math-curriculum.ts';
import { operation } from './math-solution.ts';
import { integer, pick } from './random.ts';
import type { Random } from './random.ts';

export const INTRO_SHOTS = 2;
export const PRACTICED_SHOTS = 3;

interface PracticeProgress { readonly offered: number; readonly correct: number }
export type WeaponPractice = Partial<Record<WeaponKind, Partial<Record<WeaponLevel, PracticeProgress>>>>;

export function weaponProgress(practice: WeaponPractice, { kind, level }: EquippedWeapon): PracticeProgress {
  return practice[kind]?.[level] ?? { offered: 0, correct: 0 };
}

export function recordPractice(practice: WeaponPractice, { kind, level }: EquippedWeapon, step: keyof PracticeProgress): void {
  const progress = weaponProgress(practice, { kind, level });
  practice[kind] = { ...practice[kind], [level]: { ...progress, [step]: progress[step] + 1 } };
}

type Expression = ReturnType<typeof operation>;
type Pair = readonly [number, number];
type Generate = (random: Random, level: WeaponLevel, introduction: boolean) => Expression;

interface WeaponLesson extends Lesson {
  practiceSeconds: number;
}

const QUICK: ByWeaponLevel<number> = { 1: 18, 2: 20, 3: 24, 4: 28, 5: 34 };
const TABLES: ByWeaponLevel<number> = { 1: 20, 2: 22, 3: 24, 4: 28, 5: 34 };
const MULTISTEP: ByWeaponLevel<number> = { 1: 22, 2: 24, 3: 26, 4: 30, 5: 34 };

function within(random: Random, low: number, high: number, fits: (n: number) => boolean): number {
  const choices = Array.from({ length: high - low + 1 }, (_, index) => low + index).filter(fits);
  if (!choices.length) throw new Error('Empty operand range in the weapon curriculum.');
  return pick(random, choices);
}

const ones = (n: number): number => n % 10;
const tens = (n: number): number => Math.floor(n / 10) % 10;

function addition(random: Random, level: WeaponLevel, intro: boolean): Expression {
  if (level === 1) return operation(integer(random, 1, intro ? 5 : 9), '+', integer(random, 1, intro ? 5 : 9));
  if (level === 2) {
    const a = within(random, intro ? 11 : 10, intro ? 15 : 29, n => ones(n) < 9);
    return operation(a, '+', integer(random, 1, Math.min(9 - ones(a), intro ? 5 : 9)));
  }
  if (level === 3) {
    const a = within(random, intro ? 15 : 10, intro ? 19 : 29, n => ones(n) > 0);
    return operation(a, '+', integer(random, 10 - ones(a), intro ? 5 : 9));
  }
  if (level === 4) {
    const a = within(random, 12, intro ? 29 : 59, n => ones(n) > 0);
    const b = within(random, 12, Math.min(intro ? 29 : 59, 99 - a), n => ones(a) + ones(n) >= 10);
    return operation(a, '+', b);
  }
  const a = within(random, 100, intro ? 199 : 499, n => ones(n) > 0);
  const b = within(random, 100, intro ? 199 : 499, n => ones(a) + ones(n) >= 10 && tens(a) + tens(n) + 1 >= 10);
  return operation(a, '+', b);
}

function subtraction(random: Random, level: WeaponLevel, intro: boolean): Expression {
  if (level === 1) {
    const a = integer(random, 2, intro ? 7 : 10);
    return operation(a, '−', integer(random, 1, Math.min(9, a)));
  }
  if (level === 2) {
    const a = within(random, 10, intro ? 19 : 29, n => ones(n) > 0);
    return operation(a, '−', integer(random, 1, ones(a)));
  }
  if (level === 3) {
    const a = within(random, 10, intro ? 19 : 49, n => ones(n) < (intro ? 5 : 9));
    return operation(a, '−', integer(random, ones(a) + 1, intro ? 5 : 9));
  }
  if (level === 4) {
    const a = within(random, 20, intro ? 39 : 99, n => ones(n) < 9);
    const b = within(random, 11, Math.min(a, intro ? 29 : 59), n => ones(a) < ones(n));
    return operation(a, '−', b);
  }
  const a = within(random, 200, intro ? 399 : 799, n => ones(n) < 9);
  const b = within(random, 110, Math.min(a, intro ? 299 : 499), n => ones(a) < ones(n) && tens(a) - 1 < tens(n));
  return operation(a, '−', b);
}

function tableFacts(tables: readonly number[], to: number, prior: readonly Pair[] = []): Pair[] {
  return tables.flatMap(a => Array.from({ length: to - 1 }, (_, index): Pair => [a, index + 2]))
    .filter(([a, b]) => !prior.some(([c, d]) => (a === c && b === d) || (a === d && b === c)))
    .sort(([a, b], [c, d]) => a * b - c * d);
}

const FIRST_FACTS = tableFacts([2, 5, 10], 9);
const NEXT_FACTS = tableFacts([3, 4], 6, FIRST_FACTS);
const EXTENDED_FACTS = tableFacts([6, 7, 8, 9], 9, [...FIRST_FACTS, ...NEXT_FACTS]);
const FACTS = { 1: FIRST_FACTS, 2: NEXT_FACTS, 3: EXTENDED_FACTS };

function factors(random: Random, level: WeaponLevel, intro: boolean): Pair {
  if (level === 1 || level === 2 || level === 3) {
    const facts = FACTS[level];
    return pick(random, intro ? facts.slice(0, Math.ceil(facts.length / 2)) : facts);
  }
  if (level === 4) return [integer(random, 11, intro ? 14 : 24), integer(random, 2, intro ? 3 : 6)];
  return [integer(random, 11, intro ? 15 : 25), integer(random, 11, intro ? 12 : 15)];
}

function multiplication(random: Random, level: WeaponLevel, intro: boolean): Expression {
  const [a, b] = factors(random, level, intro);
  return operation(a, '×', b);
}

function division(random: Random, level: WeaponLevel, intro: boolean): Expression {
  const [quotient, table] = factors(random, level, intro);
  // Reverse the learned facts, which use the table number on the left.
  return level <= 3 ? operation(quotient * table, '÷', quotient) : operation(quotient * table, '÷', table);
}

function compound(random: Random, level: WeaponLevel, intro: boolean): Expression {
  const limit = level === 1 ? 15 : level <= 3 ? 20 : 35;
  const digit = intro ? 4 : 9;
  const initial = level <= 3 ? integer(random, 1, digit) : integer(random, 10, intro ? 15 : 29);
  const second = integer(random, 1, Math.min(digit, limit - initial - Number(level === 1)));
  const sum = initial + second;
  const expression = operation(initial, '+', second);
  if (level === 1) return operation(expression, '+', integer(random, 1, Math.min(digit, limit - sum)));
  const third = integer(random, 1, Math.min(digit, sum));
  const difference = operation(expression, '−', third);
  if (level === 2) return difference;
  const fourth = integer(random, 1, Math.min(digit, limit - sum + third));
  const extended = operation(difference, '+', fourth);
  if (level < 5) return extended;
  return operation(extended, '−', integer(random, 1, Math.min(digit, sum - third + fourth)));
}

function priority(random: Random, level: WeaponLevel, intro: boolean): Expression {
  if (level === 1) {
    const a = integer(random, 1, intro ? 4 : 9);
    return operation(operation(a, '+', integer(random, 1, Math.min(10 - a, intro ? 4 : 9))), '×', 2);
  }
  if (level === 2) {
    const a = integer(random, 1, intro ? 5 : 9);
    return operation(operation(a, '−', integer(random, 1, a)), '×', 2);
  }
  if (level === 3) {
    const maximum = intro ? 3 : 5;
    return operation(integer(random, 1, intro ? 4 : 9), '+',
      operation(integer(random, 2, maximum), '×', integer(random, 2, maximum)));
  }
  if (level === 4) {
    const sum = integer(random, 2, intro ? 5 : 8);
    const first = integer(random, 1, sum - 1);
    const difference = integer(random, 2, intro ? 4 : 8);
    const last = integer(random, 1, 9 - difference);
    return operation(operation(first, '+', sum - first), '×', operation(last + difference, '−', last));
  }
  const difference = integer(random, 0, intro ? 3 : 8);
  const last = integer(random, 1, 9 - difference);
  const inside = operation(last + difference, '−', last);
  return operation(integer(random, 2, intro ? 3 : 5), '×',
    operation(integer(random, 1, Math.min(10 - difference, intro ? 4 : 9)), '+', inside));
}

interface Family {
  readonly skill: MathSkill;
  readonly label: WireTextKey;
  readonly hint: WireTextKey;
  readonly seconds: ByWeaponLevel<number>;
  readonly expression: Generate;
}

const FAMILIES: Readonly<Record<WeaponKind, Family>> = {
  addition: { skill: 'addition', label: 'lesson.title.addition', hint: 'lesson.hint.add', seconds: QUICK, expression: addition },
  subtraction: { skill: 'subtraction', label: 'lesson.title.subtraction', hint: 'lesson.hint.subtract', seconds: QUICK, expression: subtraction },
  multiplication: { skill: 'multiply', label: 'lesson.title.multiply', hint: 'lesson.hint.multiply', seconds: TABLES, expression: multiplication },
  division: { skill: 'division', label: 'lesson.title.division', hint: 'lesson.hint.divide', seconds: TABLES, expression: division },
  compound: { skill: 'compound', label: 'lesson.title.compound', hint: 'lesson.hint.compound', seconds: MULTISTEP, expression: compound },
  priority: { skill: 'parentheses', label: 'lesson.title.parentheses', hint: 'lesson.hint.parentheses', seconds: MULTISTEP, expression: priority },
};

export function weaponLesson({ kind, level }: EquippedWeapon, boss?: MathBossKind): WeaponLesson {
  const family = FAMILIES[kind];
  const practiceSeconds = family.seconds[level];
  if (kind === 'priority' && boss === 'moon' && level === 4) return {
    skill: 'difference-of-squares', label: wireText('lesson.title.differenceOfSquares'), practiceSeconds,
    generate: random => {
      const a = integer(random, 3, 6);
      const b = integer(random, 1, Math.min(a - 2, 8 - a));
      return practiceProblem(operation(operation(a, '+', b), '×', operation(a, '−', b)),
        wireText('lesson.hint.differenceOfSquares'), '(4 + 2) × (4 − 2) → 16 − 4 = 12');
    },
  };
  if (kind === 'priority' && boss === 'compound' && level <= 2) return {
    skill: 'distribution', label: wireText('lesson.title.distribution'), practiceSeconds,
    generate: (random, offered) => practiceProblem(priority(random, level, offered < INTRO_SHOTS),
      wireText('lesson.hint.distribution'),
      level === 1 ? '(2 + 3) × 2 → 4 + 6 = 10' : '(7 − 3) × 2 → 14 − 6 = 8'),
  };
  const multiplyFirst = kind === 'priority' && level === 3;
  const [example, work] = WEAPON_DETAILS[kind].examples[level];
  return {
    skill: multiplyFirst ? 'multiply-first' : family.skill,
    label: wireText(multiplyFirst ? 'lesson.title.multiplyFirst' : family.label),
    practiceSeconds,
    generate: (random, offered) => practiceProblem(family.expression(random, level, offered < INTRO_SHOTS),
      wireText(multiplyFirst ? 'lesson.hint.multiplyFirst' : family.hint), `${example} ${work}`),
  };
}

export function bombProblems(loadout: WeaponLoadout, practice: WeaponPractice, random: Random,
  previous: readonly string[]): Problem[] {
  const basics = loadout.families.map(kind => ({ kind, level: 1 } as const));
  const familiar = basics.filter(weapon => weaponProgress(practice, weapon).correct >= PRACTICED_SHOTS);
  const weapons = familiar.length ? familiar : basics;
  const seen = [...previous];
  return Array.from({ length: BOMB.problems }, (_, index) => {
    const weapon = weapons[index % weapons.length];
    const problem = drawProblem(weaponLesson(weapon), weaponProgress(practice, weapon).offered, random, seen);
    seen.push(problem.solution.expression);
    return problem;
  });
}
