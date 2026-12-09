import { clamp } from '../shared/model.ts';
import { angleBetween, MAGNETIC_LENGTH } from '../shared/magnetic-track.ts';
import type { MagneticRacerView, MagneticRaceView, MagneticSection } from '../shared/magnetic-track.ts';

interface MotionFrame {
  race: MagneticRaceView;
  section: Pick<MagneticSection, 'station' | 'connections'>;
  time: number;
}

export class MagneticMotion {
  private latest: MotionFrame | null = null;
  private previous: MotionFrame | null = null;
  private receivedAt = 0;

  sync(next: MotionFrame | null, now: number): void {
    if (!next) {
      this.latest = this.previous = null;
      return;
    }
    const before = this.latest;
    const sameRoom = before?.section.station === next.section.station;
    if (sameRoom && before.time === next.time) return;
    const joined = next.section.connections?.fromPrevious && before &&
      before.section.station + MAGNETIC_LENGTH === next.section.station;
    this.previous = before && before.time < next.time && (sameRoom || joined) ? before : null;
    this.latest = next;
    this.receivedAt = now;
  }

  sample(now: number): readonly MagneticRacerView[] {
    if (!this.latest) return [];
    const { race, section, time } = this.latest;
    const previous = this.previous;
    if (!previous) return race.racers;
    // Sample one packet behind. Steering and throttle commands can publish
    // between ticks, but only a newer simulation time starts a new blend.
    const proportion = clamp((now - this.receivedAt) / (time - previous.time), 0, 1);
    const offset = previous.section.station - section.station;
    return race.racers.map(racer => {
      const before = previous.race.racers.find(entry => entry.id === racer.id);
      if (!before) return racer;
      // Express the preceding pose on the incoming room's rail before blending.
      const distance = before.distance + offset;
      return {
        ...racer,
        distance: distance + (racer.distance - distance) * proportion,
        angle: before.angle + angleBetween(before.angle, racer.angle) * proportion,
        speed: before.speed + (racer.speed - before.speed) * proportion,
        roll: before.roll + (racer.roll - before.roll) * proportion,
      };
    });
  }
}
