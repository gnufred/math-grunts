import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { planJunction } from '../src/game/navigation-rooms.ts';
import { BRANCH_SECONDS, FORWARD_SPEED, JUNCTION_SECONDS, PORTAL_AFTER_DECISION, trackDistance, trackSpeed } from '../src/shared/flight-path.ts';
import type { Route, TrackView } from '../src/shared/model.ts';
import { parseClientMessage } from '../src/shared/protocol.ts';
import { cellSpans, MOUTH_OFFSET, passageProfile, profileX, railX, trackLandmarks, trunkProfile, TUNNEL_POINTS } from '../src/shared/track-layout.ts';
import { APP_VERSION, PROTOCOL_VERSION } from '../src/shared/version.ts';

const passages = { bypass: DIFFICULTIES[1], pressure: DIFFICULTIES[3] };

void test('cells contain two complete physical runs between each split and merge', () => {
  const split = 110;
  const merge = 231;
  const rooms = planJunction({ kind: 'fork', id: 'first', label: 'First' }, 2, undefined, 517);
  const junction = { id: 'first', route: 'pressure' as const, approach: 57.5, split, merge,
    passages: { bypass: rooms.bypass.view, pressure: rooms.pressure.view } };
  const later = { id: 'second', route: 'bypass' as const, approach: 290, split: 342.5, merge: 475, passages };
  const marks = [junction, later];
  const entry = cellSpans(6, marks);
  assert.deepEqual(entry.map(({ channel, start, end }) => [channel, start, end]),
    [['trunk', 96, split], ['bypass', split, 112], ['pressure', split, 112]]);
  assert.deepEqual(cellSpans(11, marks).map(span => span.channel), ['bypass', 'pressure']);
  assert.deepEqual(cellSpans(14, marks).map(({ channel, start, end }) => [channel, start, end]),
    [['bypass', 224, merge], ['pressure', 224, merge], ['trunk', merge, 240]]);
  assert.deepEqual(cellSpans(21, marks).map(span => span.channel), ['trunk', 'bypass', 'pressure']);
  assert.ok(passageProfile('bypass', 165, junction).x < -MOUTH_OFFSET);
  assert.ok(passageProfile('pressure', 165, junction).x > MOUTH_OFFSET);
  assert.ok(passageProfile('pressure', split, junction).width < passageProfile('bypass', split, junction).width);
  const straight = { ...junction, passages };
  assert.notEqual(passageProfile('pressure', split + (merge - split) * 0.32, junction).x,
    passageProfile('pressure', split + (merge - split) * 0.32, straight).x);
  for (const route of ['bypass', 'pressure'] as const) {
    const history = [{ ...junction, route }, later];
    for (const seam of [split, merge]) {
      const branch = passageProfile(route, seam, junction);
      assert.equal(railX(seam, history), branch.x);
      assert.ok(Math.abs(railX(seam - 0.01, history) - railX(seam + 0.01, history)) < 0.01);
    }
    const outer = TUNNEL_POINTS.filter(([x]) => Math.sign(x) === Math.sign(passageProfile(route, merge, junction).x));
    for (const [x] of outer) assert.equal(profileX(trunkProfile(merge, history), x), profileX(passageProfile(route, merge, junction), x));
  }
  assert.equal(railX(280, marks), 0);
  assert.equal(railX(split, marks), MOUTH_OFFSET);
  assert.equal(railX(later.split, marks), -MOUTH_OFFSET);
});

function junctionAt(id: string, start: number, route: Route | null) {
  const lockAt = start + JUNCTION_SECONDS;
  const splitAt = lockAt + PORTAL_AFTER_DECISION;
  return { id, lockAt, splitAt, mergeAt: splitAt + BRANCH_SECONDS, route, passages };
}

void test('locking a previously surveyed fork replaces the old centered rail', () => {
  const fork = junctionAt('first', 10, null);
  const preview: TrackView = { junctions: [fork] };
  const split = trackDistance(fork.splitAt, preview);
  assert.equal(railX(split, trackLandmarks(preview)), 0);
  const locked: TrackView = { junctions: [{ ...fork, route: 'pressure' }] };
  assert.equal(railX(split, trackLandmarks(locked)), MOUTH_OFFSET);
  assert.equal(railX(split, trackLandmarks(preview)), 0);
});

void test('repeated approaches accelerate smoothly and later junctions never move earlier track stations', () => {
  const start = 10;
  const first = junctionAt('first', start, 'pressure');
  const second = junctionAt('second', 34, 'bypass');
  const track: TrackView = { junctions: [first, second] };
  const marks = trackLandmarks(track);
  assert.equal(trackDistance(start, track), trackDistance(start));
  assert.equal(trackDistance(first.mergeAt, track), trackDistance(first.mergeAt, { junctions: [first] }));
  assert.ok(marks[1].approach > marks[0].merge);
  for (const { lockAt, splitAt, mergeAt } of [first, second]) {
    assert.ok(trackSpeed(lockAt, track) > 3 * FORWARD_SPEED);
    assert.equal(trackSpeed(splitAt + 1, track), FORWARD_SPEED);
    assert.equal(trackSpeed(mergeAt + 1, track), FORWARD_SPEED);
    assert.ok(trackDistance(splitAt, track) - trackDistance(lockAt, track) > 39);
    for (const seam of [lockAt, splitAt, splitAt + 0.8, mergeAt, mergeAt + 0.8]) {
      const epsilon = 0.001;
      const before = (trackDistance(seam, track) - trackDistance(seam - epsilon, track)) / epsilon;
      const after = (trackDistance(seam + epsilon, track) - trackDistance(seam, track)) / epsilon;
      assert.ok(Math.abs(after - before) < 0.001);
      assert.ok(Math.abs(after - trackSpeed(seam, track)) < 0.001);
    }
  }
});

void test('the wire version identifies joins and flight controls validate steering and roll', () => {
  assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(parseClientMessage(JSON.stringify({ type: 'join', code: 'ABC234', protocol: PROTOCOL_VERSION })),
    { type: 'join', code: 'ABC234', protocol: PROTOCOL_VERSION });
  assert.deepEqual(parseClientMessage('{"type":"create"}'), { type: 'create', protocol: 0 });
  assert.deepEqual(parseClientMessage('{"type":"contract-format","format":"race"}'), { type: 'contract-format', format: 'race' });
  assert.equal(parseClientMessage('{"type":"contract-format","format":"fast-math"}'), null);
  assert.equal(parseClientMessage('{"type":"contract-grade","grade":5}'), null);
  assert.deepEqual(parseClientMessage('{"type":"deploy-bomb"}'), { type: 'deploy-bomb' });
  assert.deepEqual(parseClientMessage('{"type":"choose-upgrade","gate":7,"choice":"division"}'),
    { type: 'choose-upgrade', gate: 7, choice: 'division' });
  assert.equal(parseClientMessage('{"type":"choose-upgrade","gate":0,"choice":"division"}'), null);
  assert.equal(parseClientMessage('{"type":"choose-upgrade","gate":7,"choice":"shield"}'), null);
  assert.deepEqual(parseClientMessage('{"type":"drive","x":-1,"y":1}'), { type: 'drive', x: -1, y: 1 });
  assert.equal(parseClientMessage('{"type":"drive","direction":1}'), null);
  assert.equal(parseClientMessage('{"type":"drive","x":-1,"y":1.1}'), null);
  assert.deepEqual(parseClientMessage('{"type":"drive","x":-1,"y":1,"roll":-1}'), { type: 'drive', x: -1, y: 1, roll: -1 });
  assert.equal(parseClientMessage('{"type":"drive","x":0,"y":0,"roll":0.5}'), null);
  assert.deepEqual(parseClientMessage('{"type":"race-drive","turn":-1,"throttle":1}'),
    { type: 'race-drive', turn: -1, throttle: 1 });
  assert.equal(parseClientMessage('{"type":"race-drive","turn":2,"throttle":0}'), null);
  assert.deepEqual(parseClientMessage('{"type":"race-drive","turn":0,"throttle":1,"roll":1}'),
    { type: 'race-drive', turn: 0, throttle: 1, roll: 1 });
  assert.equal(parseClientMessage('{"type":"race-drive","turn":0,"throttle":0,"roll":"1"}'), null);
  assert.deepEqual(parseClientMessage('{"type":"blaster","firing":true}'), { type: 'blaster', firing: true });
  assert.equal(parseClientMessage('{"type":"blaster","firing":"true"}'), null);
  assert.deepEqual(parseClientMessage('{"type":"set-paused","paused":false}'), { type: 'set-paused', paused: false });
  assert.equal(parseClientMessage('{"type":"set-paused","paused":"true"}'), null);
});

void test('continue sends the ID of the reviewed shot', () => {
  assert.deepEqual(parseClientMessage('{"type":"continue-math-review","question":14}'), { type: 'continue-math-review', question: 14 });
  assert.equal(parseClientMessage('{"type":"continue-math-review","question":"14"}'), null);
  assert.equal(parseClientMessage('{"type":"continue-math-review"}'), null);
});
