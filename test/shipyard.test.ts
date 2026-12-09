import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, FrontSide, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { crewSlots } from '../src/client/crew-roster.ts';
import { isMesh } from '../src/client/release-model.ts';
import { SHIP_DESIGNS } from '../src/client/ships/designs.ts';
import { shipMesh } from '../src/client/ships/models.ts';
import { Spacesuit } from '../src/client/ships/spacesuits.ts';
import { SprintPropulsion } from '../src/client/sprint-propulsion.ts';
import { PILOTS } from '../src/shared/model.ts';
import type { PilotId, PlayerView } from '../src/shared/model.ts';
import { draftParams, newDraft, readDraft } from '../src/shipyard/draft.ts';

const pilots = Object.keys(PILOTS) as PilotId[];

function player(pilot: PilotId, facts: Partial<PlayerView> = {}): PlayerView {
  return {
    id: pilot, pilot, x: 0, y: 0, roll: 0, shield: 100, inSpacesuit: false, weapon: 1, bomb: false, armed: false,
    connected: true, ready: true, ...facts,
  };
}

void test('the roster distinguishes autopilot ships from unused seats', () => {
  const slots = crewSlots({
    players: [player('vesper'), player('tali', { autopilot: true, shield: 80 })], selfId: 'vesper', leaderId: 'vesper',
  });
  assert.deepEqual(slots.map(slot => slot.pilot), pilots);
  assert.deepEqual(slots.map(slot => [slot.status, slot.shield]), [
    ['active', 100], ['active', 80], ['empty', null], ['empty', null],
  ]);
  assert.equal(slots[0].own, true);
  assert.equal(slots[0].lead, true);
  assert.equal(slots[1].autopilot, true);
});

void test('an online roster distinguishes empty, disconnected and destroyed ships', () => {
  const players = [player('vesper', { shield: 65 }), player('molt', { connected: false }), player('general', { shield: 0 })];
  const slots = crewSlots({ players, selfId: 'general', leaderId: 'vesper' });
  assert.deepEqual(slots.map(slot => [slot.status, slot.shield]), [
    ['active', 65], ['empty', null], ['offline', null], ['down', 0],
  ]);
  assert.equal(slots[3].own, true);
  const suit = crewSlots({ players: [player('vesper', { shield: 0, inSpacesuit: true })],
    selfId: 'vesper', leaderId: 'vesper' })[0];
  assert.equal(suit.status, 'spacesuit');
  assert.equal(suit.shield, null);
});

void test('the shipyard and the game can construct four different named hulls with distinct colors', () => {
  const sizes = new Set<string>();
  const paints = new Set<string>();
  for (const pilot of pilots) {
    const ship = shipMesh(pilot);
    const size = new Box3().setFromObject(ship).getSize(new Vector3());
    assert.equal(ship.name, SHIP_DESIGNS[pilot].name);
    assert.ok(size.x > 3 && size.z > 3);
    sizes.add(size.toArray().map(value => value.toFixed(2)).join(','));
    paints.add(SHIP_DESIGNS[pilot].color);
  }
  assert.equal(sizes.size, 4);
  assert.equal(paints.size, 4);
});

void test('fuselage caps and roof face out of the ship', () => {
  const views = [new Vector3(0, 0, -1), new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(0, -1, 0)];
  for (const pilot of pilots) {
    const body = shipMesh(pilot).getObjectByName('Fuselage');
    assert.ok(body && isMesh(body));
    assert.ok(body.material instanceof MeshStandardMaterial);
    assert.equal(body.material.side, FrontSide);
    for (const outward of views) {
      const ray = new Raycaster(outward.clone().multiplyScalar(5), outward.clone().negate());
      const hit = ray.intersectObject(body).at(0);
      assert.ok(hit && outward.dot(hit.point) > 0, `${pilot} from ${outward.toArray().join(',')}`);
    }
  }
});

void test('paint stripes conform to the fuselage through every roof bend', () => {
  for (const pilot of ['vesper', 'tali'] as const) {
    const ship = shipMesh(pilot);
    const body = ship.getObjectByName('Fuselage');
    const stripe = ship.getObjectByName('Fuselage stripe');
    assert.ok(body && isMesh(body));
    assert.ok(stripe && isMesh(stripe));
    assert.ok(stripe.material instanceof MeshStandardMaterial && stripe.material.polygonOffset);
    const vertices = stripe.geometry.getAttribute('position');
    for (let index = 0; index < vertices.count; index += 3) {
      const center = new Vector3().fromBufferAttribute(vertices, index)
        .add(new Vector3().fromBufferAttribute(vertices, index + 1))
        .add(new Vector3().fromBufferAttribute(vertices, index + 2)).multiplyScalar(1 / 3);
      const origin = center.clone().add(new Vector3(0, 1, 0));
      const hit = new Raycaster(origin, new Vector3(0, -1, 0)).intersectObject(body).at(0);
      assert.ok(hit && Math.abs(center.y - hit.point.y) < 1e-6, `${pilot}, stripe triangle ${index / 3}`);
    }
  }
});

void test('armor leaves the engine mouths clear across their rear faces', () => {
  for (const pilot of pilots) {
    const ship = shipMesh(pilot);
    ship.updateMatrixWorld(true);
    const apertures = ship.children.filter(child => child.name === 'Engine aperture');
    assert.ok(apertures.length, pilot);
    for (const aperture of apertures) {
      for (const fraction of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) {
        const origin = aperture.position.clone().add(new Vector3(aperture.scale.x * fraction, 0, 2));
        const hit = new Raycaster(origin, new Vector3(0, 0, -1)).intersectObject(ship).at(0);
        assert.ok(hit?.object === aperture, `${pilot}, ${fraction} of the aperture radius`);
      }
    }
  }
});

void test('sprint flames stay seated in every engine and backpack outlet through a throttle change', () => {
  const suit = new Spacesuit('molt');
  for (const hull of [...pilots.map(pilot => shipMesh(pilot)), suit]) {
    const propulsion = new SprintPropulsion(hull, hull === suit, false);
    const apertures = hull.children.filter(child => child.name === 'Engine aperture');
    assert.ok(apertures.length);
    propulsion.drawSprint(1, 0.1, false, 1);
    const ports = apertures.map(aperture => {
      const flames = propulsion.children.filter(part =>
        part.position.x === aperture.position.x && part.position.y === aperture.position.y);
      assert.equal(flames.length, 2);
      for (const flame of flames) {
        const face = aperture.position.z + aperture.scale.y * 0.5;
        assert.ok(flame.position.z < face && flame.position.z > face - 0.012);
        assert.ok(flame.scale.x <= aperture.scale.x);
      }
      return flames.map(flame => ({ flame, origin: flame.position.clone(), length: flame.scale.z }));
    });
    propulsion.drawSprint(2, 0.5, false, -1);
    for (const { flame, origin, length } of ports.flat()) {
      assert.ok(flame.position.equals(origin));
      assert.ok(flame.scale.z < length * 0.5);
    }
  }
});

void test('Fine Print has solid wing roots through the aft taper', () => {
  const ship = shipMesh('vesper');
  ship.updateMatrixWorld(true);
  const straightDown = new Vector3(0, -1, 0);
  const ray = new Raycaster();
  for (const side of [-1, 1]) {
    for (const z of [1.26, 1.38, 1.46, 1.51]) {
      for (const x of [0.56, 0.7, 0.85, 1.02, 1.19]) {
        ray.set(new Vector3(side * x, 2, z), straightDown);
        assert.ok(ray.intersectObject(ship).length > 0, `open wing root at x=${side * x}, z=${z}`);
      }
    }
  }
});

void test('Fine Print wing armor clears the rims and apertures from aft', () => {
  const ship = shipMesh('vesper');
  ship.updateMatrixWorld(true);
  const apertures = ship.children.filter(child => child.name === 'Engine aperture');
  assert.equal(apertures.length, 2);
  const ray = new Raycaster();
  for (const aperture of apertures) {
    const engine = ship.children.filter(child =>
      child.position.x === aperture.position.x && child.position.y === aperture.position.y);
    const rim = engine.find(child => isMesh(child) && child.geometry.type === 'TorusGeometry');
    assert.ok(rim);
    for (const [horizontal, vertical] of [[0, 0], [0, 0.26], [0, -0.5], [0.35, 0.5]]) {
      const outward = new Vector3(Math.sign(aperture.position.x) * horizontal, vertical, 1).normalize();
      const inward = outward.clone().negate();
      for (let x = -10; x <= 10; x++) {
        for (let y = -10; y <= 10; y++) {
          const sample = rim.position.clone().add(new Vector3(x, y, 0).multiplyScalar(aperture.scale.x / 8));
          ray.set(sample.addScaledVector(outward, 4), inward);
          const surface = ray.intersectObjects(engine).at(0)?.object;
          if (surface !== rim && surface !== aperture) continue;
          const shipHit = ray.intersectObject(ship).at(0);
          assert.ok(shipHit?.object === surface,
            `clipped exhaust at x=${aperture.position.x}, view=${horizontal}/${vertical}, sample=${x}/${y}`);
        }
      }
    }
  }
});

void test('shipyard preset links round-trip and bound unsupported adjustments', () => {
  assert.deepEqual(readDraft(new URLSearchParams()), newDraft('vesper'));
  const draft = readDraft(new URLSearchParams('pilot=molt&view=top&paint=FF8800&span=114&height=102&length=80&grid=0&wire=1'));
  assert.equal(draft.pilot, 'molt');
  assert.equal(draft.view, 'top');
  assert.equal(draft.paint, '#ff8800');
  assert.deepEqual(readDraft(draftParams(draft)), draft);
  const invalid = readDraft(new URLSearchParams('pilot=missing&view=other&paint=transparent&span=9&height=450&length=NaN'));
  assert.equal(invalid.pilot, 'vesper');
  assert.equal(invalid.view, 'quarter');
  assert.equal(invalid.paint, PILOTS.vesper.color);
  assert.deepEqual(invalid.proportions, { span: 70, height: 130, length: 100 });
});
