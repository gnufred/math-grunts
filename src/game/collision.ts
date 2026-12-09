import { clamp, REPO_CLAMP_KIND } from '../shared/model.ts';
import type { DebrisImpact, DebrisView, Steering } from '../shared/model.ts';
import { obstacleHalfSize, rollGatePanels } from '../shared/obstacles.ts';
import { hullRadius, pilotHull, ROLL_GATE_HULL, sweptHull } from '../shared/ship-roll.ts';
import { FLIGHT_CENTER_Y, flightSection, profileX, railOffsetAt, railX, TUNNEL_POINTS } from '../shared/track-layout.ts';
import type { ChannelProfile, Landmarks } from '../shared/track-layout.ts';

export const WALL_DAMAGE = 8;
export const DEBRIS_DAMAGE = 14;
export const EASY_TUNNEL_DEBRIS_DAMAGE = 7;
export const WALL_REARM_DISTANCE = 0.18;
export const WALL_REARM_SECONDS = 0.65;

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

function insetWallPlanes(section: ChannelProfile, roll = 0, inSpacesuit = false): Plane[] {
  const hull = pilotHull(inSpacesuit);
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
        hullRadius(hull, roll, normalX, normalY),
    };
  });
}

function wallCorners(planes: readonly Plane[]): Steering[] {
  return planes.map((plane, index) => intersection(plane, planes[(index + 1) % planes.length]));
}

const STRAIGHT_PLANES = insetWallPlanes({ x: 0, width: 1, spread: 0 });
const STRAIGHT_CORNERS = wallCorners(STRAIGHT_PLANES);
const STRAIGHT_SUIT_PLANES = insetWallPlanes({ x: 0, width: 1, spread: 0 }, 0, true);
const STRAIGHT_SUIT_CORNERS = wallCorners(STRAIGHT_SUIT_PLANES);

// Inset the renderer's octagon by the hull radius. Most stations share the
// straight profile, so rebuild the boundary only where a passage changes it.
export function constrainToTunnel(point: Steering, distance: number, marks: Landmarks, roll = 0, inSpacesuit = false) {
  const { profile } = flightSection(distance, marks);
  const x = profile.x - railX(distance, marks);
  const straightAndLevel = x === 0 && profile.width === 1 && profile.spread === 0 && roll === 0;
  const planes = straightAndLevel ? (inSpacesuit ? STRAIGHT_SUIT_PLANES : STRAIGHT_PLANES) :
    insetWallPlanes({ x, width: profile.width, spread: profile.spread }, roll, inSpacesuit);
  let clearance = Infinity;
  for (const plane of planes) clearance = Math.min(clearance, plane.x * point.x + plane.y * point.y - plane.threshold);
  if (clearance >= -1e-8) return { position: point, hit: false, clearance };

  const vertices = straightAndLevel ? (inSpacesuit ? STRAIGHT_SUIT_CORNERS : STRAIGHT_CORNERS) : wallCorners(planes);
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

export function constrainToOrbit(position: Steering) {
  // Radar coverage bounds the field. Ships can hold the edge without a wall impact.
  return { position: { x: clamp(position.x, -8.7, 8.7), y: clamp(position.y, -3.3, 5) },
    hit: false, clearance: Infinity };
}

export function constrainFlight(from: Steering, desired: Steering, before: number, after: number, marks: Landmarks,
  beforeRoll = 0, afterRoll = beforeRoll, inSpacesuit = false, holdsHeading = false, orbit = false) {
  // Manual input adds a world-space displacement. Check the walls in the rail frame at the destination.
  const destination = holdsHeading ? { x: railOffsetAt(desired.x, before, after, marks), y: desired.y } : desired;
  if (orbit) return constrainToOrbit(destination);
  const entrance = marks.find(junction => junction.route && before < junction.split && junction.split <= after);
  if (!entrance) return constrainToTunnel(destination, after, marks, afterRoll, inSpacesuit);

  // Measure at the actual bulkhead. A fast tick can end in a wider stretch
  // behind it even though the hull had to fit through the smaller aperture.
  const fraction = (entrance.split - before) / (after - before);
  const crossingX = from.x + (desired.x - from.x) * fraction;
  const crossing = {
    x: holdsHeading ? railOffsetAt(crossingX, before, entrance.split, marks) : crossingX,
    y: from.y + (desired.y - from.y) * fraction,
  };
  const mouth = constrainToTunnel(crossing, entrance.split, marks, beforeRoll + (afterRoll - beforeRoll) * fraction, inSpacesuit);
  if (!mouth.hit) return constrainToTunnel(destination, after, marks, afterRoll, inSpacesuit);
  const remaining = { x: mouth.position.x + destination.x - crossing.x, y: mouth.position.y + destination.y - crossing.y };
  return { ...constrainToTunnel(remaining, after, marks, afterRoll, inSpacesuit), hit: true, clearance: 0 };
}

export function flightPoint(local: Steering, distance: number, marks: Landmarks): FlightPoint {
  return { x: local.x + railX(distance, marks), y: local.y, distance };
}

// Test the whole tick against an inflated obstacle. An object crossed in a
// slow update, or while steering diagonally, can still hit the pilot.
export function debrisContact(from: FlightPoint, to: FlightPoint, debris: DebrisView, marks: Landmarks,
  beforeRoll = 0, afterRoll = beforeRoll, inSpacesuit = false): DebrisImpact['point'] | null {
  const { station } = debris;
  const size = obstacleHalfSize(debris);
  const hull = pilotHull(inSpacesuit, debris.kind === 'roll-gate' ? ROLL_GATE_HULL : undefined);
  if (to.distance < station - size.z - hull.z || from.distance > station + size.z + hull.z) return null;
  const obstacle = flightPoint(debris, station, marks);
  const sweep = sweptHull(hull, beforeRoll, afterRoll);
  if (debris.kind === 'roll-gate') {
    let first: { fraction: number; point: DebrisImpact['point'] } | null = null;
    for (const { offset, halfSize } of rollGatePanels(debris)) {
      const panel = { ...obstacle, x: obstacle.x + offset };
      const reach = { x: halfSize.x + sweep.x, y: halfSize.y + sweep.y, distance: halfSize.z + sweep.z };
      const fraction = boxContact(from, to, panel, reach);
      if (fraction !== null && (!first || fraction < first.fraction)) {
        first = { fraction, point: contactPoint(from, to, panel, halfSize, fraction) };
      }
    }
    return first?.point ?? null;
  }
  const reach = { x: size.x + sweep.x, y: size.y + sweep.y, distance: size.z + sweep.z };
  const round = 'radius' in debris || debris.kind === REPO_CLAMP_KIND;
  const fraction = round ? closestContact(from, to, obstacle, obstacle, reach) : boxContact(from, to, obstacle, reach);
  return fraction === null ? null : contactPoint(from, to, obstacle, size, fraction);
}

function contactPoint(from: FlightPoint, to: FlightPoint, obstacle: FlightPoint, size: { x: number; y: number; z: number },
  fraction: number): DebrisImpact['point'] {
  // Clip effects to the object itself. Collision uses the larger bounds that
  // account for the ship's hull, including when a tick jumps past the face.
  return {
    x: clamp(from.x + (to.x - from.x) * fraction, obstacle.x - size.x, obstacle.x + size.x),
    y: clamp(from.y + (to.y - from.y) * fraction, obstacle.y - size.y, obstacle.y + size.y),
    station: clamp(from.distance + (to.distance - from.distance) * fraction, obstacle.distance - size.z, obstacle.distance + size.z),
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

export function movingBoxContact(from: FlightPoint, to: FlightPoint, targetFrom: FlightPoint, targetTo: FlightPoint,
  reach: FlightPoint): number | null {
  const relativeTo = {
    x: to.x - (targetTo.x - targetFrom.x),
    y: to.y - (targetTo.y - targetFrom.y),
    distance: to.distance - (targetTo.distance - targetFrom.distance),
  };
  return boxContact(from, relativeTo, targetFrom, reach);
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
