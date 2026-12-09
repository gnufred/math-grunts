import { clamp } from '../shared/model.ts';
import type { DebrisImpact, DebrisView, Steering } from '../shared/model.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';
import { FLIGHT_CENTER_Y, flightSection, profileX, railX, TUNNEL_POINTS } from '../shared/track-layout.ts';
import type { ChannelProfile, Landmarks } from '../shared/track-layout.ts';

export const WALL_DAMAGE = 8;
export const DEBRIS_DAMAGE = 14;
export const WALL_REARM_DISTANCE = 0.18;
export const WALL_REARM_SECONDS = 0.65;
const HULL = { x: 1.36, y: 0.43, z: 0.98 };

interface Plane {
  x: number;
  y: number;
  threshold: number;
}

export interface FlightPoint extends Steering {
  distance: number;
}

function intersection(a: Plane, b: Plane): Steering {
  const determinant = a.x * b.y - a.y * b.x;
  return {
    x: (a.threshold * b.y - a.y * b.threshold) / determinant,
    y: (a.x * b.threshold - a.threshold * b.x) / determinant,
  };
}

function nearestOnEdge(point: Steering, start: Steering, end: Steering): Steering {
  const x = end.x - start.x;
  const y = end.y - start.y;
  const along = clamp(((point.x - start.x) * x + (point.y - start.y) * y) / (x * x + y * y), 0, 1);
  return { x: start.x + x * along, y: start.y + y * along };
}

function insetWallPlanes(section: ChannelProfile): Plane[] {
  return TUNNEL_POINTS.map(([fromX, fromY], index) => {
    const [toX, toY] = TUNNEL_POINTS[(index + 1) % TUNNEL_POINTS.length];
    const edgeX = profileX(section, fromX);
    const tangentialX = profileX(section, toX) - edgeX;
    const tangentialY = toY - fromY;
    const length = Math.hypot(tangentialX, tangentialY);
    const normalX = -tangentialY / length;
    const normalY = tangentialX / length;
    return {
      x: normalX, y: normalY,
      threshold: normalX * edgeX + normalY * (fromY - FLIGHT_CENTER_Y) +
        Math.hypot(normalX * HULL.x, normalY * HULL.y),
    };
  });
}

function wallCorners(planes: readonly Plane[]): Steering[] {
  return planes.map((plane, index) => intersection(plane, planes[(index + 1) % planes.length]));
}

const STRAIGHT_PLANES = insetWallPlanes({ x: 0, width: 1, spread: 0 });
const STRAIGHT_CORNERS = wallCorners(STRAIGHT_PLANES);

// Inset the renderer's octagon by the hull radius. Most stations share the
// straight profile, so rebuild the boundary only where a passage changes it.
export function constrainToTunnel(point: Steering, distance: number, marks: Landmarks) {
  const { profile } = flightSection(distance, marks);
  const x = profile.x - railX(distance, marks);
  const straight = x === 0 && profile.width === 1 && profile.spread === 0;
  const planes = straight ? STRAIGHT_PLANES : insetWallPlanes({ x, width: profile.width, spread: profile.spread });
  let clearance = Infinity;
  for (const plane of planes) clearance = Math.min(clearance, plane.x * point.x + plane.y * point.y - plane.threshold);
  if (clearance >= -1e-8) return { position: point, hit: false, clearance };

  const vertices = straight ? STRAIGHT_CORNERS : wallCorners(planes);
  let position = { ...vertices[0] };
  let best = Infinity;
  for (const [index, start] of vertices.entries()) {
    const candidate = nearestOnEdge(point, start, vertices[(index + 1) % vertices.length]);
    const distanceSquared = (candidate.x - point.x) ** 2 + (candidate.y - point.y) ** 2;
    if (distanceSquared < best) {
      position = candidate;
      best = distanceSquared;
    }
  }
  return { position, hit: true, clearance: 0 };
}

export function constrainFlight(from: Steering, desired: Steering, before: number, after: number, marks: Landmarks) {
  const entrance = marks.find(junction => junction.route && before < junction.split && junction.split <= after);
  if (!entrance) return constrainToTunnel(desired, after, marks);

  // Measure at the actual bulkhead. A fast tick can end in a wider stretch
  // behind it even though the hull had to fit through the smaller aperture.
  const fraction = (entrance.split - before) / (after - before);
  const crossing = { x: from.x + (desired.x - from.x) * fraction, y: from.y + (desired.y - from.y) * fraction };
  const mouth = constrainToTunnel(crossing, entrance.split, marks);
  if (!mouth.hit) return constrainToTunnel(desired, after, marks);
  const remaining = { x: mouth.position.x + desired.x - crossing.x, y: mouth.position.y + desired.y - crossing.y };
  return { ...constrainToTunnel(remaining, after, marks), hit: true, clearance: 0 };
}

export function flightPoint(local: Steering, distance: number, marks: Landmarks): FlightPoint {
  return { x: local.x + railX(distance, marks), y: local.y, distance };
}

// Test the whole tick against an inflated obstacle. An object crossed in a
// slow update, or while steering diagonally, can still hit the pilot.
export function debrisContact(from: FlightPoint, to: FlightPoint, debris: DebrisView, marks: Landmarks): DebrisImpact['point'] | null {
  const { station } = debris;
  const size = obstacleHalfSize(debris);
  if (to.distance < station - size.z - HULL.z || from.distance > station + size.z + HULL.z) return null;
  const obstacle = flightPoint(debris, station, marks);
  const reach = { x: size.x + HULL.x, y: size.y + HULL.y, distance: size.z + HULL.z };
  const fraction = 'radius' in debris ? closestContact(from, to, obstacle, obstacle, reach) : boxContact(from, to, obstacle, reach);
  if (fraction === null) return null;
  // Clip effects to the object itself. Collision uses the larger bounds that
  // account for the ship's hull, including when a tick jumps past the face.
  return {
    x: clamp(from.x + (to.x - from.x) * fraction, obstacle.x - size.x, obstacle.x + size.x),
    y: clamp(from.y + (to.y - from.y) * fraction, obstacle.y - size.y, obstacle.y + size.y),
    station: clamp(from.distance + (to.distance - from.distance) * fraction, station - size.z, station + size.z),
  };
}

function boxContact(from: FlightPoint, to: FlightPoint, center: FlightPoint, reach: FlightPoint): number | null {
  let enter = 0;
  let leave = 1;
  for (const axis of ['x', 'y', 'distance'] as const) {
    const offset = from[axis] - center[axis];
    const movement = to[axis] - from[axis];
    const limit = reach[axis];
    if (movement === 0) {
      if (Math.abs(offset) > limit) return null;
      continue;
    }
    const near = (-limit - offset) / movement;
    const far = (limit - offset) / movement;
    enter = Math.max(enter, Math.min(near, far));
    leave = Math.min(leave, Math.max(near, far));
    if (enter > leave) return null;
  }
  return enter;
}

export function closestContact(from: FlightPoint, to: FlightPoint, targetFrom: FlightPoint, targetTo: FlightPoint, reach: FlightPoint): number | null {
  const x = (from.x - targetFrom.x) / reach.x;
  const y = (from.y - targetFrom.y) / reach.y;
  const z = (from.distance - targetFrom.distance) / reach.distance;
  const dx = ((to.x - targetTo.x) - (from.x - targetFrom.x)) / reach.x;
  const dy = ((to.y - targetTo.y) - (from.y - targetFrom.y)) / reach.y;
  const dz = ((to.distance - targetTo.distance) - (from.distance - targetFrom.distance)) / reach.distance;
  const length = dx * dx + dy * dy + dz * dz;
  const closest = length ? clamp(-(x * dx + y * dy + z * dz) / length, 0, 1) : 0;
  return (x + closest * dx) ** 2 + (y + closest * dy) ** 2 + (z + closest * dz) ** 2 <= 1 ? closest : null;
}
