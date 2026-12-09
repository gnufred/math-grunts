import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Vector3 } from 'three';
import { isMesh } from '../src/client/release-model.ts';
import { ShipBreakups } from '../src/client/ship-breakups.ts';
import { shipBreakupSeconds } from '../src/client/ship-loss.ts';
import { shipMesh } from '../src/client/ships/models.ts';

void test('a breakup preserves the hull pose on handoff and disposes its own geometry after the effect', () => {
  const carrier = new Group();
  carrier.position.set(3.2, 1, -2.4);
  carrier.rotation.z = 0.43;
  const hull = shipMesh('vesper');
  hull.scale.setScalar(0.75);
  carrier.add(hull);
  const fuselage = hull.getObjectByName('Fuselage');
  assert.ok(fuselage && isMesh(fuselage));
  const initialPosition = fuselage.getWorldPosition(new Vector3());
  const initialRotation = fuselage.getWorldQuaternion(fuselage.quaternion.clone());
  const initialScale = fuselage.getWorldScale(new Vector3());
  let disposed = 0;
  fuselage.geometry.addEventListener('dispose', () => { disposed++; });

  const effect = new ShipBreakups();
  const at = 5;
  const origin = effect.start(hull, at, 56, false);
  assert.ok(origin.distanceTo(carrier.position) < 1e-8);
  assert.equal(hull.parent, null);
  assert.ok(fuselage.getWorldPosition(new Vector3()).distanceTo(initialPosition) < 1e-8);
  assert.ok(fuselage.getWorldQuaternion(initialRotation.clone()).angleTo(initialRotation) < 1e-6);
  assert.ok(fuselage.getWorldScale(new Vector3()).distanceTo(initialScale) < 1e-8);
  effect.draw(at + 0.4);
  assert.ok(fuselage.getWorldPosition(new Vector3()).distanceTo(initialPosition) > 0.5);
  assert.equal(disposed, 0);
  effect.draw(at + shipBreakupSeconds(false) + 0.01);
  effect.clear();
  assert.equal(effect.group.children.length, 0);
  assert.equal(disposed, 1);
});
