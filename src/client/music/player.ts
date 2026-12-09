import { clamp } from '../../shared/model.ts';
import { soundVolume } from '../sound-preferences.ts';
import { MUSIC } from './catalog.ts';
import type { RenderedCue } from './render-score.ts';
import { nextMusicBar } from './score-cues.ts';
import type { MusicId } from './score-cues.ts';

const CACHE_CUES = 4;
const HANDOFF_SECONDS = .22;
const DOWNBEAT_RELEASE = .055;
const DOWNBEAT_ATTACK = .010;

interface Voice {
  readonly id: MusicId;
  readonly cue: RenderedCue;
  readonly at: number;
  readonly offset: number;
  readonly gain: GainNode;
  readonly source: AudioBufferSourceNode;
  cleanup?: number;
}

export class MusicPlayer {
  private readonly cache = new Map<MusicId, Promise<RenderedCue>>();
  private context?: AudioContext;
  private output?: GainNode;
  private active?: Voice;
  private queued?: Voice;
  private requested: MusicId | null = null;
  private generation = 0;
  private oneShotOffset?: number;
  private exchange: Promise<boolean> = Promise.resolve(true);
  private volume = soundVolume('music');
  private duck = 1;

  attach(context: AudioContext): void {
    if (this.context) return;
    this.context = context;
    this.output = context.createGain();
    this.output.gain.value = this.volume * this.duck;
    this.output.connect(context.destination);
    this.exchange = this.change(true);
  }

  monitor(analyser: AnalyserNode): void { this.output?.connect(analyser); }

  select(id: MusicId | null, onBar = true, oneShotOffset?: number): Promise<boolean> {
    if (this.requested === id) return this.exchange;
    this.requested = id;
    this.oneShotOffset = oneShotOffset;
    this.exchange = this.change(onBar);
    return this.exchange;
  }

  preload(id: MusicId): void {
    void this.load(id).catch(() => undefined);
  }

  setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
    this.updateLevel();
  }

  setDuck(level: number): void {
    if (level === this.duck) return;
    this.duck = level;
    this.updateLevel();
  }

  position(): { id: MusicId; elapsed: number; duration: number } | null {
    if (this.context?.state !== 'running') return null;
    const now = this.context.currentTime;
    const voice = this.playingAt(now);
    if (!voice || now < voice.at) return null;
    const elapsed = now - voice.at + voice.offset;
    if (!voice.source.loop && elapsed >= voice.cue.buffer.duration) return null;
    return { id: voice.id, elapsed: voice.source.loop ? elapsed % voice.cue.loopSeconds : elapsed,
      duration: voice.source.loop ? voice.cue.loopSeconds : voice.cue.buffer.duration };
  }

  private updateLevel(): void {
    if (!this.output || !this.context) return;
    this.output.gain.setTargetAtTime(this.volume * this.duck, this.context.currentTime, .036);
  }

  private load(id: MusicId): Promise<RenderedCue> {
    const cached = this.cache.get(id);
    const wanted = cached ?? this.fetchCue(id);
    this.cache.delete(id);
    this.cache.set(id, wanted);
    if (!cached) {
      // A load can fail after another track took over. Evict only the request that failed.
      void wanted.catch(() => {
        if (this.cache.get(id) === wanted) this.cache.delete(id);
      });
    }
    const oldest = this.cache.keys().next().value;
    if (this.cache.size > CACHE_CUES && oldest !== undefined) this.cache.delete(oldest);
    return wanted;
  }

  private async fetchCue(id: MusicId): Promise<RenderedCue> {
    const response = await fetch(MUSIC[id].url);
    if (!response.ok) throw new Error(`MIDI fetch returned ${response.status}.`);
    const { renderMidi } = await import('./render-score.ts');
    return renderMidi(new Uint8Array(await response.arrayBuffer()));
  }

  private playingAt(now: number): Voice | undefined {
    if (this.queued && now >= this.queued.at) {
      this.active = this.queued;
      this.queued = undefined;
    }
    return this.active;
  }

  private cancelQueued(now: number): void {
    const current = this.playingAt(now);
    if (!this.queued) return;
    this.queued.source.stop(now);
    this.queued = undefined;
    if (current) {
      window.clearTimeout(current.cleanup);
      current.gain.gain.cancelScheduledValues(now);
      current.gain.gain.setTargetAtTime(1, now, .025);
    }
  }

  private retire(voice: Voice, at: number, duration: number): void {
    if (!this.context) return;
    window.clearTimeout(voice.cleanup);
    voice.gain.gain.cancelScheduledValues(at);
    voice.gain.gain.setTargetAtTime(0, at, duration / 5);
    const finish = at + duration;
    const stopWhenReady = (): void => {
      // When the browser suspends audio, wait for the audio clock as well.
      const remaining = finish - (this.context?.currentTime ?? finish);
      if (remaining > .02) voice.cleanup = window.setTimeout(stopWhenReady, Math.max(250, remaining * 1000));
      else voice.source.stop();
    };
    voice.cleanup = window.setTimeout(stopWhenReady, (finish - this.context.currentTime) * 1000 + 40);
  }

  private async change(onBar: boolean): Promise<boolean> {
    const id = this.requested;
    const generation = ++this.generation;
    const oneShot = this.oneShotOffset;
    const { context, output } = this;
    if (!context || !output) return true;
    this.cancelQueued(context.currentTime);
    if (!id) {
      if (this.active) this.retire(this.active, context.currentTime, .12);
      this.active = undefined;
      return true;
    }
    if (this.active?.id === id) return true;
    try {
      const cue = await this.load(id);
      if (generation !== this.generation) return false;
      const now = context.currentTime;
      const outgoing = this.playingAt(now);
      const soon = now + .035;
      const grid = onBar && oneShot === undefined ? outgoing?.cue.barSeconds ?? null : null;
      const at = outgoing ? nextMusicBar(soon, outgoing.at, grid) : soon;
      const duration = oneShot !== undefined ? .075 : grid ? DOWNBEAT_ATTACK : outgoing ? HANDOFF_SECONDS : .12;
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, at, duration / 5);
      gain.connect(output);
      const source = context.createBufferSource();
      source.buffer = cue.buffer;
      source.loop = oneShot === undefined;
      source.loopEnd = cue.loopSeconds;
      source.connect(gain);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      const offset = clamp(oneShot ?? 0, 0, cue.loopSeconds);
      source.start(at, offset);
      this.queued = { id, cue, at, offset, gain, source };
      if (outgoing) {
        // Fade into the outgoing bar line so only the incoming kick lands on it.
        const fadeFrom = grid ? Math.max(now, at - DOWNBEAT_RELEASE) : at;
        this.retire(outgoing, fadeFrom, grid ? at - fadeFrom : duration);
      }
      return true;
    } catch (error) {
      if (generation === this.generation) {
        this.requested = null;
        console.warn('Could not play MIDI cue', id, error);
      }
      return false;
    }
  }
}
