import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approachingGates } from '../src/client/flight-guide.ts';
import { isSteeringKey, keyboardSteering, matchesBinding, readKeyboardKey } from '../src/client/keyboard.ts';
import type { KeyboardKey } from '../src/client/keyboard.ts';
import { WARDEN_WEAPON_ROW, weaponGateFor, weaponGatesFor } from '../src/game/pickups.ts';

void test('the early row previews a single upgrade while there is time to steer', () => {
  const pickups = weaponGatesFor({ at: 2.1, upgradeX: -3.4 }, 1);
  assert.deepEqual(pickups, [{ at: 2.1, x: -3.4, item: 2 }]);
  assert.deepEqual(approachingGates({ age: 0, pickups }), pickups);
  assert.deepEqual(approachingGates({ age: 2.1, pickups }), []);
  assert.deepEqual(approachingGates({ age: 1, pickups: [] }), []);
});

void test('the Warden row offers one rank of change and an open lane in the middle', () => {
  const starter = weaponGatesFor(WARDEN_WEAPON_ROW, 1);
  const row = weaponGatesFor(WARDEN_WEAPON_ROW, 2);
  const advanced = weaponGatesFor(WARDEN_WEAPON_ROW, 3);
  assert.deepEqual(starter.map(gate => gate.item), [2]);
  assert.deepEqual(row.map(gate => gate.item), [1, 3]);
  assert.deepEqual(advanced.map(gate => gate.item), [2]);
  assert.equal(weaponGateFor(row, -3)?.item, 1);
  assert.equal(weaponGateFor(row, 3)?.item, 3);
  assert.equal(weaponGateFor(row, -1.85), undefined);
  assert.equal(weaponGateFor(row, 0), undefined);
  assert.equal(weaponGateFor(row, 6), undefined);
});

void test('held keys use the current flight axes and opposite keys keep keyboard priority', () => {
  const held = new Set<KeyboardKey>(['up']);
  assert.deepEqual(keyboardSteering('side-shooter', held), { x: 0, y: 1 });
  assert.equal(keyboardSteering('magnetic-sprint', held), undefined);
  assert.equal(isSteeringKey('side-shooter', 'a'), false);
  assert.equal(isSteeringKey('magnetic-sprint', 'a'), true);

  held.add('w');
  assert.deepEqual(keyboardSteering('magnetic-sprint', held), { x: 0, y: 1 });
  held.add('s');
  assert.deepEqual(keyboardSteering('magnetic-sprint', held), { x: 0, y: 0 });

  const backwards = readKeyboardKey({ key: 'Tab', shiftKey: true });
  assert.ok(backwards);
  assert.equal(matchesBinding(backwards, 'focusNext'), false);
  assert.equal(matchesBinding(backwards, 'focusPrevious'), true);
});
