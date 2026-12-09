import type { Difficulty } from './model.ts';

export const CONTRACT_FORMATS = ['mixed', 'math-challenges', 'race', 'side-shooter'] as const;
export type ContractFormat = typeof CONTRACT_FORMATS[number];

export const CONTRACT_GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Difficulty[];

export interface ContractSelection {
  readonly format: ContractFormat;
  readonly grade: Difficulty;
}

export function isContractFormat(value: unknown): value is ContractFormat {
  return CONTRACT_FORMATS.some(format => format === value);
}

export function isContractGrade(value: unknown): value is Difficulty {
  return CONTRACT_GRADES.some(grade => grade === value);
}

export function includesMathTunnel(format: ContractFormat): boolean {
  return format === 'mixed' || format === 'math-challenges';
}
