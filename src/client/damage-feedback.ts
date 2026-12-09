import { clamp } from '../shared/model.ts';

const TINT_INTERVAL = 1200;
const TINT_RISE = 85;
const TINT_FADE = 360;
const TINT_OPACITY = 0.28;
const SHAKE_DURATION = 235;

export class DamageFeedback {
  private tintAt = -Infinity;
  private nextTintAt = -Infinity;
  private shakeAt = -Infinity;
  private shakeSide = 1;

  hit(now: number): void {
    // A volley may deliver several hits together. Never stack or restart the
    // vignette, and let the hull settle before another jolt can start.
    if (now >= this.nextTintAt) {
      this.tintAt = now;
      this.nextTintAt = now + TINT_INTERVAL;
    }
    if (now - this.shakeAt >= SHAKE_DURATION) {
      this.shakeAt = now;
      this.shakeSide *= -1;
    }
  }

  sample(now: number): { tint: number; shake: number } {
    const tintAge = now - this.tintAt;
    const rise = clamp(tintAge / TINT_RISE, 0, 1);
    const fade = clamp((tintAge - TINT_RISE) / TINT_FADE, 0, 1);
    const tint = TINT_OPACITY * rise * (1 - fade) ** 2;
    const shakeAge = Math.max(0, (now - this.shakeAt) / SHAKE_DURATION);
    const shake = shakeAge < 1 ? this.shakeSide * Math.cos(shakeAge * Math.PI * 2) * (1 - shakeAge) ** 2 : 0;
    return { tint, shake };
  }

  clear(): void {
    this.tintAt = this.shakeAt = -Infinity;
  }
}
