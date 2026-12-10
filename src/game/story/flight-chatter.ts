import { issStationAlongTrack, withinIssFlyby } from '../../shared/earth-station.ts';
import { trackDistance } from '../../shared/flight-path.ts';
import type { StoryLine, TrackView } from '../../shared/model.ts';
import type { TravelStep } from '../course.ts';
import { ISS_FLYBY } from './earth.ts';

const FLIGHT_ASIDE_SECONDS = 3.2;

export function flightChatter(step: TravelStep, age: number, time: number, track: TrackView): StoryLine | undefined {
  const fork = track.junctions.at(-1);
  if (fork?.landmark === 'iss' && fork.route) {
    const station = issStationAlongTrack(track);
    if (station !== undefined && withinIssFlyby(station - trackDistance(time, track))) return ISS_FLYBY;
  }

  if (!step.flightAside || !step.upgradeGate) return;
  const sinceGate = age - step.upgradeGate.at;
  if (sinceGate > 0 && sinceGate < FLIGHT_ASIDE_SECONDS) return step.flightAside;
  return undefined;
}
