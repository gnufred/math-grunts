import type { Vector3 } from 'three';
import type { RailPoint } from '../shared/model.ts';
import { FLIGHT_CENTER_Y, railX } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';

export function placeRailPoint(out: Vector3, { x, y, station }: RailPoint, distance: number, marks: Landmarks): Vector3 {
  return out.set(railX(station, marks) + x, FLIGHT_CENTER_Y + y, distance - station);
}
