export interface NumberTarget {
  readonly goal: number;
  readonly tiles: readonly number[];
  readonly operators: readonly [first: '+' | '×', second?: '+'];
}
