import { GATE_SNAKE_CELL_OFFSET, GATE_SNAKE_HALF_DEPTH, gateSnakeAngle } from './gate-snake.ts';
import type { GateSnake } from './gate-snake.ts';
import { SPIDER_CELL_READY_AT, SPIDER_LEG_HALF_DEPTH } from './sprint-spider.ts';
import type { SprintSpider } from './sprint-spider.ts';

export type SprintBoss = SprintSpider | GateSnake;
export const SPRINT_BOSS_CELL_ID = -1;

export function sprintBossSpan(boss: SprintBoss): readonly [start: number, end: number] {
  if (boss.kind === 'gate-snake') return [boss.distance - GATE_SNAKE_HALF_DEPTH, boss.distance + GATE_SNAKE_HALF_DEPTH];
  const stations = boss.legs.map(leg => leg.distance);
  return [Math.min(...stations) - SPIDER_LEG_HALF_DEPTH, Math.max(...stations) + SPIDER_LEG_HALF_DEPTH];
}

export function sprintBossCellDistance(boss: SprintBoss): number {
  return boss.kind === 'spider' ? boss.cell.distance : boss.distance + GATE_SNAKE_CELL_OFFSET;
}

export function sprintBossCellAngle(boss: SprintBoss, elapsed: number): number | undefined {
  if (boss.kind === 'gate-snake') return gateSnakeAngle(boss, elapsed);
  return elapsed >= SPIDER_CELL_READY_AT ? boss.cell.angle : undefined;
}
