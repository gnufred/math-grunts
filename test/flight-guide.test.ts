import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approachingGates } from '../src/client/flight-guide.ts';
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
