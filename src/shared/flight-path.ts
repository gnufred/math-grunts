import { clamp } from './model.ts';
import type { TrackView } from './model.ts';
import { MAGNETIC_LENGTH } from './magnetic-track.ts';

export const FORWARD_SPEED = 11;
export const JUNCTION_SECONDS = 3.25;
export const PORTAL_AFTER_DECISION = 1.25;
export const BRANCH_DURATION_SCALE = 1.5;
export const BRANCH_SECONDS = 5.65 * BRANCH_DURATION_SCALE;
export const MERGE_EXIT_SECONDS = 0.85;

const JUNCTION = { seconds: JUNCTION_SECONDS + PORTAL_AFTER_DECISION, speed: 42 };
const MERGE = { seconds: 2.25, speed: 29 };
const RAMP = 1;
const RELEASE = 0.8;

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function integral(t: number): number {
  return t * t * t * (1 - 0.5 * t);
}

function gainedDistance(time: number, mouth: number, approach: typeof JUNCTION): number {
  const age = time - (mouth - approach.seconds);
  const ramp = clamp(age / RAMP, 0, 1);
  const hold = clamp(age - RAMP, 0, approach.seconds - RAMP);
  const release = clamp((time - mouth) / RELEASE, 0, 1);
  return (approach.speed - FORWARD_SPEED) * (RAMP * integral(ramp) + hold + RELEASE * (release - integral(release)));
}

// Integrate the throttle curve from absolute race time. The server and
// renderer get the same position even with different tick or frame rates.
export function trackDistance(time: number, track?: TrackView): number {
  let distance = time * FORWARD_SPEED;
  for (const junction of track?.junctions ?? []) {
    distance += gainedDistance(time, junction.splitAt, JUNCTION) + gainedDistance(time, junction.mergeAt, MERGE);
  }
  const magnetic = track?.magnetic;
  if (magnetic?.exitAt != null && time >= magnetic.exitAt) {
    // Inside the sprint each ship has its own station. After the turnout,
    // replace the ordinary rail distance with the length they actually flew.
    distance += MAGNETIC_LENGTH - (magnetic.exitAt - magnetic.startAt) * FORWARD_SPEED;
  }
  return distance;
}

function addedSpeed(time: number, mouth: number, approach: typeof JUNCTION): number {
  const ramp = clamp((time - (mouth - approach.seconds)) / RAMP, 0, 1);
  const release = clamp((time - mouth) / RELEASE, 0, 1);
  return (approach.speed - FORWARD_SPEED) * smooth(ramp) * (1 - smooth(release));
}

export function trackSpeed(time: number, track?: TrackView): number {
  let speed = FORWARD_SPEED;
  for (const junction of track?.junctions ?? []) {
    speed += addedSpeed(time, junction.splitAt, JUNCTION) + addedSpeed(time, junction.mergeAt, MERGE);
  }
  return speed;
}
