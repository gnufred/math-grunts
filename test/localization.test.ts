import assert from 'node:assert/strict';
import { test } from 'node:test';
import { french } from '../src/client/fr.ts';
import { planContract } from '../src/game/course.ts';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { LESSONS } from '../src/game/math-curriculum.ts';
import { seededRandom } from '../src/game/random.ts';

void test('French templates preserve their placeholders and cover labels sent by the simulation', () => {
  const placeholders = (message: string) => [...message.matchAll(/\{\w+\}/gu)].map(match => match[0]).sort();
  for (const [english, frenchText] of Object.entries(french)) {
    assert.deepEqual(placeholders(frenchText), placeholders(english), english);
  }

  const random = seededRandom(42);
  for (const step of planContract(random)) {
    if ('label' in step) assert.ok(Object.hasOwn(french, step.label), step.label);
  }
  for (const { hazardLabel } of Object.values(DIFFICULTIES)) {
    assert.ok(Object.hasOwn(french, hazardLabel), hazardLabel);
  }
  for (const lesson of LESSONS) {
    assert.ok(Object.hasOwn(french, lesson.label), lesson.label);
    for (let correct = 0; correct < 4; correct++) {
      const { hint } = lesson.generate(random, correct);
      assert.ok(Object.hasOwn(french, hint), hint);
    }
  }
});
