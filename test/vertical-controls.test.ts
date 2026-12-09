import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VerticalControls } from '../src/client/vertical-controls.ts';

void test('vertical steering preferences survive a reload and apply only to the selected mode', () => {
  const saved = new Map<string, string>([['math-grunts:invert-vertical:magnetic-sprint', 'true']]);
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => { saved.set(key, value); },
  };
  const controls = new VerticalControls(storage);
  const upRight = { x: 1, y: 1 };
  const downLeft = { x: -1, y: -1 };
  assert.deepEqual(controls.apply('math-tunnel', upRight), upRight);
  assert.deepEqual(controls.apply('side-shooter', upRight), upRight);

  controls.setInverted('math-tunnel', true);
  const reloaded = new VerticalControls(storage);
  assert.deepEqual(reloaded.apply('math-tunnel', upRight), { x: 1, y: -1 });
  assert.deepEqual(reloaded.apply('math-tunnel', downLeft), { x: -1, y: 1 });
  assert.deepEqual(reloaded.apply('math-tunnel', { x: 0, y: 0 }), { x: 0, y: 0 });
  assert.deepEqual(reloaded.apply('side-shooter', upRight), upRight);
  assert.deepEqual(reloaded.apply('magnetic-sprint', upRight), upRight);

  reloaded.setInverted('side-shooter', true);
  reloaded.setInverted('math-tunnel', false);
  const secondReload = new VerticalControls(storage);
  assert.deepEqual(secondReload.apply('math-tunnel', downLeft), downLeft);
  assert.deepEqual(secondReload.apply('side-shooter', downLeft), { x: -1, y: 1 });
});
