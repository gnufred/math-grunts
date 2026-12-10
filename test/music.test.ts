import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { writeMidi } from 'midi-file';
import { readMidiScore } from '../src/client/music/midi-score.ts';
import type { MidiScore, ScoreNote } from '../src/client/music/midi-score.ts';
import { EARTH_DEPARTURE_SECONDS } from '../src/shared/earth-victory.ts';
import { MusicPlayer } from '../src/client/music/player.ts';
import { MUSIC, MUSIC_IDS } from '../src/client/music/catalog.ts';
import { nextMusicBar, scoreCue } from '../src/client/music/score-cues.ts';

void test('all flight cues share a downbeat grid and contain melodic and drum parts', async () => {
  for (const id of MUSIC_IDS) {
    const bytes = await readFile(new URL(`../music/tracks/${id}.mid`, import.meta.url));
    const cue = readMidiScore(bytes);
    assert.ok(cue.barSeconds);
    const bars = cue.duration / cue.barSeconds;
    assert.ok(Math.abs(bars - Math.round(bars)) < 1e-8, id);
    assert.ok(Math.abs(cue.barSeconds - 4 * 60 / 144) < 1e-5, id);
    assert.ok(cue.notes.some(note => note.percussion) && cue.notes.some(note => !note.percussion), id);
    assert.ok(cue.notes.every(note => note.at >= 0 && note.at + note.duration <= cue.duration + 1e-8), id);
    if (MUSIC[id].collection === 2) {
      const stepSeconds = cue.barSeconds / 16;
      assert.ok(cue.notes.every(({ at }) => Math.abs(at / stepSeconds - Math.round(at / stepSeconds)) < 1e-8), id);
    }
  }
});

void test('Magnet Run establishes the kick and backbeat before a short sprint can end', async () => {
  const cue = readMidiScore(await readFile(new URL('../music/tracks/sprint.mid', import.meta.url)));
  assert.ok(cue.barSeconds);
  const beat = cue.barSeconds / 4;
  const openingDrums = cue.notes.filter(note => note.percussion && note.at < 7.5 * beat);
  const onsets = (pitches: number[]) => openingDrums.filter(note => pitches.includes(note.pitch)).map(note => note.at / beat);
  const kick = onsets([35, 36]);
  const backbeat = onsets([38, 39, 40]);
  assert.equal(kick.length, 8);
  assert.equal(backbeat.length, 4);
  assert.ok(kick.every((time, index) => Math.abs(time - index) < 1e-8));
  assert.ok(backbeat.every((time, index) => Math.abs(time - (index * 2 + 1)) < 1e-8));
});

void test('orbital bass anchors the Sprint upbeats and meets the Gallery and boss breakbeat kicks', async () => {
  function stepsInBar(cue: MidiScore, bar: number, include: (note: ScoreNote) => boolean): number[] {
    assert.ok(cue.barSeconds);
    const stepSeconds = cue.barSeconds / 16;
    return cue.notes.filter(include).map(note => Math.round(note.at / stepSeconds))
      .filter(step => Math.floor(step / 16) === bar).map(step => step % 16);
  }
  const kick = (note: ScoreNote) => note.percussion && note.pitch === 36;
  const bass = (note: ScoreNote) => !note.percussion && note.program === 87;
  const sprint = readMidiScore(await readFile(new URL('../music/tracks/orbit-sprint.mid', import.meta.url)));
  assert.ok(sprint.barSeconds);
  for (let bar = 0; bar < Math.round(sprint.duration / sprint.barSeconds); bar++) {
    assert.deepEqual(stepsInBar(sprint, bar, kick), [0, 4, 8, 12]);
    assert.deepEqual(stepsInBar(sprint, bar, bass).filter(step => step !== 15), [2, 6, 10, 14]);
  }

  for (const id of ['orbit-gallery', 'orbit-boss']) {
    const cue = readMidiScore(await readFile(new URL(`../music/tracks/${id}.mid`, import.meta.url)));
    const breakKicks = stepsInBar(cue, 4, kick);
    assert.deepEqual(breakKicks, [0, 6, 8, 10], id);
    const bassSteps = stepsInBar(cue, 4, bass);
    assert.ok(breakKicks.every(step => bassSteps.includes(step)), id);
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

void test('short racing and Gallery stages get their own cue and compatible bars schedule one downbeat ahead', () => {
  const race = { phase: 'flying', flightMode: 'magnetic-sprint', enemies: [], track: {} } as const;
  assert.equal(scoreCue(null), 'bay');
  assert.equal(scoreCue({ ...race, enemies: [] }), 'sprint');
  assert.equal(scoreCue({ ...race, flightMode: 'side-shooter', enemies: [] }), 'gallery');
  assert.equal(scoreCue({ ...race, flightMode: 'fast-math', enemies: [] }), 'fast');
  assert.equal(scoreCue({ ...race, phase: 'won', enemies: [] }), 'debrief');
  assert.equal(nextMusicBar(3.1, 1, 2), 5);
  assert.equal(nextMusicBar(3, 1, 2), 3);
  assert.equal(nextMusicBar(3.1, 1, null), 3.1);
});

void test('Earth uses its own flight, boss, and debrief tracks from the orbital collection', () => {
  const fight = {
    phase: 'flying', flightMode: 'math-tunnel', enemies: [], track: { orbit: true },
  } satisfies NonNullable<Parameters<typeof scoreCue>[0]>;
  const cues = [scoreCue(fight), scoreCue({ ...fight, flightMode: 'side-shooter' }),
    scoreCue({ ...fight, flightMode: 'magnetic-sprint' }),
    scoreCue({ ...fight, bossIntro: { enemyId: 8, kind: 'array-marshal', age: 0, duration: 2.45,
      line: { speaker: 'general', text: 'Brace.', textFr: 'Accrochez-vous.' } } }),
    scoreCue({ ...fight, phase: 'lost' })];
  assert.deepEqual(cues, ['orbit-tunnel', 'orbit-gallery', 'orbit-sprint', 'orbit-boss', 'orbit-debrief']);
  assert.ok(cues.every(id => MUSIC[id].collection === 2));
  assert.equal(scoreCue({ ...fight, phase: 'lobby' }), 'bay');
});

void test('the orbital fanfare starts with the flyout and fits before the debrief', async () => {
  const cue = readMidiScore(await readFile(new URL('../music/tracks/victory.mid', import.meta.url)));
  assert.ok(cue.barSeconds);
  assert.ok(cue.duration < EARTH_DEPARTURE_SECONDS);
  assert.ok(Math.abs(cue.duration - cue.barSeconds * 2) < 1e-8);
  assert.ok(cue.notes.some(note => note.percussion && note.at === 0 && note.pitch === 36));
  const wreck = { x: 0, y: 1, station: 20, id: 8 };
  const fight = {
    phase: 'dialogue', flightMode: 'math-tunnel', enemies: [], track: { orbit: true },
  } satisfies NonNullable<Parameters<typeof scoreCue>[0]>;
  assert.equal(scoreCue({ ...fight, earthVictory: { age: 1, wreck } }), 'orbit-boss');
  assert.equal(scoreCue({ ...fight, earthVictory: { age: 4, departureAt: 3.8, wreck } }), 'victory');
  assert.equal(scoreCue({ ...fight, phase: 'won' }), 'orbit-debrief');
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
  const deselected = player.select('sprint');
  await player.select(null);
  finishFirstRequest();
  assert.equal(await deselected, false);

  assert.equal(await player.select('sprint'), false);
  assert.equal(requests, 2);
});
