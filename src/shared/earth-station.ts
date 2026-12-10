import { trackDistance } from './flight-path.ts';
import type { TrackView } from './model.ts';

export function issStationAlongTrack(track: TrackView): number | undefined {
  const flyby = track.junctions.find(junction => junction.landmark === 'iss');
  return flyby ? trackDistance(flyby.splitAt, track) + 32 : undefined;
}

export function withinIssFlyby(ahead: number): boolean {
  return ahead > -8 && ahead < 108;
}
