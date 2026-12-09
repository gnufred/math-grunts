import { readMidiScore } from './midi-score.ts';
import type { ScoreNote } from './midi-score.ts';

const SAMPLE_RATE = 32000;
const RELEASE_SECONDS = 0.6;
const TAU = Math.PI * 2;
const SILENCE = 0.0001;

interface Patch {
  harmonics: readonly number[];
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  gain: number;
  detune?: number;
}

const keys: Patch = { harmonics: [1, 0.13, 0.28, 0.03, 0.09], attack: .009, decay: .27, sustain: .26, release: .16, gain: .16 };
const mallet: Patch = { harmonics: [1, 0, .08, .27, .03, .10], attack: .005, decay: .18, sustain: .075, release: .13, gain: .15 };
const pluck: Patch = { harmonics: [1, .34, .18, .07, .09, .12], attack: .006, decay: .18, sustain: .19, release: .12, gain: .12 };
const bass: Patch = { harmonics: [1, .16, .21, .03, .055], attack: .008, decay: .16, sustain: .68, release: .09, gain: .20 };
const synthBass: Patch = { harmonics: [1, .52, .20, .09, .031], attack: .010, decay: .14, sustain: .73, release: .08, gain: .18 };
const strings: Patch = { harmonics: [1, .57, .41, .26, .15, .12], attack: .13, decay: .33, sustain: .76, release: .27, gain: .075, detune: 8 };
const brass: Patch = { harmonics: [1, .64, .29, .26, .16, .09], attack: .042, decay: .24, sustain: .63, release: .14, gain: .12, detune: 5 };
const reed: Patch = { harmonics: [1, .02, .44, .03, .18, .09], attack: .012, decay: .17, sustain: .69, release: .12, gain: .105 };
const lead: Patch = { harmonics: [1, .43, .46, .18, .24, .12], attack: .022, decay: .19, sustain: .63, release: .16, gain: .11, detune: 6 };
const pad: Patch = { harmonics: [1, .23, .17, .04, .13], attack: .19, decay: .39, sustain: .82, release: .33, gain: .082, detune: 11 };

// General MIDI program numbers are zero-based in the file. Family fallbacks
// keep an edited cue playable through the garage's built-in synth palette.
const GM_FAMILIES = [keys, mallet, reed, pluck, bass, strings, strings, brass, reed, reed, lead, pad, pad, pluck, mallet, pad];
const PATCHES: Partial<Record<number, Patch>> = { 7: pluck, 38: synthBass, 39: synthBass, 46: pluck, 80: reed };

function pitchFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

function waveFor(context: BaseAudioContext, patch: Patch): PeriodicWave {
  return context.createPeriodicWave(new Float32Array(patch.harmonics.length + 1), Float32Array.of(0, ...patch.harmonics));
}

function playTone(context: BaseAudioContext, wave: PeriodicWave, patch: Patch, destination: AudioNode, note: ScoreNote): void {
  const { at, duration, pitch, velocity } = note;
  const end = at + duration;
  const peak = Math.max(SILENCE, patch.gain * velocity ** 1.18);
  const attack = Math.min(patch.attack, duration * 0.5);
  const decay = Math.min(end, at + attack + patch.decay);
  const floor = Math.max(SILENCE, peak * patch.sustain);
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENCE, at);
  envelope.gain.linearRampToValueAtTime(peak, at + attack);
  envelope.gain.exponentialRampToValueAtTime(floor, decay);
  envelope.gain.setValueAtTime(floor, end);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end + patch.release);
  envelope.connect(destination);
  for (const cents of patch.detune ? [-patch.detune, patch.detune] : [0]) {
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = pitchFrequency(pitch);
    oscillator.detune.value = cents;
    oscillator.connect(envelope);
    oscillator.start(at);
    oscillator.stop(end + patch.release);
  }
}

function drumSample(context: BaseAudioContext, pitch: number): AudioBuffer {
  const frames = Math.round(SAMPLE_RATE * .42);
  const buffer = context.createBuffer(1, frames, SAMPLE_RATE);
  const samples = buffer.getChannelData(0);
  let noise = pitch * 71;
  let low = 0;
  let phase = 0;
  const kick = pitch === 35 || pitch === 36;
  const snare = pitch === 38 || pitch === 39 || pitch === 40;
  const metal = pitch === 42 || pitch === 44 || pitch === 46 || pitch >= 49;
  for (let frame = 0; frame < frames; frame++) {
    const t = frame / SAMPLE_RATE;
    const onset = Math.min(1, frame / 20) * Math.min(1, (frames - frame) / 240);
    noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
    const white = noise / 0x80000000 - 1;
    low += (white - low) * .17;
    if (kick) {
      phase += TAU * (48 + 118 * Math.exp(-t * 49)) / SAMPLE_RATE;
      samples[frame] = onset * (Math.sin(phase) * Math.exp(-t * 14) + white * .14 * Math.exp(-t * 190));
    } else if (snare) {
      const body = Math.sin(TAU * 175 * t) * .37 * Math.exp(-t * 31);
      samples[frame] = onset * ((white - low) * .70 * Math.exp(-t * 19) + body);
    } else if (metal) {
      const decay = pitch === 46 || pitch >= 49 ? 15 : 55;
      samples[frame] = onset * (white - low) * .48 * Math.exp(-t * decay);
    } else {
      phase += TAU * (pitchFrequency(pitch) + 42 * Math.exp(-t * 24)) / SAMPLE_RATE;
      samples[frame] = onset * (Math.sin(phase) * .71 * Math.exp(-t * 14) + white * .13 * Math.exp(-t * 44));
    }
  }
  return buffer;
}

function playDrum(context: BaseAudioContext, buffer: AudioBuffer, output: AudioNode, note: ScoreNote): void {
  const source = context.createBufferSource();
  const envelope = context.createGain();
  source.buffer = buffer;
  envelope.gain.value = note.velocity ** 1.2 * (note.pitch === 36 ? .31 : .22);
  source.connect(envelope);
  envelope.connect(output);
  source.start(note.at);
}

export interface RenderedCue {
  buffer: AudioBuffer;
  loopSeconds: number;
  barSeconds: number | null;
}

export async function renderMidi(bytes: Uint8Array): Promise<RenderedCue> {
  const score = readMidiScore(bytes);
  const frames = Math.round(score.duration * SAMPLE_RATE);
  const tail = Math.round(RELEASE_SECONDS * SAMPLE_RATE);
  const context = new OfflineAudioContext(2, frames + tail, SAMPLE_RATE);
  const keysBus = context.createGain();
  keysBus.connect(context.destination);
  const echo = context.createDelay(.3);
  echo.delayTime.value = .124;
  const reflection = context.createGain();
  reflection.gain.value = .15;
  keysBus.connect(echo).connect(reflection).connect(context.destination);

  const waves = new Map<Patch, PeriodicWave>();
  const drums = new Map<number, AudioBuffer>();
  const buses = new Map<string, StereoPannerNode>();
  for (const raw of score.notes) {
    const note = { ...raw, duration: Math.min(raw.duration, score.duration - raw.at) };
    const busKey = `${note.percussion ? 'drum' : 'tone'}:${note.pan}`;
    let bus = buses.get(busKey);
    if (!bus) {
      bus = context.createStereoPanner();
      bus.pan.value = note.pan;
      bus.connect(note.percussion ? context.destination : keysBus);
      buses.set(busKey, bus);
    }
    if (note.percussion) {
      const buffer = drums.get(note.pitch) ?? drumSample(context, note.pitch);
      drums.set(note.pitch, buffer);
      playDrum(context, buffer, bus, note);
    } else {
      const patch = PATCHES[note.program] ?? GM_FAMILIES[Math.floor(note.program / 8)];
      const wave = waves.get(patch) ?? waveFor(context, patch);
      waves.set(patch, wave);
      playTone(context, wave, patch, bus, note);
    }
  }
  const buffer = await context.startRendering();

  // Fold the final note releases into the next trip through the loop. This
  // preserves the tail at the seam without adding silence to the bar grid.
  let peak = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let frame = 0; frame < tail; frame++) samples[frame % frames] += samples[frames + frame];
    for (let frame = 0; frame < frames; frame++) peak = Math.max(peak, Math.abs(samples[frame]));
  }
  // Leave headroom for the cockpit's impacts and reward sounds, while keeping
  // quiet arrangements audible at the default mix.
  const trim = Math.min(3.2, .72 / Math.max(peak, SILENCE));
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let frame = 0; frame < frames; frame++) samples[frame] *= trim;
  }
  return { buffer, loopSeconds: frames / SAMPLE_RATE, barSeconds: score.barSeconds };
}
