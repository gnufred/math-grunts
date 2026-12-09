import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approachingGates } from '../src/client/flight-guide.ts';
import { isSteeringKey, keyboardSteering, matchesBinding, readKeyboardKey } from '../src/client/keyboard.ts';
import type { KeyboardKey } from '../src/client/keyboard.ts';
import { isInPickupLane } from '../src/game/pickups.ts';
import type { PickupView } from '../src/shared/model.ts';

void test('gate previews show the nearest upcoming row together with time to steer', () => {
  const left = { at: 5.5, x: -3.8, item: 1 } satisfies PickupView;
  const right = { at: 5.5, x: 3.8, item: 2 } satisfies PickupView;
  const later = { at: 6.5, x: 0, item: 'bomb' } satisfies PickupView;
  const pickups = [later, left, right];
  assert.deepEqual(approachingGates({ age: 2.8, pickups }), []);
  assert.deepEqual(approachingGates({ age: 4.5, pickups }), [left, right]);
  assert.deepEqual(approachingGates({ age: 5.5, pickups }), [later]);
  assert.deepEqual(approachingGates({ age: 6.51, pickups }), []);
});

void test('gate alignment uses the actual collection reach for the center and outside lanes', () => {
  assert.equal(isInPickupLane(0, -1.28), true);
  assert.equal(isInPickupLane(0, -1.29), false);
  assert.equal(isInPickupLane(3.25, 1.61), true);
  assert.equal(isInPickupLane(3.25, 1.59), false);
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
