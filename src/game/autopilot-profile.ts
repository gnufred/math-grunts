import { clamp } from '../shared/model.ts';
import type { AutopilotCompetency, PilotId } from '../shared/model.ts';
import type { Random } from './random.ts';

const APTITUDE = { vesper: 0.35, tali: 0.15, molt: -0.3, general: 0.25 } satisfies Record<PilotId, number>;

export function rollCompetency(pilot: PilotId, random: Random): AutopilotCompetency {
  // Two draws put most crews near the middle, with room for a good or rough run.
  return clamp(Math.round(1 + (random() + random()) * 2 + APTITUDE[pilot]), 1, 5) as AutopilotCompetency;
}

export function autopilotProfile(rating: AutopilotCompetency) {
  const skill = (rating - 1) / 4;
  return {
    accuracy: 0.72 + skill * 0.23,
    tunnelThink: 6.5 - skill * 3.2,
    quickThink: 3.4 - skill * 1.65,
    lookAhead: 1.08 + skill * 1.28,
    steeringGain: 0.95 + skill * 0.76,
    raceThrottle: 0.15 + skill * 0.4,
  };
}

export type FlightProfile = ReturnType<typeof autopilotProfile>;
