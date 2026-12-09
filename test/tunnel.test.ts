import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { fixtureStyle, lightColor, TunnelScenery } from '../src/client/tunnel-scenery.ts';
import { TunnelTrack } from '../src/client/tunnel.ts';
import { BRANCH_SECONDS, PORTAL_AFTER_DECISION } from '../src/shared/flight-path.ts';
import type { Route, TrackView } from '../src/shared/model.ts';
import { trackLandmarks, trunkProfile } from '../src/shared/track-layout.ts';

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
  comms.setCorridor('trunk', trunkProfile(heldStation, []), heldStation);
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

void test('both lane palettes meet the shared rail and only the locked grade follows the squad', () => {
  const scenery = new TunnelScenery();
  const state = {
    phase: 'flying', time: 0, stage: null, matchMode: 'salvage', contract: { format: 'mixed', grade: 1 },
  } as const;
  const route = [null, 'pressure', 'bypass', 'pressure'] as const;
  const ids = ['junction', 'salvage-junction', 'maintenance-junction', 'property-junction'];
  const track: TrackView = {
    junctions: ids.map((id, index) => {
      const lockAt = 19 + 26 * index;
      const splitAt = lockAt + PORTAL_AFTER_DECISION;
      return { id, lockAt, splitAt, mergeAt: splitAt + BRANCH_SECONDS,
        route: route[index], passages: { bypass: DIFFICULTIES[1], pressure: DIFFICULTIES[2] } };
    }),
  };
  const preview: TrackView = { junctions: track.junctions.slice(0, 1) };
  const previewMarks = trackLandmarks(preview);
  scenery.sync({ ...state, track: preview }, previewMarks);
  const first = previewMarks[0];
  const darkLane = (at: number) => fixtureStyle(scenery.lightAt(at, 'pressure'));
  const paint = (station: number, channel: Route | 'trunk') =>
    lightColor(new Color(), scenery.lightAt(station, channel), 'wall');
  assert.equal(darkLane(first.split + 28).grade, 2);
  assert.equal(fixtureStyle(scenery.lightAt(first.split + 28, 'bypass')).grade, 1);
  assert.ok(paint(first.split, 'pressure').equals(paint(first.split, 'trunk')));
  assert.ok(paint(first.merge, 'pressure').equals(paint(first.merge, 'trunk')));
  assert.notEqual(paint(first.split + 28, 'pressure').getHex(), paint(first.split + 28, 'bypass').getHex());

  const locked: TrackView = { junctions: preview.junctions.map(junction => ({ ...junction, route: 'pressure' })) };
  const firstRepaint = scenery.sync({ ...state, track: locked }, trackLandmarks(locked));
  assert.ok(firstRepaint > first.split && firstRepaint < first.merge);
  assert.equal(darkLane(first.merge).grade, 2);

  const full: TrackView = { junctions: [locked.junctions[0], ...track.junctions.slice(1)] };
  const fullMarks = trackLandmarks(full);
  scenery.sync({ ...state, track: full }, fullMarks);
  const reconnect = new TunnelScenery();
  reconnect.sync({ ...state, track: full }, trackLandmarks(full));
  assert.deepEqual(fullMarks.map(mark => fixtureStyle(scenery.lightAt(mark.merge, 'trunk')).grade), [2, 3, 2, 3]);
  for (const mark of fullMarks) {
    assert.ok(paint(mark.merge, mark.route ?? 'bypass').equals(paint(mark.merge, 'trunk')));
    assert.deepEqual(scenery.lightAt(mark.merge - 10, 'pressure'), reconnect.lightAt(mark.merge - 10, 'pressure'));
  }
});
