import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approachingGates } from '../src/client/flight-guide.ts';
import { isSteeringKey, keyboardSteering, matchesBinding, readKeyboardKey } from '../src/client/keyboard.ts';
import type { KeyboardKey } from '../src/client/keyboard.ts';
import { WEAPON_GATE_REACH, weaponGateFor, weaponGatesFor, weaponRowFor } from '../src/game/pickups.ts';
import { STARTING_LOADOUT, WEAPON_ORDER } from '../src/shared/weapons.ts';
import { expectPresent } from './expect-present.ts';

void test('a row previews two upgrades and a forgiving center skip with time to steer', () => {
  const row = { at: 2.1, order: WEAPON_ORDER, cap: 3 } as const;
  const lane = 2 * WEAPON_GATE_REACH;
  const pickups = weaponGatesFor(row, STARTING_LOADOUT);
  assert.deepEqual(pickups, [
    { at: 2.1, x: -lane, item: { kind: 'addition', level: 2 } },
    { at: 2.1, x: 0, item: null },
    { at: 2.1, x: lane, item: { kind: 'subtraction', level: 1 } },
  ]);
  assert.deepEqual(approachingGates({ age: 0, pickups }), pickups);
  assert.deepEqual(approachingGates({ age: 2.1, pickups }), []);
  assert.deepEqual(approachingGates({ age: 1, pickups: [] }), []);
  assert.equal(weaponGateFor(pickups, -lane), pickups[0]);
  assert.equal(weaponGateFor(pickups, -WEAPON_GATE_REACH), pickups[1]);
  assert.equal(weaponGateFor(pickups, WEAPON_GATE_REACH), pickups[1]);
  assert.equal(weaponGateFor(pickups, lane), pickups[2]);
});

void test('seeded offers replace mastered families without duplicating either choice', () => {
  const row = expectPresent(weaponRowFor(42, 'intake'));
  assert.deepEqual(weaponRowFor(42, 'intake'), row);
  assert.notDeepEqual(weaponRowFor(42, 'recovery-canteen')?.order, row.order);
  assert.notDeepEqual(weaponRowFor(517, 'intake')?.order, row.order);
  const capped = { addition: 3 } as const;
  const advanced = weaponGatesFor(row, capped).flatMap(gate => gate.item ?? []);
  assert.equal(advanced.length, 2);
  assert.equal(new Set(advanced.map(item => item.kind)).size, 2);
  assert.ok(advanced.every(item => item.kind !== 'addition' && item.level === 1));
  assert.deepEqual(capped, { addition: 3 });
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
