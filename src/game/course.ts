import { isEarthContract } from '../shared/campaign.ts';
import type { CampaignRoom, PlannedCampaignLevel } from '../shared/campaign-plan.ts';
import { wireText } from '../shared/i18n/wire-text.ts';
import { CONTRACT_GRADES } from '../shared/contract-format.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import type { DebrisPlacement, Difficulty, EnemyKind, StoryLine } from '../shared/model.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import { GALLERY_VARIANTS } from './gallery-layouts.ts';
import type { GalleryVariant } from './gallery-layouts.ts';
import { planIntake } from './navigation-rooms.ts';
import type { UpgradeGate } from './upgrade-gates.ts';
import type { UpgradeLimits } from '../shared/upgrades.ts';
import { planCampaign } from './campaign-course.ts';
import { integer, randomFor } from './random.ts';
import { SPRINT_VARIANTS } from './sprint-layouts.ts';
import type { SprintVariant } from './sprint-layouts.ts';
import type { StoryBeat } from './story.ts';
import type { EarthMiniboss } from './story/earth.ts';

interface RoomStep {
  id: string;
  label: string;
  campaign?: CampaignRoom;
}
export interface TravelStep extends RoomStep {
  kind: 'travel';
  seconds: number;
  upgradeGate?: UpgradeGate;
  hazardSeconds?: number;
  debris?: DebrisPlacement[];
  flightAside?: StoryLine;
}
export interface ForkStep extends RoomStep {
  kind: 'fork';
  mergeUpgrade?: UpgradeLimits;
  landmark?: 'iss';
  nextRoom?: { label: string; kind: 'magnetic' | 'side' | 'combat' | 'fast-math' };
}
export interface SprintStep extends RoomStep { kind: 'magnetic'; layout: SprintVariant; grade?: Difficulty }
export interface GalleryStep extends RoomStep { kind: 'side'; layout: GalleryVariant; grade?: Difficulty; seconds: number }
export interface FastMathStep extends RoomStep { kind: 'fast-math'; seconds: number; level: PlannedCampaignLevel }
export interface DepartureStep { kind: 'departure'; id: string; label: string }
export interface CombatStep extends RoomStep {
  kind: 'combat';
  enemy: EnemyKind;
  escort?: { kind: EnemyKind; from: Difficulty; reinforcement?: EnemyKind };
}
export type CourseRoomStep = TravelStep | ForkStep | SprintStep | GalleryStep | CombatStep | FastMathStep;
export type DialogueStep =
  | { kind: 'dialogue'; beat: StoryBeat | 'earth-launch' }
  | { kind: 'dialogue'; beat: 'earth-midpoint'; miniboss: EarthMiniboss };
export type CourseStep = CourseRoomStep | DepartureStep | DialogueStep
  | { kind: 'dialogue'; beat: 'easter-egg'; id: string }
  | { kind: 'finish' };

export const COURSE_RECORD_VERSION = 27;

function layoutOrder<T>(seed: number, stream: string, variants: readonly T[]): T[] {
  const random = randomFor(seed, stream);
  const remaining = [...variants];
  return variants.map(() => remaining.splice(integer(random, 0, remaining.length - 1), 1)[0]);
}

function sprintRoom(grade: Difficulty, layout: SprintVariant): SprintStep {
  return { kind: 'magnetic', id: grade === 1 ? 'magnetic-sprint' : `magnetic-sprint-${grade}`,
    label: wireText(layout), layout, grade };
}

function galleryRoom(grade: Difficulty, layout: GalleryVariant): GalleryStep {
  return { kind: 'side', id: grade === 1 ? 'seizure-gallery' : `seizure-gallery-${grade}`,
    label: wireText(layout), layout, grade, seconds: SIDE_SECONDS };
}

export function countRooms(steps: readonly CourseStep[]): number {
  // A fork owns its later branch. Dialogue and recovery use the surrounding
  // course schedule without adding rooms to it.
  return steps.filter(step => step.kind !== 'dialogue' && step.kind !== 'finish' && step.kind !== 'departure').length;
}

export function planContract(seed: number, format: ContractFormat = 'mixed'): CourseStep[] {
  if (isEarthContract(format)) return planCampaign(seed, 2);
  if (format === 'mixed') return planCampaign(seed, 1);
  if (format === 'race') {
    const layouts = layoutOrder(seed, 'contract:sprint-order', SPRINT_VARIANTS);
    return CONTRACT_GRADES.map((grade, index) => sprintRoom(grade, layouts[index]));
  }
  if (format === 'side-shooter') {
    const layouts = layoutOrder(seed, 'contract:gallery-order', GALLERY_VARIANTS);
    return CONTRACT_GRADES.map((grade, index) => galleryRoom(grade, layouts[index]));
  }

  const random = randomFor(seed, 'contract');
  // The seed swaps the patrol lead with the enforcer guarding Compounding Error on higher grades.
  const [impound, arbitration] = random() < 0.5 ? ['goose', 'auditor'] as const : ['auditor', 'goose'] as const;
  // Give the crew one aside before a fight, at a different point on some runs.
  const earlyEasterEgg = random() < 0.5;
  return [
    { kind: 'dialogue', beat: 'launch' },
    planIntake(seed),
    ...(earlyEasterEgg ? [{ kind: 'dialogue', beat: 'easter-egg', id: 'intake' } as const] : []),
    { kind: 'combat', id: 'inspection', label: wireText('stage.inspection'), enemy: 'auditor' },
    { kind: 'fork', id: 'junction', label: wireText('stage.overflowJunction') },
    { kind: 'combat', id: 'canteen', label: wireText('stage.foodCourt'), enemy: 'warden' },
    { kind: 'dialogue', beat: 'salvage' },
    { kind: 'fork', id: 'salvage-junction', label: wireText('stage.salvageJunction') },
    ...(!earlyEasterEgg ? [{ kind: 'dialogue', beat: 'easter-egg', id: 'impound' } as const] : []),
    { kind: 'combat', id: 'impound', label: wireText('stage.impound'), enemy: impound,
      escort: { kind: 'printer', from: 3, reinforcement: 'cutlet' } },
    { kind: 'fork', id: 'maintenance-junction', label: wireText('stage.maintenanceJunction') },
    { kind: 'combat', id: 'arbitration', label: wireText('stage.arbitration'), enemy: 'compound',
      escort: { kind: arbitration, from: 3 } },
    { kind: 'dialogue', beat: 'boss' },
    { kind: 'fork', id: 'property-junction', label: wireText('stage.propertyJunction') },
    { kind: 'combat', id: 'joint-property', label: wireText('stage.jointProperty'), enemy: 'moon' },
    { kind: 'dialogue', beat: 'exit' },
    { kind: 'travel', id: 'egress', label: wireText('stage.exit'), seconds: 2.45 },
    { kind: 'finish' },
  ];
}
