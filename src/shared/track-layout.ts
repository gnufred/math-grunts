import { clamp } from './model.ts';
import type { Route, TrackView } from './model.ts';
import { SPLIT_APPROACH_DISTANCE, trackDistance } from './flight-path.ts';

export const CELL_LENGTH = 16;
export const MOUTH_OFFSET = 10.6;
export const FLIGHT_CENTER_Y = -0.28;
export const TUNNEL_POINTS = [
  [-6, -2.95], [6, -2.95], [9.6, -0.9], [9.6, 4], [6.4, 6.1], [-6.4, 6.1], [-9.6, 4], [-9.6, -0.9],
] as const;
const CRUISE_OFFSET = 18.4;
export const MERGE_FLARE_DISTANCE = 34;
export const MERGE_TURN_DISTANCE = 44;
const FORK_TURN_DISTANCE = 52;

export type Channel = 'trunk' | Route;

export interface Landmarks {
  split: number | null;
  merge: number | null;
}

export interface ChannelProfile {
  x: number;
  width: number;
  spread: number;
}

export function trackLandmarks(track?: TrackView): Landmarks {
  const { splitAt = null, mergeAt = null } = track ?? {};
  return {
    split: splitAt === null ? null : trackDistance(splitAt, track),
    merge: mergeAt === null ? null : trackDistance(mergeAt, track),
  };
}

function ease(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function channelProfile(channel: Channel, distance: number, marks: Landmarks): ChannelProfile {
  if (channel === 'trunk') {
    const opening = marks.split === null ? 0 : ease(1 + (distance - marks.split) / SPLIT_APPROACH_DISTANCE);
    const closing = marks.merge === null ? 0 : ease(1 - (distance - marks.merge) / MERGE_FLARE_DISTANCE);
    const flare = marks.merge !== null && distance >= marks.merge ? closing : opening;
    // Slide the outer bevels outward as a whole so the roof, floor, and
    // outside walls meet the two branch profiles at their mouths.
    return { x: 0, width: 1, spread: MOUTH_OFFSET * flare };
  }
  const outgoing = marks.split === null ? 0 : ease((distance - marks.split) / FORK_TURN_DISTANCE);
  const incoming = marks.merge === null ? 1 : ease((marks.merge - distance) / MERGE_TURN_DISTANCE);
  const bend = Math.min(outgoing, incoming);
  const side = channel === 'pressure' ? 1 : -1;
  return { x: side * (MOUTH_OFFSET + (CRUISE_OFFSET - MOUTH_OFFSET) * bend), width: 1 + bend * (side > 0 ? -0.07 : 0.04), spread: 0 };
}

export function profileX(profile: ChannelProfile, x: number): number {
  return profile.x + x * profile.width + Math.sign(x) * profile.spread;
}

// The rail matches the center of the physical branch at both mouths. It begins
// its lateral shift after the route decision in the open approach chamber.
export function railX(route: Route | null, distance: number, marks: Landmarks): number {
  if (!route || marks.split === null) return 0;
  const side = route === 'pressure' ? 1 : -1;
  if (distance < marks.split) {
    return side * channelProfile('trunk', distance, marks).spread;
  }
  if (marks.merge !== null && distance > marks.merge) {
    return side * channelProfile('trunk', distance, marks).spread;
  }
  return channelProfile(route, distance, marks).x;
}

export function flightChannel(route: Route | null, distance: number, marks: Landmarks): Channel {
  const separated = route && marks.split !== null && distance >= marks.split &&
    (marks.merge === null || distance < marks.merge);
  return separated ? route : 'trunk';
}

export function flightSection(route: Route | null, distance: number, marks: Landmarks): ChannelProfile {
  const profile = channelProfile(flightChannel(route, distance, marks), distance, marks);
  return { ...profile, x: profile.x - railX(route, distance, marks) };
}

export interface ChannelSpan {
  channel: Channel;
  start: number;
  end: number;
}

export function cellSpans(index: number, marks: Landmarks): ChannelSpan[] {
  const start = index * CELL_LENGTH;
  const end = start + CELL_LENGTH;
  if (marks.split === null) return [{ channel: 'trunk', start, end }];
  const spans: ChannelSpan[] = [];
  const outgoingEnd = Math.min(end, marks.split);
  if (outgoingEnd > start) spans.push({ channel: 'trunk', start, end: outgoingEnd });
  const branchStart = Math.max(start, marks.split);
  const branchEnd = Math.min(end, marks.merge ?? end);
  if (branchEnd > branchStart) {
    for (const channel of ['bypass', 'pressure'] as const) {
      spans.push({ channel, start: branchStart, end: branchEnd });
    }
  }
  const returnStart = Math.max(start, marks.merge ?? end);
  if (end > returnStart) spans.push({ channel: 'trunk', start: returnStart, end });
  return spans;
}
