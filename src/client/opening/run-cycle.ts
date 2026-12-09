import { clamp } from '../../shared/model.ts';

const CYCLE_SECONDS = 0.62;
const CONTACT = 0.46;
const ANKLE_HEIGHT = 0.12;
export const RUN_SPEED = 3.25;
export const THIGH = 0.47;
export const SHIN = 0.46;

export interface LegPose {
  thigh: number;
  knee: number;
  ankle: number;
}

function foot(phase: number, stride: number): { forward: number; height: number; pitch: number } {
  // The foot moves backward by exactly the travel speed during contact.
  // Swing accelerates into the next placement and clears the deck.
  if (phase < CONTACT) return { forward: stride * (0.5 - phase / CONTACT), height: ANKLE_HEIGHT, pitch: 0 };
  const swing = (phase - CONTACT) / (1 - CONTACT);
  const ease = swing * swing * (3 - 2 * swing);
  return {
    forward: stride * (ease - 0.5),
    height: ANKLE_HEIGHT + 0.24 * Math.sin(swing * Math.PI),
    pitch: 0.25 * Math.sin(swing * Math.PI * 2),
  };
}

function leg(phase: number, hips: number, contactDistance: number): LegPose {
  const { forward, height, pitch } = foot(phase, contactDistance);
  const drop = hips - height;
  const distance = Math.min(Math.hypot(drop, forward), THIGH + SHIN - 1e-4);
  const angle = Math.atan2(forward, drop);
  const thigh = -(angle + Math.acos(clamp((THIGH ** 2 + distance ** 2 - SHIN ** 2) / (2 * THIGH * distance), -1, 1)));
  const knee = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - distance ** 2) / (2 * THIGH * SHIN), -1, 1));
  return { thigh, knee, ankle: pitch - thigh - knee };
}

export function runningPose(age: number, offset: number, bounce: number, scale: number) {
  const left = (age / CYCLE_SECONDS + offset) % 1;
  const right = (left + 0.5) % 1;
  const beat = left * Math.PI * 2;
  const stride = Math.cos(beat);
  const sway = Math.sin(beat);
  const hips = 0.877 + Math.cos(beat * 2 + 0.3) * bounce;
  const contactDistance = RUN_SPEED * CYCLE_SECONDS * CONTACT / scale;
  return {
    hips, stride, sway, head: Math.sin(beat * 2) * bounce,
    legs: [leg(left, hips, contactDistance), leg(right, hips, contactDistance)],
  };
}
