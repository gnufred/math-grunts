import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cellSpans, channelProfile, MOUTH_OFFSET, railX, trackLandmarks } from '../src/shared/track-layout.ts';
import { parseClientMessage } from '../src/shared/protocol.ts';
import { APP_VERSION, PROTOCOL_VERSION } from '../src/shared/version.ts';

test('cells contain two complete physical runs between the split and shared merge', () => {
  const marks = trackLandmarks({ splitAt: 10, mergeAt: 21 });
  const split = 110;
  const merge = 231;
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
      assert.equal(railX(route, seam, marks), channelProfile(route, seam, marks).x);
      assert.ok(Math.abs(railX(route, seam - 0.01, marks) - railX(route, seam + 0.01, marks)) < 0.01);
    }
    assert.equal(Math.abs(railX(route, 300, marks)), 0);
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
