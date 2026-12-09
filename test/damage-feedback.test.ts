import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DamageFeedback } from '../src/client/damage-feedback.ts';

void test('a burst of damage keeps the same dim pulse and leaves at least 1.2 seconds between pulses', () => {
  const damage = new DamageFeedback();
  assert.deepEqual(damage.sample(0), { tint: 0, shake: 0 });
  damage.hit(1000);
  assert.equal(damage.sample(1000).tint, 0);
  const rising = damage.sample(1040).tint;
  assert.ok(rising > 0);
  damage.hit(1040);
  assert.equal(damage.sample(1040).tint, rising);
  assert.equal(damage.sample(1085).tint, 0.28);
  assert.ok(damage.sample(1175).tint < 0.28);
  assert.equal(damage.sample(1445).tint, 0);
  damage.hit(2199);
  assert.equal(damage.sample(2205).tint, 0);
  damage.hit(2206);
  assert.ok(damage.sample(2240).tint > 0);
});

void test('rapid hits let the hull settle, and clearing removes motion without resetting the tint interval', () => {
  const damage = new DamageFeedback();
  damage.hit(500);
  assert.equal(damage.sample(500).shake, -1);
  const kick = damage.sample(550).shake;
  damage.hit(550);
  assert.equal(damage.sample(550).shake, kick);
  assert.equal(damage.sample(735).shake, 0);
  damage.hit(736);
  assert.equal(damage.sample(736).shake, 1);
  damage.clear();
  assert.deepEqual(damage.sample(760), { tint: 0, shake: 0 });
  damage.hit(900);
  assert.equal(damage.sample(945).tint, 0);
  assert.notEqual(damage.sample(945).shake, 0);
});
