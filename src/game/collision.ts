import { clamp } from '../shared/model.ts';
import type { DebrisView, Route, Steering } from '../shared/model.ts';
import { FLIGHT_CENTER_Y, flightSection, profileX, railX, TUNNEL_POINTS } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';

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

// Use the renderer's octagon, including the flared junctions. Insetting each
// face by the hull's support radius makes contact match the bevels as well as
// the ceiling and the side panels. Pick the closest legal point on a scrape.
export function constrainToTunnel(point: Steering, route: Route | null, distance: number, marks: Landmarks, extraClearance = 0) {
  const section = flightSection(route, distance, marks);
  const planes = TUNNEL_POINTS.map(([fromX, fromY], index) => {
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
        Math.hypot(normalX * HULL.x, normalY * HULL.y) + extraClearance,
    };
  });
  const clearance = Math.min(...planes.map(plane => plane.x * point.x + plane.y * point.y - plane.threshold));
  if (clearance >= -1e-8) return { position: point, hit: false, clearance };

  const vertices = planes.map((plane, index) => intersection(plane, planes[(index + 1) % planes.length]));
  let position = vertices[0];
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

export function flightPoint(local: Steering, distance: number, route: Route | null, marks: Landmarks): FlightPoint {
  return { x: local.x + railX(route, distance, marks), y: local.y, distance };
}

// Test the whole tick against an inflated obstacle. An object crossed in a
// slow update, or while steering diagonally, can still hit the pilot.
export function crossesDebris(from: FlightPoint, to: FlightPoint, debris: DebrisView, route: Route | null, marks: Landmarks): boolean {
  const { station } = debris;
  const depth = debris.radius + HULL.z;
  if (to.distance < station - depth || from.distance > station + depth) return false;
  const obstacle = flightPoint(debris, station, route, marks);
  const reach = { x: debris.radius + HULL.x, y: debris.radius + HULL.y, distance: depth };
  return closestContact(from, to, obstacle, obstacle, reach) !== null;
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
