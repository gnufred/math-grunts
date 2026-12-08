import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escortDodge } from '../src/client/escort.ts';
import { constrainToTunnel, crossesDebris, flightPoint } from '../src/game/collision.ts';
import type { DebrisView } from '../src/shared/model.ts';
import { FORWARD_SPEED } from '../src/shared/flight-path.ts';
import { trackLandmarks } from '../src/shared/track-layout.ts';

const marks = trackLandmarks();
const obstacle: DebrisView = { id: 21, at: 5, station: 180, x: -3.45, y: -0.38, radius: 0.83, kind: 'scrap' };

test('wall bevel and floor contacts project the craft back onto the drawn section', () => {
  const section = constrainToTunnel({ x: 20, y: -10 }, null, 20, marks);
  assert.ok(section.hit);
  assert.ok(section.position.x < 8.3);
  assert.ok(section.position.y > -2.3);
  assert.equal(constrainToTunnel(section.position, null, 20, marks).hit, false);
  const ceiling = constrainToTunnel({ x: 0, y: 40 }, null, 20, marks);
  assert.ok(ceiling.hit);
  assert.ok(Math.abs(ceiling.position.y - 5.95) < 1e-8);
});

test('a swept debris hit survives a tick that starts and ends past the surface', () => {
  const start = obstacle.station - 0.35 * FORWARD_SPEED;
  const end = obstacle.station + 0.35 * FORWARD_SPEED;
  assert.equal(crossesDebris(
    flightPoint({ x: obstacle.x - 3.65, y: obstacle.y }, start, null, marks),
    flightPoint({ x: obstacle.x + 3.65, y: obstacle.y }, end, null, marks),
    obstacle, null, marks,
  ), true);
  const above = { x: obstacle.x, y: obstacle.y + 2.8 };
  assert.equal(crossesDebris(flightPoint(above, start, null, marks), flightPoint(above, end, null, marks),
    obstacle, null, marks), false);
});

test('a wingmate climbs for an upcoming object in its lane and comes back afterwards', () => {
  const pose = { x: obstacle.x, y: obstacle.y };
  const at = obstacle.station;
  const speed = 29;
  assert.equal(escortDodge(pose, at - 4 * speed, [obstacle], speed), pose.y);
  assert.ok(escortDodge(pose, at - 0.5 * speed, [obstacle], speed) > obstacle.y + obstacle.radius);
  assert.equal(escortDodge(pose, at + speed, [obstacle], speed), pose.y);
  assert.equal(escortDodge({ ...pose, x: 3.4 }, at - 0.5 * speed, [obstacle], speed), pose.y);
});
