// Evaluate the expression the pilot sees with ordinary arithmetic rules.
// Tests never inspect answer keys to decide which input should fire a shot.
export function solve(expression: string): string {
  const tokens = expression.match(/\d+|[+−×()]/gu) ?? [];
  if (tokens.join('') !== expression.replace(/\s+/gu, '')) throw new Error(`Unknown problem: ${expression}`);
  let cursor = 0;

  function readNumber(): number {
    const token = tokens[cursor++];
    if (token === '(') {
      const group = readSum();
      if (tokens[cursor++] !== ')') throw new Error(`Unclosed group: ${expression}`);
      return group;
    }
    if (!token || !/^\d+$/.test(token)) throw new Error(`Expected number: ${expression}`);
    return Number(token);
  }

  function readProduct(): number {
    let value = readNumber();
    while (tokens[cursor] === '×') {
      cursor++;
      value *= readNumber();
    }
    return value;
  }

  function readSum(): number {
    let value = readProduct();
    while (tokens[cursor] === '+' || tokens[cursor] === '−') {
      const operation = tokens[cursor++];
      const right = readProduct();
      value += operation === '+' ? right : -right;
    }
    return value;
  }

  const result = readSum();
  if (cursor !== tokens.length) throw new Error(`Extra tokens: ${expression}`);
  return String(result);
}
