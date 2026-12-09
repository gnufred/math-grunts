import { wireText } from '../shared/i18n/wire-text.ts';
import type { WireTextKey } from '../shared/i18n/wire-text.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import { BRANCH_DURATION_SCALE, BRANCH_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION } from '../shared/flight-path.ts';
import type { DebrisPlacement, EnemyKind, PassageView, PickupView, Route } from '../shared/model.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import { TUNNEL_HALF_WIDTH } from '../shared/track-layout.ts';
import { DIFFICULTIES, difficultyAfterChoice } from './difficulty.ts';
import type { Difficulty, Hazard } from './difficulty.ts';
import { pick } from './random.ts';
import type { Random } from './random.ts';
import type { StoryBeat } from './story.ts';

export interface TravelStep { kind: 'travel'; id: string; label: string; seconds: number; pickups: PickupView[]; debris?: DebrisPlacement[] }
export interface ForkStep { kind: 'fork'; id: string; label: string; bomb?: boolean }
export type CourseStep = TravelStep | ForkStep
  | { kind: 'dialogue'; beat: StoryBeat }
  | { kind: 'dialogue'; beat: 'easter-egg'; id: string }
  | { kind: 'combat'; id: string; label: string; enemy: EnemyKind; escort?: EnemyKind }
  | { kind: 'magnetic'; id: string; label: string }
  | { kind: 'side'; id: string; label: string; seconds: number }
  | { kind: 'finish' };

// Solo and crew records can move independently when their times stop being comparable.
export const COURSE_RECORD_VERSION = { solo: 12, crew: 14 } as const;

const GALLERY = { kind: 'side', id: 'seizure-gallery', label: wireText('mode.sideShooter'), seconds: SIDE_SECONDS } as const;
const SPRINT = { kind: 'magnetic', id: 'magnetic-sprint', label: wireText('mode.magneticSprint') } as const;

export function planContract(random: Random, format: ContractFormat = 'mixed'): CourseStep[] {
  // A standalone run schedules the same stage the mixed contract does.
  if (format === 'race') return [SPRINT];
  if (format === 'side-shooter') return [GALLERY];

  // The seed swaps the patrol lead with the enforcer guarding Compounding Error on higher grades.
  const [impound, arbitration] = random() < 0.5 ? ['goose', 'auditor'] as const : ['auditor', 'goose'] as const;
  // Give the crew one aside before a fight, at a different point on some runs.
  const easterEggAfterIntake = random() < 0.5;
  return [
    { kind: 'dialogue', beat: 'launch' },
    { kind: 'travel', id: 'intake', label: wireText('stage.intake'), seconds: 8, pickups: [
      { x: -3.8, at: 5.5, item: 1 }, { x: 3.8, at: 5.5, item: 2 },
    ] },
    ...(easterEggAfterIntake ? [{ kind: 'dialogue', beat: 'easter-egg', id: 'intake' } as const] : []),
    { kind: 'combat', id: 'inspection', label: wireText('stage.inspection'), enemy: 'auditor' },
    { kind: 'fork', id: 'junction', label: wireText('stage.overflowJunction') },
    { kind: 'combat', id: 'canteen', label: wireText('stage.foodCourt'), enemy: 'warden' },
    { kind: 'dialogue', beat: 'salvage' },
    { kind: 'fork', id: 'salvage-junction', label: wireText('stage.salvageJunction'), bomb: true },
    ...(!easterEggAfterIntake ? [{ kind: 'dialogue', beat: 'easter-egg', id: 'impound' } as const] : []),
    { kind: 'combat', id: 'impound', label: wireText('stage.impound'), enemy: impound, escort: 'printer' },
    { kind: 'fork', id: 'maintenance-junction', label: wireText('stage.maintenanceJunction') },
    { kind: 'combat', id: 'arbitration', label: wireText('stage.arbitration'), enemy: 'compound', escort: arbitration },
    { kind: 'dialogue', beat: 'boss' },
    { kind: 'fork', id: 'property-junction', label: wireText('stage.propertyJunction') },
    // Both minigames inherit the final choice, so each can reach grade five.
    ...(format === 'mixed' ? [GALLERY, SPRINT] : []),
    { kind: 'combat', id: 'joint-property', label: wireText('stage.jointProperty'), enemy: 'moon' },
    { kind: 'dialogue', beat: 'exit' },
    { kind: 'travel', id: 'egress', label: wireText('stage.exit'), seconds: 4, pickups: [] },
    { kind: 'finish' },
  ];
}

export const ROUTE_NAME_KEYS = { bypass: 'passage.name.bypass', pressure: 'passage.name.pressure' } as const satisfies Record<Route, WireTextKey>;

export interface PassagePlan {
  difficulty: Difficulty;
  layout: PassageLayout;
  view: PassageView;
  travel: TravelStep;
}

const PASSAGE_LAYOUTS = [
  { id: 'staggered', scrap: { at: 1.03, x: 3.45, y: -0.75 }, pillar: { at: 1.98, x: 1.68 },
    canister: { at: 2.77, x: -1.42, y: 0.37 }, gearLane: 3.25, gearShift: 0 },
  { id: 'overhead', scrap: { at: 1.13, x: 2.95, y: 2.12 }, pillar: { at: 2.76, x: -1.72 },
    canister: { at: 1.99, x: 1.12, y: 1.78 }, gearLane: 2.85, gearShift: -0.38 },
  { id: 'crossing', scrap: { at: 1.90, x: -3.73, y: 0.16 }, pillar: { at: 1.07, x: 1.86 },
    canister: { at: 2.72, x: 1.45, y: -0.96 }, gearLane: 3.62, gearShift: 0.33 },
] as const;

type PassagePattern = (typeof PASSAGE_LAYOUTS)[number];
type PassageLayout = PassagePattern['id'];
const FIXED_HAZARD_TIMES = { 'roll-gate': 3.87, 'floor-beam': 4.62, 'ceiling-beam': 5.38 };

// Passage layouts measure offsets from the split. Stretch them with the branch to spread out encounters.
function passageTime(offset: number): number {
  return PORTAL_AFTER_DECISION + offset * BRANCH_DURATION_SCALE;
}

function placeHazard(hazard: Exclude<Hazard, 'mines'>, layout: PassagePattern, side: number, width: number, difficulty: Difficulty,
  random: Random): DebrisPlacement {
  const timingJitter = (random() - 0.5) * 0.17;
  const offset = (random() - 0.5) * 0.44;
  if (hazard === 'scrap' || hazard === 'canister') {
    const shape = layout[hazard];
    return { kind: hazard, at: passageTime(shape.at + timingJitter), x: side * (shape.x + offset), y: shape.y + offset * 0.5,
      radius: hazard === 'scrap' ? 0.76 : 0.89 };
  }
  if (hazard === 'pillar') {
    return { kind: hazard, at: passageTime(layout.pillar.at + timingJitter), x: side * (layout.pillar.x + offset),
      y: 1.85, halfSize: { x: 0.89, y: 4.55, z: 0.68 } };
  }
  const at = passageTime(FIXED_HAZARD_TIMES[hazard] + timingJitter);
  const beamHalfWidth = width * TUNNEL_HALF_WIDTH + 0.08;
  switch (hazard) {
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

function passageMines(side: number, random: Random): DebrisPlacement[] {
  // Keep the mines between existing obstacles. The high mine leaves the
  // center lane and its roll-gate approach open.
  return [
    { kind: 'mine', radius: MINE_RADIUS, at: passageTime(0.62),
      x: side * (0.32 + random() * 0.40), y: -0.48 },
    { kind: 'mine', radius: MINE_RADIUS, at: passageTime(3.28),
      x: -side * (1.3 + random() * 0.60), y: 3.32 },
  ];
}

export function planPassage(fork: ForkStep, current: Difficulty, route: Route, random: Random,
  layout = pick(random, PASSAGE_LAYOUTS)): PassagePlan {
  const difficulty = difficultyAfterChoice(current, route);
  const { mouthWidth, width, hazardLabel, hazards } = DIFFICULTIES[difficulty];
  const side = random() < 0.5 ? -1 : 1;
  const debris = hazards.flatMap(hazard => hazard === 'mines' ? passageMines(side, random) :
    [placeHazard(hazard, layout, side, width, difficulty, random)]).sort((a, b) => a.at - b.at);
  const mergeAt = PORTAL_AFTER_DECISION + BRANCH_SECONDS;
  // On the narrowest grades, pilots pick up gear after the walls open at the merge.
  const at = difficulty >= 4 ? mergeAt + 0.45 + layout.gearShift * 0.3 : passageTime(5.02 + layout.gearShift);
  const pickups: PickupView[] = [
    { x: -layout.gearLane, at, item: 1 }, { x: layout.gearLane, at, item: difficulty >= 2 ? 3 : 2 },
  ];
  if (fork.bomb) pickups.push({ x: 0, at, item: 'bomb' });
  return {
    difficulty, layout: layout.id, view: { mouthWidth, width, hazardLabel },
    travel: { kind: 'travel', id: `${fork.id}-${route}`, label: wireText(ROUTE_NAME_KEYS[route]),
      seconds: mergeAt + MERGE_EXIT_SECONDS, pickups, debris },
  };
}

export function planJunction(fork: ForkStep, difficulty: Difficulty, previous: PassageLayout | undefined,
  random: Random): Record<Route, PassagePlan> {
  const options = PASSAGE_LAYOUTS.filter(layout => layout.id !== previous);
  const bypass = pick(random, options);
  const pressure = pick(random, options.filter(layout => layout !== bypass));
  return {
    bypass: planPassage(fork, difficulty, 'bypass', random, bypass),
    pressure: planPassage(fork, difficulty, 'pressure', random, pressure),
  };
}
