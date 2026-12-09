import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planPassage } from '../src/game/course.ts';
import { DIFFICULTIES, difficultyAfterChoice } from '../src/game/difficulty.ts';
import { seededRandom } from '../src/game/random.ts';

test('each route choice changes the rating one step and stops at the endpoints', () => {
  const ratings = [1, 2, 3, 4, 5] as const;
  assert.deepEqual(ratings.map(rating => difficultyAfterChoice(rating, 'pressure')), [2, 3, 4, 5, 5]);
  assert.deepEqual(ratings.map(rating => difficultyAfterChoice(rating, 'bypass')), [1, 1, 2, 3, 4]);
  for (const [lower, higher] of [[1, 2], [2, 3], [3, 4], [4, 5]] as const) {
    const easy = DIFFICULTIES[lower];
    const hard = DIFFICULTIES[higher];
    assert.ok(easy.mouthWidth > hard.mouthWidth && easy.width > hard.width);
    assert.ok(easy.combat.shield < hard.combat.shield && easy.combat.damage < hard.combat.damage);
    assert.ok(easy.combat.interval > hard.combat.interval);
    assert.ok(easy.hazards.length < hard.hazards.length);
    assert.deepEqual(hard.hazards.slice(0, easy.hazards.length), easy.hazards);
  }
});

test('hazard placement can change between runs without changing the route grade', () => {
  const fork = { kind: 'fork', id: 'test', label: 'Test Junction' } as const;
  const first = planPassage(fork, 4, 'pressure', seededRandom(15));
  const next = planPassage(fork, 4, 'pressure', seededRandom(517));
  assert.deepEqual(first, planPassage(fork, 4, 'pressure', seededRandom(15)));
  assert.deepEqual(first.view, next.view);
  assert.ok(!Object.hasOwn(first.view, 'difficulty'));
  assert.notDeepEqual(first.travel.debris, next.travel.debris);
});
