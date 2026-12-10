import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SideShooter } from '../src/game/side-shooter.ts';
import { ENEMIES } from '../src/game/encounter.ts';
import { FORWARD_SPEED } from '../src/shared/flight-path.ts';
import { RECALL_DAMAGED_INTERVAL, RECALL_LANES, RECALL_MISSILE_SPEED, RECALL_SPREAD_SECONDS } from '../src/shared/recall-relay.ts';
import { HOSTILE_BOLT_SPEED } from '../src/shared/side-shooter.ts';
import { expectPresent } from './expect-present.ts';

void test('the Recall Relay preserves a warned gap through shield break, then fires a tighter spread', () => {
  let serial = 0;
  const encounterAt = 4;
  const arrival = ENEMIES['recall-relay'];
  const firstFire = encounterAt + arrival.first;
  const gallery = new SideShooter(0, [{ id: 'hit', x: 0 }, { id: 'gap', x: 0 }], 2, {
    patrols: [{ at: encounterAt, kind: 'recall-relay', y: 1.46 }], debris: [],
  }, () => ++serial);
  const impacts: { id: string; damage: number; missile: boolean }[] = [];
  const vents: string[] = [];
  const pilots = [['hit', RECALL_LANES[4]], ['gap', RECALL_LANES[2]]] as const;
  const callbacks: Parameters<SideShooter['advance']>[2] = {
    fire: () => undefined,
    patrolFire: () => undefined,
    hit: () => undefined,
    damageDealt: () => undefined,
    impact: (id, _enemyId, damage, _position, missile) => impacts.push({ id, damage, missile }),
    bossVent: kind => vents.push(kind),
    destroy: () => assert.fail('The Relay should survive both salvoes.'),
  };
  let age = 0;
  const flyTo = (end: number) => {
    while (age < end) {
      const step = Math.min(end, age + 1 / 60);
      gallery.advance(step, new Map(pilots.map(([id, lane]) => [id, {
        inSpacesuit: false, from: { x: 0, y: lane, distance: age * FORWARD_SPEED },
        to: { x: 0, y: lane, distance: step * FORWARD_SPEED },
      }])), callbacks);
      age = step;
    }
  };

  flyTo(firstFire - 0.4);
  const boss = expectPresent(gallery.view().enemies[0]);
  const warning = [RECALL_LANES[0], RECALL_LANES[1], RECALL_LANES[4], RECALL_LANES[5]];
  assert.equal(gallery.bossKind, 'recall-relay');
  assert.deepEqual(boss.missileLanes, warning);
  gallery.detonateMathBomb('gap', Math.ceil(boss.maxShield * 0.55), callbacks);
  assert.deepEqual(vents, ['recall-relay']);
  assert.deepEqual(gallery.view().enemies[0].missileLanes, warning);

  flyTo(firstFire);
  const first = gallery.view().bolts;
  assert.deepEqual(first.map(bolt => bolt.missile?.lane), warning);
  for (const bolt of first) assert.equal(bolt.y, expectPresent(bolt.missile).launchY);
  flyTo(firstFire + RECALL_SPREAD_SECONDS);
  const fannedOut = gallery.view().bolts;
  assert.equal(fannedOut.length, warning.length);
  for (const [index, bolt] of fannedOut.entries()) {
    assert.ok(Math.abs(bolt.y - warning[index]) < 1e-8);
    const speed = (bolt.station - first[index].station) / RECALL_SPREAD_SECONDS;
    assert.ok(Math.abs(speed - RECALL_MISSILE_SPEED) < 1e-8);
    assert.ok(FORWARD_SPEED - speed < 0.5 * (FORWARD_SPEED - HOSTILE_BOLT_SPEED));
  }
  flyTo(firstFire + 1.9);
  assert.deepEqual(impacts, [{ id: 'hit', damage: arrival.damage, missile: true }]);
  const tightened = expectPresent(gallery.view().enemies[0].missileLanes);
  assert.equal(tightened.length, RECALL_LANES.length - 1);
  flyTo(firstFire + RECALL_DAMAGED_INTERVAL + 0.01);
  assert.deepEqual(gallery.view().bolts.filter(bolt => bolt.age < 0.1).map(bolt => bolt.missile?.lane), tightened);
});
