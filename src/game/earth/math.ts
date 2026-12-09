import { wireText } from '../../shared/i18n/wire-text.ts';
import type { WireTextKey } from '../../shared/i18n/wire-text.ts';
import type { QuestionView } from '../../shared/model.ts';
import type { EquippedWeapon } from '../../shared/weapons.ts';
import type { Question } from '../math.ts';
import { integer, pick } from '../random.ts';
import type { Random } from '../random.ts';

interface QuizCard {
  id: string;
  question: WireTextKey;
  choices: readonly [correct: string, string, string];
  explanation: WireTextKey;
}

const QUIZ: readonly QuizCard[] = [
  { id: 'golden-ratio', question: 'orbit.quiz.golden', choices: ['1.618…', '2.718…', '3.142…'], explanation: 'orbit.fact.golden' },
  { id: 'hitchhiker', question: 'orbit.quiz.hitchhiker', choices: ['42', '23', '108'], explanation: 'orbit.fact.hitchhiker' },
  { id: 'binary', question: 'orbit.quiz.binary', choices: ['2', '8', '16'], explanation: 'orbit.fact.binary' },
  { id: 'prime', question: 'orbit.quiz.prime', choices: ['2', '0', '1'], explanation: 'orbit.fact.prime' },
  { id: 'hexagon', question: 'orbit.quiz.hexagon', choices: ['6', '5', '8'], explanation: 'orbit.fact.hexagon' },
  { id: 'euler', question: 'orbit.quiz.euler', choices: ['−1', '0', '1'], explanation: 'orbit.fact.euler' },
];

export function quizAnswer(question: Pick<QuestionView, 'quiz'>): string | undefined {
  const quiz = question.quiz;
  const card = quiz && QUIZ.find(entry => entry.id === quiz.id);
  if (!quiz || !card) return;
  const index = quiz.choices.indexOf(card.choices[0]);
  return index < 0 ? undefined : String(index + 1);
}

export function nerdQuestion(id: number, targetId: number, weapon: EquippedWeapon, openedAt: number,
  random: Random, previous: readonly string[]): Question {
  const available = QUIZ.filter(card => !previous.includes(wireText(card.question)));
  const card = pick(random, available);
  const position = integer(random, 0, 2);
  const choices = [...card.choices.slice(1)];
  choices.splice(position, 0, card.choices[0]);
  const expression = wireText(card.question);
  return {
    prompt: {
      id, targetId, weapon, openedAt, deadline: openedAt + 17, expressions: [expression],
      quiz: { id: card.id, choices }, hint: wireText('orbit.quiz.hint'), lesson: null,
    },
    solutions: [{ expression, answer: position + 1, steps: [],
      annotation: { answerText: card.choices[0], note: wireText(card.explanation) } }],
  };
}

export function orbitEquation(id: number, targetId: number, weapon: EquippedWeapon, openedAt: number,
  random: Random, previous: readonly string[]): Question {
  const isRemainder = !previous.some(expression => expression.includes(' mod '));
  const divisor = integer(random, 3, 5 + weapon.level);
  const quotient = integer(random, 3, 8 + weapon.level * 2);
  const remainder = integer(random, 1, divisor - 1);
  const dividend = divisor * quotient + remainder;
  const expression = isRemainder ? `${dividend} mod ${divisor}` : `${divisor}x + ${remainder} = ${dividend}`;
  return {
    prompt: {
      id, targetId, weapon, openedAt, deadline: openedAt + (isRemainder ? 19 : 21), expressions: [expression],
      hint: wireText(isRemainder ? 'orbit.math.remainder.hint' : 'orbit.math.equation.hint'),
      lesson: isRemainder ?
        { skill: 'remainder', label: wireText('orbit.math.remainder'), example: '17 = 5 × 3 + 2 → 17 mod 5 = 2' } :
        { skill: 'linear-equation', label: wireText('orbit.math.equation'), example: '3x + 2 = 17 → 3x = 15 → x = 5' },
    },
    solutions: [{
      expression, answer: isRemainder ? remainder : quotient, steps: [],
      annotation: isRemainder ? {
        note: wireText('orbit.math.remainder.hint'),
        working: [`${dividend} = (${divisor} × ${quotient}) + ${remainder}`, `${expression} = ${remainder}`],
      } : {
        note: wireText('orbit.math.equation.hint'),
        working: [`${divisor}x = ${dividend} − ${remainder} = ${dividend - remainder}`,
          `x = ${dividend - remainder} ÷ ${divisor} = ${quotient}`],
      },
    }],
  };
}
