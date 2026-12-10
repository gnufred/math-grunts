import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approachingUpgradeGate } from '../src/client/flight-guide.ts';
import { isSteeringKey, keyboardSteering, matchesBinding, readKeyboardKey, upgradeChoiceForKey } from '../src/client/keyboard.ts';
import type { KeyboardKey } from '../src/client/keyboard.ts';
import { nextWeaponUpgrade } from '../src/shared/upgrades.ts';
import { STARTING_LOADOUT } from '../src/shared/weapons.ts';

void test('the gate warning begins shortly before the crossing and clears at the gate', () => {
  assert.equal(approachingUpgradeGate(1, 4), undefined);
  assert.equal(approachingUpgradeGate(2, 4), 2);
  assert.equal(approachingUpgradeGate(4, 4), undefined);
  assert.equal(approachingUpgradeGate(2, undefined), undefined);
});

void test('the gate previews a new family, a level gain, and an unavailable capped family', () => {
  const normal = { cap: 3, initialLevel: 1 } as const;
  const orbit = { cap: 5, initialLevel: 2 } as const;
  assert.deepEqual(nextWeaponUpgrade(STARTING_LOADOUT, 'division', normal), { kind: 'division', level: 1 });
  assert.deepEqual(nextWeaponUpgrade(STARTING_LOADOUT, 'division', orbit), { kind: 'division', level: 2 });
  assert.deepEqual(nextWeaponUpgrade(STARTING_LOADOUT, 'addition', normal), { kind: 'addition', level: 2 });
  assert.equal(nextWeaponUpgrade({ addition: 3 }, 'addition', normal), undefined);
  assert.equal(nextWeaponUpgrade({ addition: 5 }, 'addition', orbit), undefined);
  assert.equal(upgradeChoiceForKey({ key: 'é', code: 'Digit2' }), 'subtraction');
  assert.equal(upgradeChoiceForKey({ key: '0', code: 'Numpad0' }), 'skip');
});

void test('held keys use the current flight axes and opposite keys keep keyboard priority', () => {
  const held = new Set<KeyboardKey>(['up']);
  assert.deepEqual(keyboardSteering('side-shooter', held), { x: 0, y: 1 });
  assert.equal(keyboardSteering('magnetic-sprint', held), undefined);
  assert.equal(isSteeringKey('side-shooter', 'a'), false);
  assert.equal(isSteeringKey('magnetic-sprint', 'a'), true);

  for (const key of ['w', 's']) assert.equal(readKeyboardKey({ key, shiftKey: false }), undefined);
  held.add('left');
  assert.deepEqual(keyboardSteering('magnetic-sprint', held), { x: -1, y: 0 });
  held.add('right');
  assert.deepEqual(keyboardSteering('magnetic-sprint', held), { x: 0, y: 0 });

  const backwards = readKeyboardKey({ key: 'Tab', shiftKey: true });
  assert.ok(backwards);
  assert.equal(matchesBinding(backwards, 'focusNext'), false);
  assert.equal(matchesBinding(backwards, 'focusPrevious'), true);
});
