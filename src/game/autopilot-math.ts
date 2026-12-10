import type { NumberTarget } from '../shared/number-target.ts';
import type { QuestionView } from '../shared/model.ts';
import { gradeNumberTarget } from './fast-math-target.ts';

// Work from the displayed expression. A controller needs no access to the weapon's answer key.
export function solve(expression: string): string {
  const modulo = /^(\d+) mod (\d+)$/u.exec(expression);
  if (modulo && Number(modulo[2]) > 0) return String(Number(modulo[1]) % Number(modulo[2]));
  const equation = /^(\d+)x \+ (\d+) = (\d+)$/u.exec(expression);
  if (equation && Number(equation[1]) > 0) return String((Number(equation[3]) - Number(equation[2])) / Number(equation[1]));
  const tokens = expression.match(/\d+|[+−×÷()-]/gu) ?? [];
  if (tokens.join('') !== expression.replace(/\s+/gu, '')) throw new SyntaxError(`Unknown problem: ${expression}`);
  let cursor = 0;

  function readNumber(): number {
    const token = tokens[cursor++];
    if (token === '−' || token === '-') return -readNumber();
    if (token === '(') {
      const group = readSum();
      if (tokens[cursor++] !== ')') throw new SyntaxError(`Unclosed group: ${expression}`);
      return group;
    }
    if (!token || !/^\d+$/.test(token)) throw new SyntaxError(`Expected number: ${expression}`);
    return Number(token);
  }

  function readProduct(): number {
    let value = readNumber();
    while (tokens[cursor] === '×' || tokens[cursor] === '÷') {
      const operator = tokens[cursor++];
      const right = readNumber();
      value = operator === '×' ? value * right : value / right;
    }
    return value;
  }

  function readSum(): number {
    let value = readProduct();
    while (tokens[cursor] === '+' || tokens[cursor] === '−' || tokens[cursor] === '-') {
      const operation = tokens[cursor++];
      const right = readProduct();
      value += operation === '+' ? right : -right;
    }
    return value;
  }

  const result = readSum();
  if (cursor !== tokens.length) throw new SyntaxError(`Extra tokens: ${expression}`);
  return String(result);
}

export function trySolve(expression: string): string | undefined {
  try {
    return solve(expression);
  } catch (error) {
    // Unknown formats can time out or pass by while the autopilot keeps flying.
    if (!(error instanceof SyntaxError)) throw error;
  }
}

export function quizAnswer({ quiz, expressions }: Pick<QuestionView, 'quiz' | 'expressions'>): string | undefined {
  if (!quiz) return;
  const answer = trySolve(expressions[0]);
  const index = quiz.choices.findIndex(choice => choice === answer);
  if (index >= 0) return String(index + 1);
}

export function chooseNumberTiles(target: NumberTarget, correct: boolean, selected: readonly string[] = []): string[] | undefined {
  if (selected.length === target.operators.length + 1) {
    const grade = gradeNumberTarget(target, selected);
    return grade && (grade.reason === 'correct') === correct ? [...selected] : undefined;
  }
  for (const tile of target.tiles.map(String)) {
    if (selected.includes(tile)) continue;
    const answer = chooseNumberTiles(target, correct, [...selected, tile]);
    if (answer) return answer;
  }
}
