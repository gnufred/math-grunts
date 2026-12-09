import { clamp } from '../shared/model.ts';
import type { MagneticRacerView, MagneticRaceView } from '../shared/magnetic-track.ts';

export class MagneticMotion {
  private latest: MagneticRaceView | null = null;
  private previous: MagneticRaceView | null = null;
  private receivedAt = 0;

  sync(race: MagneticRaceView | null, time: number): void {
    if (!race) {
      this.latest = this.previous = null;
      return;
    }
    if (this.latest?.age === race.age) return;
    this.previous = this.latest && this.latest.age < race.age ? this.latest : null;
    this.latest = race;
    this.receivedAt = time;
  }

  sample(now: number): readonly MagneticRacerView[] {
    if (!this.latest) return [];
    const previous = this.previous;
    if (!previous) return this.latest.racers;
    // Sample one packet behind. Steering and throttle commands can publish
    // between ticks, but only a newer simulation time starts a new blend.
    const proportion = clamp((now - this.receivedAt) / (this.latest.age - previous.age), 0, 1);
    return this.latest.racers.map(racer => {
      const before = previous.racers.find(entry => entry.id === racer.id);
      if (!before) return racer;
      return {
        ...racer,
        distance: before.distance + (racer.distance - before.distance) * proportion,
        angle: before.angle + (racer.angle - before.angle) * proportion,
        speed: before.speed + (racer.speed - before.speed) * proportion,
        roll: before.roll + (racer.roll - before.roll) * proportion,
      };
    });
  }
}
