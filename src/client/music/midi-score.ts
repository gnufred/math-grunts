import { parseMidi } from 'midi-file';
import type { MidiEvent } from 'midi-file';

interface NoteStart {
  at: number;
  pitch: number;
  program: number;
  percussion: boolean;
  velocity: number;
  pan: number;
}

export interface ScoreNote extends NoteStart {
  duration: number;
}

export interface MidiScore {
  notes: ScoreNote[];
  duration: number;
  barSeconds: number | null;
}

interface Cursor {
  program: number;
  level: number;
  pan: number;
  held: Map<number, NoteStart[]>;
}

function inTickOrder(tracks: MidiEvent[][]): { tick: number; event: MidiEvent }[] {
  return tracks.flatMap(events => {
    let tick = 0;
    return events.map(event => ({ tick: tick += event.deltaTime, event }));
  }).sort((left, right) => left.tick - right.tick);
}

export function readMidiScore(bytes: Uint8Array): MidiScore {
  const { header, tracks } = parseMidi(bytes);
  const division = header.ticksPerBeat;
  if (!division || header.format === 2) throw new Error('Expected MIDI format 0 or 1 with a beat-based time division.');

  const channels: Cursor[] = Array.from({ length: 16 }, () => ({ program: 0, level: 1, pan: 0, held: new Map() }));
  const notes: ScoreNote[] = [];
  let at = 0;
  let previousTick = 0;
  let secondsPerBeat = 0.5;
  let beatsPerBar = 4;
  let regularMeter = true;
  let end: number | undefined;
  for (const { tick, event } of inTickOrder(tracks)) {
    at += (tick - previousTick) / division * secondsPerBeat;
    previousTick = tick;
    if (event.type === 'setTempo') {
      const next = event.microsecondsPerBeat / 1_000_000;
      if (tick > 0 && secondsPerBeat !== next) regularMeter = false;
      secondsPerBeat = next;
    } else if (event.type === 'timeSignature') {
      const next = event.numerator * 4 / event.denominator;
      if (tick > 0 && next !== beatsPerBar) regularMeter = false;
      beatsPerBar = next;
    } else if (event.type === 'marker' && event.text === 'LOOP_END') {
      end = at;
    } else if ('channel' in event) {
      const cursor = channels[event.channel];
      if (event.type === 'programChange') cursor.program = event.programNumber;
      else if (event.type === 'controller') {
        if (event.controllerType === 7) cursor.level = event.value / 127;
        if (event.controllerType === 10) cursor.pan = (event.value - 64) / (event.value < 64 ? 64 : 63);
      } else if (event.type === 'noteOn' && event.velocity > 0) {
        const held = cursor.held.get(event.noteNumber) ?? [];
        held.push({ at, pitch: event.noteNumber, program: cursor.program, percussion: event.channel === 9,
          velocity: event.velocity / 127 * cursor.level, pan: cursor.pan });
        cursor.held.set(event.noteNumber, held);
      } else if (event.type === 'noteOff' || event.type === 'noteOn') {
        const held = cursor.held.get(event.noteNumber);
        const start = held?.shift();
        if (start && at > start.at) notes.push({ ...start, duration: at - start.at });
        if (!held?.length) cursor.held.delete(event.noteNumber);
      }
    }
  }
  const duration = end ?? at;
  if (duration <= 0 || !Number.isFinite(duration) || !notes.length) throw new Error('The MIDI cue is empty.');
  return {
    notes: notes.filter(note => note.at < duration).sort((left, right) => left.at - right.at),
    duration,
    barSeconds: regularMeter ? secondsPerBeat * beatsPerBar : null,
  };
}
