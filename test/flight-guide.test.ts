import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approachingRepairGate } from '../src/client/flight-guide.ts';
import { isSteeringKey, keyboardSteering, matchesBinding, readKeyboardKey } from '../src/client/keyboard.ts';
import type { KeyboardKey } from '../src/client/keyboard.ts';
import { nextWeaponRank } from '../src/shared/weapons.ts';
import { parseClientMessage } from '../src/shared/protocol.ts';

void test('the gate warning begins shortly before the crossing and clears at the gate', () => {
  assert.equal(approachingRepairGate(1, 4), undefined);
  assert.equal(approachingRepairGate(2, 4), 2);
  assert.equal(approachingRepairGate(4, 4), undefined);
  assert.equal(approachingRepairGate(2, undefined), undefined);
});

void test('main and keypad rank controls share the five-rank limits', () => {
  assert.equal(nextWeaponRank(1, -1), 1);
  assert.equal(nextWeaponRank(2, 1), 3);
  assert.equal(nextWeaponRank(5, 1), 5);
  const minus = readKeyboardKey({ key: '-', code: 'Minus', shiftKey: false });
  const equal = readKeyboardKey({ key: '=', code: 'Equal', shiftKey: false });
  assert.ok(minus && matchesBinding(minus, 'rankDown'));
  assert.ok(equal && matchesBinding(equal, 'rankUp'));
  assert.ok(matchesBinding('plus', 'rankUp'));
  assert.equal(readKeyboardKey({ key: '+', code: 'Equal', shiftKey: true }), 'plus');
  assert.equal(readKeyboardKey({ key: 'Add', code: 'NumpadAdd', shiftKey: false }), 'plus');
  assert.equal(readKeyboardKey({ key: 'Subtract', code: 'NumpadSubtract', shiftKey: false }), 'minus');
  assert.deepEqual(parseClientMessage('{"type":"math-loadout","families":["division","addition"],"rank":5}'),
    { type: 'math-loadout', families: ['addition', 'division'], rank: 5 });
  for (const families of [[], ['addition', 'addition'], ['unknown']]) {
    assert.equal(parseClientMessage(JSON.stringify({ type: 'math-loadout', families, rank: 1 })), null);
  }
  assert.equal(parseClientMessage('{"type":"weapon-rank","step":2}'), null);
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
