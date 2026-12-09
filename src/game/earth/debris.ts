import { trackDistance } from '../../shared/flight-path.ts';
import { MINE_RADIUS } from '../../shared/obstacles.ts';
import type { DebrisView, Difficulty, TrackView } from '../../shared/model.ts';
import type { OrbitSalvage } from '../../shared/orbit-salvage.ts';
import type { Landmarks } from '../../shared/track-layout.ts';
import { closestContact, flightPoint } from '../collision.ts';
import type { FlightPoint } from '../collision.ts';
import { integer, randomFor } from '../random.ts';
import type { Random } from '../random.ts';

const SALVAGE_REACH = { x: 1.50, y: 1.17, distance: 2.0 };
const SIGHT_SECONDS = 5.1;
const ROW_SECONDS = 1.74;

// Each row leaves two lanes clear. A gold target sits in one of those lanes
// and can be collected once by the squad with a swept flight contact.
export class OrbitalField {
  readonly salvage = new Map<number, OrbitSalvage>();
  private readonly random: Random;
  private nextRow: number;
  private readonly grade: Difficulty;
  private readonly endsAt: number;
  private readonly nextId: () => number;
  private row = 0;

  constructor(seed: number, room: string, grade: Difficulty, startedAt: number, duration: number, nextId: () => number) {
    this.random = randomFor(seed, `earth:debris:${room}`);
    this.nextRow = startedAt + 1.76;
    this.grade = grade;
    this.endsAt = startedAt + duration;
    this.nextId = nextId;
  }

  survey(time: number, track: TrackView): DebrisView[] {
    const station = trackDistance(time, track);
    for (const [id, pickup] of this.salvage) if (pickup.station < station - 6) this.salvage.delete(id);
    const debris: DebrisView[] = [];
    while (this.nextRow < Math.min(this.endsAt - 0.6, time + SIGHT_SECONDS)) {
      const row = this.row++;
      const at = this.nextRow;
      this.nextRow += ROW_SECONDS + this.random() * 0.23;
      const station = trackDistance(at, track);
      const lanes = [-6.0, -3.1, 0, 3.1, 6.0];
      const clean = lanes.splice(integer(this.random, 0, lanes.length - 1), 1)[0];
      lanes.splice(integer(this.random, 0, lanes.length - 1), 1);
      const y = row === 0 ? 0.1 : (this.random() - 0.5) * 3.0;
      if (row % 2 === 0) {
        const id = this.nextId();
        this.salvage.set(id, { id, x: clean, y, station });
      }
      lanes.slice(0, this.grade < 4 ? 2 : 3).forEach((x, index) => {
        const id = this.nextId();
        const isMine = this.grade === 5 && index === 1 && row % 3 === 1;
        const height = (this.random() - 0.5) * 5.2;
        const position = { id, x, at, station, y: height };
        debris.push(isMine ? { ...position, kind: 'mine', radius: MINE_RADIUS } :
          { ...position, kind: 'satellite-wreck', radius: 0.61 + this.random() * 0.47 });
      });
    }
    return debris;
  }

  collect(from: FlightPoint, to: FlightPoint, marks: Landmarks): OrbitSalvage[] {
    const pickups: OrbitSalvage[] = [];
    for (const [id, pickup] of this.salvage) {
      if (pickup.station < from.distance - SALVAGE_REACH.distance || pickup.station > to.distance + SALVAGE_REACH.distance) continue;
      const point = flightPoint(pickup, pickup.station, marks);
      if (closestContact(from, to, point, point, SALVAGE_REACH) === null) continue;
      this.salvage.delete(id);
      pickups.push(pickup);
    }
    return pickups;
  }
}
