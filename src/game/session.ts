import { clamp, MAX_PILOTS, MAX_SHIELD, PILOTS, RUN_LIMIT } from '../shared/model.ts';
import type {
  DebrisView, DialogueView, GameEvent, ImpactSource, MathFailureReason, MathReview, Phase, PickupView, PilotId, PlayerView, Route, RunResult,
  ShieldOrb, Snapshot, StageView, Steering, StoryLine, TrackView,
} from '../shared/model.ts';
import type { GameInput } from '../shared/protocol.ts';
import type { MagneticControls } from '../shared/magnetic-track.ts';
import { BRANCH_SECONDS, JUNCTION_SECONDS, PORTAL_AFTER_DECISION, trackDistance } from '../shared/flight-path.ts';
import { routeFromSteering, trackLandmarks } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { ORBS_PER_PILOT, RECOVERY_SECONDS, SHIELD_PER_ORB, shieldOrbPosition } from '../shared/shield-orbs.ts';
import { CONTRACT, planPassage, ROUTE_NAMES } from './course.ts';
import type { CourseStep, ForkStep, PassagePlan } from './course.ts';
import {
  constrainFlight, debrisContact, DEBRIS_DAMAGE, flightPoint, WALL_DAMAGE, WALL_REARM_DISTANCE, WALL_REARM_SECONDS,
} from './collision.ts';
import type { FlightPoint } from './collision.ts';
import { DIFFICULTIES, STARTING_DIFFICULTY } from './difficulty.ts';
import type { Difficulty } from './difficulty.ts';
import { ENEMIES, hitEnemy, makeWave, tickEnemies, viewEnemy } from './encounter.ts';
import type { Enemy } from './encounter.ts';
import { MagneticRace, magneticObstacles } from './magnetic-race.ts';
import { BOMB, createMathReview, gradeShot, makeQuestion, WEAPONS } from './math.ts';
import type { FailedAnswer, Question } from './math.ts';
import type { MathPractice } from './math-curriculum.ts';
import { isInPickupLane } from './pickups.ts';
import { scatterShieldOrbs, shieldOrbContact } from './shield-recovery.ts';
import { pick, seededRandom } from './random.ts';
import type { Random } from './random.ts';
import { getExchange, JOBS } from './story.ts';
import type { Job, StoryBeat } from './story.ts';

const LATERAL_SPEED = 8.5;
const VERTICAL_SPEED = 6.3;
const DIALOGUE_AUTO_ADVANCE = 18;
const MAX_EVENTS = 32;
const NEUTRAL: Steering = { x: 0, y: 0 };
const NEUTRAL_RACE: MagneticControls = { turn: 0, throttle: 0 };
const REARM_AFTER_HIT = 0.85;
const REARM_AFTER_MISS = 1.05;

type WeaponCycle =
  | { mode: 'rearming'; readyAt: number }
  | { mode: 'answering'; question: Question }
  | { mode: 'reviewing'; review: MathReview; readyAt: number };

interface Player extends PlayerView {
  steering: Steering;
  raceControls: MagneticControls;
  weaponCycle: WeaponCycle;
  practice: MathPractice;
  touchingWall: boolean;
  wallReadyAt: number;
  debrisHits: Set<number>;
  collectedOrbs: Set<number>;
}

type ActiveStage = Exclude<CourseStep, { kind: 'dialogue' | 'fork' | 'finish' }> | (ForkStep & { seconds: number }) |
  { kind: 'recovery'; id: string; label: string; seconds: number };

interface Dialogue {
  id: number;
  lines: StoryLine[];
  index: number;
  waited: number;
  ready: Set<string>;
}

interface SessionOptions {
  code?: string;
  seed?: () => number;
}

// The same rules run in the browser for solo and on the server for co-op. The
// client only renders the public snapshot and sends intent, never damage or time.
export class GameSession {
  readonly code: string | null;
  private readonly players = new Map<string, Player>();
  phase: Phase = 'lobby';
  private paused = false;
  private readonly newSeed: () => number;
  private mathRandom: Random = seededRandom(0);
  private storyRandom: Random = seededRandom(0);
  private courseRandom: Random = seededRandom(0);
  private job: Job = JOBS[0];
  private runId: string | null = null;
  private revision = 0;
  private serial = 0;
  private time = 0;
  private stageStarted = 0;
  private stage: ActiveStage | null = null;
  private magneticRace: MagneticRace | null = null;
  private remaining: CourseStep[] = [];
  private dialogue: Dialogue | null = null;
  private enemies: Enemy[] = [];
  private wavePilots = 1;
  private shieldOrbs: ShieldOrb[] = [];
  private route: Route | null = null;
  private track: TrackView = { junctions: [] };
  private difficulty: Difficulty = STARTING_DIFFICULTY;
  private upcomingPassages: Record<Route, PassagePlan> | null = null;
  private debris: DebrisView[] = [];
  private result: RunResult | null = null;
  private crewSize = 1;
  private counters = { kills: 0, correct: 0, attempted: 0 };
  private events: GameEvent[] = [];

  constructor(options: SessionOptions = {}) {
    this.code = options.code ?? null;
    this.newSeed = options.seed ?? (() => crypto.getRandomValues(new Uint32Array(1))[0]);
  }

  addPlayer(id: string): boolean {
    if (this.phase !== 'lobby' || this.players.size >= MAX_PILOTS || this.players.has(id)) return false;
    const used = new Set([...this.players.values()].map(player => player.pilot));
    const pilot = (Object.keys(PILOTS) as PilotId[]).find(candidate => !used.has(candidate));
    if (!pilot) return false;
    this.players.set(id, {
      id, pilot, x: 0, y: 0, shield: MAX_SHIELD, weapon: 1, bomb: false, armed: false,
      connected: true, ready: this.players.size === 0, steering: NEUTRAL, raceControls: NEUTRAL_RACE,
      weaponCycle: { mode: 'rearming', readyAt: 0 },
      practice: {}, touchingWall: false, wallReadyAt: 0, debrisHits: new Set(), collectedOrbs: new Set(),
    });
    this.revision++;
    return true;
  }

  setConnected(id: string, connected: boolean): boolean {
    const player = this.players.get(id);
    if (!player) return false;
    player.connected = connected;
    player.steering = NEUTRAL;
    player.raceControls = NEUTRAL_RACE;
    if (!connected) {
      player.ready = false;
      this.dialogue?.ready.delete(id);
      if (this.paused) this.finishIfWiped();
    }
    this.revision++;
    return true;
  }

  pruneLobbyPlayer(id: string): boolean {
    if (this.phase !== 'lobby' || this.players.get(id)?.connected) return false;
    const removed = this.players.delete(id);
    if (removed) this.revision++;
    return removed;
  }

  get hostId(): string {
    return this.connectedPlayers()[0]?.id ?? '';
  }

  get stateRevision(): number {
    return this.revision;
  }

  private get leaderId(): string {
    const candidates = this.phase === 'lobby' ? this.connectedPlayers() : this.livingPlayers();
    return candidates.find(player => player.pilot === 'vesper')?.id ?? candidates[0]?.id ?? this.hostId;
  }

  command(id: string, input: GameInput): string | undefined {
    const player = this.players.get(id);
    if (!player?.connected) return 'That pilot is disconnected.';
    if (input.type === 'set-paused') return this.setPaused(player, input.paused);
    if (this.paused) return;
    this.revision++;
    switch (input.type) {
      case 'drive': {
        if (this.magneticRace) break;
        const x = clamp(input.x, -1, 1);
        const y = clamp(input.y, -1, 1);
        const length = Math.max(1, Math.hypot(x, y));
        player.steering = { x: x / length, y: y / length };
        break;
      }
      case 'race-drive':
        if (this.magneticRace) player.raceControls = { turn: clamp(input.turn, -1, 1), throttle: clamp(input.throttle, -1, 1) };
        break;
      case 'pilot':
        if (this.phase !== 'lobby') break;
        if ([...this.players.values()].some(other => other !== player && other.pilot === input.pilot)) return 'That pilot is already in the crew.';
        player.pilot = input.pilot;
        if (player.id !== this.hostId) player.ready = false;
        break;
      case 'ready':
        if (this.phase === 'lobby') player.ready = !player.ready;
        break;
      case 'start':
        return this.start(player);
      case 'lobby':
        if ((this.phase === 'lost' || this.phase === 'won') && id === this.hostId) this.returnToBay();
        break;
      case 'advance':
        if (this.dialogue?.id === input.dialogue && player.shield > 0) {
          this.dialogue.ready.add(id);
          if (this.dialogueReady()) this.advanceDialogue();
        }
        break;
      case 'answer':
        this.answer(player, input.question, input.values);
        break;
      case 'continue-math-review':
        this.continueMathReview(player, input.question);
        break;
      case 'arm':
        this.armBomb(player);
        break;
    }
  }

  private setPaused(player: Player, paused: boolean): string | undefined {
    if (this.phase !== 'flying' && this.phase !== 'dialogue') return 'There is no run to pause or resume.';
    if (player.id !== this.leaderId || player.shield <= 0) return 'Only the squad leader can pause or resume the crew.';
    if (this.paused === paused) return;
    this.paused = paused;
    this.revision++;
    // Discard held axes so a released key cannot steer the ship after the menu closes.
    if (paused) {
      for (const member of this.players.values()) {
        member.steering = NEUTRAL;
        member.raceControls = NEUTRAL_RACE;
      }
    }
  }

  tick(delta: number): void {
    if (this.paused || !Number.isFinite(delta) || delta <= 0) return;
    if (this.phase === 'dialogue' && this.dialogue) {
      this.revision++;
      // Move pilots across the current section using real elapsed time. The
      // race clock is held, so steering here advances neither hazards nor guns.
      this.movePilots(delta);
      this.dialogue.waited += delta;
      if (this.dialogueReady() || (this.code && this.dialogue.waited >= DIALOGUE_AUTO_ADVANCE)) this.advanceDialogue();
      return;
    }
    if (this.phase !== 'flying' || !this.stage) return;

    this.revision++;
    const end = Math.min(this.time + delta, RUN_LIMIT);
    while (this.phase === 'flying' && this.stage && this.time < end) {
      // Split ticks at timed decisions so steering in the following stretch
      // can't change a collection or route choice that just ended.
      const { kind } = this.stage;
      if (kind === 'magnetic') {
        this.flyMagneticTo(end);
        continue;
      }
      const boundary = kind === 'combat' ? end : this.stageStarted + this.stage.seconds;
      this.flyTo(Math.min(end, boundary));
    }
  }

  private flyTo(end: number): void {
    if (!this.stage || this.stage.kind === 'magnetic') return;
    const previousTime = this.time;
    const before = previousTime - this.stageStarted;
    this.time = end;
    if (this.time >= RUN_LIMIT) {
      this.finish('limit');
      return;
    }

    const age = this.time - this.stageStarted;
    const crossedGates = 'pickups' in this.stage ?
      this.stage.pickups.filter(pickup => before < pickup.at && age >= pickup.at) : [];
    const previousX = crossedGates.length ? new Map(this.livingPlayers().map(player => [player.id, player.x])) : null;
    this.movePilots(this.time - previousTime, previousTime);
    if (this.finishIfWiped()) return;

    if (this.stage.kind === 'combat') {
      this.combatTick();
    } else {
      if (previousX) {
        for (const pickup of crossedGates) {
          this.collectAtGate(this.stage.id, pickup, previousX, (pickup.at - before) / (age - before));
        }
      }
      if (this.time >= this.stageStarted + this.stage.seconds) {
        if (this.stage.kind === 'fork') this.commitRoute();
        this.nextStep();
      }
    }
  }

  private flyMagneticTo(end: number): void {
    const race = this.magneticRace!;
    if (this.finishIfWiped()) return;
    const drivers = new Map(this.livingPlayers().map(player => [player.id, player.raceControls]));
    const phase = race.phase;
    const spent = race.advance(end - this.time, drivers, id => this.emit({ type: 'race-bump', actorId: id }));
    this.time = race.done ? this.time + spent : end;
    if (this.time >= RUN_LIMIT) {
      this.finish('limit');
      return;
    }
    if (phase !== 'regroup' && race.phase === 'regroup') {
      // These offsets only take effect once the ships leave the curved wall.
      for (const { id, x } of race.formation()) {
        const player = this.players.get(id)!;
        Object.assign(player, { x, y: 0, touchingWall: false, wallReadyAt: this.time });
      }
    }
    if (race.done) {
      this.track = { ...this.track, magnetic: { ...this.track.magnetic!, exitAt: this.time } };
      this.magneticRace = null;
      this.nextStep();
    }
  }

  snapshot(id: string): Snapshot {
    const player = this.players.get(id);
    const weaponCycle = player?.weaponCycle;
    const orbsCollected = player?.collectedOrbs.size ?? 0;
    const living = this.livingPlayers().map(member => member.id);
    const players = [...this.players.values()].map(member => {
      const {
        steering: _steering, raceControls: _raceControls, weaponCycle: _weaponCycle, touchingWall: _touchingWall, practice: _practice,
        wallReadyAt: _wallReadyAt, debrisHits: _debrisHits, collectedOrbs: _collectedOrbs, ...view
      } = member;
      return view;
    });
    const stage: StageView | null = this.stage && {
      id: this.stage.id, label: this.stage.label,
      age: this.time - this.stageStarted,
      duration: 'seconds' in this.stage ? this.stage.seconds : 0,
      pickups: 'pickups' in this.stage ? this.stage.pickups : [],
      ...(this.stage.kind === 'recovery' ? { kind: this.stage.kind, orbsCollected } : { kind: this.stage.kind }),
    };
    return {
      revision: this.revision, runId: this.runId, phase: this.phase, paused: this.paused, code: this.code,
      online: Boolean(this.code), selfId: id, hostId: this.hostId, leaderId: this.leaderId,
      players, time: this.time, route: this.route, stage, track: { ...this.track }, debris: this.debris.slice(),
      magneticRace: this.magneticRace?.view() ?? null,
      enemies: this.enemies.filter(enemy => enemy.shield > 0).map(enemy => viewEnemy(enemy, living, this.time)),
      shieldOrbs: orbsCollected >= ORBS_PER_PILOT ? [] : this.shieldOrbs.filter(orb => !player?.collectedOrbs.has(orb.id)),
      question: weaponCycle?.mode === 'answering' ? weaponCycle.question.prompt : null,
      mathReview: weaponCycle?.mode === 'reviewing' ? weaponCycle.review : null,
      dialogue: this.dialogueFor(id), result: this.result, events: this.events.slice(),
    };
  }

  private connectedPlayers(): Player[] {
    return [...this.players.values()].filter(player => player.connected);
  }

  private livingPlayers(): Player[] {
    return this.connectedPlayers().filter(player => player.shield > 0);
  }

  private start(player: Player): string | undefined {
    if (this.phase !== 'lobby' || player.id !== this.hostId) return 'Only the room host can launch.';
    const crew = this.connectedPlayers();
    if (crew.some(member => member !== player && !member.ready)) return 'The crew is still getting ready.';
    if (crew.length > 1 && !crew.some(member => member.pilot === 'vesper')) return 'Choose Vesper to lead the squad.';

    const seed = this.newSeed();
    this.mathRandom = seededRandom(seed);
    // Keep dialogue on its own stream so another math attempt can't change
    // the story we already committed to for this run.
    this.storyRandom = seededRandom(seed ^ 0x85ebca6b);
    this.courseRandom = seededRandom(seed ^ 0x9e3779b9);
    this.job = pick(this.storyRandom, JOBS);
    this.runId = crypto.randomUUID();
    this.time = 0;
    this.stage = null;
    this.magneticRace = null;
    this.stageStarted = 0;
    this.result = null;
    this.route = null;
    this.track = { junctions: [] };
    this.difficulty = STARTING_DIFFICULTY;
    this.upcomingPassages = null;
    this.debris = [];
    this.enemies = [];
    this.shieldOrbs = [];
    this.remaining = CONTRACT.slice();
    this.events = [];
    this.counters = { kills: 0, correct: 0, attempted: 0 };
    this.crewSize = crew.length;
    for (const [index, member] of [...this.players.values()].entries()) {
      member.weaponCycle = { mode: 'rearming', readyAt: 0 };
      member.collectedOrbs.clear();
      Object.assign(member, {
        x: [0, -0.75, 0.75, 1.5][index], y: 0, shield: member.connected ? MAX_SHIELD : 0,
        weapon: 1, bomb: false, armed: false, steering: NEUTRAL, raceControls: NEUTRAL_RACE,
        practice: {}, touchingWall: false, wallReadyAt: 0, debrisHits: new Set(),
      });
    }
    this.nextStep();
  }

  private returnToBay(): void {
    this.phase = 'lobby';
    this.runId = null;
    this.result = null;
    this.stage = null;
    this.magneticRace = null;
    this.time = 0;
    this.enemies = [];
    this.shieldOrbs = [];
    this.events = [];
    this.route = null;
    this.track = { junctions: [] };
    this.difficulty = STARTING_DIFFICULTY;
    this.upcomingPassages = null;
    this.debris = [];
    for (const player of this.players.values()) {
      player.weaponCycle = { mode: 'rearming', readyAt: 0 };
      player.collectedOrbs.clear();
      Object.assign(player, {
        ready: player.id === this.hostId, steering: NEUTRAL, raceControls: NEUTRAL_RACE, shield: MAX_SHIELD, weapon: 1,
        bomb: false, armed: false, practice: {},
      });
    }
  }

  private nextStep(): void {
    if (this.stage?.kind === 'recovery') this.shieldOrbs = [];
    const next = this.remaining.shift();
    if (!next || next.kind === 'finish') {
      this.finish('complete');
      return;
    }
    if (next.kind === 'dialogue') {
      this.beginDialogue(next.beat);
      return;
    }
    this.stage = next.kind === 'fork' ? { ...next, seconds: JUNCTION_SECONDS } : next;
    this.stageStarted = this.time;
    this.phase = 'flying';
    if (next.kind === 'fork') {
      this.openJunction(next);
    } else if (next.kind === 'magnetic') {
      if (!this.track.magnetic) this.surveyMagneticSection(this.time);
      this.retireUnfiredShots();
      this.debris = [];
      const pilots = [...this.players.values()].filter(player => player.shield > 0);
      this.magneticRace = new MagneticRace(pilots.map(player => player.id), this.track.magnetic!.obstacles);
      for (const pilot of pilots) {
        pilot.steering = NEUTRAL;
        pilot.raceControls = NEUTRAL_RACE;
      }
    } else if (next.kind === 'combat') {
      const pilots = this.livingPlayers();
      this.wavePilots = Math.max(1, pilots.length);
      const tuning = DIFFICULTIES[this.difficulty].combat;
      const enemies = tuning.escort && next.escort ? [next.enemy, next.escort] : [next.enemy];
      this.enemies = makeWave(enemies, pilots.map(player => player.id), this.time, tuning, () => ++this.serial);
      for (const player of this.players.values()) {
        player.collectedOrbs.clear();
        if (player.weaponCycle.mode !== 'reviewing') player.weaponCycle = { mode: 'rearming', readyAt: this.time + 0.45 };
      }
    } else {
      // Survey the entrance while it is still ahead of the squad, so the
      // cylinder is already part of the track when the ships reach it.
      if (this.remaining[0]?.kind === 'magnetic') this.surveyMagneticSection(this.time + next.seconds);
      for (const obstacle of next.debris ?? []) {
        const at = this.time + obstacle.at;
        this.debris.push({ ...obstacle, id: ++this.serial, at, station: trackDistance(at, this.track) });
      }
    }
  }

  private surveyMagneticSection(startAt: number): void {
    const station = trackDistance(startAt, this.track);
    this.track = { ...this.track, magnetic: {
      startAt, station, exitAt: null, obstacles: magneticObstacles(this.difficulty, this.courseRandom),
    } };
  }

  private openJunction(fork: ForkStep): void {
    const bypass = planPassage(fork, this.difficulty, 'bypass', this.courseRandom);
    const pressure = planPassage(fork, this.difficulty, 'pressure', this.courseRandom);
    this.upcomingPassages = { bypass, pressure };
    const lockAt = this.time + JUNCTION_SECONDS;
    const splitAt = lockAt + PORTAL_AFTER_DECISION;
    this.track = { ...this.track, junctions: [...this.track.junctions, {
      id: fork.id, lockAt, splitAt, mergeAt: splitAt + BRANCH_SECONDS, route: null,
      passages: { bypass: bypass.view, pressure: pressure.view },
    }] };
  }

  private movePilots(delta: number, previousTime = this.time): void {
    const advancing = this.time > previousTime;
    const before = trackDistance(previousTime, this.track);
    const after = trackDistance(this.time, this.track);
    const marks = trackLandmarks(this.track);
    if (advancing) this.debris = this.debris.filter(obstacle => obstacle.at >= previousTime - 2);
    const shattered = new Set<number>();

    // Only human-controlled, living craft exist in the authoritative player
    // list. Keep a contact latched while the pilot holds an arrow into a wall.
    for (const player of this.livingPlayers()) {
      const from = flightPoint(player, before, marks);
      const move = {
        x: player.x + player.steering.x * delta * LATERAL_SPEED,
        y: player.y + player.steering.y * delta * VERTICAL_SPEED,
      };
      const contact = constrainFlight(player, move, before, after, marks);
      player.x = contact.position.x;
      player.y = contact.position.y;
      if (contact.clearance >= WALL_REARM_DISTANCE) player.touchingWall = false;
      // Comms keeps the same wall limits. Damage contacts resume with the rail.
      if (!advancing) continue;
      if (contact.hit) {
        if (!player.touchingWall && this.time >= player.wallReadyAt) {
          this.damagePilot(player, WALL_DAMAGE, 'wall');
          player.wallReadyAt = this.time + WALL_REARM_SECONDS;
        }
        player.touchingWall = true;
      }

      const to = flightPoint(player, after, marks);
      for (const obstacle of this.debris) {
        if (player.shield <= 0) break;
        if (player.debrisHits.has(obstacle.id)) continue;
        const point = debrisContact(from, to, obstacle, marks);
        if (!point) continue;
        player.debrisHits.add(obstacle.id);
        const shatters = 'radius' in obstacle && !shattered.has(obstacle.id);
        if (shatters) shattered.add(obstacle.id);
        this.damagePilot(player, DEBRIS_DAMAGE, 'debris', { debrisImpact: { obstacle, at: this.time, point, shatters } });
      }
      if (this.stage?.kind === 'recovery' && player.shield > 0) this.collectShieldOrbs(player, from, to, previousTime, marks);
    }
    // All pilots sweeping the object this tick can hit it before it breaks.
    // The next snapshot drops it for the whole room, including later collisions.
    if (shattered.size) this.debris = this.debris.filter(obstacle => !shattered.has(obstacle.id));
  }

  private beginDialogue(beat: StoryBeat): void {
    this.phase = 'dialogue';
    this.retireUnfiredShots();
    this.dialogue = {
      id: ++this.serial, lines: getExchange(beat, this.job, this.route, this.storyRandom),
      index: 0, waited: 0, ready: new Set(),
    };
  }

  private dialogueReady(): boolean {
    const living = this.livingPlayers();
    return living.length > 0 && living.every(player => this.dialogue?.ready.has(player.id));
  }

  private advanceDialogue(): void {
    if (!this.dialogue) return;
    this.dialogue.index++;
    if (this.dialogue.index >= this.dialogue.lines.length) {
      this.dialogue = null;
      this.nextStep();
    } else {
      this.dialogue.id = ++this.serial;
      this.dialogue.waited = 0;
      this.dialogue.ready.clear();
    }
  }

  private dialogueFor(id: string): DialogueView | null {
    if (!this.dialogue) return null;
    const { lines, index, ready } = this.dialogue;
    const living = this.livingPlayers();
    return {
      ...lines[index], id: this.dialogue.id, index, length: lines.length,
      ready: living.filter(player => ready.has(player.id)).length, total: living.length, advanced: ready.has(id),
    };
  }

  private commitRoute(): void {
    const junction = this.track.junctions.at(-1);
    if (!junction || !this.upcomingPassages) throw new Error('Expected two planned passages at the junction.');
    const leader = this.players.get(this.leaderId);
    const route = routeFromSteering(leader?.x ?? 0);
    const chosen = this.upcomingPassages[route];
    this.difficulty = chosen.difficulty;
    this.route = route;
    this.track = { ...this.track, junctions: [...this.track.junctions.slice(0, -1), { ...junction, route }] };
    this.upcomingPassages = null;
    this.remaining.unshift(chosen.travel);
    this.emit({ type: 'route', text: `${ROUTE_NAMES[route]} locked` });
  }

  private collectAtGate(stageId: string, pickup: PickupView, previousX: ReadonlyMap<string, number>, progress: number): void {
    // Sample the lateral lane when the gate crosses the ship. A tick can
    // carry a pilot past the edge of a lane before or after that instant.
    const crossing = { stageId, gate: pickup, at: this.stageStarted + pickup.at };
    for (const player of this.livingPlayers()) {
      const startX = previousX.get(player.id) ?? player.x;
      const crossingX = startX + (player.x - startX) * progress;
      if (!isInPickupLane(pickup.x, crossingX)) continue;
      const bomb = pickup.item === 'bomb';
      const equipped = bomb ? !player.bomb : player.weapon !== pickup.item;
      if (pickup.item === 'bomb') player.bomb = true;
      else player.weapon = pickup.item;
      // An unchanged loadout still acknowledges that the pilot hit the gate.
      const label = pickup.item === 'bomb' ? BOMB.name : `LV ${pickup.item} · ${WEAPONS[pickup.item].name}`;
      const text = equipped ? (bomb ? `${label} picked up` : label) :
        `${label} · ${bomb ? 'Already carried' : 'Already equipped'}`;
      this.emit({
        type: 'pickup', actorId: player.id,
        pickup: { ...crossing, equipped },
        text,
      });
    }
  }

  private collectShieldOrbs(player: Player, from: FlightPoint, to: FlightPoint, previousTime: number, marks: Landmarks): void {
    for (const orb of this.shieldOrbs) {
      if (player.collectedOrbs.size >= ORBS_PER_PILOT) return;
      if (player.collectedOrbs.has(orb.id)) continue;
      const contact = shieldOrbContact(orb, from, to, previousTime, this.time, this.stageStarted, this.track, marks);
      if (contact === null) continue;
      const at = previousTime + (this.time - previousTime) * contact;
      const position = shieldOrbPosition(orb, at, this.track, this.stageStarted);
      const restored = Math.min(SHIELD_PER_ORB, MAX_SHIELD - player.shield);
      player.collectedOrbs.add(orb.id);
      player.shield += restored;
      this.emit({ type: 'shield-pickup', actorId: player.id, shieldPickup: { orbId: orb.id, at, position, restored } });
    }
  }

  private combatTick(): void {
    const living = this.livingPlayers();
    if (!living.length) {
      this.finishIfWiped();
      return;
    }
    const attacks = tickEnemies(this.enemies, living.map(player => player.id), this.time, () => ++this.serial);
    for (const attack of attacks) {
      for (const id of attack.targets) {
        const player = this.players.get(id);
        if (!player) continue;
        this.damagePilot(player, attack.damage, 'enemy', { enemyId: attack.source.id });
      }
    }
    if (this.finishIfWiped()) return;

    for (const player of this.livingPlayers()) {
      if (player.shield <= 0) continue;
      const cycle = player.weaponCycle;
      if (cycle.mode === 'answering' && this.time >= cycle.question.prompt.deadline) {
        this.beginMathReview(player, cycle.question, { reason: 'timeout' });
        if (this.phase !== 'flying' || this.stage?.kind !== 'combat') return;
      }
      if (cycle.mode === 'rearming' && this.time >= cycle.readyAt) this.issueQuestion(player);
    }
  }

  private targetFor(player: Player): Enemy | undefined {
    const active = this.enemies.filter(enemy => enemy.shield > 0);
    return active.find(enemy => enemy.assignee === player.id) ?? active[0];
  }

  private issueQuestion(player: Player): void {
    const target = this.targetFor(player);
    if (!target) return;
    const useBomb = player.bomb && player.armed;
    const question = makeQuestion(++this.serial, target.id, player.weapon, this.time, this.mathRandom, player.practice, useBomb);
    player.weaponCycle = { mode: 'answering', question };
    if (useBomb) {
      player.bomb = false;
      player.armed = false;
    }
  }

  private armBomb(player: Player): void {
    if (this.phase !== 'flying' || this.magneticRace || !player.bomb || player.shield <= 0 || player.weaponCycle.mode === 'reviewing') return;
    player.armed = !player.armed;
    // Choosing B in combat replaces the current shot once. Consuming the item
    // when the bomb prompt opens prevents using the action to reroll bad math.
    if (player.armed && this.stage?.kind === 'combat') this.issueQuestion(player);
  }

  private answer(player: Player, questionId: number, values: string[]): void {
    const cycle = player.weaponCycle;
    if (this.phase !== 'flying' || player.shield <= 0 || cycle.mode !== 'answering' || cycle.question.prompt.id !== questionId) return;
    const question = cycle.question;
    if (this.time >= question.prompt.deadline) {
      this.beginMathReview(player, question, { reason: 'timeout' });
      return;
    }
    const grade = gradeShot(question, values);
    if (grade.reason === 'correct') this.fireSolvedShot(player, question.prompt);
    else this.beginMathReview(player, question, grade);
  }

  private fireSolvedShot(player: Player, { targetId, weapon, lesson }: Question['prompt']): void {
    player.weaponCycle = { mode: 'rearming', readyAt: this.time + REARM_AFTER_HIT };
    this.counters.attempted++;
    this.counters.correct++;
    if (weapon === 'bomb') {
      this.emit({ type: 'bomb', actorId: player.id, text: 'Math Bomb detonated' });
      for (const enemy of this.enemies) this.damageEnemy(enemy, BOMB.damage, player.id);
    } else {
      if (lesson) player.practice[lesson.skill] = (player.practice[lesson.skill] ?? 0) + 1;
      const target = this.enemies.find(enemy => enemy.id === targetId && enemy.shield > 0) ?? this.targetFor(player);
      if (target) {
        const damage = WEAPONS[weapon].damage;
        this.emit({ type: 'shot', actorId: player.id, enemyId: target.id, amount: Math.min(target.shield, damage) });
        this.damageEnemy(target, damage, player.id);
      }
    }
    if (this.stage?.kind === 'combat' && this.enemies.every(enemy => enemy.shield <= 0)) this.beginShieldRecovery(this.stage.id);
  }

  private beginShieldRecovery(encounterId: string): void {
    this.enemies = [];
    this.retireUnfiredShots();
    this.stage = { kind: 'recovery', id: `recovery-${encounterId}`, label: 'Shield Recovery', seconds: RECOVERY_SECONDS };
    this.stageStarted = this.time;
  }

  private beginMathReview(player: Player, question: Question, failedAnswer: FailedAnswer): void {
    const bomb = question.prompt.weapon === 'bomb';
    const shieldLost = bomb ? Math.min(player.shield, BOMB.backblast) : 0;
    const review = createMathReview(question, failedAnswer, shieldLost);
    player.weaponCycle = { mode: 'reviewing', review, readyAt: this.time + REARM_AFTER_MISS };
    this.counters.attempted++;
    const failure = { reason: review.reason, at: this.time };
    if (bomb) {
      this.emit({ type: 'bomb', actorId: player.id, failure, text: 'Bomb backblast · crew hit' });
      for (const member of this.livingPlayers()) this.damagePilot(member, BOMB.backblast, 'bomb');
      this.finishIfWiped(review.reason);
      return;
    }
    const timeout = review.reason === 'timeout';
    this.emit({
      type: timeout ? 'timeout' : 'misfire', actorId: player.id, failure,
      text: timeout ? 'Shot timed out' : 'Wrong answer · shot spent',
    });
  }

  private continueMathReview(player: Player, questionId: number): void {
    const cycle = player.weaponCycle;
    if (cycle.mode !== 'reviewing' || cycle.review.questionId !== questionId) return;
    player.weaponCycle = { mode: 'rearming', readyAt: Math.max(this.time, cycle.readyAt) };
  }

  private damagePilot(player: Player, damage: number, source: ImpactSource,
    details: Pick<GameEvent, 'enemyId' | 'debrisImpact'> = {}): void {
    if (player.shield <= 0) return;
    const actual = Math.min(player.shield, damage);
    player.shield -= actual;
    this.emit({ type: 'impact', targetId: player.id, source, amount: actual, ...details });
    if (player.shield === 0) {
      if (player.weaponCycle.mode === 'answering') player.weaponCycle = { mode: 'rearming', readyAt: this.time };
      player.steering = NEUTRAL;
      this.emit({ type: 'down', targetId: player.id, text: `${PILOTS[player.pilot].name} went down` });
    }
  }

  private damageEnemy(enemy: Enemy, amount: number, actorId: string): void {
    if (hitEnemy(enemy, amount) && enemy.shield === 0) {
      this.counters.kills++;
      this.emit({ type: 'destroy', actorId, enemyId: enemy.id, text: `${ENEMIES[enemy.kind].name} cleared` });
      this.shieldOrbs.push(...scatterShieldOrbs(enemy, this.time, this.wavePilots, () => ++this.serial));
    }
  }

  private finishIfWiped(bombFailure?: MathFailureReason): boolean {
    // An empty connection list is preserved for a refresh. Once spectators
    // are the only connected pilots left, a disconnected seat can't hold the run open.
    if (!this.connectedPlayers().length || this.livingPlayers().length) return false;
    this.finish('wipe', bombFailure);
    return true;
  }

  private finish(reason: RunResult['reason'], bombFailure?: MathFailureReason): void {
    this.phase = reason === 'complete' ? 'won' : 'lost';
    this.paused = false;
    this.dialogue = null;
    this.shieldOrbs = [];
    this.retireUnfiredShots();
    this.result = { reason, time: this.time, route: this.route, crewSize: this.crewSize, job: this.job.label, ...this.counters };
    if (bombFailure) this.result.bombFailure = bombFailure;
  }

  private retireUnfiredShots(): void {
    for (const player of this.players.values()) {
      if (player.weaponCycle.mode === 'answering') player.weaponCycle = { mode: 'rearming', readyAt: this.time };
    }
  }

  private emit(event: Omit<GameEvent, 'id'>): void {
    this.events.push({ id: ++this.serial, ...event });
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }
}
