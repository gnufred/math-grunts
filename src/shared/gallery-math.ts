import type { SidePoint } from './side-shooter.ts';

export const GALLERY_POWER_DAMAGE = { 1: 10, 2: 14, 3: 18, 4: 24, 5: 30 } as const;
export type GalleryPower = keyof typeof GALLERY_POWER_DAMAGE;

export const GALLERY_START_POWER = 3;
export const GALLERY_MAX_POWER = 5;
export const GALLERY_MATH_DRIFT_SHARE = 0.25;
export const GALLERY_MATH_REACH = { x: 1.4, y: 0.84, distance: 1.8 } as const;
export const GALLERY_MATH_COLOR = '#e2bbff';
export const GALLERY_POWER_UP_COLOR = '#d9ff78';
export const GALLERY_POWER_DOWN_COLOR = '#ffbe82';

// A row drifts forward with the squad and crosses the cruising pilot at its
// scheduled station. Use the neutral rail position before adding a pilot's lead.
export function galleryMathStation(passStation: number, railStation: number): number {
  return passStation + (railStation - passStation) * GALLERY_MATH_DRIFT_SHARE;
}

export interface GalleryEquation {
  readonly id: number;
  readonly y: number;
  readonly text: string;
}

export interface GalleryMathRow {
  readonly station: number; // The planned crossing station, which also identifies the row.
  readonly cells: readonly [upper: GalleryEquation, lower: GalleryEquation];
}

export interface GalleryMathPickup extends SidePoint {
  readonly at: number;
  readonly power: GalleryPower;
  readonly upgrade: boolean;
  readonly equality: string;
}
