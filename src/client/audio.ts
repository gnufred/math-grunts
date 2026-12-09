import { clamp } from '../shared/model.ts';
import type { GameEvent } from '../shared/model.ts';
import { soundVolume } from './sound-preferences.ts';

export class CueAudio {
  private context: AudioContext | null = null;
  private effects?: GainNode;
  private volume = soundVolume('effects');

  unlock(): AudioContext | null {
    if (typeof AudioContext !== 'function') return null;
    if (!this.context) {
      this.context = new AudioContext();
      this.effects = this.context.createGain();
      this.effects.gain.value = this.volume;
      this.effects.connect(this.context.destination);
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    return this.context;
  }

  setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
    const effects = this.effects;
    effects?.gain.setTargetAtTime(this.volume, effects.context.currentTime, .036);
  }

  cue(event: GameEvent, self: string): void {
    if (event.type === 'shot' && event.actorId === self) this.tone(470, 160, 0.13, 'triangle', 0.13);
    if (event.type === 'blaster' && event.actorId === self) this.tone(420, 230, 0.085, 'triangle', 0.075);
    if (event.type === 'impact' && event.targetId === self) {
      this.tone(118, 49, 0.22, 'triangle', 0.18);
      if (event.source === 'debris') this.tone(780, 225, 0.09, 'sawtooth', 0.055);
    }
    if (event.type === 'spacesuit-down' && event.targetId === self) this.tone(185, 51, 0.25, 'triangle', 0.11);
    if (event.pickup && event.actorId === self) this.tone(300, 640, 0.28, 'sine', 0.14);
    if (event.bombPickup && event.actorId === self) this.tone(240, 680, 0.38, 'triangle', 0.16);
    if (event.shieldPickup && event.actorId === self) this.tone(440, 780, 0.21, 'sine', 0.13);
    if (event.galleryPickup && event.actorId === self) {
      if (event.galleryPickup.upgrade) this.tone(400, 900, 0.22, 'triangle', 0.14);
      else this.tone(390, 175, 0.22, 'triangle', 0.13);
    }
    if (event.orbitalSalvage && event.actorId === self) this.tone(470, 860, 0.18, 'triangle', 0.09);
    if (event.type === 'destroy' && event.actorId === self && event.source !== 'bomb') this.tone(132, 43, 0.27, 'sawtooth', 0.06);
    if (event.type === 'bomb') {
      this.tone(event.failure ? 105 : 164, 37, 0.52, 'triangle', 0.15);
      this.tone(event.failure ? 247 : 394, 65, 0.22, 'sawtooth', 0.055);
    }
    if (event.type === 'misfire' && event.actorId === self) this.tone(170, 95, 0.14, 'square', 0.065);
    if (event.type === 'timeout' && event.actorId === self) this.tone(245, 100, 0.22, 'triangle', 0.11);
    if (event.type === 'boss-phase') this.tone(625, 197, 0.36, 'triangle', 0.095);
    if (event.type === 'race-bump' && (event.actorId === self || event.targetId === self)) {
      this.tone(295, 64, 0.19, 'triangle', 0.14);
    }
  }

  victoryBlast(): void {
    this.tone(134, 31, 0.52, 'triangle', 0.16);
    this.tone(286, 67, 0.24, 'sawtooth', 0.056);
  }

  sprint(phase: 'racing' | 'regroup'): void {
    if (phase === 'racing') this.tone(316, 680, 0.25, 'triangle', 0.13);
    else this.tone(520, 396, 0.32, 'sine', 0.13);
  }

  mathBoost(): void { this.tone(470, 970, 0.21, 'triangle', 0.14); }

  bossReveal(): void {
    this.tone(70, 47, 0.65, 'triangle', 0.13);
    this.tone(148, 112, 0.50, 'sine', 0.075);
  }

  shipDestroyed(local: boolean): void {
    this.tone(94, 29, 0.64, 'triangle', local ? 0.25 : 0.11);
    this.tone(51, 24, 0.37, 'sawtooth', local ? 0.12 : 0.045);
  }

  private tone(from: number, to: number, length: number, type: OscillatorType, amount: number): void {
    const { context, effects } = this;
    if (!effects || this.volume === 0 || context?.state !== 'running') return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
    volume.gain.setValueAtTime(0.001, now);
    volume.gain.linearRampToValueAtTime(amount, now + 0.016);
    volume.gain.exponentialRampToValueAtTime(0.001, now + length);
    oscillator.connect(volume);
    volume.connect(effects);
    oscillator.start(now);
    oscillator.stop(now + length + 0.02);
  }
}
