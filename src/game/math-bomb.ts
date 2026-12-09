import type { ContractFormat } from '../shared/contract-format.ts';
import { bombDropPosition } from '../shared/math-bomb.ts';
import type { BombDrop } from '../shared/math-bomb.ts';
import { clamp } from '../shared/model.ts';
import type { RailPoint } from '../shared/model.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { flightPoint, movingBoxContact } from './collision.ts';
import { pick, randomFor } from './random.ts';
import type { PilotSweep } from './side-shooter.ts';

export const BOMB_DROP_MAX_AGE = 3.5;
const PICKUP_REACH = { x: 1.65, y: 1.08, distance: 1.9 };

export function bombWreckStage(seed: number, format: ContractFormat): string | null {
  if (format === 'race') return null;
  if (format === 'earth-orbit') return pick(randomFor(seed, 'earth:bomb-wreck'), ['earth-relay', 'earth-crossfire', 'earth-harvester-line']);
  if (format === 'side-shooter') return 'seizure-gallery';
  return pick(randomFor(seed, 'math-bomb:wreck'), ['inspection', 'impound']);
}

export function scatterBombPod(id: number, wreck: RailPoint, time: number, rail: number, gallery: boolean): BombDrop {
  return {
    id, releasedAt: time, anchor: rail,
    origin: { x: wreck.x, y: wreck.y, depth: wreck.station - rail },
    landing: {
      x: gallery ? 0 : (Math.sign(wreck.x) || 1) * 2.1,
      y: gallery ? clamp(wreck.y, -1.25, 2.7) : 0.9,
      depth: clamp(wreck.station - rail + 2.5, 18, 30),
    },
  };
}

export function bombPodContact(drop: BombDrop, sweep: PilotSweep, start: number, end: number, marks: Landmarks): number | null {
  const before = bombDropPosition(drop, start);
  const after = bombDropPosition(drop, end);
  return movingBoxContact(sweep.from, sweep.to, flightPoint(before, before.station, marks),
    flightPoint(after, after.station, marks), PICKUP_REACH);
}
