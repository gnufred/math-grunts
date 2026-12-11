import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { writeMidi } from 'midi-file';
import { readMidiScore } from '../src/client/music/midi-score.ts';
import type { MidiScore, ScoreNote } from '../src/client/music/midi-score.ts';
import { EARTH_DEPARTURE_SECONDS } from '../src/shared/earth-victory.ts';
import { MusicPlayer } from '../src/client/music/player.ts';
import { MUSIC_CUES, SOUNDTRACKS, soundtrackUrl } from '../src/client/music/catalog.ts';
import { drawSoundtrack } from '../src/client/music/rotation.ts';
import { nextMusicBar, scoreCue } from '../src/client/music/score-cues.ts';

void test('each soundtrack contains a complete score on its own sixteenth-note grid', async () => {
  const urls = new Set<string>();
  for (const soundtrack of SOUNDTRACKS) {
    let barSeconds: number | undefined;
    for (const role of MUSIC_CUES) {
      const url = soundtrackUrl(soundtrack, role);
      assert.ok(!urls.has(url), url);
      urls.add(url);
      const cue = readMidiScore(await readFile(new URL(url)));
      assert.ok(cue.barSeconds, url);
      barSeconds ??= cue.barSeconds;
      assert.equal(cue.barSeconds, barSeconds, url);
      const bars = cue.duration / cue.barSeconds;
      assert.ok(Math.abs(bars - Math.round(bars)) < 1e-8, url);
      assert.ok(cue.notes.some(note => note.percussion) && cue.notes.some(note => !note.percussion), url);
      const step = cue.barSeconds / 16;
      for (const note of cue.notes) {
        assert.ok(Math.abs(note.at / step - Math.round(note.at / step)) < 1e-8, url);
        assert.ok(note.at >= 0 && note.at + note.duration <= cue.duration + 1e-8, url);
      }
      if (role === 'victory') {
        assert.equal(Math.round(bars), 2, url);
        assert.ok(cue.notes.some(note => note.percussion && note.at === 0 && note.pitch === 36), url);
        assert.ok(cue.notes.every(note => note.at + note.duration < EARTH_DEPARTURE_SECONDS), url);
      }
    }
  }
  assert.equal(urls.size, 30);
});

function stepsInBar(cue: MidiScore, bar: number, include: (note: ScoreNote) => boolean): number[] {
  assert.ok(cue.barSeconds);
  const stepSeconds = cue.barSeconds / 16;
  return cue.notes.filter(include).map(note => Math.round(note.at / stepSeconds))
    .filter(step => Math.floor(step / 16) === bar).map(step => step % 16);
}

void test('the racing cues establish the kick and backbeat before a short sprint can end', async () => {
  for (const soundtrack of SOUNDTRACKS) {
    const cue = readMidiScore(await readFile(new URL(soundtrackUrl(soundtrack, 'race'))));
    const kick = (note: ScoreNote): boolean => note.percussion && note.pitch === 36;
    const backbeat = (note: ScoreNote): boolean => note.percussion && note.velocity >= .48 && [38, 39, 40].includes(note.pitch);
    const twoStep = soundtrack.id === 'horizon-driver';
    assert.deepEqual(stepsInBar(cue, 0, kick), twoStep ? [0, 10] : [0, 4, 8, 12], soundtrack.id);
    assert.deepEqual(stepsInBar(cue, 1, kick), twoStep ? [0, 6, 10, 14] : [0, 4, 8, 12], soundtrack.id);
    assert.deepEqual(stepsInBar(cue, 0, backbeat), [4, 12], soundtrack.id);
    assert.deepEqual(stepsInBar(cue, 1, backbeat), [4, 12], soundtrack.id);
  }
});

void test('a draw offers every suite except the one played last', () => {
  for (const previous of SOUNDTRACKS) {
    const expected = SOUNDTRACKS.filter(soundtrack => soundtrack !== previous);
    assert.deepEqual(expected.map((_, slot) => drawSoundtrack(previous.id, () => (slot + .5) / expected.length)), expected);
  }
});

void test('MIDI edits preserve channel instruments and velocity across a tempo change and use the explicit loop end', () => {
  const bytes = writeMidi({
    header: { format: 1, numTracks: 2, ticksPerBeat: 480 },
    tracks: [[
      { type: 'setTempo', microsecondsPerBeat: 500000, deltaTime: 0 },
      { type: 'setTempo', microsecondsPerBeat: 250000, deltaTime: 480 },
      { type: 'marker', text: 'LOOP_END', deltaTime: 480 },
      { type: 'endOfTrack', deltaTime: 480 },
    ], [
      { type: 'programChange', channel: 0, programNumber: 48, deltaTime: 0 },
      { type: 'controller', channel: 0, controllerType: 10, value: 127, deltaTime: 0 },
      { type: 'noteOn', channel: 0, noteNumber: 64, velocity: 127, deltaTime: 240 },
      { type: 'noteOff', channel: 0, noteNumber: 64, velocity: 0, deltaTime: 480 },
      { type: 'endOfTrack', deltaTime: 0 },
    ]],
  });
  const cue = readMidiScore(Uint8Array.from(bytes));
  assert.equal(cue.barSeconds, null);
  assert.equal(cue.duration, .75);
  assert.deepEqual(cue.notes, [{ at: .25, duration: .375, pitch: 64, program: 48, percussion: false, velocity: 1, pan: 1 }]);
});

void test('all campaigns use the same cue roles, with handoffs scheduled on the current bar grid', () => {
  const fight = { phase: 'flying', flightMode: 'math-tunnel', enemies: [] } satisfies NonNullable<Parameters<typeof scoreCue>[0]>;
  assert.equal(scoreCue(null), 'debrief');
  assert.equal(scoreCue({ ...fight, phase: 'lobby' }), 'debrief');
  assert.equal(scoreCue(fight), 'flight');
  assert.equal(scoreCue({ ...fight, flightMode: 'side-shooter' }), 'shooter');
  assert.equal(scoreCue({ ...fight, flightMode: 'fast-math' }), 'race');
  assert.equal(scoreCue({ ...fight, flightMode: 'magnetic-sprint' }), 'race');
  assert.equal(scoreCue({ ...fight, phase: 'won' }), 'debrief');
  assert.equal(scoreCue({ ...fight, phase: 'lost' }), 'debrief');
  assert.equal(nextMusicBar(3.1, 1, 2), 5);
  assert.equal(nextMusicBar(3, 1, 2), 3);
  assert.equal(nextMusicBar(3.1, 1, null), 3.1);
});

void test('boss and victory cues follow the scene through the flyout', () => {
  const fight = {
    phase: 'dialogue', flightMode: 'math-tunnel', enemies: [],
    bossIntro: { enemyId: 8, kind: 'array-marshal', age: .4, duration: 2.45,
      line: { speaker: 'general', text: 'Brace.', textFr: 'Accrochez-vous.' } },
  } satisfies NonNullable<Parameters<typeof scoreCue>[0]>;
  const wreck = { x: 0, y: 1, station: 20, id: 8 };
  assert.equal(scoreCue(fight), 'boss');
  assert.equal(scoreCue({ ...fight, earthVictory: { age: 1, wreck } }), 'boss');
  assert.equal(scoreCue({ ...fight, earthVictory: { age: 4, departureAt: 3.8, wreck } }), 'victory');
  assert.equal(scoreCue({ ...fight, phase: 'won' }), 'debrief');
});

void test('a cue that fails after being deselected makes a fresh request on retry', async context => {
  const unavailable = () => new Response(null, { status: 503 });
  let finishFirstRequest: () => void = () => { assert.fail('The first request was never opened.'); };
  const pendingRequest = new Promise<Response>(resolve => {
    finishFirstRequest = () => { resolve(unavailable()); };
  });
  let requests = 0;
  context.mock.method(globalThis, 'fetch', () => ++requests === 1 ? pendingRequest : Promise.resolve(unavailable()));
  context.mock.method(console, 'warn', () => undefined);

  const player = new MusicPlayer();
  const audio = {
    currentTime: 0,
    destination: {},
    createGain: () => ({ gain: { value: 0 }, connect: () => undefined }),
  };
  player.attach(audio as unknown as AudioContext);
  const raceUrl = soundtrackUrl(SOUNDTRACKS[0], 'race');
  const deselected = player.select(raceUrl);
  await player.select(null);
  finishFirstRequest();
  assert.equal(await deselected, false);

  assert.equal(await player.select(raceUrl), false);
  assert.equal(requests, 2);
});
