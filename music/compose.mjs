import { log } from 'node:console';
import { mkdir, writeFile } from 'node:fs/promises';
import { argv } from 'node:process';
import { URL } from 'node:url';
import { writeMidi } from 'midi-file';
import { arrange, arrangements, BEATS_PER_BAR, BPM } from './arrangements.mjs';

const TICKS_PER_BEAT = 480;
const PARTS = [
  { channel: 0, name: 'Lead', pan: 66 },
  { channel: 1, name: 'Chords', pan: 54 },
  { channel: 2, name: 'Bass', pan: 64, rhythm: true },
  { channel: 3, name: 'Answer', pan: 76 },
  { channel: 9, name: 'Drums', pan: 64, rhythm: true },
];

function midiNote(pitch) {
  if (typeof pitch === 'number') return pitch;
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(-?\d+)$/u.exec(pitch);
  const interval = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter];
  return (Number(octave) + 1) * 12 + interval + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
}

function part({ channel, name, pan }, programNumber, level, endTick) {
  const events = [
    { tick: 0, type: 'trackName', text: name },
    { tick: 0, type: 'controller', channel, controllerType: 7, value: level },
    { tick: 0, type: 'controller', channel, controllerType: 10, value: pan },
  ];
  if (programNumber !== undefined) events.push({ tick: 0, type: 'programChange', channel, programNumber });
  return {
    note(pitch, beat, length, velocity, shift = 0) {
      const start = Math.round(beat * TICKS_PER_BEAT);
      const end = Math.round((beat + length) * TICKS_PER_BEAT);
      const noteNumber = midiNote(pitch) + shift;
      if (start < 0 || end <= start || end > endTick || noteNumber < 0 || noteNumber > 127 || velocity < 1 || velocity > 127) {
        throw new Error(`Invalid note in ${name} at beat ${beat}`);
      }
      events.push({ tick: start, type: 'noteOn', channel, noteNumber, velocity });
      events.push({ tick: end, type: 'noteOff', channel, noteNumber, velocity: 0 });
    },
    finish() { return withDeltas([...events, { tick: endTick, type: 'endOfTrack' }]); },
  };
}

function withDeltas(events) {
  let last = 0;
  return events.sort((left, right) => left.tick - right.tick).map(({ tick, ...event }) => {
    const deltaTime = tick - last;
    last = tick;
    return { ...event, deltaTime };
  });
}

const args = argv.slice(2);
const rhythmOnly = args.includes('--rhythm');
const requested = args.filter(arg => arg !== '--rhythm');
const output = new URL(rhythmOnly ? './rhythm-drafts/' : './tracks/', import.meta.url);
if (requested.some(id => !Object.hasOwn(arrangements, id))) {
  throw new Error(`Choose a cue from ${Object.keys(arrangements).join(', ')}.`);
}
await mkdir(output, { recursive: true });
for (const [id, score] of Object.entries(arrangements)) {
  if (requested.length && !requested.includes(id)) continue;
  const endTick = score.bars.length * BEATS_PER_BAR * TICKS_PER_BEAT;
  const parts = PARTS.map((settings, index) => part(settings, score.instruments[index], score.levels[index], endTick));
  arrange(score, parts);
  const tempo = withDeltas([
    { tick: 0, type: 'trackName', text: score.title },
    { tick: 0, type: 'setTempo', microsecondsPerBeat: Math.round(60_000_000 / BPM) },
    { tick: 0, type: 'timeSignature', numerator: BEATS_PER_BAR, denominator: 4, metronome: 24, thirtyseconds: 8 },
    { tick: 0, type: 'marker', text: 'LOOP_START' },
    { tick: endTick, type: 'marker', text: 'LOOP_END' },
    { tick: endTick, type: 'endOfTrack' },
  ]);
  const included = rhythmOnly ? parts.filter((_, index) => PARTS[index].rhythm) : parts;
  const bytes = writeMidi({ header: { format: 1, ticksPerBeat: TICKS_PER_BEAT }, tracks: [tempo, ...included.map(p => p.finish())] });
  await writeFile(new URL(`${id}.mid`, output), Uint8Array.from(bytes));
  log(`${rhythmOnly ? 'rhythm-drafts/' : ''}${id}.mid  ${score.bars.length} bars  ${bytes.length} bytes`);
}
