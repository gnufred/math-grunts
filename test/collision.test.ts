import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avoidObstacle } from '../src/game/autopilot-flight.ts';
import { constrainFlight, constrainToTunnel, debrisContact, flightPoint } from '../src/game/collision.ts';
import { shieldOrbContact } from '../src/game/shield-recovery.ts';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { planJunction } from '../src/game/navigation-rooms.ts';
import { REPO_CLAMP_KIND } from '../src/shared/model.ts';
import type { DebrisView, ShieldOrb } from '../src/shared/model.ts';
import { BRANCH_SECONDS, FORWARD_SPEED, PORTAL_AFTER_DECISION, trackDistance } from '../src/shared/flight-path.ts';
import { hazardSweepProgress } from '../src/shared/obstacles.ts';
import { trackLandmarks } from '../src/shared/track-layout.ts';

const marks = trackLandmarks();
const obstacle = { id: 21, at: 5, station: 180, x: -3.45, y: -0.38, radius: 0.83, kind: 'scrap' } satisfies DebrisView;

void test('wall bevel and floor contacts project the craft back onto the drawn section', () => {
  const section = constrainToTunnel({ x: 20, y: -10 }, 20, marks);
  assert.ok(section.hit);
  assert.ok(section.position.x < 8.3);
  assert.ok(section.position.y > -2.3);
  assert.equal(constrainToTunnel(section.position, 20, marks).hit, false);
  const ceiling = constrainToTunnel({ x: 0, y: 40 }, 20, marks);
  assert.ok(ceiling.hit);
  assert.ok(Math.abs(ceiling.position.y - 5.95) < 1e-8);
});

void test('a fast crossing can scrape the visible narrow mouth before the passage widens', () => {
  const junction = { id: 'test', route: 'pressure' as const, approach: 40, split: 90, merge: 210,
    passages: { bypass: DIFFICULTIES[3], pressure: DIFFICULTIES[5] } };
  const wideOffset = { x: 3.6, y: 0 };
  assert.equal(constrainToTunnel(wideOffset, 112, [junction]).hit, false);
  const scrape = constrainFlight(wideOffset, wideOffset, 88, 112, [junction]);
  assert.equal(scrape.hit, true);
  assert.ok(scrape.position.x < 3);
  const centered = { x: 0, y: 0 };
  assert.equal(constrainFlight(centered, centered, 88, 112, [junction]).hit, false);
});

void test('a fast hit on a pillar puts the chips on its forward face', () => {
  const pillar = { id: 22, at: 5, station: 180, x: 0, y: 1.85, kind: 'pillar',
    halfSize: { x: 0.9, y: 4.55, z: 0.68 } } satisfies DebrisView;
  const approach = flightPoint({ x: 0, y: 4 }, 176, marks);
  const through = flightPoint({ x: 0, y: 4 }, 185, marks);
  assert.deepEqual(debrisContact(approach, through, pillar, marks), { x: 0, y: 4, station: 179.32 });
  assert.equal(debrisContact({ ...approach, x: 3 }, { ...through, x: 3 }, pillar, marks), null);
});

void test('the two high-grade roll gates sweep both panels and leave a path over the top', () => {
  for (const current of [2, 3, 4] as const) {
    const fork = { kind: 'fork', id: 'test', label: 'Test Junction' } as const;
    const passage = planJunction(fork, current, undefined, 517).pressure;
    const gate = passage.travel.debris?.find(item => item.kind === 'roll-gate');
    if (current === 2) {
      assert.equal(gate, undefined);
      continue;
    }
    assert.ok(gate);
    const lockAt = 30;
    const splitAt = lockAt + PORTAL_AFTER_DECISION;
    const track = { junctions: [{ id: fork.id, lockAt, splitAt, mergeAt: splitAt + BRANCH_SECONDS, route: 'pressure' as const,
      passages: { pressure: passage.view, bypass: DIFFICULTIES[1] } }] };
    const landmarks = trackLandmarks(track);
    const obstacle = { ...gate, id: 21, station: trackDistance(lockAt + gate.at, track) };
    const contact = (x: number, y: number, before = 0, after = before) => debrisContact(
      flightPoint({ x, y }, obstacle.station - 6, landmarks), flightPoint({ x, y }, obstacle.station + 6, landmarks),
      obstacle, landmarks, before, after);
    assert.ok(contact(0, 0), 'the level hull must strike a panel');
    assert.equal(contact(-0.36, 0, Math.PI / 2), null);
    assert.equal(contact(0.36, 0, -Math.PI / 2), null);
    assert.ok(contact(1, 0, Math.PI / 2), 'a rolled hull still has to line up with the gap');
    assert.ok(contact(0, 0, Math.PI / 2, 0), 'part of the sweep still has a wide hull');
    assert.equal(contact(0, 5.2), null);
  }
});

void test('a saw and a Repo Clamp reach their crossing pose before the swept ship can hit', () => {
  const fork = { kind: 'fork', id: 'test', label: 'Test Junction' } as const;
  const hazards: DebrisView[] = [];
  for (let seed = 0; seed < 80 && hazards.length < 2; seed++) {
    const passage = planJunction(fork, 1, undefined, seed).pressure.travel;
    for (const obstacle of passage.debris ?? []) {
      if ((obstacle.kind === 'saw' || obstacle.kind === REPO_CLAMP_KIND) && !hazards.some(item => item.kind === obstacle.kind)) {
        hazards.push({ ...obstacle, id: seed, station: 180 });
      }
    }
  }
  assert.equal(hazards.length, 2);
  assert.equal(hazardSweepProgress(28), 0);
  assert.ok(hazardSweepProgress(15) > 0 && hazardSweepProgress(15) < 1);
  assert.equal(hazardSweepProgress(5), 1);
  for (const obstacle of hazards) {
    assert.ok(debrisContact(flightPoint(obstacle, 175, marks), flightPoint(obstacle, 185, marks), obstacle, marks));
    const clear = { x: obstacle.x, y: obstacle.y + 2.2 };
    assert.equal(debrisContact(flightPoint(clear, 175, marks), flightPoint(clear, 185, marks), obstacle, marks), null);
  }
});

void test('a swept debris hit survives a tick that starts and ends past the surface', () => {
  const start = obstacle.station - 0.35 * FORWARD_SPEED;
  const end = obstacle.station + 0.35 * FORWARD_SPEED;
  const contact = debrisContact(
    flightPoint({ x: obstacle.x - 3.65, y: obstacle.y }, start, marks),
    flightPoint({ x: obstacle.x + 3.65, y: obstacle.y }, end, marks),
    obstacle, marks,
  );
  assert.ok(contact);
  assert.ok(Math.abs(contact.x - obstacle.x) < 1e-8);
  assert.equal(contact.station, obstacle.station);
  const above = { x: obstacle.x, y: obstacle.y + 2.8 };
  assert.equal(debrisContact(flightPoint(above, start, marks), flightPoint(above, end, marks), obstacle, marks), null);
});

void test('a fast pass can gather an orb between samples and a parallel pass below it misses', () => {
  const landing = { x: 0, y: 1.65, depth: 22 };
  const orb: ShieldOrb = { id: 8, enemyId: 7, releasedAt: 0, origin: landing, landing };
  const track = { junctions: [] };
  const from = flightPoint({ x: -3.1, y: landing.y }, 18.15, marks);
  const to = flightPoint({ x: 3.1, y: landing.y }, 25.85, marks);
  assert.equal(shieldOrbContact(orb, from, to, 1.65, 2.35, 0, track, marks), 0.5);
  assert.equal(shieldOrbContact(orb, { ...from, y: 0 }, { ...to, y: 0 }, 1.65, 2.35, 0, track, marks), null);
});

void test('an autopilot climbs for an upcoming object and returns to its lane afterwards', () => {
  const pose = { x: obstacle.x, y: obstacle.y };
  const at = obstacle.station;
  const speed = 29;
  assert.deepEqual(avoidObstacle(pose, at - 4 * speed, obstacle, speed), pose);
  assert.ok(avoidObstacle(pose, at - 0.5 * speed, obstacle, speed).y > obstacle.y + obstacle.radius);
  assert.deepEqual(avoidObstacle(pose, at + speed, obstacle, speed), pose);
});
