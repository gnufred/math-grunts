import { clamp } from './model.ts';
import type { TrackView } from './model.ts';

export const FORWARD_SPEED = 11;
export const JUNCTION_SECONDS = 3.25;
export const PORTAL_AFTER_DECISION = 1.25;
export const MERGE_APPROACH_SECONDS = 6.6;

const JUNCTION = { seconds: JUNCTION_SECONDS + PORTAL_AFTER_DECISION, speed: 42 };
const MERGE = { seconds: MERGE_APPROACH_SECONDS, speed: 29 };
const RAMP = 1;
const RELEASE = 0.8;

export const SPLIT_APPROACH_DISTANCE = JUNCTION.speed * PORTAL_AFTER_DECISION;

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function integral(t: number): number {
  return t * t * t * (1 - 0.5 * t);
}

function gainedDistance(time: number, mouth: number | null, approach: typeof JUNCTION): number {
  if (mouth === null) return 0;
  const age = time - (mouth - approach.seconds);
  const ramp = clamp(age / RAMP, 0, 1);
  const hold = clamp(age - RAMP, 0, approach.seconds - RAMP);
  const release = clamp((time - mouth) / RELEASE, 0, 1);
  return (approach.speed - FORWARD_SPEED) * (RAMP * integral(ramp) + hold + RELEASE * (release - integral(release)));
}

// Integrate the throttle curve from absolute race time. The server and
// renderer get the same position even with different tick or frame rates.
export function trackDistance(time: number, track?: TrackView): number {
  return time * FORWARD_SPEED + gainedDistance(time, track?.splitAt ?? null, JUNCTION) +
    gainedDistance(time, track?.mergeAt ?? null, MERGE);
}

function addedSpeed(time: number, mouth: number | null, approach: typeof JUNCTION): number {
  if (mouth === null) return 0;
  const ramp = clamp((time - (mouth - approach.seconds)) / RAMP, 0, 1);
  const release = clamp((time - mouth) / RELEASE, 0, 1);
  return (approach.speed - FORWARD_SPEED) * smooth(ramp) * (1 - smooth(release));
}

export function trackSpeed(time: number, track?: TrackView): number {
  return FORWARD_SPEED + addedSpeed(time, track?.splitAt ?? null, JUNCTION) + addedSpeed(time, track?.mergeAt ?? null, MERGE);
}
