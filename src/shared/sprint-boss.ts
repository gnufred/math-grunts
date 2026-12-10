import { GATE_SNAKE_HALF_DEPTH } from './gate-snake.ts';
import type { GateSnake } from './gate-snake.ts';
import { SPIDER_LEG_HALF_DEPTH } from './sprint-spider.ts';
import type { SprintSpider } from './sprint-spider.ts';

export type SprintBoss = SprintSpider | GateSnake;

export function sprintBossSpan(boss: SprintBoss): readonly [start: number, end: number] {
  if (boss.kind === 'gate-snake') return [boss.distance - GATE_SNAKE_HALF_DEPTH, boss.distance + GATE_SNAKE_HALF_DEPTH];
  const stations = boss.legs.map(leg => leg.distance);
  return [Math.min(...stations) - SPIDER_LEG_HALF_DEPTH, Math.max(...stations) + SPIDER_LEG_HALF_DEPTH];
}
