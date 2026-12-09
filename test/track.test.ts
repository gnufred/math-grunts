import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FORWARD_SPEED, JUNCTION_SECONDS, MERGE_APPROACH_SECONDS, PORTAL_AFTER_DECISION, SPLIT_APPROACH_DISTANCE,
  trackDistance, trackSpeed,
} from '../src/shared/flight-path.ts';
import { cellSpans, channelProfile, MERGE_TURN_DISTANCE, MOUTH_OFFSET, profileX, railX, trackLandmarks, TUNNEL_POINTS } from '../src/shared/track-layout.ts';
import { parseClientMessage } from '../src/shared/protocol.ts';
import { APP_VERSION, PROTOCOL_VERSION } from '../src/shared/version.ts';

test('cells contain two complete physical runs between the split and shared merge', () => {
  const split = 110;
  const merge = 231;
  const marks = { split, merge };
  const entry = cellSpans(6, marks);
  assert.deepEqual(entry.map(({ channel, start, end }) => [channel, start, end]),
    [['trunk', 96, split], ['bypass', split, 112], ['pressure', split, 112]]);
  assert.deepEqual(cellSpans(11, marks).map(span => span.channel), ['bypass', 'pressure']);
  assert.deepEqual(cellSpans(14, marks).map(({ channel, start, end }) => [channel, start, end]),
    [['bypass', 224, merge], ['pressure', 224, merge], ['trunk', merge, 240]]);
  assert.ok(channelProfile('bypass', 165, marks).x < -MOUTH_OFFSET);
  assert.ok(channelProfile('pressure', 165, marks).x > MOUTH_OFFSET);
  for (const route of ['bypass', 'pressure'] as const) {
    for (const seam of [split, merge]) {
      const branch = channelProfile(route, seam, marks);
      const chamber = channelProfile('trunk', seam, marks);
      assert.equal(railX(route, seam, marks), branch.x);
      assert.ok(Math.abs(railX(route, seam - 0.01, marks) - railX(route, seam + 0.01, marks)) < 0.01);
      const outer = TUNNEL_POINTS.filter(([x]) => Math.sign(x) === Math.sign(branch.x));
      for (const [x] of outer) assert.equal(profileX(chamber, x), profileX(branch, x));
    }
    assert.equal(Math.abs(railX(route, 300, marks)), 0);
  }
});

test('both approaches cover the full connected track with smooth acceleration and braking', () => {
  const start = 10;
  const mergeStart = 44;
  const lock = start + JUNCTION_SECONDS;
  const track = { splitAt: lock + PORTAL_AFTER_DECISION, mergeAt: mergeStart + MERGE_APPROACH_SECONDS };
  const marks = trackLandmarks(track);
  assert.equal(trackDistance(start, track), trackDistance(start));
  assert.equal(trackSpeed(start, track), FORWARD_SPEED);
  assert.equal(trackSpeed(mergeStart, track), FORWARD_SPEED);
  assert.ok(trackSpeed(lock, track) > 3 * FORWARD_SPEED);
  assert.equal(trackSpeed(track.splitAt + 1, track), FORWARD_SPEED);
  assert.equal(trackSpeed(track.mergeAt + 1, track), FORWARD_SPEED);
  assert.ok(Math.abs(marks.split! - trackDistance(lock, track) - SPLIT_APPROACH_DISTANCE) < 1e-8);
  assert.ok(marks.split! - trackDistance(start, track) - SPLIT_APPROACH_DISTANCE > 120);
  assert.ok(marks.merge! - trackDistance(mergeStart, track) - MERGE_TURN_DISTANCE > 130);
  for (const seam of [start, start + 1, lock, track.splitAt, track.splitAt + 0.8, mergeStart, track.mergeAt]) {
    const epsilon = 0.001;
    const before = (trackDistance(seam, track) - trackDistance(seam - epsilon, track)) / epsilon;
    const after = (trackDistance(seam + epsilon, track) - trackDistance(seam, track)) / epsilon;
    assert.ok(Math.abs(after - before) < 0.001);
    assert.ok(Math.abs(after - trackSpeed(seam, track)) < 0.001);
  }
});

test('the wire version identifies joins and the steering command validates both axes', () => {
  assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(parseClientMessage(JSON.stringify({ type: 'join', code: 'ABC234', protocol: PROTOCOL_VERSION })),
    { type: 'join', code: 'ABC234', protocol: PROTOCOL_VERSION });
  assert.deepEqual(parseClientMessage('{"type":"create"}'), { type: 'create', protocol: 0 });
  assert.deepEqual(parseClientMessage('{"type":"drive","x":-1,"y":1}'), { type: 'drive', x: -1, y: 1 });
  assert.equal(parseClientMessage('{"type":"drive","direction":1}'), null);
  assert.equal(parseClientMessage('{"type":"drive","x":-1,"y":1.1}'), null);
});

test('continue sends the ID of the reviewed shot', () => {
  assert.deepEqual(parseClientMessage('{"type":"continue-math-review","question":14}'), { type: 'continue-math-review', question: 14 });
  assert.equal(parseClientMessage('{"type":"continue-math-review","question":"14"}'), null);
  assert.equal(parseClientMessage('{"type":"continue-math-review"}'), null);
});
