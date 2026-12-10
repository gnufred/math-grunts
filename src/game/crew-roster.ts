import { MAX_PILOTS, MAX_SHIELD, PILOTS, pilotCanFly } from '../shared/model.ts';
import type { PilotId, PlayerView, RepairCrossing } from '../shared/model.ts';
import type { FastMathTier } from '../shared/fast-math.ts';
import type { MagneticControls } from '../shared/magnetic-track.ts';
import type { FlightControls } from '../shared/protocol.ts';
import { Autopilot } from './autopilot.ts';
import { rollCompetency } from './autopilot-profile.ts';
import { STARTING_LOADOUT, STARTING_WEAPON } from '../shared/weapons.ts';
import type { WeaponLoadout } from '../shared/weapons.ts';
import type { WeaponPractice } from './weapon-curriculum.ts';
import type { QuestionSource, WeaponCycle } from './math-tunnel.ts';
import { randomFor, seededRandom } from './random.ts';

const PILOT_ORDER = Object.keys(PILOTS) as PilotId[];
const FORMATION_X = [0, -0.75, 0.75, 1.5];
const NEUTRAL: FlightControls = { x: 0, y: 0 };
const NEUTRAL_RACE: MagneticControls = { turn: 0 };

export interface CrewPilot extends Omit<PlayerView, 'autopilot'> {
  reserved: boolean;
  controller?: Autopilot;
  fastMathTier: FastMathTier;
  launchWeapons: WeaponLoadout;
  spacesuitSafeUntil: number;
  steering: FlightControls;
  raceControls: MagneticControls;
  weaponCycle: WeaponCycle;
  practice: WeaponPractice;
  questions: QuestionSource;
  touchingWall: boolean;
  wallReadyAt: number;
  debrisHits: Set<number>;
}

export function releasePilotInput(pilot: CrewPilot): void {
  pilot.steering = NEUTRAL;
  pilot.raceControls = NEUTRAL_RACE;
}

function resetLoadout(pilot: CrewPilot): void {
  releasePilotInput(pilot);
  pilot.shield = MAX_SHIELD;
  pilot.weapons = pilot.launchWeapons;
  pilot.nextWeapon = pilot.weapons.families[0];
  pilot.roll = 0;
  pilot.inSpacesuit = false;
  pilot.spacesuitSafeUntil = 0;
  pilot.bomb = false;
  pilot.practice = {};
  pilot.weaponCycle = { mode: 'rearming', readyAt: 0 };
}

// Reservations belong to a room. Formation and autopilot intent belong to a
// run, so a connection change does not recreate a cockpit's flight state.
export class CrewRoster {
  private readonly seats = new Map<string, CrewPilot>();
  private formation: CrewPilot[] = [];

  get size(): number { return this.seats.size; }
  get flight(): readonly CrewPilot[] { return this.formation; }
  get members(): IterableIterator<CrewPilot> { return this.seats.values(); }
  get hostId(): string { return this.connected()[0]?.id ?? ''; }

  get(id: string): CrewPilot | undefined { return this.seats.get(id); }

  connected(): CrewPilot[] { return [...this.members].filter(pilot => pilot.connected); }
  flying(): CrewPilot[] { return this.formation.filter(pilotCanFly); }
  ships(): CrewPilot[] { return this.formation.filter(pilot => pilot.shield > 0); }

  repair(at: number): RepairCrossing {
    const pilots = this.formation.flatMap((pilot, index) => {
      const restored = MAX_SHIELD - pilot.shield;
      if (restored <= 0) return [];
      const rebuilt = pilot.shield <= 0;
      pilot.shield = MAX_SHIELD;
      if (rebuilt) {
        Object.assign(pilot, { x: FORMATION_X[index], y: 0, roll: 0, inSpacesuit: false, spacesuitSafeUntil: 0,
          touchingWall: false, wallReadyAt: at });
        releasePilotInput(pilot);
        pilot.controller?.resetIntent();
      }
      return [{ id: pilot.id, restored, rebuilt }];
    });
    return { at, pilots };
  }

  leaderId(inBay: boolean): string {
    const humans = this.connected();
    const candidates = inBay ? humans : humans.filter(pilotCanFly);
    return candidates.find(pilot => pilot.pilot === 'vesper')?.id ?? candidates.at(0)?.id ?? this.hostId;
  }

  add(id: string): boolean {
    if (this.seats.size >= MAX_PILOTS || this.seats.has(id)) return false;
    const used = new Set([...this.members].map(pilot => pilot.pilot));
    const cockpit = PILOT_ORDER.find(pilot => !used.has(pilot));
    if (!cockpit) return false;
    this.addSeat(id, cockpit, this.seats.size === 0, true);
    return true;
  }

  select(seat: CrewPilot, pilot: PilotId): boolean {
    if ([...this.members].some(other => other !== seat && other.pilot === pilot)) return false;
    seat.pilot = pilot;
    if (seat.id !== this.hostId) seat.ready = false;
    return true;
  }

  resetReady(): void {
    const host = this.hostId;
    // A changed plan requires a fresh ready check even when a guest leads.
    for (const seat of this.members) seat.ready = seat.id === host;
  }

  setConnected(id: string, connected: boolean): boolean {
    const seat = this.seats.get(id);
    if (!seat?.reserved) return false;
    seat.connected = connected;
    releasePilotInput(seat);
    seat.controller?.resetIntent();
    if (!connected) seat.ready = false;
    return true;
  }

  release(id: string): void {
    const seat = this.seats.get(id);
    if (seat) seat.reserved = false;
  }

  removeDisconnected(id: string): boolean {
    if (this.seats.get(id)?.connected) return false;
    return this.seats.delete(id);
  }

  launch(seed: number): void {
    const byPilot = new Map([...this.members].map(seat => [seat.pilot, seat]));
    this.formation = PILOT_ORDER.map((pilot, index) => {
      const seat = byPilot.get(pilot) ?? this.addSeat(`autopilot:${pilot}`, pilot, true, false);
      const rating = rollCompetency(pilot, randomFor(seed, `competency:${pilot}`));
      seat.controller = new Autopilot(rating, randomFor(seed, `autopilot:${pilot}`));
      if (!seat.reserved) seat.fastMathTier = rating >= 4 ? 'standard' : 'basic';
      resetLoadout(seat);
      seat.x = FORMATION_X[index];
      seat.y = 0;
      seat.questions = { random: randomFor(seed, `math:${pilot}`), previous: [] };
      seat.touchingWall = false;
      seat.wallReadyAt = 0;
      seat.debrisHits.clear();
      return seat;
    });
  }

  returnToBay(): void {
    this.formation = [];
    for (const [id, seat] of this.seats) {
      if (!seat.reserved) this.seats.delete(id);
      else {
        seat.controller = undefined;
        resetLoadout(seat);
      }
    }
    this.resetReady();
  }

  private addSeat(id: string, pilot: PilotId, ready: boolean, reserved: boolean): CrewPilot {
    const seat: CrewPilot = {
      id, pilot, reserved, x: 0, y: 0, roll: 0, shield: MAX_SHIELD, inSpacesuit: false, spacesuitSafeUntil: 0,
      weapons: STARTING_LOADOUT, launchWeapons: STARTING_LOADOUT, nextWeapon: STARTING_WEAPON.kind, bomb: false,
      connected: reserved, ready, fastMathTier: 'basic', steering: NEUTRAL, raceControls: NEUTRAL_RACE,
      weaponCycle: { mode: 'rearming', readyAt: 0 },
      practice: {}, questions: { random: seededRandom(0), previous: [] },
      touchingWall: false, wallReadyAt: 0, debrisHits: new Set(),
    };
    this.seats.set(id, seat);
    return seat;
  }
}
