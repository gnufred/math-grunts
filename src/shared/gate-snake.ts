export const GATE_SNAKE_HALF_DEPTH = 1.16;
export const GATE_SNAKE_CELL_OFFSET = 8;
export const GATE_SNAKE_NOTICE_DISTANCE = 112;

export interface GateSnake {
  readonly kind: 'gate-snake';
  readonly distance: number;
  readonly initialAngle: number;
  readonly radiansPerSecond: number;
  readonly gapHalfArc: number;
}

export function gateSnakeAngle(snake: GateSnake, elapsed: number): number {
  return snake.initialAngle + snake.radiansPerSecond * elapsed;
}

export function gateSnakeIntercept(snake: GateSnake, elapsed: number, distance: number, speed: number): number {
  const approach = Math.max(0, snake.distance - distance) / Math.max(20, speed);
  return gateSnakeAngle(snake, elapsed + approach);
}
