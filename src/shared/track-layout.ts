import { clamp } from './model.ts';
import type { JunctionView, Route, TrackView } from './model.ts';
import { trackDistance } from './flight-path.ts';

export const CELL_LENGTH = 16;
export const MOUTH_OFFSET = 10.6;
export const FLIGHT_CENTER_Y = -0.28;
export const TUNNEL_HALF_WIDTH = 9.6;
export const TUNNEL_POINTS = [
  [-6, -2.95], [6, -2.95], [TUNNEL_HALF_WIDTH, -0.9], [TUNNEL_HALF_WIDTH, 4],
  [6.4, 6.1], [-6.4, 6.1], [-TUNNEL_HALF_WIDTH, 4], [-TUNNEL_HALF_WIDTH, -0.9],
] as const;
const CRUISE_OFFSET = 18.4;
const MERGE_FLARE_DISTANCE = 34;
const MERGE_TURN_DISTANCE = 44;
const FORK_TURN_DISTANCE = 52;
const MOUTH_THROAT_DISTANCE = 17;

export const ROUTE_SIDES: Record<Route, number> = { bypass: -1, pressure: 1 };
export type Channel = 'trunk' | Route;

export function routeFromSteering(x: number): Route {
  return x > 0.5 ? 'pressure' : 'bypass';
}

export interface JunctionLandmark {
  readonly id: string;
  readonly route: Route | null;
  readonly passages: JunctionView['passages'];
  readonly approach: number;
  readonly split: number;
  readonly merge: number;
}

export type Landmarks = readonly JunctionLandmark[];
const EMPTY_LANDMARKS: Landmarks = [];
const landmarksByTrack = new WeakMap<TrackView['junctions'], Landmarks>();

export interface ChannelProfile {
  x: number;
  width: number;
  spread: number;
}

export function trackLandmarks(track?: TrackView): Landmarks {
  const junctions = track?.junctions;
  if (!junctions?.length) return EMPTY_LANDMARKS;
  const cached = landmarksByTrack.get(junctions);
  if (cached) return cached;
  // The session replaces the junction list when a fork opens or locks. Race
  // ticks between those changes can reuse the same surveyed stations.
  const marks = junctions.map(junction => ({
    id: junction.id, route: junction.route, passages: junction.passages,
    approach: trackDistance(junction.lockAt, track),
    split: trackDistance(junction.splitAt, track),
    merge: trackDistance(junction.mergeAt, track),
  }));
  landmarksByTrack.set(junctions, marks);
  return marks;
}

function ease(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function entryProgress(station: number, junction: JunctionLandmark): number {
  return ease((station - junction.approach) / (junction.split - junction.approach));
}

function exitProgress(station: number, junction: JunctionLandmark): number {
  return ease(1 - (station - junction.merge) / MERGE_FLARE_DISTANCE);
}

function swell(progress: number, start: number, crest: number, end: number): number {
  return progress < crest ? ease((progress - start) / (crest - start)) : ease((end - progress) / (end - crest));
}

function nearbyJunction(station: number, marks: Landmarks): JunctionLandmark | undefined {
  return marks.find(junction => junction.approach <= station && station <= junction.merge + MERGE_FLARE_DISTANCE);
}

export function trunkProfile(station: number, marks: Landmarks): ChannelProfile {
  const junction = nearbyJunction(station, marks);
  const flare = !junction ? 0 : station < junction.split ? entryProgress(station, junction) : exitProgress(station, junction);
  return { x: 0, width: 1, spread: MOUTH_OFFSET * flare };
}

export function passageProfile(route: Route, station: number, junction: JunctionLandmark): ChannelProfile {
  const bend = Math.min(ease((station - junction.split) / FORK_TURN_DISTANCE),
    ease((junction.merge - station) / MERGE_TURN_DISTANCE));
  const { mouthWidth, width, shape } = junction.passages[route];
  const throat = ease((station - junction.split) / MOUTH_THROAT_DISTANCE);
  const untilMerge = ease((junction.merge - station) / 22);
  const progress = (station - junction.split) / (junction.merge - junction.split);
  const bendOffset = shape ? shape.entryBend * swell(progress, 0.08, 0.32, 0.50) +
    shape.exitBend * swell(progress, 0.67, 0.79, 0.93) : 0;
  const pinch = shape ? shape.pinch * swell(progress, 0.20, 0.38, 0.52) : 0;
  return {
    x: ROUTE_SIDES[route] * (MOUTH_OFFSET + (CRUISE_OFFSET - MOUTH_OFFSET) * bend + bendOffset),
    width: (1 + (mouthWidth + (width - mouthWidth) * throat - 1) * untilMerge) * (1 - pinch),
    spread: 0,
  };
}

export function profileX(profile: ChannelProfile, x: number): number {
  return profile.x + x * profile.width + Math.sign(x) * profile.spread;
}

// A junction owns its own choice. Sampling an earlier fork uses that fork's
// rail even after the crew has picked a different direction farther ahead.
export function railX(station: number, marks: Landmarks): number {
  const junction = nearbyJunction(station, marks);
  if (!junction?.route) return 0;
  const side = ROUTE_SIDES[junction.route];
  if (station < junction.split) return side * MOUTH_OFFSET * entryProgress(station, junction);
  if (station >= junction.merge) return side * MOUTH_OFFSET * exitProgress(station, junction);
  return passageProfile(junction.route, station, junction).x;
}

// Express the same world position relative to the rail at a different station.
export function railOffsetAt(x: number, from: number, to: number, marks: Landmarks): number {
  return x + (railX(from, marks) - railX(to, marks));
}

export function flightSection(station: number, marks: Landmarks): { channel: Channel; profile: ChannelProfile } {
  const junction = nearbyJunction(station, marks);
  if (junction?.route && station >= junction.split && station < junction.merge) {
    return { channel: junction.route, profile: passageProfile(junction.route, station, junction) };
  }
  return { channel: 'trunk', profile: trunkProfile(station, marks) };
}

export type ChannelSpan = { start: number; end: number } &
  ({ channel: 'trunk' } | { channel: Route; junction: JunctionLandmark });

export function cellSpans(index: number, marks: Landmarks): ChannelSpan[] {
  const start = index * CELL_LENGTH;
  const end = start + CELL_LENGTH;
  const spans: ChannelSpan[] = [];
  let cursor = start;
  for (const junction of marks) {
    if (junction.merge <= cursor) continue;
    if (junction.split >= end) break;
    if (cursor < junction.split) spans.push({ channel: 'trunk', start: cursor, end: junction.split });
    const branchStart = Math.max(cursor, junction.split);
    const branchEnd = Math.min(end, junction.merge);
    for (const channel of ['bypass', 'pressure'] as const) {
      spans.push({ channel, start: branchStart, end: branchEnd, junction });
    }
    cursor = branchEnd;
  }
  if (cursor < end) spans.push({ channel: 'trunk', start: cursor, end });
  return spans;
}
