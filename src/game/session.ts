import { en } from '../shared/i18n/en.ts';
import { wireText } from '../shared/i18n/wire-text.ts';
import type { RoomErrorKey } from '../shared/i18n/wire-text.ts';
import { clamp, MAX_PILOTS, MAX_SHIELD, PILOTS, pilotCanFly, pilotDamageScale, RUN_LIMIT } from '../shared/model.ts';
import type {
  DebrisPlacement, DebrisView, DialogueView, FlightMode, GameEvent, ImpactSource, MathFailureReason, Phase, PickupView, PilotId, PlayerView, Route, RunResult,
  ShieldOrb, ShieldOrbPosition, Snapshot, StageView, Steering, SteeringMode, StoryLine, TrackView,
} from '../shared/model.ts';
import type { FlightControls, GameInput } from '../shared/protocol.ts';
import { includesMathTunnel } from '../shared/contract-format.ts';
import type { ContractSelection } from '../shared/contract-format.ts';
import { BOSS_INTRO_SECONDS, bossIntroHoldsRail, isMathBoss } from '../shared/boss-encounters.ts';
import type { BossId, BossIntro } from '../shared/boss-encounters.ts';
import type { MagneticControls } from '../shared/magnetic-track.ts';
import { MAGNETIC_SHIP_RADIUS, magneticPoint } from '../shared/magnetic-track.ts';
import { SPIDER_CELL_ID } from '../shared/sprint-spider.ts';
import { advanceRoll, targetRoll } from '../shared/ship-roll.ts';
import { BRANCH_SECONDS, JUNCTION_SECONDS, PORTAL_AFTER_DECISION, trackDistance } from '../shared/flight-path.ts';
import { FLIGHT_CENTER_Y, routeFromSteering, trackLandmarks } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { ORBS_PER_PILOT, RECOVERY_SECONDS, SHIELD_PER_ORB, shieldOrbPosition } from '../shared/shield-orbs.ts';
import { planContract, planJunction, ROUTE_NAME_KEYS } from './course.ts';
import type { CourseStep, ForkStep, PassagePlan } from './course.ts';
import {
  constrainFlight, debrisContact, DEBRIS_DAMAGE, flightPoint, WALL_DAMAGE, WALL_REARM_DISTANCE, WALL_REARM_SECONDS,
} from './collision.ts';
import type { FlightPoint } from './collision.ts';
import { DIFFICULTIES, STARTING_DIFFICULTY } from './difficulty.ts';
import type { Difficulty } from './difficulty.ts';
import { ENEMIES, enemyPhase, hitEnemy, makeWave, tickEnemies, viewEnemy } from './encounter.ts';
import type { Enemy } from './encounter.ts';
import { MagneticRace, magneticObstacles, planSprintSpider } from './magnetic-race.ts';
import { planSprintMath } from './sprint-math.ts';
import type { SprintMathPlan } from './sprint-math.ts';
import { mathReviewCycle, mathTarget, openMathShot, rearmSolvedShot, resolveMathShot, steerMathTunnel } from './math-tunnel.ts';
import type { QuestionSource, WeaponCycle } from './math-tunnel.ts';
import { BOMB, WEAPONS } from './math.ts';
import type { FailedAnswer, Question } from './math.ts';
import type { MathPractice } from './math-curriculum.ts';
import { isInPickupLane } from './pickups.ts';
import { scatterShieldOrbs, scatterSideShieldOrb, shieldOrbContact, ventBossShield } from './shield-recovery.ts';
import { planGallery, SideShooter } from './side-shooter.ts';
import type { PilotSweep } from './side-shooter.ts';
import { planGalleryMath } from './gallery-math.ts';
import { pick, randomFor, seededRandom } from './random.ts';
import type { Random } from './random.ts';
import { getExchange, JOBS } from './story.ts';
import type { Job } from './story.ts';
import { crewLossReaction } from './story/crew-loss.ts';
import { getEasterEgg } from './story/easter-eggs.ts';
import { bossArrival, bossVent } from './story/encounter-bosses.ts';
import { RunJournal } from './run-journal.ts';
import { Autopilot, AUTOPILOT_UPDATE_SECONDS } from './autopilot.ts';
import { rollCompetency } from './autopilot-profile.ts';
import { FastMathMatch } from './fast-math.ts';
import { FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathTier, MatchMode } from '../shared/fast-math.ts';
import { MODE_RECAP_SECONDS } from '../shared/mode-recap.ts';
import type { ModeRecapView } from '../shared/mode-recap.ts';

const DIALOGUE_AUTO_ADVANCE = 18;
const MAX_EVENTS = 32;
const NEUTRAL: Steering = { x: 0, y: 0 };
const NEUTRAL_RACE: MagneticControls = { turn: 0, throttle: 0 };
const SIDE_TICK = 1 / 30;
const ROLL_TICK = 1 / 60;
const EJECTION_CLEARANCE_SECONDS = 0.65;
const PILOT_ORDER = Object.keys(PILOTS) as PilotId[];

interface Player extends Omit<PlayerView, 'autopilot'> {
  reserved: boolean;
  controller?: Autopilot;
  fastMathTier: FastMathTier;
  spacesuitSafeUntil: number;
  steering: FlightControls;
  raceControls: MagneticControls;
  weaponCycle: WeaponCycle;
  practice: MathPractice;
  questions: QuestionSource;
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

function courseMode(kind: ActiveStage['kind']): SteeringMode {
  if (kind === 'side') return 'side-shooter';
  if (kind === 'magnetic') return 'magnetic-sprint';
  return 'math-tunnel';
}

// The same rules run in the browser for solo and on the server for co-op. The
// client only renders the public snapshot and sends intent, never damage or time.
export class GameSession {
  readonly code: string | null;
  private readonly players = new Map<string, Player>();
  private flightCrew: Player[] = [];
  private autopilotUpdateIn = 0;
  phase: Phase = 'lobby';
  private paused = false;
  private matchMode: MatchMode = 'salvage';
  private contract: ContractSelection = { format: 'mixed', grade: STARTING_DIFFICULTY };
  private fastMath: FastMathMatch | null = null;
  private modeRecap: ModeRecapView | undefined;
  private readonly newSeed: () => number;
  private storyRandom: Random = seededRandom(0);
  private reactionRandom: Random = seededRandom(0);
  private lastReaction: StoryLine | undefined;
  private dropRandom: Random = seededRandom(0);
  private courseSeed = 0;
  private job: Job = JOBS[0];
  private runId: string | null = null;
  private revision = 0;
  private serial = 0;
  private time = 0;
  private stageStarted = 0;
  private stage: ActiveStage | null = null;
  private magneticRace: MagneticRace | null = null;
  private sprintMath: readonly SprintMathPlan[] = [];
  private sideShooter: SideShooter | null = null;
  private remaining: CourseStep[] = [];
  private dialogue: Dialogue | null = null;
  private bossIntro: BossIntro | undefined;
  private enemies: Enemy[] = [];
  private wavePilots = 1;
  private shieldOrbs: ShieldOrb[] = [];
  private route: Route | null = null;
  private track: TrackView = { junctions: [] };
  private difficulty: Difficulty = STARTING_DIFFICULTY;
  private upcomingPassages: Record<Route, PassagePlan> | null = null;
  private previousPassage: PassagePlan['layout'] | undefined;
  private debris: DebrisView[] = [];
  private result: RunResult | null = null;
  private journal = new RunJournal();
  private events: GameEvent[] = [];

  constructor(options: SessionOptions = {}) {
    this.code = options.code ?? null;
    this.newSeed = options.seed ?? (() => crypto.getRandomValues(new Uint32Array(1))[0]);
  }

  addPlayer(id: string): boolean {
    if (this.phase !== 'lobby' || this.players.size >= MAX_PILOTS || this.players.has(id)) return false;
    const used = new Set([...this.players.values()].map(player => player.pilot));
    const pilot = PILOT_ORDER.find(candidate => !used.has(candidate));
    if (!pilot) return false;
    this.addSeat(id, pilot, this.players.size === 0);
    return true;
  }

  private addSeat(id: string, pilot: PilotId, ready: boolean, reserved = true): Player {
    const player: Player = {
      id, pilot, reserved, x: 0, y: 0, roll: 0, shield: MAX_SHIELD, inSpacesuit: false, spacesuitSafeUntil: 0, weapon: 1, bomb: false,
      armed: false, connected: reserved, ready, fastMathTier: 'basic', steering: NEUTRAL, raceControls: NEUTRAL_RACE,
      weaponCycle: { mode: 'rearming', readyAt: 0 },
      practice: {}, questions: { random: seededRandom(0), previous: [] },
      touchingWall: false, wallReadyAt: 0, debrisHits: new Set(), collectedOrbs: new Set(),
    };
    this.players.set(id, player);
    this.revision++;
    return player;
  }

  private assembleCrew(seed: number): Player[] {
    this.autopilotUpdateIn = 0;
    const byPilot = new Map([...this.players.values()].map(player => [player.pilot, player]));
    // Formation and supply of math questions follow the cockpit, even when
    // humans joined the bay in a different order or are waiting to reconnect.
    return PILOT_ORDER.map(pilot => {
      const seat = byPilot.get(pilot) ?? this.addSeat(`autopilot:${pilot}`, pilot, true, false);
      const rating = rollCompetency(pilot, randomFor(seed, `competency:${pilot}`));
      seat.controller = new Autopilot(rating, randomFor(seed, `autopilot:${pilot}`));
      if (!seat.reserved) seat.fastMathTier = rating >= 4 ? 'standard' : 'basic';
      return seat;
    });
  }

  setConnected(id: string, connected: boolean): boolean {
    const player = this.players.get(id);
    if (!player?.reserved) return false;
    player.connected = connected;
    player.steering = NEUTRAL;
    player.raceControls = NEUTRAL_RACE;
    player.controller?.resetIntent();
    this.sideShooter?.releaseFire(id);
    if (!connected) player.ready = false;
    this.revision++;
    return true;
  }

  leavePlayer(id: string): void {
    if (!this.setConnected(id, false)) return;
    const seat = this.players.get(id);
    // Relinquish the invitation immediately. The same cockpit and its stats
    // stay in the run under autopilot until the crew returns to the bay.
    if (seat && !this.pruneLobbyPlayer(id)) seat.reserved = false;
  }

  pruneLobbyPlayer(id: string): boolean {
    if (this.phase !== 'lobby' || this.players.get(id)?.connected) return false;
    const removed = this.players.delete(id);
    if (removed) this.revision++;
    return removed;
  }

  get hostId(): string {
    return this.connectedHumans()[0]?.id ?? '';
  }

  get stateRevision(): number {
    return this.revision;
  }

  private get leaderId(): string {
    const humans = this.connectedHumans();
    const candidates = this.phase === 'lobby' ? humans : humans.filter(pilotCanFly);
    return candidates.find(player => player.pilot === 'vesper')?.id ?? candidates.at(0)?.id ?? this.hostId;
  }

  private get flightMode(): FlightMode {
    if (this.fastMath) return 'fast-math';
    // The stage still owns its controls during the recap after its combat simulation stops.
    return this.stage ? courseMode(this.stage.kind) : 'math-tunnel';
  }

  command(id: string, input: GameInput): RoomErrorKey | undefined {
    const player = this.players.get(id);
    if (!player?.connected) return 'room.error.pilotDisconnected';
    return this.applyInput(player, input);
  }

  private applyInput(player: Player, input: GameInput): RoomErrorKey | undefined {
    const { id } = player;
    if (input.type === 'set-paused') return this.setPaused(player, input.paused);
    if (this.paused || (this.modeRecap && input.type !== 'drive')) return;
    this.revision++;
    switch (input.type) {
      case 'drive': {
        if (this.magneticRace || this.fastMath) break;
        const x = clamp(input.x, -1, 1);
        const y = clamp(input.y, -1, 1);
        const length = Math.max(1, Math.hypot(x, y));
        player.steering = { x: x / length, y: y / length, roll: this.flightMode === 'side-shooter' ? 0 : input.roll };
        break;
      }
      case 'race-drive':
        if (this.magneticRace) {
          player.raceControls = { turn: clamp(input.turn, -1, 1), throttle: clamp(input.throttle, -1, 1), roll: input.roll };
        }
        break;
      case 'blaster':
        if (this.phase === 'flying' && pilotCanFly(player)) this.sideShooter?.setFiring(id, input.firing);
        break;
      case 'pilot':
        if (this.phase !== 'lobby') break;
        if ([...this.players.values()].some(other => other !== player && other.pilot === input.pilot)) return 'room.error.pilotTaken';
        player.pilot = input.pilot;
        if (player.id !== this.hostId) player.ready = false;
        break;
      case 'match-mode':
        if (this.phase !== 'lobby') break;
        if (id !== this.hostId) return 'room.error.hostSetsMode';
        if (this.matchMode !== input.mode) {
          this.matchMode = input.mode;
          this.resetReady();
        }
        break;
      case 'contract-format':
      case 'contract-grade': {
        if (this.phase !== 'lobby' || this.matchMode !== 'salvage') break;
        if (id !== this.leaderId) return 'room.error.leaderSetsContract';
        const { format, grade } = this.contract;
        const next = input.type === 'contract-format' ? { format: input.format, grade } : { format, grade: input.grade };
        if (input.type === 'contract-grade' && includesMathTunnel(format)) break;
        if (next.format === format && next.grade === grade) break;
        this.contract = next;
        this.resetReady();
        break;
      }
      case 'fast-math-tier':
        if (this.phase === 'lobby' && this.matchMode === 'fast-math' && player.fastMathTier !== input.tier) {
          player.fastMathTier = input.tier;
          if (id !== this.hostId) player.ready = false;
        }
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
        if (this.dialogue?.id === input.dialogue && player.connected) {
          this.dialogue.ready.add(id);
          if (this.dialogueReady()) this.advanceDialogue();
        }
        break;
      case 'answer':
        if (this.fastMath) this.answerFastMath(this.fastMath, player, input.question, input.values);
        else this.answer(player, input.question, input.values);
        break;
      case 'continue-math-review':
        if (this.fastMath) this.fastMath.dismissReview(id, input.question);
        else if (this.flightMode === 'math-tunnel') this.continueMathReview(player, input.question);
        break;
      case 'arm':
        if (!this.fastMath) this.armBomb(player);
        break;
    }
  }

  private resetReady(): void {
    const host = this.hostId;
    // A new plan needs a fresh ready check even when the leader is a guest.
    for (const member of this.players.values()) member.ready = member.id === host;
  }

  private setPaused(player: Player, paused: boolean): RoomErrorKey | undefined {
    if (this.phase !== 'flying' && this.phase !== 'dialogue') return 'room.error.noActiveRun';
    if (this.fastMath) return 'room.error.fastMathLive';
    if (player.id !== this.leaderId) return 'room.error.leaderOnly';
    if (this.paused === paused) return;
    this.paused = paused;
    this.revision++;
    // Discard held axes so a released key cannot steer the ship after the menu closes.
    if (paused) {
      for (const member of this.players.values()) {
        member.steering = NEUTRAL;
        member.raceControls = NEUTRAL_RACE;
        this.sideShooter?.releaseFire(member.id);
      }
    }
  }

  tick(delta: number): void {
    if (this.paused || !Number.isFinite(delta) || delta <= 0 || !this.hostId) return;

    // Evaluate intent at fixed intervals even when an adapter delivers a longer tick.
    // The usual simulation still advances flight, contacts, and shot deadlines.
    let remaining = delta;
    while (remaining > 0 && (this.phase === 'flying' || this.phase === 'dialogue')) {
      if (this.autopilotUpdateIn <= 0) {
        this.autopilotUpdateIn = AUTOPILOT_UPDATE_SECONDS;
        for (const player of this.flightCrew) {
          if (player.connected || !player.controller || !pilotCanFly(player)) continue;
          for (const input of player.controller.inputs(this.snapshot(player.id))) this.applyInput(player, input);
        }
      }
      const step = Math.min(remaining, this.autopilotUpdateIn);
      this.advanceSimulation(step);
      this.autopilotUpdateIn -= step;
      remaining -= step;
    }
  }

  private advanceSimulation(delta: number): void {
    if (this.phase === 'dialogue' && this.dialogue) {
      this.revision++;
      // Move pilots across the current section using real elapsed time. The
      // race clock is held, so steering here advances neither hazards nor guns.
      this.movePilots(delta);
      this.dialogue.waited += delta;
      if (this.dialogueReady() || this.dialogue.waited >= DIALOGUE_AUTO_ADVANCE) this.advanceDialogue();
      return;
    }
    if (this.phase !== 'flying') return;

    this.revision++;
    this.advanceFlight(this.time + delta);
  }

  private advanceFlight(end: number): void {
    while (this.phase === 'flying' && this.time < end) {
      if (this.modeRecap) {
        // A recap holds the active clock and hazards, like a crew radio call.
        // Consume its wall time before advancing the next combat stage.
        const spent = Math.min(end - this.time, this.modeRecap.remaining);
        end -= spent;
        this.coastThroughRecap(spent);
        continue;
      }
      if (this.fastMath) {
        this.time = this.fastMath.advance(end);
        this.finishFastMath();
        continue;
      }
      if (!this.stage) return;
      const intro = this.bossIntro;
      if (intro && bossIntroHoldsRail(intro.kind)) {
        // The Divorced Moon reveal spends wall time before the rail resumes.
        const remaining = intro.duration - intro.age;
        const spent = Math.min(end - this.time, remaining);
        end -= spent;
        this.bossIntro = spent >= remaining ? undefined : { ...intro, age: intro.age + spent };
        continue;
      }
      // Split ticks at timed decisions so steering in the following stretch
      // can't change a collection or route choice that just ended.
      const { kind } = this.stage;
      const activeEnd = Math.min(end, RUN_LIMIT);
      if (kind === 'magnetic') {
        this.flyMagneticTo(activeEnd);
        continue;
      }
      const boundary = this.stageStarted + (kind === 'combat' ? intro?.duration ?? Infinity : this.stage.seconds);
      // Short deterministic sweeps keep the side-scroller's moving patrols,
      // bolt life and cooldowns consistent across solo and network tick sizes.
      if (kind === 'side') this.flySideTo(Math.min(activeEnd, boundary, this.time + SIDE_TICK));
      else {
        // A roll that starts late in a slow tick must still meet the leading
        // face of an obstacle. Subdivide only while a hull is changing shape.
        const rolling = this.flyingPilots().some(player => player.roll !== targetRoll(player.steering.roll));
        this.flyTo(Math.min(activeEnd, boundary, rolling ? this.time + ROLL_TICK : Infinity));
      }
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
    const previousX = crossedGates.length ? new Map(this.flyingPilots().map(player => [player.id, player.x])) : null;
    this.movePilots(this.time - previousTime, previousTime);
    if (this.finishIfWiped()) return;

    if (this.stage.kind === 'combat') {
      const intro = this.bossIntro;
      // The mid-boss flies into view on the live rail. Open combat once its reveal finishes.
      if (intro) this.bossIntro = this.time >= this.stageStarted + intro.duration ? undefined : { ...intro, age };
      if (!this.bossIntro) this.combatTick();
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
    const race = this.magneticRace;
    const section = this.track.magnetic;
    if (!race || !section) throw new Error('Magnetic stage is missing its race or track section.');
    if (this.finishIfWiped()) return;
    const drivers = new Map(this.flyingPilots().map(player => [player.id, player.raceControls]));
    const phase = race.phase;
    const spent = race.advance(end - this.time, drivers,
      (actorId, targetId, boss) => { this.emit({ type: 'race-bump', actorId, targetId, boss }); },
      (id, age) => {
        const pilot = this.players.get(id);
        if (!pilot) return false;
        this.damagePilot(pilot, MAX_SHIELD, 'mine', {}, section.startAt + age);
        return pilot.inSpacesuit;
      },
      (id, age) => {
        const pilot = this.players.get(id);
        const cell = section.spider?.cell;
        if (!pilot?.shield || !cell) return;
        const { x, y } = magneticPoint(cell.angle, MAGNETIC_SHIP_RADIUS);
        this.restoreShield(pilot, SPIDER_CELL_ID, section.startAt + age, { x, y: y - FLIGHT_CENTER_Y, station: section.station + cell.distance });
      });
    this.time = Math.min(end, this.time + spent);
    if (this.finishIfWiped()) return;
    if (this.time >= RUN_LIMIT) {
      this.finish('limit');
      return;
    }
    if (phase !== 'regroup' && race.phase === 'regroup') {
      this.recordSprint(race);
      // These offsets only take effect once the ships leave the curved wall.
      for (const { id, x } of race.formation()) {
        const player = this.players.get(id);
        if (player) Object.assign(player, { x, y: 0, roll: 0, touchingWall: false, wallReadyAt: this.time });
      }
    }
    if (race.done) {
      this.track = { ...this.track, magnetic: { ...section, exitAt: this.time } };
      this.magneticRace = null;
      this.nextStep();
    }
  }

  private recordSprint(race: MagneticRace): void {
    const { racers, standings } = race.view();
    for (const racer of racers) {
      const standing = standings.find(row => row.id === racer.id);
      this.journal.finishSprint(racer.id, {
        place: standing?.place ?? null, distance: standing?.distance ?? racer.distance, boosts: racer.mathBoosts,
      });
    }
  }

  private flySideTo(end: number): void {
    const side = this.sideShooter;
    if (!side) throw new Error('Gallery stage is missing its patrol simulation.');
    const previous = this.time;
    this.time = end;
    if (this.time >= RUN_LIMIT) {
      this.finish('limit');
      return;
    }

    const sweeps = new Map<string, PilotSweep>();
    this.movePilots(end - previous, previous, sweeps);
    if (this.finishIfWiped()) return;
    side.advance(end - this.stageStarted, sweeps, {
      fire: (actorId, platform, point, galleryPower) => {
        this.emit({ type: 'blaster', actorId, fire: { platform, galleryPower, at: end, origin: { ...point, x: 0 } } });
      },
      patrolFire: (boltId, enemyId, point) => {
        // The launch notification uses the ID already assigned to its projectile.
        this.emit({ type: 'patrol-fire', enemyId, fire: { platform: 'enemy', at: end, origin: { ...point, x: 0 } } }, boltId);
      },
      hit: (enemyId, actorId, platform, point, galleryPower) => {
        this.emit({ type: 'blaster-hit', enemyId, actorId, fire: { platform, galleryPower, at: end }, hitPosition: { ...point, x: 0 } });
      },
      impact: (pilotId, enemyId, damage, point) => {
        const pilot = this.players.get(pilotId);
        if (!pilot) return;
        this.damagePilot(pilot, damage, 'enemy', {
          enemyId, fire: { platform: 'enemy', at: end }, hitPosition: { ...point, x: 0 },
        });
        if (!pilotCanFly(pilot)) sweeps.delete(pilotId);
      },
      destroy: (enemy, actorId, point) => {
        const wreck = { ...point, x: 0 };
        this.recordKill(enemy, actorId, wreck);
        this.shieldOrbs.push(scatterSideShieldOrb(enemy, wreck, end, ++this.serial, this.dropRandom));
      },
      bossArrival: id => {
        this.journal.reachBoss('repo-tug', end, this.difficulty);
        this.announceBoss('repo-tug', end, id);
      },
      bossVent: (id, point) => {
        const position = { ...point, x: 0 };
        this.shieldOrbs.push(scatterSideShieldOrb({ id, kind: 'repo-tug' }, position, end, ++this.serial, this.dropRandom));
        this.announceBoss('repo-tug', end, id, 2, position);
      },
      mathPickup: (actorId, pickup) => {
        this.emit({ type: 'gallery-power', actorId, galleryPickup: { ...pickup, at: end } });
      },
    });
    if (this.finishIfWiped()) return;
    if (this.stage?.kind === 'side' && end >= this.stageStarted + this.stage.seconds) {
      this.journal.resolveBoss('repo-tug', 'passed', this.time);
      this.sideShooter = null;
      this.debris = [];
      this.shieldOrbs = [];
      this.nextStep();
    }
  }

  snapshot(id: string): Snapshot {
    const player = this.players.get(id);
    const weaponCycle = player?.weaponCycle;
    const fastMath = this.fastMath?.view(id) ?? null;
    const orbsCollected = player?.collectedOrbs.size ?? 0;
    const targets = this.pilotedShips().map(member => member.id);
    const roster = this.runId ? this.flightCrew : [...this.players.values()];
    const players = roster.map((
      { id, pilot, controller, x, y, roll, shield, inSpacesuit, weapon, bomb, armed, connected, ready },
    ): PlayerView => ({
      id, pilot, x, y, roll, inSpacesuit, weapon, bomb, armed, connected, ready,
      ...(!connected && controller ? { autopilot: controller.rating } : {}),
      shield: fastMath?.scores.find(score => score.id === id)?.shield ?? shield,
    }));
    const stage: StageView | null = this.stage && {
      id: this.stage.id, label: this.stage.label,
      age: this.time - this.stageStarted,
      duration: 'seconds' in this.stage ? this.stage.seconds : 0,
      pickups: 'pickups' in this.stage ? this.stage.pickups : [],
      ...(this.stage.kind === 'recovery' ? { kind: this.stage.kind, orbsCollected } : { kind: this.stage.kind }),
    };
    return {
      revision: this.revision, runId: this.runId, phase: this.phase, paused: this.paused, code: this.code,
      selfId: id, hostId: this.hostId, leaderId: this.leaderId,
      players, time: this.time, route: this.route, stage, track: { ...this.track }, debris: this.debris.slice(),
      flightMode: this.flightMode, modeRecap: this.modeRecap,
      matchMode: this.matchMode, contract: this.contract,
      fastMathTier: player?.fastMathTier ?? 'basic', fastMath,
      magneticRace: this.magneticRace?.view(player && pilotCanFly(player) ? id : undefined) ?? null,
      sideShooter: this.sideShooter?.view(id) ?? null,
      enemies: this.fastMath ? this.fastMath.targets(id) :
        this.enemies.filter(enemy => enemy.shield > 0).map(enemy => viewEnemy(enemy, targets, this.time)),
      shieldOrbs: player?.inSpacesuit || orbsCollected >= ORBS_PER_PILOT ? [] : this.shieldOrbs.filter(orb => !player?.collectedOrbs.has(orb.id)),
      question: this.fastMath ? this.fastMath.prompt(id) : weaponCycle?.mode === 'answering' ? weaponCycle.question.prompt : null,
      mathReview: this.fastMath ? this.fastMath.review(id) : weaponCycle?.mode === 'reviewing' ? weaponCycle.review : null,
      dialogue: this.dialogueFor(id), bossIntro: this.bossIntro, result: this.result,
      events: this.events.filter(event => (!this.fastMath && !event.galleryPickup) || event.actorId === id),
    };
  }

  private connectedHumans(): Player[] {
    return [...this.players.values()].filter(player => player.connected);
  }

  private flyingPilots(): Player[] {
    return this.flightCrew.filter(pilotCanFly);
  }

  private pilotedShips(): Player[] {
    return this.flightCrew.filter(player => player.shield > 0);
  }

  private start(player: Player): RoomErrorKey | undefined {
    if (this.phase !== 'lobby' || player.id !== this.hostId) return 'room.error.hostOnly';
    const humans = this.connectedHumans();
    if (humans.some(member => member !== player && !member.ready)) return 'room.error.crewNotReady';
    const fastMath = this.matchMode === 'fast-math';
    const mathTunnel = includesMathTunnel(this.contract.format);
    const seed = this.newSeed();
    const crew = this.flightCrew = this.assembleCrew(seed);
    // Keep dialogue on its own stream so another math attempt can't change
    // the story we already committed to for this run.
    this.storyRandom = seededRandom(seed ^ 0x85ebca6b);
    this.reactionRandom = randomFor(seed, 'crew-loss');
    this.lastReaction = undefined;
    this.courseSeed = seed;
    this.job = pick(this.storyRandom, JOBS);
    this.runId = crypto.randomUUID();
    this.time = 0;
    this.stage = null;
    this.bossIntro = undefined;
    this.magneticRace = null;
    this.sprintMath = [];
    this.sideShooter = null;
    this.modeRecap = undefined;
    this.stageStarted = 0;
    this.result = null;
    this.route = null;
    this.track = { junctions: [] };
    this.difficulty = fastMath || mathTunnel ? STARTING_DIFFICULTY : this.contract.grade;
    this.upcomingPassages = null;
    this.previousPassage = undefined;
    this.debris = [];
    this.enemies = [];
    this.shieldOrbs = [];
    this.remaining = fastMath ? [] : planContract(randomFor(seed, 'contract'), this.contract.format);
    this.events = [];
    this.journal = new RunJournal(crew);
    for (const [index, member] of crew.entries()) {
      member.weaponCycle = { mode: 'rearming', readyAt: 0 };
      member.questions = { random: randomFor(seed, `math:${member.pilot}`), previous: [] };
      member.collectedOrbs.clear();
      Object.assign(member, {
        x: fastMath ? 0 : [0, -0.75, 0.75, 1.5][index], y: 0, roll: 0, shield: MAX_SHIELD,
        inSpacesuit: false, spacesuitSafeUntil: 0, weapon: 1, bomb: false, armed: false, steering: NEUTRAL, raceControls: NEUTRAL_RACE,
        practice: {}, touchingWall: false, wallReadyAt: 0, debrisHits: new Set(),
      });
    }
    if (fastMath) {
      this.fastMath = new FastMathMatch(crew.map(({ id, pilot, fastMathTier }) => ({ id, pilot, tier: fastMathTier })), seed, () => ++this.serial);
      this.phase = 'flying';
    } else {
      if (mathTunnel) this.journal.enterMode('math-tunnel', this.time, this.difficulty);
      this.nextStep();
    }
  }

  private answerFastMath(match: FastMathMatch, player: Player, question: number, values: string[]): void {
    const target = match.answer(player.id, question, values, this.time);
    if (target) {
      this.emit({
        type: 'shot', actorId: player.id, enemyId: target.id, amount: 1,
        fire: { platform: 'ship', at: this.time, rank: FAST_MATH_TIERS[player.fastMathTier].points },
      });
      this.emit({ type: 'destroy', actorId: player.id, enemyId: target.id, enemyKind: target.kind });
    }
    this.finishFastMath();
  }

  private finishFastMath(): void {
    if (this.phase === 'flying' && this.fastMath?.finished && !this.modeRecap) {
      this.modeRecap = { mode: 'fast-math', remaining: MODE_RECAP_SECONDS };
    }
  }

  private returnToBay(): void {
    this.phase = 'lobby';
    for (const [id, seat] of this.players) {
      if (!seat.reserved) this.players.delete(id);
      else seat.controller = undefined;
    }
    this.flightCrew = [];
    this.runId = null;
    this.result = null;
    this.stage = null;
    this.bossIntro = undefined;
    this.magneticRace = null;
    this.sprintMath = [];
    this.sideShooter = null;
    this.fastMath = null;
    this.modeRecap = undefined;
    this.time = 0;
    this.enemies = [];
    this.shieldOrbs = [];
    this.events = [];
    this.route = null;
    this.track = { junctions: [] };
    this.difficulty = STARTING_DIFFICULTY;
    this.upcomingPassages = null;
    this.previousPassage = undefined;
    this.debris = [];
    for (const player of this.players.values()) {
      player.weaponCycle = { mode: 'rearming', readyAt: 0 };
      player.collectedOrbs.clear();
      Object.assign(player, {
        ready: player.id === this.hostId, steering: NEUTRAL, raceControls: NEUTRAL_RACE, shield: MAX_SHIELD, weapon: 1, roll: 0,
        inSpacesuit: false, spacesuitSafeUntil: 0, bomb: false, armed: false, practice: {},
      });
    }
  }

  private nextStep(): void {
    const next = this.remaining.at(0);
    const mode = this.journal.mode;
    // The Sprint reports its standings during its existing regroup glide.
    const leavingMode = !next || next.kind === 'finish' || (next.kind !== 'dialogue' && courseMode(next.kind) !== mode);
    if ((mode === 'math-tunnel' || mode === 'side-shooter') && leavingMode) {
      this.modeRecap = {
        mode,
        remaining: MODE_RECAP_SECONDS,
        stats: this.journal.sectionStats(this.time),
      };
      return;
    }
    this.enterNextStep();
  }

  private coastThroughRecap(delta: number): void {
    const recap = this.modeRecap;
    if (!recap) return;
    if (recap.mode !== 'fast-math') this.movePilots(delta);
    if (delta < recap.remaining) {
      this.modeRecap = { ...recap, remaining: recap.remaining - delta };
      return;
    }
    this.modeRecap = undefined;
    if (recap.mode === 'fast-math') this.phase = 'won';
    else this.enterNextStep();
  }

  private enterNextStep(): void {
    if (this.stage?.kind === 'recovery') this.shieldOrbs = [];
    const next = this.remaining.shift();
    if (!next || next.kind === 'finish') {
      this.finish('complete');
      return;
    }
    if (next.kind === 'dialogue') {
      const lines = next.beat === 'easter-egg' ? getEasterEgg(randomFor(this.courseSeed, `easter-egg:${next.id}`)) :
        getExchange(next.beat, this.job, this.route, this.storyRandom);
      this.beginDialogue(lines);
      return;
    }
    this.stage = next.kind === 'fork' ? { ...next, seconds: JUNCTION_SECONDS } : next;
    this.stageStarted = this.time;
    this.phase = 'flying';
    this.journal.enterMode(courseMode(next.kind), this.time, this.difficulty);
    if (next.kind === 'fork') {
      this.openJunction(next);
    } else if (next.kind === 'side') {
      this.dropRandom = randomFor(this.courseSeed, `drops:${next.id}`);
      this.beginSideShooter();
    } else if (next.kind === 'magnetic') {
      const section = this.track.magnetic ?? this.surveyMagneticSection(this.time);
      this.retireUnfiredShots();
      this.debris = [];
      const pilots = this.flightCrew;
      this.magneticRace = new MagneticRace(pilots, section.obstacles, section.spider, (progress, age) => {
        const time = section.startAt + age;
        if (progress === 'reached') this.journal.reachBoss('spider', time, this.difficulty);
        else this.journal.resolveBoss('spider', 'passed', time);
      }, this.sprintMath);
      for (const pilot of pilots) {
        pilot.steering = NEUTRAL;
        pilot.raceControls = NEUTRAL_RACE;
        pilot.collectedOrbs.clear();
      }
      if (section.spider) this.announceBoss('spider', this.time);
    } else if (next.kind === 'combat') {
      const pilots = this.pilotedShips();
      this.wavePilots = Math.max(1, pilots.length);
      const tuning = DIFFICULTIES[this.difficulty].combat;
      const enemies = tuning.escort && next.escort ? [next.enemy, next.escort] : [next.enemy];
      this.dropRandom = randomFor(this.courseSeed, `drops:${next.id}`);
      const formation = next.id === 'inspection' || isMathBoss(next.enemy) ? undefined : randomFor(this.courseSeed, `formation:${next.id}`);
      this.enemies = makeWave(enemies, pilots.map(player => player.id), this.time, tuning, () => ++this.serial, formation);
      const boss = this.enemies.at(0);
      let readyAt = this.time + 0.45;
      if (boss && isMathBoss(boss.kind)) {
        this.journal.reachBoss(boss.kind, this.time, this.difficulty);
        this.bossIntro = {
          age: 0, duration: BOSS_INTRO_SECONDS, enemyId: boss.id, kind: boss.kind,
          line: bossArrival(boss.kind, randomFor(this.courseSeed, `boss:${boss.kind}:arrival`)),
        };
        if (!bossIntroHoldsRail(boss.kind)) {
          // Keep the original warning and weapon timing measured from the end of the moving reveal.
          readyAt += BOSS_INTRO_SECONDS;
          for (const enemy of this.enemies) enemy.attackAt += BOSS_INTRO_SECONDS;
        }
      }
      for (const player of this.players.values()) {
        player.collectedOrbs.clear();
        if (player.weaponCycle.mode !== 'reviewing') player.weaponCycle = { mode: 'rearming', readyAt };
      }
    } else {
      const upcoming = this.remaining.at(0);
      if (upcoming?.kind === 'side') {
        // Survey both camera turnouts before the last branch rejoins the trunk.
        const start = this.time + next.seconds;
        this.surveySideGallery(start);
        if (this.remaining.at(1)?.kind === 'magnetic') this.surveyMagneticSection(start + upcoming.seconds);
      }
      this.placeDebris(next.debris ?? []);
    }
  }

  private beginSideShooter(): void {
    this.retireUnfiredShots();
    this.debris = [];
    this.shieldOrbs = [];
    const gallery = this.track.sideGallery ?? this.surveySideGallery(this.time);
    const pilots = this.flyingPilots();
    const layout = planGallery(this.difficulty, pilots.filter(pilot => pilot.shield > 0).length,
      randomFor(this.courseSeed, 'seizure-gallery'));
    const nextId = () => ++this.serial;
    const math = planGalleryMath(gallery.station, randomFor(this.courseSeed, 'gallery-math'), nextId);
    this.sideShooter = new SideShooter(gallery.station, pilots, this.difficulty, layout, nextId, math);
    for (const pilot of pilots) {
      pilot.steering = NEUTRAL;
      pilot.collectedOrbs.clear();
    }
    this.placeDebris(layout.debris);
  }

  private placeDebris(placements: readonly DebrisPlacement[]): void {
    for (const obstacle of placements) {
      const at = this.time + obstacle.at;
      this.debris.push({ ...obstacle, id: ++this.serial, at, station: trackDistance(at, this.track) });
    }
  }

  private surveySideGallery(startAt: number) {
    const sideGallery = { station: trackDistance(startAt, this.track) };
    this.track = { ...this.track, sideGallery };
    return sideGallery;
  }

  private surveyMagneticSection(startAt: number) {
    const station = trackDistance(startAt, this.track);
    const spider = planSprintSpider(this.difficulty, randomFor(this.courseSeed, 'sprint-spider'));
    this.sprintMath = planSprintMath(randomFor(this.courseSeed, 'sprint-math'));
    // The leg rows take the place of ordinary plates here. Keep the red
    // mines and the later roll gates on the authored grade lines.
    const obstacles = magneticObstacles(this.difficulty, randomFor(this.courseSeed, 'magnetic-sprint'))
      .filter(obstacle => obstacle.kind === 'mine' || obstacle.slotHalfArc !== undefined ||
        obstacle.distance < spider.distance - 26 || obstacle.distance > spider.cell.distance + 4);
    const magnetic = {
      startAt, station, exitAt: null, obstacles, spider, mathGates: this.sprintMath.map(plan => plan.gate),
    };
    this.track = { ...this.track, magnetic };
    return magnetic;
  }

  private openJunction(fork: ForkStep): void {
    const { bypass, pressure } = planJunction(fork, this.difficulty, this.previousPassage, randomFor(this.courseSeed, `junction:${fork.id}`));
    this.upcomingPassages = { bypass, pressure };
    const lockAt = this.time + JUNCTION_SECONDS;
    const splitAt = lockAt + PORTAL_AFTER_DECISION;
    this.track = { ...this.track, junctions: [...this.track.junctions, {
      id: fork.id, lockAt, splitAt, mergeAt: splitAt + BRANCH_SECONDS, route: null,
      passages: { bypass: bypass.view, pressure: pressure.view },
    }] };
  }

  private movePilots(delta: number, previousTime = this.time, sweeps?: Map<string, PilotSweep>): void {
    const advancing = this.time > previousTime;
    const before = trackDistance(previousTime, this.track);
    const after = trackDistance(this.time, this.track);
    const marks = trackLandmarks(this.track);
    if (advancing) this.debris = this.debris.filter(obstacle => obstacle.at >= previousTime - 2);
    const shattered = new Set<number>();

    // Keep a contact latched while the pilot holds a heading into a wall.
    for (const player of this.flyingPilots()) {
      const sideMove = this.sideShooter?.move(player.id, player, player.steering, delta, this.time - this.stageStarted);
      const fromStation = before + (sideMove?.previousLead ?? 0);
      const toStation = after + (sideMove?.lead ?? 0);
      const from = flightPoint(player, fromStation, marks);
      const desired = sideMove?.desired ?? steerMathTunnel(player, player.steering, delta);
      const beforeRoll = player.roll;
      player.roll = advanceRoll(beforeRoll, player.steering.roll, delta);
      const contact = constrainFlight(player, desired, fromStation, toStation, marks, beforeRoll, player.roll, player.inSpacesuit);
      player.x = contact.position.x;
      player.y = contact.position.y;
      if (contact.clearance >= WALL_REARM_DISTANCE) player.touchingWall = false;
      // Coasting keeps the same wall limits. Damage contacts resume with the rail.
      if (!advancing) continue;
      if (contact.hit) {
        if (!player.touchingWall && this.time >= player.wallReadyAt) {
          this.damagePilot(player, WALL_DAMAGE, 'wall');
          player.wallReadyAt = this.time + WALL_REARM_SECONDS;
        }
        player.touchingWall = true;
      }

      const to = flightPoint(player, toStation, marks);
      for (const obstacle of this.debris) {
        if (!pilotCanFly(player) || (player.inSpacesuit && !sideMove)) break;
        if (player.debrisHits.has(obstacle.id)) continue;
        const point = debrisContact(from, to, obstacle, marks, beforeRoll, player.roll, player.inSpacesuit);
        if (!point) continue;
        player.debrisHits.add(obstacle.id);
        if (obstacle.kind === 'mine') {
          this.damagePilot(player, MAX_SHIELD, 'mine');
          break;
        }
        const shatters = 'radius' in obstacle && !shattered.has(obstacle.id);
        const struck = this.damagePilot(player, DEBRIS_DAMAGE, 'debris', { debrisImpact: { obstacle, at: this.time, point, shatters } });
        if (struck && shatters) shattered.add(obstacle.id);
      }
      if (pilotCanFly(player)) {
        if (player.shield > 0 && this.shieldOrbs.length) this.collectShieldOrbs(player, from, to, previousTime, marks);
        sweeps?.set(player.id, { from, to, inSpacesuit: player.inSpacesuit });
      }
    }
    // All pilots sweeping the object this tick can hit it before it breaks.
    // The next snapshot drops it for the whole room, including later collisions.
    if (shattered.size) this.debris = this.debris.filter(obstacle => !shattered.has(obstacle.id));
  }

  private beginDialogue(lines: StoryLine[]): void {
    this.phase = 'dialogue';
    this.retireUnfiredShots();
    this.dialogue = {
      id: ++this.serial, lines,
      index: 0, waited: 0, ready: new Set(),
    };
  }

  private dialogueReady(): boolean {
    // Continue belongs to the reader. A bot taking the controls cannot
    // overwrite their acknowledgement on the current card.
    return this.connectedHumans().every(player => this.dialogue?.ready.has(player.id));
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
    const readers = this.connectedHumans();
    return {
      ...lines[index], id: this.dialogue.id, index, length: lines.length,
      ready: readers.filter(player => ready.has(player.id)).length, total: readers.length, advanced: ready.has(id),
    };
  }

  private commitRoute(): void {
    const junction = this.track.junctions.at(-1);
    if (this.stage?.kind !== 'fork' || !junction || !this.upcomingPassages) {
      throw new Error('Expected two planned passages at the junction.');
    }
    const leader = this.players.get(this.leaderId);
    const route = routeFromSteering(leader && pilotCanFly(leader) ? leader.x : 0);
    const chosen = this.upcomingPassages[route];
    this.difficulty = chosen.difficulty;
    this.previousPassage = chosen.layout;
    this.route = route;
    this.track = { ...this.track, junctions: [...this.track.junctions.slice(0, -1), { ...junction, route }] };
    this.upcomingPassages = null;
    this.remaining.unshift(chosen.travel);
    this.journal.choosePassage(this.stage.label, route, this.time, this.difficulty);
    this.emit({ type: 'route', route, text: `${wireText(ROUTE_NAME_KEYS[route])} locked` });
  }

  private collectAtGate(stageId: string, pickup: PickupView, previousX: ReadonlyMap<string, number>, progress: number): void {
    // Sample the lateral lane when the gate crosses the ship. A tick can
    // carry a pilot past the edge of a lane before or after that instant.
    const crossing = { stageId, gate: pickup, at: this.stageStarted + pickup.at };
    for (const player of this.flyingPilots()) {
      const startX = previousX.get(player.id) ?? player.x;
      const crossingX = startX + (player.x - startX) * progress;
      if (!isInPickupLane(pickup.x, crossingX)) continue;
      const bomb = pickup.item === 'bomb';
      const equipped = bomb ? !player.bomb : player.weapon !== pickup.item;
      if (pickup.item === 'bomb') player.bomb = true;
      else player.weapon = pickup.item;
      // An unchanged loadout still acknowledges that the pilot hit the gate.
      const label = pickup.item === 'bomb' ? en[BOMB.nameKey] : `LV ${pickup.item} · ${en[WEAPONS[pickup.item].nameKey]}`;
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
    const recoveryAt = this.stage?.kind === 'recovery' ? this.stageStarted : null;
    for (const orb of this.shieldOrbs) {
      if (player.collectedOrbs.size >= ORBS_PER_PILOT) return;
      if (player.collectedOrbs.has(orb.id)) continue;
      if (orb.anchor === undefined && recoveryAt === null) continue;
      const contact = shieldOrbContact(orb, from, to, previousTime, this.time, recoveryAt, this.track, marks);
      if (contact === null) continue;
      const at = previousTime + (this.time - previousTime) * contact;
      const position = shieldOrbPosition(orb, at, this.track, recoveryAt);
      this.restoreShield(player, orb.id, at, position);
    }
  }

  private restoreShield(player: Player, orbId: number, at: number, position: ShieldOrbPosition): void {
    if (player.collectedOrbs.has(orbId) || player.collectedOrbs.size >= ORBS_PER_PILOT) return;
    const restored = Math.min(SHIELD_PER_ORB, MAX_SHIELD - player.shield);
    player.collectedOrbs.add(orbId);
    player.shield += restored;
    this.journal.repairShield(player.id, restored);
    this.emit({ type: 'shield-pickup', actorId: player.id, shieldPickup: { orbId, at, position, restored } });
  }

  private combatTick(): void {
    const ships = this.pilotedShips();
    if (!ships.length) {
      this.finishIfWiped();
      return;
    }
    // An invincible suit helps with math without taking enemy fire away from a ship.
    const attacks = tickEnemies(this.enemies, ships.map(player => player.id), this.time, () => ++this.serial);
    for (const attack of attacks) {
      for (const id of attack.targets) {
        const player = this.players.get(id);
        if (!player) continue;
        this.damagePilot(player, attack.damage, 'enemy', {
          enemyId: attack.source.id, fire: { platform: 'enemy', at: this.time },
        });
      }
    }
    if (this.finishIfWiped()) return;

    for (const player of this.flyingPilots()) {
      const cycle = player.weaponCycle;
      if (cycle.mode === 'answering' && this.time >= cycle.question.prompt.deadline) {
        this.beginMathReview(player, cycle.question, { reason: 'timeout' });
        if (this.phase !== 'flying' || this.stage?.kind !== 'combat') return;
      }
      if (cycle.mode === 'rearming' && this.time >= cycle.readyAt) this.issueQuestion(player);
    }
  }

  private issueQuestion(player: Player): void {
    const target = mathTarget(this.enemies, player.id);
    if (target) openMathShot(player, ++this.serial, target.id, this.time, player.questions, isMathBoss(target.kind) ? target.kind : undefined);
  }

  private armBomb(player: Player): void {
    if (this.phase !== 'flying' || this.bossIntro || this.flightMode !== 'math-tunnel' ||
      !player.bomb || !pilotCanFly(player) || player.weaponCycle.mode === 'reviewing') return;
    player.armed = !player.armed;
    // Choosing B in combat replaces the current shot once. Consuming the item
    // when the bomb prompt opens prevents using the action to reroll bad math.
    if (player.armed && this.stage?.kind === 'combat') this.issueQuestion(player);
  }

  private answer(player: Player, questionId: number, values: string[]): void {
    if (this.phase !== 'flying' || this.stage?.kind !== 'combat' || !pilotCanFly(player)) return;
    const shot = resolveMathShot(player.weaponCycle, questionId, values, this.time);
    if (shot?.kind === 'solved') this.fireSolvedShot(player, shot.prompt);
    else if (shot?.kind === 'review') this.beginMathReview(player, shot.question, shot.failure);
  }

  private fireSolvedShot(player: Player, prompt: Question['prompt']): void {
    rearmSolvedShot(player, prompt, this.time);
    const { targetId, weapon } = prompt;
    const damageScale = pilotDamageScale(player.inSpacesuit);
    this.journal.attemptShot(player.id, true);
    if (weapon === 'bomb') {
      this.emit({ type: 'bomb', actorId: player.id, text: 'Math Bomb detonated' });
      for (const enemy of this.enemies) this.damageEnemy(enemy, BOMB.damage * damageScale, player.id);
    } else {
      const target = this.enemies.find(enemy => enemy.id === targetId && enemy.shield > 0) ?? mathTarget(this.enemies, player.id);
      if (target) {
        const damage = WEAPONS[weapon].damage * damageScale;
        this.emit({
          type: 'shot', actorId: player.id, enemyId: target.id, amount: Math.min(target.shield, damage),
          fire: { platform: player.inSpacesuit ? 'spacesuit' : 'ship', at: this.time, rank: weapon },
        });
        this.damageEnemy(target, damage, player.id);
      }
    }
    if (this.stage?.kind === 'combat' && this.enemies.every(enemy => enemy.shield <= 0)) this.beginShieldRecovery(this.stage.id);
  }

  private beginShieldRecovery(encounterId: string): void {
    this.enemies = [];
    this.retireUnfiredShots();
    this.stage = { kind: 'recovery', id: `recovery-${encounterId}`, label: wireText('stage.shieldRecovery'), seconds: RECOVERY_SECONDS };
    this.stageStarted = this.time;
  }

  private beginMathReview(player: Player, question: Question, failedAnswer: FailedAnswer): void {
    const cycle = mathReviewCycle(question, failedAnswer, player.shield, this.time);
    const { review } = cycle;
    player.weaponCycle = cycle;
    this.journal.attemptShot(player.id, false);
    const failure = { reason: review.reason, at: this.time };
    if (review.weapon === 'bomb') {
      this.emit({ type: 'bomb', actorId: player.id, failure, text: 'Bomb backblast · crew hit' });
      const backblast = BOMB.backblast * pilotDamageScale(player.inSpacesuit);
      for (const member of this.pilotedShips()) this.damagePilot(member, backblast, 'bomb');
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
    details: Pick<GameEvent, 'enemyId' | 'debrisImpact' | 'fire' | 'hitPosition'> = {}, at = this.time): boolean {
    if (player.inSpacesuit) {
      if (this.flightMode === 'math-tunnel' || at < player.spacesuitSafeUntil) return false;
      player.inSpacesuit = false;
      this.stopPilot(player, at);
      this.emit({ type: 'spacesuit-down', targetId: player.id, source, ...details });
      return true;
    }
    if (player.shield <= 0) return false;
    const actual = Math.min(player.shield, damage);
    player.shield -= actual;
    this.emit({ type: 'impact', targetId: player.id, source, amount: actual, ...details });
    if (player.shield > 0) return true;
    this.journal.loseShip(player.id);
    if (this.pilotedShips().length) {
      // The short grace period lets the suit leave the contact that destroyed the ship.
      player.inSpacesuit = true;
      player.spacesuitSafeUntil = at + EJECTION_CLEARANCE_SECONDS;
    } else {
      this.stopPilot(player, at);
    }
    const survivors = this.flyingPilots().filter(member => member !== player).map(member => member.pilot);
    const line = crewLossReaction(player.pilot, survivors, this.lastReaction, this.reactionRandom);
    this.lastReaction = line;
    this.emit({ type: 'down', targetId: player.id, source, reaction: { at, line } });
    return true;
  }

  private stopPilot(player: Player, at: number): void {
    if (player.weaponCycle.mode === 'answering') player.weaponCycle = { mode: 'rearming', readyAt: at };
    player.steering = NEUTRAL;
    this.sideShooter?.releaseFire(player.id);
  }

  private damageEnemy(enemy: Enemy, amount: number, actorId: string): void {
    const before = enemyPhase(enemy);
    if (!hitEnemy(enemy, amount)) return;
    if (enemy.shield === 0) {
      this.recordKill(enemy, actorId);
      const anchor = trackDistance(this.time, this.track);
      this.shieldOrbs.push(...scatterShieldOrbs(enemy, this.time, anchor, this.wavePilots, this.dropRandom, () => ++this.serial));
      return;
    }
    if (!isMathBoss(enemy.kind)) return;
    const after = enemyPhase(enemy);
    if (before === after) return;
    const anchor = trackDistance(this.time, this.track);
    for (const phase of [2, 3] as const) {
      if (before >= phase || after < phase) continue;
      this.shieldOrbs.push(ventBossShield(enemy, phase, this.time, anchor, ++this.serial, this.difficulty === 1));
      this.announceBoss(enemy.kind, this.time, enemy.id, phase);
    }
    enemy.attackAt = Math.max(enemy.attackAt, this.time + 0.95);
  }

  private announceBoss(boss: BossId, at: number, enemyId?: number, phase?: 2 | 3, hitPosition?: GameEvent['hitPosition']): void {
    const random = randomFor(this.courseSeed, `boss:${boss}:${phase ?? 'arrival'}`);
    const line = phase ? bossVent(phase, random) : bossArrival(boss, random);
    this.emit({ type: phase ? 'boss-phase' : 'boss-cue', boss, enemyId, hitPosition, reaction: { at, line } });
  }

  private recordKill(enemy: Pick<Enemy, 'id' | 'kind'>, actorId: string, wreckPosition?: GameEvent['wreckPosition']): void {
    this.journal.destroyEnemy(actorId);
    if (isMathBoss(enemy.kind) || enemy.kind === 'repo-tug') this.journal.resolveBoss(enemy.kind, 'defeated', this.time);
    this.emit({ type: 'destroy', actorId, enemyId: enemy.id, enemyKind: enemy.kind, wreckPosition, text: `${en[ENEMIES[enemy.kind].nameKey]} cleared` });
  }

  private finishIfWiped(bombFailure?: MathFailureReason): boolean {
    // An intact ship can carry the contract on while its human pilot reconnects.
    if (this.pilotedShips().length) return false;
    this.finish('wipe', bombFailure);
    return true;
  }

  private finish(reason: RunResult['reason'], bombFailure?: MathFailureReason): void {
    if (this.magneticRace && this.magneticRace.phase !== 'regroup') this.recordSprint(this.magneticRace);
    this.phase = reason === 'complete' ? 'won' : 'lost';
    this.paused = false;
    this.dialogue = null;
    this.bossIntro = undefined;
    this.modeRecap = undefined;
    this.shieldOrbs = [];
    if (reason === 'wipe') for (const pilot of this.players.values()) pilot.inSpacesuit = false;
    this.retireUnfiredShots();
    this.result = {
      reason, time: this.time, route: this.route, crewSize: this.flightCrew.length,
      autopilotCount: this.flightCrew.filter(pilot => !pilot.connected).length, job: this.job.label,
      ...this.journal.combatTotals(), report: this.journal.finish(),
    };
    if (bombFailure) this.result.bombFailure = bombFailure;
  }

  private retireUnfiredShots(): void {
    for (const player of this.players.values()) {
      if (player.weaponCycle.mode === 'answering') player.weaponCycle = { mode: 'rearming', readyAt: this.time };
    }
  }

  private emit(event: Omit<GameEvent, 'id'>, id = ++this.serial): void {
    this.events.push({ id, ...event });
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }
}
