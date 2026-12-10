import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REPO_CLAMP_KIND } from '../src/shared/model.ts';
import { planIntake, planJunction } from '../src/game/navigation-rooms.ts';
import { DIFFICULTIES, difficultyAfterChoice } from '../src/game/difficulty.ts';
import { BRANCH_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION } from '../src/shared/flight-path.ts';

const fork = { kind: 'fork', id: 'test', label: 'Test Junction' } as const;

void test('each route choice changes the rating one step and stops at the endpoints', () => {
  const ratings = [1, 2, 3, 4, 5] as const;
  assert.deepEqual(ratings.map(rating => difficultyAfterChoice(rating, 'pressure')), [2, 3, 4, 5, 5]);
  assert.deepEqual(ratings.map(rating => difficultyAfterChoice(rating, 'bypass')), [1, 1, 2, 3, 4]);
  for (const [lower, higher] of [[1, 2], [2, 3], [3, 4], [4, 5]] as const) {
    const easy = DIFFICULTIES[lower];
    const hard = DIFFICULTIES[higher];
    assert.ok(easy.mouthWidth > hard.mouthWidth && easy.width > hard.width);
    assert.ok(easy.combat.shield < hard.combat.shield && easy.combat.damage < hard.combat.damage);
    assert.ok(easy.combat.interval > hard.combat.interval);
  }
});

void test('hazard placement can change between runs without changing the route grade', () => {
  const first = planJunction(fork, 4, undefined, 15).pressure;
  const next = planJunction(fork, 4, undefined, 517).pressure;
  assert.deepEqual(first, planJunction(fork, 4, undefined, 15).pressure);
  assert.equal(first.difficulty, next.difficulty);
  assert.equal(first.view.mouthWidth, next.view.mouthWidth);
  assert.ok(!Object.hasOwn(first.view, 'difficulty'));
  assert.notDeepEqual(first.travel.debris, next.travel.debris);
});

void test('junctions offer distinct layouts and avoid repeating the previous passage', () => {
  const rooms = Array.from({ length: 5 }, () => new Set<string>());
  const clamps = Array.from({ length: 5 }, () => 0);
  for (let seed = 0; seed < 80; seed++) {
    const opening = planJunction(fork, 1, undefined, seed);
    const next = planJunction(fork, 3, opening.pressure.layout, seed ^ 0x918);
    assert.deepEqual(opening, planJunction(fork, 1, undefined, seed));
    assert.notEqual(opening.pressure.layout, opening.bypass.layout);
    assert.equal(opening.bypass.travel.seconds, opening.pressure.travel.seconds);
    assert.ok(opening.bypass.travel.seconds < PORTAL_AFTER_DECISION + BRANCH_SECONDS + MERGE_EXIT_SECONDS);
    assert.notEqual(next.bypass.layout, next.pressure.layout);
    assert.ok(Object.values(next).every(plan => plan.layout !== opening.pressure.layout));
    const intake = planIntake(seed);
    assert.equal(intake.debris?.length, 3);
    assert.ok(intake.debris.some(item => item.kind === 'scrap'));
    const final = planJunction(fork, 4, next.pressure.layout, seed ^ 0x251);
    const middle = planJunction(fork, 2, opening.pressure.layout, seed ^ 0x409);
    const grades = [opening.bypass, opening.pressure, middle.pressure, next.pressure, final.pressure];
    for (const [index, plan] of grades.entries()) {
      rooms[index].add(plan.layout);
      const debris = plan.travel.debris;
      assert.ok(debris);
      assert.equal(debris.length, [4, 6, 7, 9, 12][index]);
      assert.ok(debris[0].at - PORTAL_AFTER_DECISION < 1.15);
      assert.ok((debris.at(-1)?.at ?? Infinity) < plan.travel.seconds - MERGE_EXIT_SECONDS - 0.65);
      assert.equal(plan.travel.upgradeGate, undefined);
      assert.equal(debris.some(item => item.kind === 'saw'), index >= 1);
      if (debris.some(item => item.kind === REPO_CLAMP_KIND)) clamps[index]++;
    }
  }
  assert.ok(rooms.every(deck => deck.size >= 4));
  assert.ok(clamps.every(total => total > 5 && total < 35));
});
