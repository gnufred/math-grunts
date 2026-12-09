import type { DebrisPlacement, EnemyKind, PickupView, Route } from '../shared/model.ts';
import { JUNCTION_SECONDS } from '../shared/flight-path.ts';
import type { StoryBeat } from './story.ts';

export type CourseStep =
  | { kind: 'dialogue'; beat: StoryBeat }
  | { kind: 'travel' | 'fork'; id: string; label: string; seconds: number; pickups: PickupView[]; debris?: DebrisPlacement[] }
  | { kind: 'combat'; id: string; label: string; enemies: EnemyKind[] }
  | { kind: 'branch' }
  | { kind: 'finish' };

// Clean stretches separate combat, docking choices, and dialogue. A combat
// stretch keeps scrolling until it clears, so shooting faster changes the time
// without giving any pilot a separate throttle or a separate spot on the rail.
export const INTRO: CourseStep[] = [
  { kind: 'dialogue', beat: 'launch' },
  { kind: 'travel', id: 'intake', label: 'Sewage Intake', seconds: 8, pickups: [
    { x: -3.8, at: 5.5, item: 1 }, { x: 3.8, at: 5.5, item: 2 },
  ] },
  { kind: 'combat', id: 'inspection', label: 'Entry Inspection', enemies: ['auditor'] },
  { kind: 'fork', id: 'junction', label: 'Overflow Junction', seconds: JUNCTION_SECONDS, pickups: [] },
  { kind: 'branch' },
];

export const BRANCHES: Record<Route, CourseStep[]> = {
  bypass: [
    { kind: 'travel', id: 'bypass', label: 'Flood Bypass', seconds: 10,
      pickups: [{ x: 3.8, at: 4.8, item: 'shield' }, { x: -3.8, at: 6.5, item: 1 }, { x: 3.8, at: 6.5, item: 2 }],
      debris: [
        { at: 3.9, x: -3.45, y: -0.38, radius: 0.83, kind: 'scrap' },
        { at: 8.15, x: 1.15, y: 1.05, radius: 0.95, kind: 'canister' },
      ],
    },
    { kind: 'combat', id: 'canteen', label: 'Unlicensed Food Court', enemies: ['printer'] },
  ],
  pressure: [
    { kind: 'travel', id: 'pressure', label: 'Pressure Line', seconds: 5,
      // The charge sits past the mouth and before the canister. Give the
      // pilot a gap to cross the lane or climb before the debris plane.
      pickups: [{ x: -3.8, at: 1.95, item: 'shield' }, { x: -3.8, at: 3.6, item: 2 }, { x: 3.8, at: 3.6, item: 3 }],
      debris: [
        { at: 2.75, x: -3.2, y: -0.18, radius: 0.92, kind: 'canister' },
        { at: 4.65, x: 0.35, y: 0.07, radius: 0.83, kind: 'scrap' },
      ],
    },
    { kind: 'combat', id: 'compression', label: 'Pressure Crew', enemies: ['printer', 'goose'] },
  ],
};

export const EXIT: CourseStep[] = [
  { kind: 'dialogue', beat: 'salvage' },
  { kind: 'travel', id: 'salvage', label: 'Salvage Conveyor', seconds: 8.5,
    pickups: [
      { x: -3.8, at: 3.95, item: 'shield' },
      { x: -3.8, at: 5.5, item: 1 }, { x: 0, at: 5.5, item: 'bomb' }, { x: 3.8, at: 5.5, item: 3 },
    ],
    debris: [
      { at: 2.55, x: -3.7, y: 0.35, radius: 0.9, kind: 'scrap' },
      { at: 7.15, x: 0, y: -0.05, radius: 1.03, kind: 'canister' },
    ],
  },
  { kind: 'combat', id: 'impound', label: 'Impound Patrol', enemies: ['goose', 'auditor'] },
  { kind: 'dialogue', beat: 'boss' },
  { kind: 'travel', id: 'approach', label: 'Joint Property Approach', seconds: 5.5,
    pickups: [
      { x: -3.8, at: 3.5, item: 1 }, { x: 0, at: 3.5, item: 2 }, { x: 3.8, at: 3.5, item: 3 },
      { x: 3.8, at: 4.75, item: 'shield' },
    ],
    debris: [{ at: 2.3, x: 3.5, y: 0.04, radius: 0.78, kind: 'scrap' }],
  },
  { kind: 'combat', id: 'joint-property', label: 'Joint Property', enemies: ['moon'] },
  { kind: 'dialogue', beat: 'exit' },
  { kind: 'travel', id: 'egress', label: 'Salvage Exit', seconds: 4, pickups: [] },
  { kind: 'finish' },
];
