import { BRANCH_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION } from '../shared/flight-path.ts';
import type { DebrisPlacement, EnemyKind, PassageView, PickupView, Route } from '../shared/model.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import { TUNNEL_HALF_WIDTH } from '../shared/track-layout.ts';
import { DIFFICULTIES, difficultyAfterChoice } from './difficulty.ts';
import type { Difficulty, Hazard } from './difficulty.ts';
import type { Random } from './random.ts';
import type { StoryBeat } from './story.ts';

export type TravelStep = { kind: 'travel'; id: string; label: string; seconds: number; pickups: PickupView[]; debris?: DebrisPlacement[] };
export type ForkStep = { kind: 'fork'; id: string; label: string; bomb?: boolean };
export type CourseStep = TravelStep | ForkStep
  | { kind: 'dialogue'; beat: StoryBeat }
  | { kind: 'combat'; id: string; label: string; enemy: EnemyKind; escort?: EnemyKind }
  | { kind: 'magnetic'; id: string; label: string }
  | { kind: 'side'; id: string; label: string; seconds: number }
  | { kind: 'finish' };

// Solo and crew records can move independently when their times stop being comparable.
export const COURSE_RECORD_VERSION = { solo: 6, crew: 7 } as const;

// The contract keeps its story beats and enemies. Junctions build the actual
// passages as the crew reaches them, using the difficulty carried from the last choice.
export const CONTRACT: CourseStep[] = [
  { kind: 'dialogue', beat: 'launch' },
  { kind: 'travel', id: 'intake', label: 'Sewage Intake', seconds: 8, pickups: [
    { x: -3.8, at: 5.5, item: 1 }, { x: 3.8, at: 5.5, item: 2 },
  ] },
  { kind: 'combat', id: 'inspection', label: 'Entry Inspection', enemy: 'auditor' },
  { kind: 'fork', id: 'junction', label: 'Overflow Junction' },
  { kind: 'combat', id: 'canteen', label: 'Unlicensed Food Court', enemy: 'printer', escort: 'goose' },
  { kind: 'dialogue', beat: 'salvage' },
  { kind: 'fork', id: 'salvage-junction', label: 'Salvage Junction', bomb: true },
  { kind: 'combat', id: 'impound', label: 'Impound Patrol', enemy: 'goose', escort: 'auditor' },
  { kind: 'side', id: 'seizure-gallery', label: 'Seizure Gallery', seconds: SIDE_SECONDS },
  { kind: 'fork', id: 'maintenance-junction', label: 'Maintenance Junction' },
  { kind: 'combat', id: 'arbitration', label: 'Arbitration Detail', enemy: 'auditor', escort: 'goose' },
  { kind: 'dialogue', beat: 'boss' },
  { kind: 'fork', id: 'property-junction', label: 'Joint Property Junction' },
  { kind: 'magnetic', id: 'magnetic-sprint', label: 'Magnetic Sprint' },
  { kind: 'combat', id: 'joint-property', label: 'Joint Property', enemy: 'moon' },
  { kind: 'dialogue', beat: 'exit' },
  { kind: 'travel', id: 'egress', label: 'Salvage Exit', seconds: 4, pickups: [] },
  { kind: 'finish' },
];

export const ROUTE_NAMES: Record<Route, string> = { bypass: 'Flood Bypass', pressure: 'Pressure Line' };

export interface PassagePlan {
  difficulty: Difficulty;
  view: PassageView;
  travel: TravelStep;
}

const HAZARD_TIMES: Record<Hazard, number> = {
  scrap: 1.03, pillar: 1.98, canister: 2.77, 'roll-gate': 3.87, 'floor-beam': 4.62, 'ceiling-beam': 5.38,
};

function placeHazard(hazard: Hazard, side: number, width: number, difficulty: Difficulty, random: Random): DebrisPlacement {
  const at = PORTAL_AFTER_DECISION + HAZARD_TIMES[hazard] + (random() - 0.5) * 0.17;
  const offset = (random() - 0.5) * 0.44;
  const beamHalfWidth = width * TUNNEL_HALF_WIDTH + 0.08;
  switch (hazard) {
    case 'scrap':
      return { kind: 'scrap', at, x: side * (3.45 + offset), y: 0.15 + offset, radius: 0.76 };
    case 'pillar':
      return { kind: 'pillar', at, x: side * (1.63 + offset), y: 1.85, halfSize: { x: 0.89, y: 4.55, z: 0.68 } };
    case 'canister':
      return { kind: 'canister', at, x: -side * (1.33 + offset), y: 0.25 + offset, radius: 0.89 };
    case 'floor-beam':
      return { kind: 'beam', at, x: 0, y: -0.80, halfSize: { x: beamHalfWidth, y: 1.86, z: 0.65 } };
    case 'ceiling-beam':
      return { kind: 'beam', at, x: 0, y: 3.65, halfSize: { x: beamHalfWidth, y: 2.74, z: 0.63 } };
    case 'roll-gate': {
      // The hull sweeps several meters before and after the face. Keep the
      // slot on the straight between the entry and merge turns.
      const top = difficulty === 5 ? 3.55 : 2.85;
      const floor = -2.95;
      return { kind: 'roll-gate', at, x: 0, y: (top + floor) / 2, halfGap: difficulty === 5 ? 1.77 : 1.88,
        halfSize: { x: beamHalfWidth, y: (top - floor) / 2, z: 0.76 } };
    }
  }
}

export function planPassage(fork: ForkStep, current: Difficulty, route: Route, random: Random): PassagePlan {
  const difficulty = difficultyAfterChoice(current, route);
  const { mouthWidth, width, hazardLabel, hazards } = DIFFICULTIES[difficulty];
  const side = random() < 0.5 ? -1 : 1;
  const debris = hazards.map(hazard => placeHazard(hazard, side, width, difficulty, random)).sort((a, b) => a.at - b.at);
  const at = PORTAL_AFTER_DECISION + (difficulty >= 4 ? 6.10 : 5.02);
  const pickups: PickupView[] = [
    { x: -3.25, at, item: 1 }, { x: 3.25, at, item: difficulty >= 2 ? 3 : 2 },
  ];
  if (fork.bomb) pickups.push({ x: 0, at, item: 'bomb' });
  return {
    difficulty, view: { mouthWidth, width, hazardLabel },
    travel: { kind: 'travel', id: `${fork.id}-${route}`, label: ROUTE_NAMES[route],
      seconds: PORTAL_AFTER_DECISION + BRANCH_SECONDS + MERGE_EXIT_SECONDS, pickups, debris },
  };
}
