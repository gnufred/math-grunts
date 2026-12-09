import { wireText } from '../shared/i18n/wire-text.ts';
import { CONTRACT_GRADES, includesMathTunnel } from '../shared/contract-format.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import type { DebrisPlacement, Difficulty, EnemyKind } from '../shared/model.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import { planIntake } from './navigation-rooms.ts';
import type { WeaponRow } from './pickups.ts';
import { randomFor } from './random.ts';
import type { StoryBeat } from './story.ts';

export interface TravelStep {
  kind: 'travel';
  id: string;
  label: string;
  seconds: number;
  weaponRow?: WeaponRow;
  debris?: DebrisPlacement[];
}
export interface ForkStep { kind: 'fork'; id: string; label: string }
export type CourseStep = TravelStep | ForkStep
  | { kind: 'dialogue'; beat: StoryBeat }
  | { kind: 'dialogue'; beat: 'easter-egg'; id: string }
  | { kind: 'combat'; id: string; label: string; enemy: EnemyKind; escort?: EnemyKind }
  | { kind: 'magnetic'; id: string; label: string; grade?: Difficulty }
  | { kind: 'side'; id: string; label: string; seconds: number; grade?: Difficulty }
  | { kind: 'finish' };

// Earlier weapon pickups and shorter low-grade passages change comparable times.
export const COURSE_RECORD_VERSION = 20;

const GALLERY = { kind: 'side', id: 'seizure-gallery', label: wireText('mode.sideShooter'), seconds: SIDE_SECONDS } as const;
const SPRINT = { kind: 'magnetic', id: 'magnetic-sprint', label: wireText('mode.magneticSprint') } as const;

export function countRooms(steps: readonly CourseStep[]): number {
  // A fork owns its later branch. Dialogue and recovery use the surrounding
  // course schedule without adding rooms to it.
  return steps.filter(step => step.kind !== 'dialogue' && step.kind !== 'finish').length;
}

export function planContract(seed: number, format: ContractFormat = 'mixed'): CourseStep[] {
  if (!includesMathTunnel(format)) {
    const room = format === 'race' ? SPRINT : GALLERY;
    // The opening room keeps its original seed and checkpoint. Later
    // rooms get their own layouts and explicitly set the next grade.
    return CONTRACT_GRADES.map(grade => ({ ...room, id: grade === 1 ? room.id : `${room.id}-${grade}`, grade }));
  }

  const random = randomFor(seed, 'contract');
  // The seed swaps the patrol lead with the enforcer guarding Compounding Error on higher grades.
  const [impound, arbitration] = random() < 0.5 ? ['goose', 'auditor'] as const : ['auditor', 'goose'] as const;
  // Give the crew one aside before a fight, at a different point on some runs.
  const easterEggAfterIntake = random() < 0.5;
  return [
    { kind: 'dialogue', beat: 'launch' },
    planIntake(seed),
    ...(easterEggAfterIntake ? [{ kind: 'dialogue', beat: 'easter-egg', id: 'intake' } as const] : []),
    { kind: 'combat', id: 'inspection', label: wireText('stage.inspection'), enemy: 'auditor' },
    { kind: 'fork', id: 'junction', label: wireText('stage.overflowJunction') },
    { kind: 'combat', id: 'canteen', label: wireText('stage.foodCourt'), enemy: 'warden' },
    { kind: 'dialogue', beat: 'salvage' },
    { kind: 'fork', id: 'salvage-junction', label: wireText('stage.salvageJunction') },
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
    { kind: 'travel', id: 'egress', label: wireText('stage.exit'), seconds: 2.45 },
    { kind: 'finish' },
  ];
}
