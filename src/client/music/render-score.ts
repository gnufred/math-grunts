import { readMidiScore } from './midi-score.ts';
import type { ScoreNote } from './midi-score.ts';

const SAMPLE_RATE = 32000;
const RELEASE_SECONDS = 0.5;
const TAU = Math.PI * 2;
const SILENCE = 0.0001;
const CYMBALS = new Set([49, 51, 52, 53, 55, 57, 59]);

interface Patch {
  harmonics: readonly number[];
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  gain: number;
  cutoff: readonly [attack: number, sustain: number];
  detune?: number;
  resonance?: number;
}

const keys: Patch = {
  harmonics: [1, .23, .42, .08, .14, .04], attack: .006, decay: .24, sustain: .26, release: .13, gain: .21, cutoff: [5400, 1700],
};
const mallet: Patch = {
  harmonics: [1, .07, .13, .33, .035, .12], attack: .004, decay: .16, sustain: .09, release: .09, gain: .19, cutoff: [6500, 2700],
};
const vibes: Patch = {
  ...mallet, harmonics: [1, .02, .10, .45, .05, .13], decay: .28, sustain: .16, release: .15, cutoff: [6800, 3100],
};
const pluck: Patch = {
  harmonics: [1, .57, .29, .20, .09, .12], attack: .005, decay: .11, sustain: .17, release: .07, gain: .15, cutoff: [6900, 1650],
};
const bass: Patch = {
  harmonics: [1, .28, .17, .08, .045], attack: .007, decay: .13, sustain: .56, release: .065, gain: .24, cutoff: [1950, 570],
};
const synthBass: Patch = {
  harmonics: [1, .48, .29, .12, .10, .06], attack: .005, decay: .12, sustain: .64, release: .052, gain: .23, cutoff: [2350, 710],
};
const strings: Patch = {
  harmonics: [1, .57, .41, .26, .15, .12], attack: .046, decay: .28, sustain: .66, release: .18, gain: .10, cutoff: [3350, 1460], detune: 5,
};
const brass: Patch = {
  harmonics: [1, .63, .37, .25, .16, .085], attack: .021, decay: .19, sustain: .71, release: .10, gain: .15, cutoff: [4750, 2070],
};
const reed: Patch = {
  harmonics: [1, .035, .38, .025, .19, .013, .12], attack: .010, decay: .15, sustain: .68, release: .088, gain: .14, cutoff: [5640, 3030],
};
const lead: Patch = {
  harmonics: [1, .51, .33, .24, .18, .13, .09, .065], attack: .010, decay: .17, sustain: .63, release: .092, gain: .15, cutoff: [5750, 2400],
};
const pad: Patch = {
  harmonics: [1, .24, .22, .095, .115], attack: .055, decay: .33, sustain: .72, release: .22, gain: .10, cutoff: [3200, 1200], detune: 6,
};
const piano: Patch = {
  ...keys, harmonics: [1, .49, .19, .23, .15, .12, .08], attack: .003, decay: .20, cutoff: [6200, 1900],
};
const acidBass: Patch = {
  harmonics: [1, .51, .42, .25, .15, .1, .08, .055], attack: .004, decay: .14, sustain: .52,
  release: .036, gain: .24, cutoff: [1450, 290], resonance: 6.5,
};
const syncLead: Patch = {
  harmonics: [1, .11, .58, .23, .44, .09, .19, .12], attack: .008, decay: .15, sustain: .42,
  release: .080, gain: .17, cutoff: [6100, 1850], detune: 5,
};
const sweepPad: Patch = {
  ...pad, harmonics: [1, .46, .21, .14, .064, .034], decay: .38, sustain: .61, cutoff: [4000, 950], detune: 9,
};

// General MIDI numbers are zero-based. Each family has a patch for DAW edits.
const GM_FAMILIES = [keys, mallet, reed, pluck, bass, strings, strings, brass, reed, reed, lead, pad, pad, pluck, mallet, pad];
const PATCHES: Partial<Record<number, Patch>> = {
  0: piano, 7: pluck, 11: vibes, 38: synthBass, 39: synthBass, 46: pluck, 80: reed, 84: syncLead, 87: acidBass, 95: sweepPad,
};

function pitchFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

function waveFor(context: BaseAudioContext, patch: Patch): PeriodicWave {
  return context.createPeriodicWave(new Float32Array(patch.harmonics.length + 1), Float32Array.of(0, ...patch.harmonics));
}

function playTone(context: BaseAudioContext, wave: PeriodicWave, patch: Patch, destination: AudioNode, note: ScoreNote): void {
  const { at, duration, pitch, velocity } = note;
  const end = at + duration;
  const frequency = pitchFrequency(pitch);
  const voices = patch.detune ? [-patch.detune, patch.detune] : [0];
  const peak = Math.max(SILENCE, patch.gain * velocity ** 1.18 / Math.sqrt(voices.length));
  const attack = Math.min(patch.attack, duration * 0.5);
  const decay = Math.min(end, at + attack + patch.decay);
  const floor = Math.max(SILENCE, peak * patch.sustain);
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENCE, at);
  envelope.gain.linearRampToValueAtTime(peak, at + attack);
  envelope.gain.exponentialRampToValueAtTime(floor, decay);
  envelope.gain.setValueAtTime(floor, end);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end + patch.release);
  // Bright attacks give each part a place in the groove. Roll off the upper
  // harmonics as the note settles so held chords leave room for the lead.
  const filter = context.createBiquadFilter();
  const [bright, warm] = patch.cutoff;
  filter.type = 'lowpass';
  filter.Q.value = patch.resonance ?? 0.42;
  filter.frequency.setValueAtTime(Math.min(SAMPLE_RATE * .46, Math.max(bright, frequency * 4)), at);
  filter.frequency.exponentialRampToValueAtTime(Math.min(SAMPLE_RATE * .46, Math.max(warm, frequency * 2)), decay);
  filter.connect(envelope).connect(destination);
  for (const cents of voices) {
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = frequency;
    oscillator.detune.value = cents;
    oscillator.connect(filter);
    oscillator.start(at);
    oscillator.stop(end + patch.release);
  }
}

function drumSample(context: BaseAudioContext, pitch: number): AudioBuffer {
  const frames = Math.round(SAMPLE_RATE * .48);
  const buffer = context.createBuffer(1, frames, SAMPLE_RATE);
  const samples = buffer.getChannelData(0);
  let seed = pitch * 71;
  let low = 0;
  let phase = 0;
  const kick = pitch === 35 || pitch === 36;
  const snare = pitch === 38 || pitch === 40;
  const cymbal = CYMBALS.has(pitch);
  const metal = pitch === 42 || pitch === 44 || pitch === 46 || cymbal;
  const cymbalDecay = cymbal ? 10 : pitch === 46 ? 21 : 69;
  const tomPitch = pitchFrequency(pitch);
  for (let frame = 0; frame < frames; frame++) {
    const t = frame / SAMPLE_RATE;
    const onset = Math.min(1, frame / 20) * Math.min(1, (frames - frame) / 320);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 0x80000000 - 1;
    low += (noise - low) * .28;
    const bright = noise - low;
    let sample: number;
    if (kick) {
      phase += TAU * (50 + 118 * Math.exp(-t * 58)) / SAMPLE_RATE;
      sample = Math.sin(phase) * Math.exp(-t * 17) + bright * .21 * Math.exp(-t * 250);
    } else if (snare) {
      const body = Math.sin(TAU * 183 * t) * .43 + Math.sin(TAU * 351 * t) * .12;
      sample = body * Math.exp(-t * 34) + bright * .86 * Math.exp(-t * 24);
    } else if (pitch === 39) {
      // The short taps form one clap on the beat.
      const taps = Math.exp(-t * 160) + (t >= .012 ? Math.exp(-(t - .012) * 145) : 0) +
        (t >= .024 ? Math.exp(-(t - .024) * 35) : 0);
      sample = bright * .82 * taps;
    } else if (pitch === 37) {
      const stick = Math.sin(TAU * 1030 * t) * .47 + Math.sin(TAU * 1764 * t) * .23;
      sample = (stick + bright * .44) * Math.exp(-t * 102);
    } else if (pitch === 56) {
      const clang = Math.sin(TAU * 558 * t) * .34 + Math.sin(TAU * 843 * t) * .28;
      sample = clang * Math.exp(-t * 39) + bright * .25 * Math.exp(-t * 118);
    } else if (metal) {
      const shimmer = Math.sin(TAU * 5270 * t) * Math.sin(TAU * 7187 * t) * .076;
      sample = (bright * .53 + shimmer) * Math.exp(-t * cymbalDecay);
    } else {
      phase += TAU * (tomPitch + 34 * Math.exp(-t * 28)) / SAMPLE_RATE;
      sample = Math.sin(phase) * .77 * Math.exp(-t * 19) + bright * .16 * Math.exp(-t * 65);
    }
    samples[frame] = onset * sample;
  }
  return buffer;
}

function playDrum(context: BaseAudioContext, buffer: AudioBuffer, output: AudioNode, note: ScoreNote): void {
  const source = context.createBufferSource();
  const envelope = context.createGain();
  source.buffer = buffer;
  envelope.gain.value = note.velocity ** 1.2 * (note.pitch === 35 || note.pitch === 36 ? .36 : .25);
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

  const waves = new Map<Patch, PeriodicWave>();
  const drums = new Map<number, AudioBuffer>();
  const buses = new Map<string, StereoPannerNode>();
  for (const raw of score.notes) {
    const note = { ...raw, duration: Math.min(raw.duration, score.duration - raw.at) };
    const busKey = String(note.pan);
    let bus = buses.get(busKey);
    if (!bus) {
      bus = context.createStereoPanner();
      bus.pan.value = note.pan;
      bus.connect(context.destination);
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
  const trim = Math.min(3.2, .68 / Math.max(peak, SILENCE));
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let frame = 0; frame < frames; frame++) samples[frame] *= trim;
  }
  return { buffer, loopSeconds: frames / SAMPLE_RATE, barSeconds: score.barSeconds };
}
