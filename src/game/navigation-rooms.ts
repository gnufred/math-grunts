import { BRANCH_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION } from '../shared/flight-path.ts';
import { campaignPassageGrade } from '../shared/campaign-plan.ts';
import { wireText } from '../shared/i18n/wire-text.ts';
import type { WireTextKey } from '../shared/i18n/wire-text.ts';
import { REPO_CLAMP_KIND } from '../shared/model.ts';
import type { DebrisPlacement, Difficulty, PassageShape, PassageView, Route } from '../shared/model.ts';
import { REPO_CLAMP_HALF_SIZE, MINE_RADIUS, SAW_RADIUS } from '../shared/obstacles.ts';
import { TUNNEL_HALF_WIDTH } from '../shared/track-layout.ts';
import type { ForkStep, TravelStep } from './course.ts';
import { DIFFICULTIES, difficultyAfterChoice } from './difficulty.ts';
import { upgradeGateFor } from './upgrade-gates.ts';
import { integer, pick, randomFor } from './random.ts';
import type { Random } from './random.ts';

type ScrapRow = readonly [seconds: number, x: number, y: number, radius: number];

interface NavigationRoom {
  id: string;
  firstGrade: Difficulty;
  shape: PassageShape;
  scrap: readonly ScrapRow[];
  saw: readonly [seconds: number, x: number, y: number];
  pillarSide: -1 | 1;
}

// Each recipe describes one passage. Length and grade milestones are shared
// so the two branches meet at the same time and can use the same exit.
const ROOMS = [
  {
    id: 'slalom', firstGrade: 1, shape: { entryBend: 5.2, exitBend: -2.0, pinch: 0 },
    scrap: [[0.86, 2.85, -0.55, 0.79], [3.27, -0.64, -0.34, 0.88], [5.45, 3.35, 0.9, 0.82], [8.52, -2.2, 0.5, 0.87]],
    saw: [4.23, -0.85, 0.43], pillarSide: 1,
  },
  {
    id: 'drift-pockets', firstGrade: 1, shape: { entryBend: 2.1, exitBend: 3.5, pinch: 0.03 },
    scrap: [[1.03, -3.1, 0.04, 0.84], [3.18, 2.4, -0.48, 0.81], [5.31, -2.6, 1.65, 1.0], [8.61, 2.25, 1.25, 0.96]],
    saw: [4.33, 1.55, 0.1], pillarSide: -1,
  },
  {
    id: 'short-bore', firstGrade: 1, shape: { entryBend: 0.9, exitBend: 2.0, pinch: 0.15 },
    scrap: [[0.92, 3.0, 0.52, 0.8], [3.35, -1.65, 1.7, 0.9], [5.48, 1.0, 0.61, 0.83], [8.28, -3.45, -0.25, 0.8]],
    saw: [4.20, -1.45, -0.2], pillarSide: -1,
  },
  {
    id: 'dogleg', firstGrade: 1, shape: { entryBend: -2.0, exitBend: 5.8, pinch: 0.065 },
    scrap: [[0.76, 2.9, -0.44, 0.74], [3.22, -2.55, 1.85, 0.89], [5.57, 2.1, 1.53, 0.92], [8.43, -2.79, -0.33, 0.92]],
    saw: [4.27, 0.45, 0.77], pillarSide: 1,
  },
  {
    id: 'switchback', firstGrade: 2, shape: { entryBend: 6.4, exitBend: -3.2, pinch: 0.10 },
    scrap: [[1.06, -2.6, 0.3, 0.85], [3.30, 2.35, 0.42, 0.9], [5.28, -0.7, -0.62, 0.92], [8.57, 3.05, 0.53, 0.87]],
    saw: [4.14, 1.1, 1.23], pillarSide: -1,
  },
  {
    id: 'shear-chamber', firstGrade: 3, shape: { entryBend: -1.35, exitBend: 4.9, pinch: 0.18 },
    scrap: [[0.81, -2.75, -0.35, 0.83], [3.16, 1.9, 1.62, 0.96], [5.38, -2.9, 0.4, 0.92], [8.39, 1.5, 0.55, 0.88]],
    saw: [4.37, -0.65, -0.1], pillarSide: 1,
  },
] as const satisfies readonly NavigationRoom[];

const INTAKE_SCRAP: readonly ScrapRow[] = [[1.2, 2.95, -0.5, 0.72], [2.85, -3.2, 0.45, 0.83], [4.1, 1.7, 1.55, 0.75]];
const REPO_CLAMP_FINISHES = ['ginger', 'tuxedo', 'lilac'] as const;
const REPO_CLAMP_CHANCE = 0.24;
// Preserve the same seeded start times and lanes for existing courses.
const REPO_CLAMP_STREAM = 'cats';
const SHORT_BRANCH_SECONDS = 9.6;

export const ROUTE_NAME_KEYS = { bypass: 'passage.name.bypass', pressure: 'passage.name.pressure' } as const satisfies
  Record<Route, WireTextKey>;

export interface PassagePlan {
  difficulty: Difficulty;
  layout: (typeof ROOMS)[number]['id'] | 'lower-orbit' | 'upper-orbit';
  view: PassageView;
  travel: TravelStep;
}

function looseRows(rows: readonly ScrapRow[], start: number, mirror: number, width: number,
  placement: Random, clamps: Random): DebrisPlacement[] {
  const clampRow = clamps() < REPO_CLAMP_CHANCE ? integer(clamps, 1, rows.length - 1) : -1;
  return rows.map(([seconds, x, y, radius], index) => {
    const at = start + seconds + (placement() - 0.5) * 0.14;
    const lane = mirror * (x * width + (placement() - 0.5) * 0.24);
    if (index !== clampRow) return { kind: 'scrap', at, x: lane, y, radius };
    // The clamp sweeps in from the center and settles before the contact window.
    return { kind: REPO_CLAMP_KIND, at, x: lane * 0.72, y: Math.max(1.38, y), halfSize: REPO_CLAMP_HALF_SIZE,
      sweep: Math.sign(lane) * 1.9, coat: pick(clamps, REPO_CLAMP_FINISHES) };
  });
}

export function planIntake(seed: number): TravelStep {
  const placement = randomFor(seed, 'navigation:intake:placement');
  const mirror = placement() < 0.5 ? -1 : 1;
  return {
    kind: 'travel', id: 'intake', label: wireText('stage.intake'), seconds: 4.9,
    upgradeGate: upgradeGateFor('intake'),
    debris: looseRows(INTAKE_SCRAP, 0, mirror, 1, placement, randomFor(seed, `navigation:intake:${REPO_CLAMP_STREAM}`)),
  };
}

function harderRows(room: NavigationRoom, grade: Difficulty, mirror: number, width: number): DebrisPlacement[] {
  const debris: DebrisPlacement[] = [];
  const afterSplit = (seconds: number): number => PORTAL_AFTER_DECISION + seconds;
  if (grade >= 2) {
    const [seconds, x, y] = room.saw;
    debris.push(
      { kind: 'saw', at: afterSplit(seconds), x: mirror * x, y, radius: SAW_RADIUS, sweep: -mirror * 2.25 },
      { kind: 'canister', at: afterSplit(6.39), x: mirror * 2.1, y: 1.32, radius: 0.87 },
    );
  }
  if (grade >= 3) {
    debris.push({ kind: 'pillar', at: afterSplit(2.33), x: mirror * room.pillarSide * 1.85,
      y: 1.85, halfSize: { x: 0.80, y: 4.55, z: 0.67 } });
  }
  const beamX = width * TUNNEL_HALF_WIDTH + 0.08;
  if (grade >= 4) {
    const top = grade === 5 ? 3.55 : 2.85;
    const floor = -2.95;
    debris.push(
      // The room profiles leave a straight stretch around this opening.
      { kind: 'roll-gate', at: afterSplit(7.46), x: 0, y: (top + floor) * 0.5,
        halfSize: { x: beamX, y: (top - floor) * 0.5, z: 0.76 }, halfGap: grade === 5 ? 1.77 : 1.88 },
      { kind: 'beam', at: afterSplit(9.46), x: 0, y: -0.80, halfSize: { x: beamX, y: 1.86, z: 0.65 } },
    );
  }
  if (grade === 5) {
    debris.push(
      { kind: 'mine', radius: MINE_RADIUS, at: afterSplit(1.59), x: mirror * 0.62, y: -0.45 },
      { kind: 'mine', radius: MINE_RADIUS, at: afterSplit(6.43), x: -mirror * 1.72, y: 3.42 },
      { kind: 'beam', at: afterSplit(10.49), x: 0, y: 3.65, halfSize: { x: beamX, y: 2.74, z: 0.63 } },
    );
  }
  return debris;
}

function planPassage(fork: ForkStep, grade: Difficulty, route: Route, room: (typeof ROOMS)[number],
  seed: number, branchSeconds: number): PassagePlan {
  const { mouthWidth, width, hazardLabel } = DIFFICULTIES[grade];
  const stream = `navigation:${fork.id}:${route}`;
  const placement = randomFor(seed, `${stream}:placement`);
  const mirror = placement() < 0.5 ? -1 : 1;
  const debris = looseRows(room.scrap, PORTAL_AFTER_DECISION, mirror, 0.42 + width * 0.58, placement,
    randomFor(seed, `${stream}:${REPO_CLAMP_STREAM}`));
  debris.push(...harderRows(room, grade, mirror, width));
  debris.sort((a, b) => a.at - b.at);
  return {
    difficulty: grade, layout: room.id, view: { mouthWidth, width, hazardLabel, shape: room.shape },
    travel: { kind: 'travel', id: `${fork.id}-${route}`, label: wireText(ROUTE_NAME_KEYS[route]),
      seconds: PORTAL_AFTER_DECISION + branchSeconds + MERGE_EXIT_SECONDS, debris },
  };
}

export function planJunction(fork: ForkStep, current: Difficulty, previous: PassagePlan['layout'] | undefined,
  seed: number): Record<Route, PassagePlan> {
  const random = randomFor(seed, `navigation:${fork.id}:rooms`);
  const gradeFor = (route: Route) => fork.campaign ?
    campaignPassageGrade(fork.campaign.baseGrade, route) : difficultyAfterChoice(current, route);
  const bypass = gradeFor('bypass');
  const pressure = gradeFor('pressure');
  const rooms = ROOMS.filter(room => room.id !== previous);
  const easy = pick(random, rooms.filter(room => room.firstGrade <= bypass));
  const hard = pick(random, rooms.filter(room => room.firstGrade <= pressure && room !== easy));
  // Both passages meet at one merge. When neither grade has late barriers,
  // end the room sooner after the scrap and let the existing merge boost carry it out.
  const branchSeconds = pressure <= 3 ? SHORT_BRANCH_SECONDS : BRANCH_SECONDS;
  return {
    bypass: planPassage(fork, bypass, 'bypass', easy, seed, branchSeconds),
    pressure: planPassage(fork, pressure, 'pressure', hard, seed, branchSeconds),
  };
}
