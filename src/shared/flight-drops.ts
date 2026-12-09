import { clamp } from './model.ts';
import type { FlightDrop, RailPoint } from './model.ts';

const SCATTER_SECONDS = 0.56;

export function scatteredDropPosition(drop: FlightDrop, time: number, anchor: number): RailPoint {
  const age = clamp((time - drop.releasedAt) / SCATTER_SECONDS, 0, 1);
  const scatter = age ** 2 * (3 - 2 * age);
  const { origin, landing } = drop;
  return {
    x: origin.x + (landing.x - origin.x) * scatter,
    y: origin.y + (landing.y - origin.y) * scatter + 0.6 * Math.sin(Math.PI * age),
    station: anchor + origin.depth + (landing.depth - origin.depth) * scatter,
  };
}
