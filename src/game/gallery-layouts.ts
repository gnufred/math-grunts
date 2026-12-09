import type { MathBossKind } from '../shared/boss-encounters.ts';
import type { EnemyKind } from '../shared/model.ts';

export type PatrolKind = Exclude<EnemyKind, MathBossKind>;

export interface PatrolPlan {
  at: number;
  kind: PatrolKind;
  y: number;
  spacing?: number;
  maneuver?: 'climb' | 'dive' | 'weave';
}

interface GalleryLayout {
  scrapHigh: boolean;
  shift: number;
  patrols: readonly PatrolPlan[];
}

export const GALLERY_LAYOUTS = {
  'stage.galleryDive': { scrapHigh: false, shift: 0, patrols: [
    { at: 2.85, kind: 'goose', y: 3.25, maneuver: 'dive' },
    { at: 4.35, kind: 'auditor', y: -1.35 },
    { at: 6.15, kind: 'printer', y: 0.6 },
    { at: 8.50, kind: 'goose', y: 3.35 },
    { at: 9.95, kind: 'auditor', y: 3.15, maneuver: 'dive' },
  ] },
  'stage.galleryCheckpoint': { scrapHigh: true, shift: 0.38, patrols: [
    { at: 2.95, kind: 'auditor', y: -1.6 },
    { at: 3.37, kind: 'goose', y: 3.65, maneuver: 'dive', spacing: -2 },
    { at: 5.85, kind: 'printer', y: 2.35 },
    { at: 8.02, kind: 'auditor', y: 2.85, maneuver: 'dive' },
    { at: 9.38, kind: 'goose', y: -1.65, maneuver: 'climb' },
  ] },
  'stage.galleryStagger': { scrapHigh: false, shift: -0.44, patrols: [
    { at: 2.65, kind: 'auditor', y: 2.95 },
    { at: 4.06, kind: 'printer', y: -1.45 },
    { at: 5.70, kind: 'goose', y: 0.35, maneuver: 'climb' },
    { at: 8.62, kind: 'goose', y: 3.4, maneuver: 'dive' },
    { at: 9.05, kind: 'auditor', y: -1.1, spacing: -3 },
  ] },
  'stage.galleryCrossfire': { scrapHigh: true, shift: -0.22, patrols: [
    { at: 2.85, kind: 'auditor', y: -1.65, maneuver: 'climb' },
    { at: 3.2, kind: 'goose', y: 3.65, maneuver: 'dive', spacing: -2 },
    { at: 5.65, kind: 'goose', y: 1.15, maneuver: 'weave' },
    { at: 8.25, kind: 'printer', y: -1.38, maneuver: 'climb' },
    { at: 9.02, kind: 'auditor', y: 2.8, maneuver: 'dive' },
  ] },
  'stage.galleryLowSweep': { scrapHigh: false, shift: 0.48, patrols: [
    { at: 2.78, kind: 'goose', y: 0.7, maneuver: 'dive' },
    { at: 4.12, kind: 'printer', y: -1.4 },
    { at: 5.88, kind: 'auditor', y: -1.05, maneuver: 'weave', spacing: -3 },
    { at: 7.76, kind: 'cutlet', y: -1.5, maneuver: 'climb' },
    { at: 9.28, kind: 'goose', y: 3.25, maneuver: 'dive' },
  ] },
  'stage.galleryGuard': { scrapHigh: true, shift: 0.14, patrols: [
    { at: 2.66, kind: 'printer', y: 1.6 },
    { at: 3.83, kind: 'auditor', y: 0.05, maneuver: 'weave' },
    { at: 5.92, kind: 'goose', y: 2.45, maneuver: 'weave' },
    { at: 8.52, kind: 'auditor', y: -1.7, maneuver: 'climb', spacing: -2 },
    { at: 9.55, kind: 'printer', y: 2.18 },
  ] },
} as const satisfies Record<string, GalleryLayout>;

export type GalleryVariant = keyof typeof GALLERY_LAYOUTS;
export const GALLERY_VARIANTS = Object.keys(GALLERY_LAYOUTS) as GalleryVariant[];
