import { SprintPropulsion } from '../sprint-propulsion.ts';
import { shipMesh } from './models.ts';
import { Spacesuit } from './spacesuits.ts';
import type { PilotId } from '../../shared/model.ts';

export const FLIGHT_SHIP_SCALE = 0.75;

export function flightHull(pilot: PilotId, inSpacesuit: boolean, composited = false) {
  const hull = inSpacesuit ? new Spacesuit(pilot) : shipMesh(pilot);
  // Measure the propulsion mounts in model units before scaling both together.
  const propulsion = new SprintPropulsion(hull, inSpacesuit, composited);
  if (!inSpacesuit) hull.scale.setScalar(FLIGHT_SHIP_SCALE);
  hull.add(propulsion);
  return { hull, propulsion };
}
