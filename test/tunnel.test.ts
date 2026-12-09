import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { TunnelTrack } from '../src/client/tunnel.ts';
import { channelProfile } from '../src/shared/track-layout.ts';

function nearbyLights(track: TunnelTrack): number[][] {
  const lights: number[][] = [];
  track.group.traverse(object => {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshBasicMaterial)) return;
    const position = object.getWorldPosition(new Vector3());
    if (position.z >= -45 && position.z <= 8) {
      lights.push(position.toArray().map(value => Math.round(value * 1e8) / 1e8));
    }
  });
  return lights.sort(([xA, , zA], [xB, , zB]) => zA - zB || xA - xB);
}

test('comms lights scroll while the race holds and keep their positions on resuming flight', () => {
  const heldStation = 102.3;
  const sceneryTravel = 21.7;
  const course = new TunnelTrack();
  const comms = new TunnelTrack();
  comms.setCorridor('trunk', channelProfile('trunk', heldStation, { split: null, merge: null }));
  comms.draw(heldStation);
  const initial = nearbyLights(comms);
  assert.ok(initial.length >= 4);

  comms.draw(heldStation + sceneryTravel);
  const moved = nearbyLights(comms);
  assert.notDeepEqual(moved, initial);

  course.setSceneryOffset(sceneryTravel);
  course.draw(heldStation);
  assert.deepEqual(nearbyLights(course), moved);
  comms.clearCells();
  course.clearCells();
});
