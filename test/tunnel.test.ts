import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { TunnelTrack } from '../src/client/tunnel.ts';
import { trunkProfile } from '../src/shared/track-layout.ts';

function nearbyLights(track: TunnelTrack): number[][] {
  const lights: number[][] = [];
  const position = new Vector3();
  const instance = new Matrix4();
  const save = () => {
    if (position.z >= -45 && position.z <= 8) lights.push(position.toArray());
  };
  track.group.updateMatrixWorld(true);
  track.group.traverse(object => {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshBasicMaterial)) return;
    if (object instanceof InstancedMesh) {
      for (let index = 0; index < object.count; index++) {
        object.getMatrixAt(index, instance);
        position.setFromMatrixPosition(instance).applyMatrix4(object.matrixWorld);
        save();
      }
    } else {
      position.setFromMatrixPosition(object.matrixWorld);
      save();
    }
  });
  return lights.sort(([xA, , zA], [xB, , zB]) => zA - zB || xA - xB);
}

void test('comms lights scroll while the race holds and keep their positions on resuming flight', () => {
  const heldStation = 102.3;
  const sceneryTravel = 21.7;
  const course = new TunnelTrack();
  const comms = new TunnelTrack();
  comms.setCorridor('trunk', trunkProfile(heldStation, []));
  comms.draw(heldStation);
  const initial = nearbyLights(comms);
  assert.ok(initial.length >= 4);

  comms.draw(heldStation + sceneryTravel);
  const moved = nearbyLights(comms);
  assert.notDeepEqual(moved, initial);

  course.setSceneryOffset(sceneryTravel);
  course.draw(heldStation);
  const resumed = nearbyLights(course);
  assert.equal(resumed.length, moved.length);
  for (const [index, light] of resumed.entries()) {
    assert.ok(light.every((coordinate, axis) => Math.abs(coordinate - moved[index][axis]) < 1e-5));
  }
  comms.clearCells();
  course.clearCells();
});
