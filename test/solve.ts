// Read the actual prompts, as a pilot would. Tests never inspect answer keys
// or skip the transport/session path that players use to fire their weapons.
export function solve(expression: string): string {
  const numbers = [...expression.matchAll(/\d+/g)].map(match => Number(match[0]));
  const [a, b, c] = numbers;
  if (expression.startsWith('LCM')) {
    for (let multiple = a; multiple <= a * b; multiple += a) {
      if (multiple % b === 0) return String(multiple);
    }
  }
  if (expression.includes('x')) return String((c - b) / a);
  if (expression.includes('%')) return String(a * b / 100 + c);
  if (expression.startsWith('(')) return String((a + b) * c);
  if (expression.includes('mod')) return String(a % b);
  if (expression.includes('×')) return String(a * b);
  if (expression.includes('−')) return String(a - b);
  if (expression.includes('+')) return String(a + b);
  throw new Error(`Unknown problem: ${expression}`);
}
