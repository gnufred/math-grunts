import type { Difficulty } from './model.ts';

export const CONTRACT_FORMATS = ['mixed', 'earth-orbit', 'math-challenges', 'race', 'side-shooter'] as const;
export type ContractFormat = typeof CONTRACT_FORMATS[number];

export const CONTRACT_GRADES = [1, 2, 3, 4, 5] as const satisfies readonly Difficulty[];

export interface ContractSelection {
  readonly format: ContractFormat;
}

export function isContractFormat(value: unknown): value is ContractFormat {
  return CONTRACT_FORMATS.some(format => format === value);
}

export function includesMathTunnel(format: ContractFormat): boolean {
  return format === 'mixed' || format === 'earth-orbit' || format === 'math-challenges';
}
