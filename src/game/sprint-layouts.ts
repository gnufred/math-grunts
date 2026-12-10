import type { GateSnake } from '../shared/gate-snake.ts';
import { MAGNETIC_SHIP_RADIUS, MAGNETIC_START } from '../shared/magnetic-track.ts';
import type { MagneticBend, MagneticObstacle } from '../shared/magnetic-track.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import { sprintBossCellDistance } from '../shared/sprint-boss.ts';
import type { SpiderLeg, SprintSpider } from '../shared/sprint-spider.ts';
import type { Difficulty } from './difficulty.ts';
import { randomFor } from './random.ts';
import type { Random } from './random.ts';

type PlatePosition = readonly [fromStart: number, angle: number];

interface SprintLayout {
  bends: readonly MagneticBend[];
  plates: readonly PlatePosition[];
  mineLanes: readonly [number, number, number, number];
}

// Bend stations start at the cylinder entrance. Plate and mine stations
// start at the timed line. Keep each boss and its cell before the first bend.
const SPRINT_LAYOUTS = {
  'stage.sprintDrain': {
    bends: [[196, 244, 302, -6.8], [319, 407, 506, 7.8]],
    plates: [[45, -1.95], [81, 0.22], [122, -0.94], [163, 1.87], [203, 0.17], [245, 2.74], [281, -0.78],
      [328, -1.86], [351, 2.45], [400, 0.57], [435, 1.92], [459, -0.31]],
    mineLanes: [0.09, -1.46, 2.26, -0.76],
  },
  'stage.sprintUtility': {
    bends: [[194, 248, 315, 7.4], [331, 405, 508, -8.6]],
    plates: [[51, 2.45], [96, -0.27], [129, 1.82], [170, -1.58], [211, -0.4], [246, 2.89], [287, 0.53],
      [334, 2.38], [355, -1.70], [407, -0.62], [439, -2.05], [464, 0.66]],
    mineLanes: [-0.15, 1.03, 3.04, 0.84],
  },
  'stage.sprintSpillway': {
    bends: [[194, 257, 330, -8.7], [346, 425, 508, -6.2]],
    plates: [[42, -2.52], [79, 1.05], [118, -0.18], [158, -2.25], [197, -0.92], [237, 1.64], [278, 0.7],
      [324, 1.78], [347, -2.75], [393, -0.45], [431, -1.85], [457, 0.88]],
    mineLanes: [0.18, -1.85, 0.76, 1.63],
  },
  'stage.sprintSwitchback': {
    bends: [[193, 236, 288, 7.2], [293, 350, 409, -9.5], [417, 464, 515, 7.3]],
    plates: [[47, 1.94], [92, 0.52], [113, 1.22], [168, -2.1], [208, 0.63], [251, -1.66], [289, -0.49],
      [329, 1.93], [350, -1.95], [403, -0.8], [438, -2.35], [465, 0.39]],
    mineLanes: [-0.4, 1.27, -2.38, 0.48],
  },
  'stage.sprintLongBank': {
    bends: [[193, 262, 331, 11], [336, 426, 514, -9.5]],
    plates: [[50, -2.36], [87, -0.7], [125, -1.3], [173, 2.16], [204, -0.71], [242, 1.49], [282, 1.18],
      [333, -2.28], [352, 2.74], [397, 1.51], [433, 1.64], [457, -1.12]],
    mineLanes: [0.31, -1.02, 2.77, -0.21],
  },
  'stage.sprintChicane': {
    bends: [[193, 238, 290, -7.6], [295, 350, 405, 8.6], [411, 461, 515, -8.2]],
    plates: [[43, 2.76], [94, 0.81], [127, 2.1], [165, -1.71], [215, 0.84], [250, -2.15], [285, 0.09],
      [326, -1.64], [349, 1.85], [408, 0.21], [441, 2.74], [462, -0.56]],
    mineLanes: [-0.24, 1.62, -2.85, 0.77],
  },
} as const satisfies Record<string, SprintLayout>;

export type SprintVariant = keyof typeof SPRINT_LAYOUTS;
export const SPRINT_VARIANTS = Object.keys(SPRINT_LAYOUTS) as SprintVariant[];

const PLATE_ROWS: readonly { grade: Difficulty; halfArc: number; slotHalfArc?: number }[] = [
  { grade: 1, halfArc: 0.45 }, { grade: 2, halfArc: 0.49 }, { grade: 3, halfArc: 0.81 },
  { grade: 1, halfArc: 0.49 }, { grade: 4, halfArc: 1.03, slotHalfArc: 0.348 },
  { grade: 3, halfArc: 0.85 }, { grade: 5, halfArc: 1.35, slotHalfArc: 0.326 },
  { grade: 1, halfArc: 0.51 }, { grade: 1, halfArc: 0.42 }, { grade: 2, halfArc: 0.64 }, { grade: 1, halfArc: 0.55 },
  { grade: 4, halfArc: 1.06, slotHalfArc: 0.35 },
];
const MINE_ROWS = [65, 146, 264, 377] as const;
const SNAKE_TUNING = [
  { gapHalfArc: 0.70, rate: 0.31 },
  { gapHalfArc: 0.65, rate: 0.40 },
  { gapHalfArc: 0.57, rate: 0.49 },
  { gapHalfArc: 0.52, rate: 0.56 },
  { gapHalfArc: 0.49, rate: 0.63 },
] as const;

export function magneticObstacles(grade: Difficulty, random: Random, variant: SprintVariant): MagneticObstacle[] {
  const layout = SPRINT_LAYOUTS[variant];
  const mirror = random() < 0.5 ? -1 : 1;
  const plates = PLATE_ROWS.flatMap(({ grade: firstGrade, halfArc, slotHalfArc }, index) => {
    const [fromStart, lane] = layout.plates[index];
    // Sample every row so changing grade preserves the earlier positions.
    const distance = MAGNETIC_START + fromStart + (random() - 0.5) * 4.8;
    const angle = mirror * (lane + (random() - 0.5) * 0.24);
    if (firstGrade > grade) return [];
    return [{ distance, angle, halfArc: halfArc + (grade - firstGrade) * 0.1,
      ...(slotHalfArc === undefined ? {} : { slotHalfArc: slotHalfArc - (grade - firstGrade) * 0.014 }) }];
  });
  if (grade < 5) return plates;
  const mines = MINE_ROWS.map((fromStart, index): MagneticObstacle => ({
    kind: 'mine', distance: MAGNETIC_START + fromStart + (random() - 0.5) * 3.2,
    angle: mirror * (layout.mineLanes[index] + (random() - 0.5) * 0.18), halfArc: MINE_RADIUS / MAGNETIC_SHIP_RADIUS,
  }));
  return [...plates, ...mines].sort((a, b) => a.distance - b.distance);
}

export function planSprintSpider(difficulty: Difficulty, random: Random): SprintSpider {
  const mirror = random() < 0.5 ? -1 : 1;
  const offset = (random() - 0.5) * 3.2;
  const legs: SpiderLeg[] = [122, 134, 148, 161].flatMap((distance, index) => [-1, 1].map(side => {
    const inward = side === mirror * (index % 2 === 0 ? 1 : -1);
    const base = difficulty <= 2 ? (inward ? 1.52 : 1.86) :
      (inward ? 0.83 - (difficulty - 3) * 0.13 : 1.48 + index * 0.09);
    return { distance: distance + offset, angle: side * base,
      swing: side * (0.18 + difficulty * 0.041), halfArc: 0.17 + difficulty * 0.038,
      offset: index * 1.22 + (side < 0 ? 2.14 : 0) };
  }));
  return { kind: 'spider', distance: 141 + offset, angle: Math.PI + mirror * 0.16, legs,
    cell: { distance: 175 + offset, angle: mirror * 0.46 } };
}

export function planGateSnake(difficulty: Difficulty, random: Random): GateSnake {
  const { gapHalfArc, rate } = SNAKE_TUNING[difficulty - 1];
  const radiansPerSecond = random() < 0.5 ? -rate : rate;
  // A racer who took the first math boost arrives near 2.5 seconds. Seed
  // the opening where they can still reach it from every answer lane.
  const boostedPassingAngle = (random() - 0.5) * 2.34;
  return { kind: 'gate-snake', distance: 170, initialAngle: boostedPassingAngle - radiansPerSecond * 2.5,
    radiansPerSecond, gapHalfArc };
}

export function planSprintLayout(station: number, grade: Difficulty, variant: SprintVariant, seed: number, index: number,
  orbit = false, obstacleGrade = grade) {
  const boss = orbit ? planGateSnake(grade, randomFor(seed, `gate-snake:${index}`)) :
    planSprintSpider(grade, randomFor(seed, `sprint-spider:${index}`));
  const cell = sprintBossCellDistance(boss);
  const obstacles = magneticObstacles(obstacleGrade, randomFor(seed, `magnetic-sprint:${index}`), variant)
    .filter(obstacle => {
      if (boss.kind === 'gate-snake') {
        // Clear the steering approach after the first math gate and the
        // short stretch between the moving opening and its repair cell.
        return obstacle.distance < boss.distance - 71 || obstacle.distance > cell + 9;
      }
      return obstacle.kind === 'mine' || obstacle.slotHalfArc !== undefined ||
        obstacle.distance < boss.distance - 26 || obstacle.distance > cell + 4;
    });
  return { station, grade, bends: SPRINT_LAYOUTS[variant].bends, obstacles, boss };
}
