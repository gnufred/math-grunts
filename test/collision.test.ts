import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escortDodge } from '../src/client/escort.ts';
import { constrainFlight, constrainToTunnel, debrisContact, flightPoint } from '../src/game/collision.ts';
import { shieldOrbContact } from '../src/game/shield-recovery.ts';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import type { DebrisView, ShieldOrb } from '../src/shared/model.ts';
import { FORWARD_SPEED } from '../src/shared/flight-path.ts';
import { trackLandmarks } from '../src/shared/track-layout.ts';

const marks = trackLandmarks();
const obstacle = { id: 21, at: 5, station: 180, x: -3.45, y: -0.38, radius: 0.83, kind: 'scrap' } satisfies DebrisView;

test('wall bevel and floor contacts project the craft back onto the drawn section', () => {
  const section = constrainToTunnel({ x: 20, y: -10 }, 20, marks);
  assert.ok(section.hit);
  assert.ok(section.position.x < 8.3);
  assert.ok(section.position.y > -2.3);
  assert.equal(constrainToTunnel(section.position, 20, marks).hit, false);
  const ceiling = constrainToTunnel({ x: 0, y: 40 }, 20, marks);
  assert.ok(ceiling.hit);
  assert.ok(Math.abs(ceiling.position.y - 5.95) < 1e-8);
});

test('a fast crossing can scrape the visible narrow mouth before the passage widens', () => {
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

test('a fast hit on a pillar puts the chips on its forward face', () => {
  const pillar = { id: 22, at: 5, station: 180, x: 0, y: 1.85, kind: 'pillar',
    halfSize: { x: 0.9, y: 4.55, z: 0.68 } } satisfies DebrisView;
  const approach = flightPoint({ x: 0, y: 4 }, 176, marks);
  const through = flightPoint({ x: 0, y: 4 }, 185, marks);
  assert.deepEqual(debrisContact(approach, through, pillar, marks), { x: 0, y: 4, station: 179.32 });
  assert.equal(debrisContact({ ...approach, x: 3 }, { ...through, x: 3 }, pillar, marks), null);
});

test('a swept debris hit survives a tick that starts and ends past the surface', () => {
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

test('a fast pass can gather an orb between samples and a parallel pass below it misses', () => {
  const landing = { x: 0, y: 1.65, depth: 22 };
  const orb: ShieldOrb = { id: 8, enemyId: 7, releasedAt: 0, origin: landing, landing };
  const track = { junctions: [] };
  const from = flightPoint({ x: -3.1, y: landing.y }, 18.15, marks);
  const to = flightPoint({ x: 3.1, y: landing.y }, 25.85, marks);
  assert.equal(shieldOrbContact(orb, from, to, 1.65, 2.35, 0, track, marks), 0.5);
  assert.equal(shieldOrbContact(orb, { ...from, y: 0 }, { ...to, y: 0 }, 1.65, 2.35, 0, track, marks), null);
});

test('a wingmate climbs for an upcoming object in its lane and comes back afterwards', () => {
  const pose = { x: obstacle.x, y: obstacle.y };
  const at = obstacle.station;
  const speed = 29;
  assert.deepEqual(escortDodge(pose, at - 4 * speed, [obstacle], speed), pose);
  assert.ok(escortDodge(pose, at - 0.5 * speed, [obstacle], speed).y > obstacle.y + obstacle.radius);
  assert.deepEqual(escortDodge(pose, at + speed, [obstacle], speed), pose);
  assert.deepEqual(escortDodge({ ...pose, x: 3.4 }, at - 0.5 * speed, [obstacle], speed), { ...pose, x: 3.4 });
});
