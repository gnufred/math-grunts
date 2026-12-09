import type { ArithmeticOperator, MathExpressionPart, MathStep, WorkedSolution } from '../shared/model.ts';

interface Operation {
  left: ArithmeticExpression;
  operator: ArithmeticOperator;
  right: ArithmeticExpression;
}

export type ArithmeticExpression = number | Operation;

export function operation(left: ArithmeticExpression, operator: ArithmeticOperator, right: ArithmeticExpression): Operation {
  return { left, operator, right };
}

const arithmetic = {
  '+': { precedence: 1, calculate: (left: number, right: number) => left + right },
  '−': { precedence: 1, calculate: (left: number, right: number) => left - right },
  '×': { precedence: 2, calculate: (left: number, right: number) => left * right },
  '÷': { precedence: 2, calculate: (left: number, right: number) => left / right },
} satisfies Record<ArithmeticOperator, { precedence: number; calculate: (left: number, right: number) => number }>;

function operandNeedsParentheses(operand: ArithmeticExpression, parent: Operation, side: 'left' | 'right'): boolean {
  if (typeof operand === 'number') return operand < 0;
  const inner = arithmetic[operand.operator].precedence;
  const outer = arithmetic[parent.operator].precedence;
  return inner < outer || (inner === outer && side === 'right');
}

function expressionParts(expression: ArithmeticExpression, selected?: Operation): MathExpressionPart[] {
  if (typeof expression === 'number') return [{ text: String(expression) }];
  if (expression === selected) return [{ text: expressionText(expression), selected: true }];
  const operandParts = (side: 'left' | 'right'): MathExpressionPart[] => {
    const operand = expression[side];
    const parts = expressionParts(operand, selected);
    return operandNeedsParentheses(operand, expression, side) ? [{ text: '(' }, ...parts, { text: ')' }] : parts;
  };
  return [...operandParts('left'), { text: ` ${expression.operator} ` }, ...operandParts('right')];
}

function expressionText(expression: ArithmeticExpression): string {
  return expressionParts(expression).map(part => part.text).join('');
}

interface ReadyOperation {
  node: Operation;
  left: number;
  right: number;
  parenthesesDepth: number;
}

function nextOperation(expression: ArithmeticExpression, parenthesesDepth = 0): ReadyOperation | null {
  if (typeof expression === 'number') return null;
  const { left, right } = expression;
  if (typeof left === 'number' && typeof right === 'number') return { node: expression, left, right, parenthesesDepth };
  const first = nextOperation(left, parenthesesDepth + Number(operandNeedsParentheses(left, expression, 'left')));
  const second = nextOperation(right, parenthesesDepth + Number(operandNeedsParentheses(right, expression, 'right')));
  if (!first || !second) return first ?? second;
  if (first.parenthesesDepth !== second.parenthesesDepth) {
    return first.parenthesesDepth > second.parenthesesDepth ? first : second;
  }
  return arithmetic[first.node.operator].precedence >= arithmetic[second.node.operator].precedence ? first : second;
}

function substituteResult(expression: ArithmeticExpression, selected: Operation, result: number): ArithmeticExpression {
  if (typeof expression === 'number') return expression;
  if (expression === selected) return result;
  return operation(substituteResult(expression.left, selected, result), expression.operator,
    substituteResult(expression.right, selected, result));
}

function ruleForStep(whole: Operation, selected: ReadyOperation): MathStep['rule'] {
  if (whole === selected.node) return null;
  if (selected.parenthesesDepth) return 'parentheses';
  if (arithmetic[selected.node.operator].precedence > arithmetic[whole.operator].precedence) {
    return selected.node.operator === '÷' ? 'divide-first' : 'multiply-first';
  }
  return 'left-to-right';
}

export function explainArithmetic(expression: Operation): WorkedSolution {
  const steps: MathStep[] = [];
  let remaining: ArithmeticExpression = expression;
  while (typeof remaining !== 'number') {
    const selected = nextOperation(remaining);
    if (!selected) throw new Error('An arithmetic operation must contain two operands.');
    const { left, right, node } = selected;
    const result = arithmetic[node.operator].calculate(left, right);
    const simplified = substituteResult(remaining, node, result);
    steps.push({
      expression: expressionParts(remaining, node), nextExpression: expressionText(simplified),
      rule: ruleForStep(remaining, selected), operation: { left, operator: node.operator, right, result },
    });
    remaining = simplified;
  }
  return { expression: expressionText(expression), answer: remaining, steps };
}
