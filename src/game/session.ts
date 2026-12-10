import { en } from '../shared/i18n/en.ts';
import { wireText } from '../shared/i18n/wire-text.ts';
import type { RoomErrorKey } from '../shared/i18n/wire-text.ts';
import { clamp, MAX_SHIELD, pilotCanFly, pilotDamageScale, RUN_LIMIT } from '../shared/model.ts';
import type {
  DebrisPlacement, DebrisView, DialogueView, FlightMode, GameEvent, ImpactSource, MathFailureReason, Phase, PlayerView, RailPoint, RunResult,
  ShieldOrb, ShieldOrbPosition, Snapshot, StageView, Steering, StoryLine,
} from '../shared/model.ts';
import type { GameInput } from '../shared/protocol.ts';
import { includesMathTunnel } from '../shared/contract-format.ts';
import type { ContractSelection } from '../shared/contract-format.ts';
import { isEarthContract } from '../shared/campaign.ts';
import { EARTH_DEPARTURE_SECONDS } from '../shared/earth-victory.ts';
import type { EarthVictoryView } from '../shared/earth-victory.ts';
import { earthBriefing, earthMidpoint, EARTH_VICTORY, ELON_CHALLENGE } from './story/earth.ts';
import { OrbitalField } from './earth/debris.ts';
import { SALVAGE_POINTS } from '../shared/orbit-salvage.ts';
import { BOSS_INTRO_SECONDS, bossIntroHoldsRail, isGalleryBoss, isMathBoss } from '../shared/boss-encounters.ts';
import type { BossId, BossIntro } from '../shared/boss-encounters.ts';
import { MAGNETIC_LENGTH, MAGNETIC_RESULTS_SECONDS, MAGNETIC_SHIP_RADIUS, magneticPoint } from '../shared/magnetic-track.ts';
import { SPRINT_BOSS_CELL_ID } from '../shared/sprint-boss.ts';
import { targetRoll } from '../shared/ship-roll.ts';
import { JUNCTION_SECONDS, trackDistance } from '../shared/flight-path.ts';
import type { RoomConnections } from '../shared/flight-path.ts';
import { FLIGHT_CENTER_Y } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { ORBS_PER_PILOT, RECOVERY_SECONDS, SHIELD_PER_ORB, shieldOrbPosition } from '../shared/shield-orbs.ts';
import { BOMB, supportsMathBomb } from '../shared/math-bomb.ts';
import type { BombHit } from '../shared/math-bomb.ts';
import { enemyFlightOffset, firesOrbitMissiles } from '../shared/enemy-flight.ts';
import { countRooms, planContract } from './course.ts';
import type { CombatStep, CourseStep, DepartureStep, FastMathStep, ForkStep, GalleryStep, SprintStep } from './course.ts';
import { ROUTE_NAME_KEYS } from './navigation-rooms.ts';
import { CourseRoute } from './course-route.ts';
import type { FlightPoint } from './collision.ts';
import { advanceRailCrew } from './rail-flight.ts';
import { ENEMIES, enemyPhase, hitEnemy, makeWave, tickEnemies, viewEnemy } from './encounter.ts';
import type { Enemy } from './encounter.ts';
import { MagneticRace } from './magnetic-race.ts';
import { mathReviewCycle, mathTarget, openMathShot, rearmSolvedShot, resolveMathShot } from './math-tunnel.ts';
import { gradeShot, makeBombQuestion } from './math.ts';
import { ORBIT_LOADOUT, weaponDamage, withUpgrade } from '../shared/weapons.ts';
import type { FailedAnswer, Question } from './math.ts';
import { nextWeaponUpgrade, UPGRADE_SECONDS } from '../shared/upgrades.ts';
import type { UpgradeChoice, UpgradeView } from '../shared/upgrades.ts';
import { upgradeGateFor } from './upgrade-gates.ts';
import type { UpgradeGate } from './upgrade-gates.ts';
import { scatterShieldOrbs, scatterSideShieldOrb, shieldOrbContact, ventBossShield } from './shield-recovery.ts';
import { planGallery, SideShooter } from './side-shooter.ts';
import type { GalleryDamageEvents, PilotSweep } from './side-shooter.ts';
import { pick, randomFor, seededRandom } from './random.ts';
import type { Random } from './random.ts';
import { getExchange, JOBS } from './story.ts';
import type { Job } from './story.ts';
import { crewLossReaction } from './story/crew-loss.ts';
import { bombReaction } from './story/math-bomb.ts';
import { getEasterEgg } from './story/easter-eggs.ts';
import { moonCargoCallback } from './story/boss.ts';
import { flightChatter } from './story/flight-chatter.ts';
import { bossArrival, bossVent } from './story/encounter-bosses.ts';
import { RunJournal } from './run-journal.ts';
import { AUTOPILOT_UPDATE_SECONDS } from './autopilot.ts';
import { CrewRoster, releasePilotInput } from './crew-roster.ts';
import type { CrewPilot } from './crew-roster.ts';
import { FastMathMatch } from './fast-math.ts';
import { CAMPAIGN_FAST_MATH_POINTS, CAMPAIGN_FAST_MATH_TARGETS, FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathTier, MatchMode } from '../shared/fast-math.ts';
import { MODE_RECAP_SECONDS } from '../shared/mode-recap.ts';
import type { ModeRecapView } from '../shared/mode-recap.ts';

const TUNNEL_DIALOGUE_SECONDS = 18;
const MAX_EVENTS = 32;
const NEUTRAL: Steering = { x: 0, y: 0 };
const SIDE_TICK = 1 / 30;
const ROLL_TICK = 1 / 60;
const EJECTION_CLEARANCE_SECONDS = 0.65;
type ActiveStage = Exclude<CourseStep, { kind: 'dialogue' | 'fork' | 'finish' | 'departure' }> | (ForkStep & { seconds: number }) |
  { kind: 'recovery'; id: string; label: string; seconds: number; upgradeGate?: UpgradeGate };

interface Dialogue {
  id: number;
  lines: readonly StoryLine[];
  index: number;
  waited: number;
  ready: Set<string>;
  autoAdvanceAfter?: number;
}

interface ActiveBomb {
  pilot: CrewPilot;
  question: Question;
  remaining: number;
}

interface ActiveUpgrade {
  id: number;
  gate: UpgradeGate;
  remaining: number;
  choices: Map<string, UpgradeChoice>;
}

function canChooseUpgrade(pilot: CrewPilot): boolean {
  return pilotCanFly(pilot) && (pilot.connected || !pilot.reserved);
}

interface SessionOptions {
  code?: string;
  seed?: () => number;
}

function courseMode(kind: ActiveStage['kind']): FlightMode {
  if (kind === 'side') return 'side-shooter';
  if (kind === 'magnetic') return 'magnetic-sprint';
  if (kind === 'fast-math') return 'fast-math';
  return 'math-tunnel';
}

function roomConnections(kind: 'side' | 'magnetic', previous: ActiveStage['kind'] | undefined,
  next: CourseStep['kind'] | undefined): RoomConnections | undefined {
  const fromPrevious = previous === kind;
  const toNext = next === kind;
  return fromPrevious || toNext ? { fromPrevious, toNext } : undefined;
}

// The same rules run in the browser for solo and on the server for co-op. The
// client only renders the public snapshot and sends intent, never damage or time.
export class GameSession {
  readonly code: string | null;
  private readonly crew = new CrewRoster();
  private autopilotUpdateIn = 0;
  phase: Phase = 'lobby';
  private paused = false;
  private matchMode: MatchMode = 'salvage';
  private contract: ContractSelection = { format: 'mixed' };
  private fastMath: FastMathMatch | null = null;
  private modeRecap: ModeRecapView | undefined;
  private readonly newSeed: () => number;
  private storyRandom: Random = seededRandom(0);
  private reactionRandom: Random = seededRandom(0);
  private lastReaction: StoryLine | undefined;
  private dropRandom: Random = seededRandom(0);
  private course = new CourseRoute();
  private job: Job = JOBS[0];
  private runId: string | null = null;
  private revision = 0;
  private serial = 0;
  private time = 0;
  private stageStarted = 0;
  private stage: ActiveStage | null = null;
  private magneticRace: MagneticRace | null = null;
  private sideShooter: SideShooter | null = null;
  private remaining: CourseStep[] = [];
  private dialogue: Dialogue | null = null;
  private earthVictory?: EarthVictoryView;
  private bossIntro: BossIntro | undefined;
  private enemies: Enemy[] = [];
  private wavePilots = 1;
  private shieldOrbs: ShieldOrb[] = [];
  private upgrade: ActiveUpgrade | null = null;
  private bombChallenge: ActiveBomb | null = null;
  private debris: DebrisView[] = [];
  private orbitField?: OrbitalField;
  private result: RunResult | null = null;
  private journal = new RunJournal();
  private events: GameEvent[] = [];

  constructor(options: SessionOptions = {}) {
    this.code = options.code ?? null;
    this.newSeed = options.seed ?? (() => crypto.getRandomValues(new Uint32Array(1))[0]);
  }

  addPlayer(id: string): boolean {
    if (this.phase !== 'lobby' || !this.crew.add(id)) return false;
    this.revision++;
    return true;
  }

  setConnected(id: string, connected: boolean): boolean {
    if (!this.crew.setConnected(id, connected)) return false;
    this.sideShooter?.releaseFire(id);
    if (this.upgrade && this.upgradeReady(this.upgrade)) this.finishUpgrade(this.upgrade);
    this.revision++;
    return true;
  }

  leavePlayer(id: string): void {
    if (!this.setConnected(id, false)) return;
    // The cockpit remains under autopilot until the crew returns to the bay.
    if (!this.pruneLobbyPlayer(id)) this.crew.release(id);
  }

  pruneLobbyPlayer(id: string): boolean {
    if (this.phase !== 'lobby' || !this.crew.removeDisconnected(id)) return false;
    this.revision++;
    return true;
  }

  get hostId(): string { return this.crew.hostId; }

  get stateRevision(): number {
    return this.revision;
  }

  private get leaderId(): string { return this.crew.leaderId(this.phase === 'lobby'); }

  private get flightMode(): FlightMode {
    if (this.fastMath) return 'fast-math';
    return this.stage ? courseMode(this.stage.kind) : 'math-tunnel';
  }

  command(id: string, input: GameInput): RoomErrorKey | undefined {
    const player = this.crew.get(id);
    if (!player?.connected) return 'room.error.pilotDisconnected';
    return this.applyInput(player, input);
  }

  private applyInput(player: CrewPilot, input: GameInput): RoomErrorKey | undefined {
    const { id } = player;
    if (input.type === 'choose-upgrade') {
      this.chooseUpgrade(player, input.gate, input.choice);
      return;
    }
    if (this.upgrade) return;
    if (input.type === 'set-paused') return this.setPaused(player, input.paused);
    if (this.paused) return;
    this.revision++;
    switch (input.type) {
      case 'drive': {
        if (this.magneticRace || this.earthVictory) break;
        const x = clamp(input.x, -1, 1);
        const y = clamp(input.y, -1, 1);
        const length = Math.max(1, Math.hypot(x, y));
        player.steering = { x: x / length, y: y / length, roll: this.flightMode === 'side-shooter' ? 0 : input.roll };
        break;
      }
      case 'race-drive':
        if (this.magneticRace) {
          player.raceControls = { turn: clamp(input.turn, -1, 1), roll: input.roll };
        }
        break;
      case 'blaster':
        if (this.phase === 'flying' && !this.bombChallenge && pilotCanFly(player) &&
          !(player.weaponCycle.mode === 'reviewing' && player.weaponCycle.review.weapon === 'bomb')) {
          this.sideShooter?.setFiring(id, input.firing);
        }
        break;
      case 'pilot':
        if (this.phase !== 'lobby') break;
        if (!this.crew.select(player, input.pilot)) return 'room.error.pilotTaken';
        break;
      case 'match-mode':
        if (this.phase !== 'lobby') break;
        if (id !== this.hostId) return 'room.error.hostSetsMode';
        if (this.matchMode !== input.mode) {
          this.matchMode = input.mode;
          this.crew.resetReady();
        }
        break;
      case 'contract-format': {
        if (this.phase !== 'lobby' || this.matchMode !== 'salvage') break;
        if (id !== this.leaderId) return 'room.error.leaderSetsContract';
        if (input.format === this.contract.format) break;
        this.contract = { format: input.format };
        this.crew.resetReady();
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
        else if (!this.bombChallenge && supportsMathBomb(this.flightMode)) this.continueMathReview(player, input.question);
        break;
      case 'deploy-bomb':
        this.deployBomb(player);
        break;
    }
  }

  private setPaused(player: CrewPilot, paused: boolean): RoomErrorKey | undefined {
    if (this.phase !== 'flying' && this.phase !== 'dialogue') return 'room.error.noActiveRun';
    if (this.matchMode === 'fast-math') return 'room.error.fastMathLive';
    if (player.id !== this.leaderId) return 'room.error.leaderOnly';
    if (this.paused === paused) return;
    this.paused = paused;
    this.revision++;
    if (paused) this.releaseCrewInput();
  }

  private releaseCrewInput(): void {
    for (const member of this.crew.members) {
      releasePilotInput(member);
      this.sideShooter?.releaseFire(member.id);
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
        for (const player of this.crew.flight) {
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
    const victory = this.earthVictory;
    if (victory) {
      this.earthVictory = { ...victory, age: victory.age + delta };
      if (victory.departureAt !== undefined) {
        this.revision++;
        if (victory.age + delta + 1e-8 >= victory.departureAt + EARTH_DEPARTURE_SECONDS) this.nextStep();
        return;
      }
    }
    const dialogue = this.dialogue;
    if (this.phase === 'dialogue' && dialogue) {
      this.revision++;
      // Radio holds the rail while pilots steer. The victory scene owns its formation.
      if (!victory) this.movePilots(delta);
      dialogue.waited += delta;
      const autoAdvance = dialogue.autoAdvanceAfter !== undefined && dialogue.waited + 1e-8 >= dialogue.autoAdvanceAfter;
      if (this.dialogueReady() || autoAdvance) this.advanceDialogue();
      return;
    }
    if (this.phase !== 'flying') return;

    this.revision++;
    const challenge = this.bombChallenge;
    if (challenge) {
      // The fuse uses its own clock. Moving at a held station permits steering
      // without advancing the fight, hazards, or anyone else's puzzle.
      const spent = Math.min(delta, challenge.remaining);
      this.movePilots(spent);
      challenge.remaining -= spent;
      if (challenge.remaining > 1e-8) return;
      this.resolveBomb(challenge, { reason: 'timeout' });
      delta -= spent;
    }
    this.advanceFlight(this.time + delta);
  }

  private advanceFlight(end: number): void {
    while (this.phase === 'flying' && this.time < end) {
      if (this.upgrade) {
        // Spend the selection time on its own clock, then use any remaining tick for flight.
        const spent = Math.min(end - this.time, this.upgrade.remaining);
        this.upgrade.remaining -= spent;
        if (this.upgrade.remaining > 1e-8) return;
        end -= spent;
        this.finishUpgrade(this.upgrade);
        continue;
      }
      if (this.fastMath) {
        const previous = this.time;
        const campaign = this.stage?.kind === 'fast-math';
        this.time = this.fastMath.advance(campaign ? Math.min(end, RUN_LIMIT) : end);
        this.movePilots(this.time - previous, previous);
        if (campaign && this.time >= RUN_LIMIT) this.finish('limit');
        else this.finishFastMath();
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
        const rolling = this.crew.flying().some(player => player.roll !== targetRoll(player.steering.roll));
        this.flyTo(Math.min(activeEnd, boundary, rolling ? this.time + ROLL_TICK : Infinity));
      }
    }
  }

  private flyTo(end: number): void {
    if (!this.stage || this.stage.kind === 'magnetic') return;
    const previousTime = this.time;
    const gate = this.gateAhead;
    const gateAt = gate ? this.stageStarted + gate.at : Infinity;
    this.time = Math.min(end, gateAt);
    if (this.time >= RUN_LIMIT) {
      this.finish('limit');
      return;
    }

    this.surveyOrbitalField();
    this.movePilots(this.time - previousTime, previousTime);
    if (this.finishIfWiped()) return;
    if (gate && this.time === gateAt && this.crew.flight.some(canChooseUpgrade)) {
      this.upgrade = { id: ++this.serial, gate, remaining: UPGRADE_SECONDS, choices: new Map() };
      this.releaseCrewInput();
      return;
    }

    if (this.stage.kind === 'combat') {
      const intro = this.bossIntro;
      // The mid-boss flies into view on the live rail. Open combat once its reveal finishes.
      if (intro) {
        this.bossIntro = this.time >= this.stageStarted + intro.duration ?
          undefined : { ...intro, age: this.time - this.stageStarted };
      }
      if (!this.bossIntro) this.combatTick();
    } else {
      if (this.time >= this.stageStarted + this.stage.seconds) {
        if (this.stage.kind === 'fork') {
          this.commitRoute();
          this.nextStep('branch');
        } else this.nextStep();
      }
    }
  }

  private flyMagneticTo(end: number): void {
    const race = this.magneticRace;
    const section = this.course.track.magneticSections?.at(-1);
    if (!race || !section) throw new Error('Magnetic stage is missing its race or track section.');
    if (this.finishIfWiped()) return;
    const drivers = new Map(this.crew.flying().map(player => [player.id, player.raceControls]));
    const phase = race.phase;
    const spent = race.advance(end - this.time, drivers,
      (targetId, boss) => { this.emit({ type: 'race-impact', targetId, boss }); },
      (id, age) => {
        const pilot = this.crew.get(id);
        if (!pilot) return false;
        this.damagePilot(pilot, MAX_SHIELD, 'mine', {}, section.startAt + age);
        return pilot.inSpacesuit;
      },
      (id, age, distance, angle) => {
        const pilot = this.crew.get(id);
        if (!pilot?.shield) return;
        const { x, y } = magneticPoint(angle, MAGNETIC_SHIP_RADIUS);
        this.restoreShield(pilot, SPRINT_BOSS_CELL_ID, section.startAt + age,
          { x, y: y - FLIGHT_CENTER_Y, station: section.station + distance });
      });
    this.time = Math.min(end, this.time + spent);
    const reachedFinish = phase !== 'regroup' && race.phase === 'regroup';
    if (reachedFinish) this.recordSprint(race);
    if (this.finishIfWiped()) return;
    if (this.time >= RUN_LIMIT) {
      this.finish('limit');
      return;
    }
    if (reachedFinish) {
      const next = this.remaining.at(0);
      if (next?.kind === 'side') {
        // The finish fixes the turnout's end time and station. Give WebGL the
        // Gallery cutaway before the side view begins.
        const start = this.time + MAGNETIC_RESULTS_SECONDS - race.view().phaseAge;
        this.course.galleryAt(start, roomConnections('side', 'magnetic', this.remaining.at(1)?.kind),
          next.grade, section.station + MAGNETIC_LENGTH);
      }
      // These offsets only take effect once the ships leave the curved wall.
      for (const { id, x } of race.formation()) {
        const player = this.crew.get(id);
        if (player) Object.assign(player, { x, y: 0, roll: 0, touchingWall: false, wallReadyAt: this.time });
      }
    }
    if (race.done) {
      this.course.joinSprintExit(this.time);
      this.magneticRace = null;
      this.nextStep();
    }
  }

  private recordSprint(race: MagneticRace): void {
    const { racers, standings, phase, elapsed } = race.view();
    if (phase === 'regroup') this.journal.scoring.finishSprint(elapsed);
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
      ...this.galleryDamageEvents(),
      fire: (actorId, platform, point) => {
        this.emit({ type: 'blaster', actorId, fire: { platform, at: end, origin: { ...point, x: 0 } } });
      },
      patrolFire: (boltId, enemyId, point, missile) => {
        // The launch notification uses the ID already assigned to its projectile.
        this.emit({ type: 'patrol-fire', enemyId, fire: { platform: 'enemy', at: end, origin: { ...point, x: 0 },
          ...(missile ? { missile: true } : {}) } }, boltId);
      },
      hit: (enemyId, actorId, platform, point) => {
        this.emit({ type: 'blaster-hit', enemyId, actorId, fire: { platform, at: end }, hitPosition: { ...point, x: 0 } });
      },
      impact: (pilotId, enemyId, damage, point, missile) => {
        const pilot = this.crew.get(pilotId);
        if (!pilot) return;
        this.damagePilot(pilot, damage, 'enemy', {
          enemyId, fire: { platform: 'enemy', at: end, ...(missile ? { missile: true } : {}) }, hitPosition: { ...point, x: 0 },
        });
        if (!pilotCanFly(pilot)) sweeps.delete(pilotId);
      },
      bossArrival: (kind, id) => {
        this.journal.reachBoss(kind, end, this.course.grade);
        this.announceBoss(kind, end, id);
      },
    });
    if (this.finishIfWiped()) return;
    if (this.stage?.kind === 'side' && end >= this.stageStarted + this.stage.seconds) {
      if (side.bossKind) this.journal.resolveBoss(side.bossKind, 'passed', this.time);
      this.sideShooter = null;
      this.debris = [];
      this.shieldOrbs = [];
      this.nextStep();
    }
  }

  private galleryDamageEvents(source?: 'bomb'): GalleryDamageEvents {
    return {
      damageDealt: (id, amount) => { this.journal.dealDamage(id, amount); },
      destroy: (enemy, actorId, point) => {
        const wreck = { ...point, x: 0 };
        this.recordKill(enemy, actorId, wreck, source);
        this.shieldOrbs.push(scatterSideShieldOrb(enemy, wreck, this.time, ++this.serial, this.dropRandom));
      },
      bossVent: (kind, id, point) => {
        const position = { ...point, x: 0 };
        this.shieldOrbs.push(scatterSideShieldOrb({ id, kind }, position, this.time, ++this.serial, this.dropRandom));
        this.announceBoss(kind, this.time, id, 2, position);
      },
    };
  }

  snapshot(id: string): Snapshot {
    const player = this.crew.get(id);
    const weaponCycle = player?.weaponCycle;
    const bomb = this.bombChallenge;
    const fastMath = this.fastMath?.view(id) ?? null;
    const board = fastMath?.scores.find(score => score.id === id);
    const recap = this.modeRecap;
    const modeRecap = recap && this.time < recap.endedAt + MODE_RECAP_SECONDS ? recap : undefined;
    const orbsCollected = player?.collectedOrbs.size ?? 0;
    const targets = this.crew.ships().map(member => member.id);
    const roster = this.runId ? this.crew.flight : [...this.crew.members];
    const players = roster.map((
      { id, pilot, controller, x, y, roll, shield, inSpacesuit, weapons, nextWeapon, bomb, connected, ready },
    ): PlayerView => ({
      id, pilot, x, y, roll, inSpacesuit, weapons, nextWeapon, bomb, connected, ready,
      ...(!connected && controller ? { autopilot: controller.rating } : {}),
      shield: this.matchMode === 'fast-math' ? fastMath?.scores.find(score => score.id === id)?.shield ?? shield : shield,
    }));
    const stageAge = this.time - this.stageStarted;
    const radio = this.phase === 'flying' && this.stage?.kind === 'travel' && !this.upgrade && !this.bombChallenge ?
      flightChatter(this.stage, stageAge, this.time, this.course.track) : undefined;
    const gate = this.gateAhead;
    const stage: StageView | null = this.stage && {
      id: this.stage.id, label: this.stage.label,
      age: stageAge,
      duration: 'seconds' in this.stage ? this.stage.seconds : 0,
      ...(gate ? { upgradeGateAt: this.stageStarted + gate.at } : {}),
      ...(this.stage.kind === 'recovery' ? { kind: this.stage.kind, orbsCollected } : { kind: this.stage.kind }),
    };
    return {
      revision: this.revision, runId: this.runId, phase: this.phase, paused: this.paused, code: this.code,
      selfId: id, hostId: this.hostId, leaderId: this.leaderId,
      players, time: this.time, route: this.course.lastChoice, stage, track: { ...this.course.track }, debris: this.debris.slice(),
      ...(this.orbitField ? { orbitalSalvage: [...this.orbitField.salvage.values()] } : {}),
      flightMode: this.flightMode, modeRecap, score: this.journal.scoring.progress(),
      matchMode: this.matchMode, contract: this.contract,
      fastMathTier: board?.tier ?? player?.fastMathTier ?? 'basic', fastMath,
      magneticRace: this.magneticRace?.view(player && pilotCanFly(player) ? id : undefined) ?? null,
      sideShooter: this.sideShooter?.view() ?? null,
      enemies: this.fastMath ? this.fastMath.targets(id) :
        this.enemies.filter(enemy => enemy.shield > 0).map(enemy => viewEnemy(enemy, targets, this.time)),
      shieldOrbs: player?.inSpacesuit || orbsCollected >= ORBS_PER_PILOT ? [] : this.shieldOrbs.filter(orb => !player?.collectedOrbs.has(orb.id)),
      upgrade: this.upgradeFor(player), bombChallenge: bomb ? { pilotId: bomb.pilot.id, remaining: bomb.remaining } : null,
      question: this.fastMath ? this.fastMath.prompt(id) : bomb?.pilot.id === id ? bomb.question.prompt :
        weaponCycle?.mode === 'answering' ? weaponCycle.question.prompt : null,
      mathReview: this.fastMath ? this.fastMath.review(id) : weaponCycle?.mode === 'reviewing' ? weaponCycle.review : null,
      dialogue: this.dialogueFor(id), radio, bossIntro: this.bossIntro, result: this.result,
      ...(this.earthVictory ? { earthVictory: { ...this.earthVictory } } : {}),
      events: this.eventsFor(id),
    };
  }

  private eventsFor(id: string): GameEvent[] {
    if (!this.fastMath) return this.events.slice();
    // Crew can see a wingmate fire. The target, impact and worked answer are private to that board.
    return this.events.flatMap(event => {
      if (event.actorId === id) return [event];
      if (event.type !== 'shot' || !event.fire) return [];
      const { at, platform, rank } = event.fire;
      return [{ id: event.id, type: 'shot', actorId: event.actorId, fire: { at, platform, rank } }];
    });
  }

  private start(player: CrewPilot): RoomErrorKey | undefined {
    if (this.phase !== 'lobby' || player.id !== this.hostId) return 'room.error.hostOnly';
    const humans = this.crew.connected();
    if (humans.some(member => member !== player && !member.ready)) return 'room.error.crewNotReady';
    const fastMath = this.matchMode === 'fast-math';
    const mathTunnel = includesMathTunnel(this.contract.format);
    const orbit = !fastMath && isEarthContract(this.contract.format);
    const seed = this.newSeed();
    const plan = fastMath ? [] : planContract(seed, this.contract.format);
    const occupied = this.crew.size;
    this.crew.launch(seed);
    this.revision += this.crew.size - occupied;
    const crew = this.crew.flight;
    if (orbit) for (const pilot of crew) pilot.weapons = ORBIT_LOADOUT;
    if (!fastMath && this.contract.format === 'side-shooter') {
      const leader = this.crew.get(this.leaderId);
      if (leader) leader.bomb = true;
    }
    this.resetRun(new CourseRoute(seed, orbit), new RunJournal(crew, countRooms(plan)));
    // Keep dialogue on its own stream so another math attempt can't change
    // the story we already committed to for this run.
    this.storyRandom = seededRandom(seed ^ 0x85ebca6b);
    this.reactionRandom = randomFor(seed, 'crew-loss');
    this.job = pick(this.storyRandom, JOBS);
    this.runId = crypto.randomUUID();
    this.remaining = plan;
    if (fastMath) {
      this.fastMath = new FastMathMatch(crew.map(({ id, pilot, fastMathTier }) => ({ id, pilot, tier: fastMathTier })), seed, () => ++this.serial);
      this.phase = 'flying';
    } else {
      if (mathTunnel) this.journal.enterSection('math-tunnel', this.time, this.course.grade);
      this.nextStep();
    }
  }

  private answerFastMath(match: FastMathMatch, player: CrewPilot, question: number, values: string[]): void {
    const target = match.answer(player.id, question, values, this.time);
    if (target) {
      if (this.stage?.kind === 'fast-math') this.journal.scoring.recordFastMathClear();
      this.emit({
        type: 'shot', actorId: player.id, enemyId: target.id, amount: 1,
        fire: { platform: 'ship', at: this.time, rank: FAST_MATH_TIERS[this.stage?.kind === 'fast-math' ?
          this.campaignMathTier(this.stage) : player.fastMathTier].points },
      });
      this.emit({ type: 'destroy', actorId: player.id, enemyId: target.id, enemyKind: target.kind });
    }
    this.finishFastMath();
  }

  private finishFastMath(): void {
    if (!this.fastMath?.finished) return;
    if (this.stage?.kind === 'fast-math') {
      this.closeFastMathRoom();
      this.nextStep();
    } else this.phase = 'won';
  }

  private closeFastMathRoom(): void {
    if (!this.fastMath || this.stage?.kind !== 'fast-math') return;
    this.journal.finishFastMath(this.fastMath.view(this.hostId).scores);
    this.fastMath = null;
    // Board targets and impacts stay private even after the next room opens.
    this.events = [];
  }

  private returnToBay(): void {
    this.phase = 'lobby';
    this.crew.returnToBay();
    this.resetRun(new CourseRoute(), new RunJournal());
  }

  private resetRun(course: CourseRoute, journal: RunJournal): void {
    this.course = course;
    this.journal = journal;
    this.runId = null;
    this.autopilotUpdateIn = 0;
    this.time = 0;
    this.stageStarted = 0;
    this.stage = null;
    this.remaining = [];
    this.dialogue = null;
    this.earthVictory = undefined;
    this.bossIntro = undefined;
    this.lastReaction = undefined;
    this.magneticRace = null;
    this.sideShooter = null;
    this.fastMath = null;
    this.modeRecap = undefined;
    this.result = null;
    this.enemies = [];
    this.shieldOrbs = [];
    this.upgrade = null;
    this.bombChallenge = null;
    this.debris = [];
    this.orbitField = undefined;
    this.events = [];
  }

  private nextStep(boundary: 'room' | 'branch' = 'room'): void {
    if (this.orbitField) {
      this.orbitField = undefined;
      this.debris = [];
    }
    if (this.stage?.kind === 'recovery') this.shieldOrbs = [];
    if (boundary === 'room') this.journal.scoring.close(this.time);
    const next = this.remaining.shift();
    if (!next || next.kind === 'finish') {
      this.finish('complete');
      return;
    }
    if (next.kind === 'dialogue') {
      if (next.beat === 'earth-launch') {
        this.beginDialogue(earthBriefing(randomFor(this.course.seed, 'earth:briefing')));
        return;
      }
      if (next.beat === 'earth-midpoint') {
        this.beginDialogue(earthMidpoint(next.miniboss, randomFor(this.course.seed, 'earth:midpoint')));
        return;
      }
      const lines = next.beat === 'easter-egg' ? getEasterEgg(randomFor(this.course.seed, `easter-egg:${next.id}`)) :
        getExchange(next.beat, this.job, this.course.lastChoice, this.storyRandom);
      this.beginDialogue(lines, TUNNEL_DIALOGUE_SECONDS);
      return;
    }
    if (next.kind === 'departure') {
      this.beginEarthDeparture(next);
      return;
    }
    const mode = courseMode(next.kind);
    const previousMode = this.journal.mode;
    this.course.setRoomGrade(this.course.gradeFor(next));
    const startsSection = previousMode !== mode || next.kind === 'side' || next.kind === 'magnetic';
    // Capture the completed section before the journal starts counting the next one.
    // Flight reaches the next mode at this same station and time.
    if (startsSection && (previousMode === 'math-tunnel' || previousMode === 'side-shooter' || previousMode === 'fast-math')) {
      this.modeRecap = { mode: previousMode, endedAt: this.time, stats: this.journal.sectionStats(this.time) };
    }
    const previousRoom = this.phase === 'flying' ? this.stage?.kind : undefined;
    const followingRoom = this.remaining.at(0)?.kind;
    this.stage = next.kind === 'fork' ? { ...next, seconds: JUNCTION_SECONDS } : next;
    this.stageStarted = this.time;
    this.phase = 'flying';
    if (startsSection) this.journal.enterSection(mode, this.time, this.course.grade);
    if (boundary === 'room') {
      this.journal.scoring.open({ id: next.id, label: next.label, mode, grade: this.course.grade,
        ...(next.campaign ? { baseGrade: next.campaign.baseGrade } : {}) }, this.time);
    }
    this.startOrbitalField();
    switch (next.kind) {
      case 'fork': this.course.openFork(next, this.time); break;
      case 'side': this.beginSideShooter(next, roomConnections(next.kind, previousRoom, followingRoom)); break;
      case 'magnetic': this.beginSprint(next, roomConnections(next.kind, previousRoom, followingRoom)); break;
      case 'combat': this.beginMathCombat(next); break;
      case 'fast-math': this.beginFastMathRoom(next); break;
      case 'travel': this.beginTravel(next); break;
    }
  }

  private beginSprint(step: SprintStep, connections?: RoomConnections): void {
    const { section, math } = this.course.sprintAt(this.time, step.layout, connections, this.course.grade, step.campaign?.baseGrade);
    const next = this.remaining.at(0);
    if (next?.kind === 'magnetic') {
      this.course.previewSprintAfter(section, next.layout, next.grade ?? this.course.grade, this.remaining.at(1)?.kind === 'magnetic');
    }
    this.retireUnfiredShots();
    this.debris = [];
    const pilots = this.crew.flight;
    const boss = section.boss?.kind;
    this.magneticRace = new MagneticRace(pilots, section.obstacles, section.boss, (progress, age) => {
      if (!boss) return;
      const time = section.startAt + age;
      if (progress === 'reached') this.journal.reachBoss(boss, time, this.course.grade);
      else this.journal.resolveBoss(boss, 'passed', time);
    }, math, section.connections?.toNext);
    for (const pilot of pilots) {
      releasePilotInput(pilot);
      pilot.controller?.resetIntent();
      pilot.collectedOrbs.clear();
    }
    if (boss) this.announceBoss(boss, this.time);
  }

  private beginMathCombat(next: CombatStep): void {
    const pilots = this.crew.ships();
    this.wavePilots = Math.max(1, pilots.length);
    this.dropRandom = randomFor(this.course.seed, `drops:${next.id}`);
    const formation = next.id === 'inspection' || isMathBoss(next.enemy) ? undefined : randomFor(this.course.seed, `formation:${next.id}`);
    this.enemies = makeWave(next, pilots.map(player => player.id), this.time, this.course.grade, () => ++this.serial, formation,
      next.campaign?.baseGrade);
    const boss = this.enemies.at(0);
    let readyAt = this.time + 0.45;
    if (boss && isMathBoss(boss.kind)) {
      this.journal.reachBoss(boss.kind, this.time, this.course.grade);
      const arrival = randomFor(this.course.seed, `boss:${boss.kind}:arrival`);
      let line: StoryLine;
      if (boss.kind === 'elon') line = ELON_CHALLENGE;
      else if (boss.kind === 'moon' && next.campaign?.slot === 'final') line = moonCargoCallback(this.job, arrival);
      else line = bossArrival(boss.kind, arrival);
      this.bossIntro = { age: 0, duration: BOSS_INTRO_SECONDS, enemyId: boss.id, kind: boss.kind, line };
      if (!bossIntroHoldsRail(boss.kind)) {
        // Keep the original warning and weapon timing measured from the end of the moving reveal.
        readyAt += BOSS_INTRO_SECONDS;
        for (const enemy of this.enemies) enemy.attackAt += BOSS_INTRO_SECONDS;
      }
    }
    for (const player of this.crew.members) {
      player.collectedOrbs.clear();
      if (player.weaponCycle.mode !== 'reviewing') player.weaponCycle = { mode: 'rearming', readyAt };
    }
  }

  private beginTravel(next: Extract<CourseStep, { kind: 'travel' }>): void {
    const upcoming = this.remaining.at(0);
    if (upcoming?.kind === 'magnetic') {
      this.course.sprintAt(this.time + next.seconds, upcoming.layout,
        roomConnections('magnetic', 'travel', this.remaining.at(1)?.kind), this.course.gradeFor(upcoming), upcoming.campaign?.baseGrade);
    }
    if (upcoming?.kind === 'side') {
      this.course.galleryAt(this.time + next.seconds,
        roomConnections('side', 'travel', this.remaining.at(1)?.kind), this.course.gradeFor(upcoming));
    }
    this.placeDebris(next.debris ?? []);
  }

  private campaignMathTier(step: FastMathStep): FastMathTier {
    return step.level === 1 ? 'basic' : step.level === 2 ? 'standard' : 'expert';
  }

  private beginFastMathRoom(step: FastMathStep): void {
    const tier = this.campaignMathTier(step);
    const entrants = this.crew.flying().map(({ id, pilot }) => ({ id, pilot, tier }));
    this.retireUnfiredShots();
    this.debris = [];
    this.shieldOrbs = [];
    this.events = [];
    this.fastMath = new FastMathMatch(entrants, this.course.seed, () => ++this.serial, {
      startAt: this.time, seconds: step.seconds, targetCount: CAMPAIGN_FAST_MATH_TARGETS,
      questionSeconds: this.course.grade > (step.campaign?.baseGrade ?? this.course.grade) ? 8 : 10,
      pointsPerTarget: CAMPAIGN_FAST_MATH_POINTS, orbit: this.course.track.orbit,
    });
  }

  private beginSideShooter(step: GalleryStep, connections?: RoomConnections): void {
    const { id: stageId } = step;
    this.dropRandom = randomFor(this.course.seed, `drops:${stageId}`);
    this.retireUnfiredShots();
    this.debris = [];
    this.shieldOrbs = [];
    const gallery = this.course.galleryAt(this.time, connections);
    const pilots = this.crew.flying();
    const baseGrade = step.campaign?.baseGrade ?? this.course.grade;
    const layout = planGallery(baseGrade, pilots.filter(pilot => pilot.shield > 0).length,
      randomFor(this.course.seed, stageId), step.layout, this.course.track.orbit);
    this.sideShooter = new SideShooter(gallery.station, pilots, this.course.grade, layout, () => ++this.serial, baseGrade);
    for (const pilot of pilots) {
      pilot.steering = NEUTRAL;
      pilot.collectedOrbs.clear();
    }
    this.placeDebris(layout.debris);
  }

  private startOrbitalField(): void {
    const stage = this.stage;
    if (!this.course.track.orbit || !stage || stage.kind === 'side' || stage.kind === 'magnetic' || stage.kind === 'fast-math') return;
    const duration = stage.kind === 'travel' ? stage.hazardSeconds ?? stage.seconds :
      'seconds' in stage ? stage.seconds : RUN_LIMIT - this.time;
    this.orbitField = new OrbitalField(this.course.seed, stage.id, this.course.grade, this.time, duration, () => ++this.serial);
    this.surveyOrbitalField();
  }

  private surveyOrbitalField(): void {
    if (this.orbitField) this.debris.push(...this.orbitField.survey(this.time, this.course.track));
  }

  private placeDebris(placements: readonly DebrisPlacement[]): void {
    for (const obstacle of placements) {
      const at = this.time + obstacle.at;
      this.debris.push({ ...obstacle, id: ++this.serial, at, station: trackDistance(at, this.course.track) });
    }
  }

  private movePilots(seconds: number, previousTime = this.time, sweeps?: Map<string, PilotSweep>): void {
    const match = this.fastMath;
    const flying = match && this.matchMode === 'fast-math' ?
      this.crew.flight.filter(pilot => match.canFly(pilot.id)) : this.crew.flying();
    this.debris = advanceRailCrew(flying, {
      seconds, previousTime, sweeps, time: this.time, stageAge: this.time - this.stageStarted,
      track: this.course.track, grade: this.course.grade, gallery: this.sideShooter, debris: this.debris,
    }, match ? undefined : {
      damage: (pilot, amount, source, impact) => this.damagePilot(pilot, amount, source, impact ? { debrisImpact: impact } : {}),
      collectShields: (pilot, from, to, marks) => {
        if (this.shieldOrbs.length) this.collectShieldOrbs(pilot, from, to, previousTime, marks);
        if (!this.orbitField) return;
        for (const orbitalSalvage of this.orbitField.collect(from, to, marks)) {
          this.journal.scoring.recordSalvage(SALVAGE_POINTS);
          this.emit({ type: 'orbital-salvage', actorId: pilot.id, amount: SALVAGE_POINTS,
            orbitalSalvage: { ...orbitalSalvage, at: this.time } });
        }
      },
    });
  }

  private beginDialogue(lines: readonly StoryLine[], autoAdvanceAfter?: number): void {
    this.phase = 'dialogue';
    this.retireUnfiredShots();
    this.dialogue = {
      id: ++this.serial, lines,
      index: 0, waited: 0, ready: new Set(), autoAdvanceAfter,
    };
  }

  private dialogueReady(): boolean {
    // Continue belongs to the reader. A bot taking the controls cannot
    // overwrite their acknowledgement on the current card.
    return this.crew.connected().every(player => this.dialogue?.ready.has(player.id));
  }

  private advanceDialogue(): void {
    if (!this.dialogue) return;
    this.dialogue.index++;
    if (this.dialogue.index >= this.dialogue.lines.length) {
      this.dialogue = null;
      if (this.earthVictory) this.earthVictory = { ...this.earthVictory, departureAt: this.earthVictory.age };
      else this.nextStep();
    } else {
      this.dialogue.id = ++this.serial;
      this.dialogue.waited = 0;
      this.dialogue.ready.clear();
    }
  }

  private dialogueFor(id: string): DialogueView | null {
    if (!this.dialogue) return null;
    const { lines, index, ready } = this.dialogue;
    const readers = this.crew.connected();
    return {
      ...lines[index], id: this.dialogue.id, index, length: lines.length,
      ready: readers.filter(player => ready.has(player.id)).length, total: readers.length, advanced: ready.has(id),
    };
  }

  private commitRoute(): void {
    if (this.stage?.kind !== 'fork') throw new Error('Expected to be flying a junction.');
    const leader = this.crew.get(this.leaderId);
    const { route, passage } = this.course.lockFork(leader && pilotCanFly(leader) ? leader.x : 0, this.stage.mergeUpgrade);
    this.remaining.unshift(passage.travel);
    this.journal.scoring.lockPassage(route, passage.difficulty);
    this.journal.choosePassage(this.stage.label, route, this.time, passage.difficulty);
    this.emit({ type: 'route', route, text: `${wireText(ROUTE_NAME_KEYS[route])} locked` });
  }

  private get gateAhead(): UpgradeGate | undefined {
    const gate = this.stage && 'upgradeGate' in this.stage ? this.stage.upgradeGate : undefined;
    return gate && this.time < this.stageStarted + gate.at ? gate : undefined;
  }

  private chooseUpgrade(pilot: CrewPilot, gateId: number, choice: UpgradeChoice): void {
    const upgrade = this.upgrade;
    if (upgrade?.id !== gateId || upgrade.choices.has(pilot.id) || !canChooseUpgrade(pilot)) return;
    if (choice === 'bomb') {
      if (!pilot.connected || pilot.bomb) return;
    } else if (choice !== 'skip' && !nextWeaponUpgrade(pilot.weapons, choice, upgrade.gate)) return;
    upgrade.choices.set(pilot.id, choice);
    this.revision++;
    if (this.upgradeReady(upgrade)) this.finishUpgrade(upgrade);
  }

  private upgradeReady(upgrade: ActiveUpgrade): boolean {
    return this.crew.flight.every(pilot => !canChooseUpgrade(pilot) || upgrade.choices.has(pilot.id));
  }

  private finishUpgrade(upgrade: ActiveUpgrade): void {
    for (const pilot of this.crew.flight) {
      const choice = upgrade.choices.get(pilot.id);
      if (!choice || choice === 'skip') continue;
      const item = choice === 'bomb' ? choice : nextWeaponUpgrade(pilot.weapons, choice, upgrade.gate);
      if (!item) continue;
      if (item === 'bomb') pilot.bomb = true;
      else {
        pilot.weapons = withUpgrade(pilot.weapons, item);
        pilot.nextWeapon = item.kind;
      }
      this.emit({ type: 'upgrade', actorId: pilot.id, upgrade: { at: this.time, item } });
    }
    this.upgrade = null;
  }

  private upgradeFor(pilot: CrewPilot | undefined): UpgradeView | null {
    const upgrade = this.upgrade;
    if (!upgrade) return null;
    const humans = this.crew.connected().filter(pilotCanFly);
    const canChoose = pilot !== undefined && canChooseUpgrade(pilot);
    return {
      id: upgrade.id, cap: upgrade.gate.cap, initialLevel: upgrade.gate.initialLevel, remaining: upgrade.remaining,
      canChoose, canStockBomb: canChoose && pilot.connected && !pilot.bomb,
      choice: pilot ? upgrade.choices.get(pilot.id) ?? null : null,
      ready: humans.filter(human => upgrade.choices.has(human.id)).length, total: humans.length,
    };
  }

  private collectShieldOrbs(player: CrewPilot, from: FlightPoint, to: FlightPoint, previousTime: number, marks: Landmarks): void {
    const recoveryAt = this.stage?.kind === 'recovery' ? this.stageStarted : null;
    for (const orb of this.shieldOrbs) {
      if (player.collectedOrbs.size >= ORBS_PER_PILOT) return;
      if (player.collectedOrbs.has(orb.id)) continue;
      if (orb.anchor === undefined && recoveryAt === null) continue;
      const contact = shieldOrbContact(orb, from, to, previousTime, this.time, recoveryAt, this.course.track, marks);
      if (contact === null) continue;
      const at = previousTime + (this.time - previousTime) * contact;
      const position = shieldOrbPosition(orb, at, this.course.track, recoveryAt);
      this.restoreShield(player, orb.id, at, position);
    }
  }

  private restoreShield(player: CrewPilot, orbId: number, at: number, position: ShieldOrbPosition): void {
    if (player.collectedOrbs.has(orbId) || player.collectedOrbs.size >= ORBS_PER_PILOT) return;
    const restored = Math.min(SHIELD_PER_ORB, MAX_SHIELD - player.shield);
    player.collectedOrbs.add(orbId);
    player.shield += restored;
    this.journal.repairShield(player.id, restored);
    this.emit({ type: 'shield-pickup', actorId: player.id, shieldPickup: { orbId, at, position, restored } });
  }

  private combatTick(): void {
    const ships = this.crew.ships();
    if (!ships.length) {
      this.finishIfWiped();
      return;
    }
    // An invincible suit helps with math without taking enemy fire away from a ship.
    const attacks = tickEnemies(this.enemies, ships.map(player => player.id), this.time, () => ++this.serial);
    for (const attack of attacks) {
      for (const id of attack.targets) {
        const player = this.crew.get(id);
        if (!player) continue;
        this.damagePilot(player, attack.damage, 'enemy', {
          enemyId: attack.source.id, fire: { platform: 'enemy', at: this.time,
            ...(firesOrbitMissiles(attack.source.kind) ? { missile: true } : {}) },
        });
      }
    }
    if (this.finishIfWiped()) return;

    for (const player of this.crew.flying()) {
      const cycle = player.weaponCycle;
      if (cycle.mode === 'answering' && this.time >= cycle.question.prompt.deadline) {
        this.beginMathReview(player, cycle.question, { reason: 'timeout' });
        if (this.phase !== 'flying' || this.stage?.kind !== 'combat') return;
      }
      if (cycle.mode === 'rearming' && this.time >= cycle.readyAt) this.issueQuestion(player);
    }
  }

  private issueQuestion(player: CrewPilot): void {
    const target = mathTarget(this.enemies, player.id);
    if (target) openMathShot(player, ++this.serial, target.id, this.time, player.questions, isMathBoss(target.kind) ? target.kind : undefined);
  }

  private deployBomb(player: CrewPilot): void {
    if (this.phase !== 'flying' || this.bossIntro || !supportsMathBomb(this.flightMode) ||
      this.bombChallenge || !player.connected || !player.reserved || !player.bomb || !pilotCanFly(player)) return;
    const random = randomFor(this.course.seed, `math-bomb:question:${player.pilot}`);
    const question = makeBombQuestion(++this.serial, player.weapons, this.time, random, player.practice, player.questions.previous);
    player.bomb = false;
    player.weaponCycle = { mode: 'rearming', readyAt: this.time };
    this.bombChallenge = { pilot: player, question, remaining: BOMB.time };
    if (this.sideShooter) for (const member of this.crew.flight) this.sideShooter.releaseFire(member.id);
  }

  private resolveBomb({ pilot, question }: ActiveBomb, failed?: FailedAnswer): void {
    this.bombChallenge = null;
    const at = this.time;
    const scale = pilotDamageScale(pilot.inSpacesuit);
    const origin = { x: pilot.x, y: pilot.y, station: trackDistance(at, this.course.track) + (this.sideShooter?.pilotLead(pilot.id) ?? 0) };
    const random = randomFor(this.course.seed, 'math-bomb:reaction');
    this.journal.attemptShot(pilot.id, !failed);
    if (failed) {
      const damage = BOMB.backblast * scale;
      pilot.weaponCycle = mathReviewCycle(question, failed, Math.min(pilot.shield, damage), at);
      this.emit({
        type: 'bomb', actorId: pilot.id, failure: { reason: failed.reason, at },
        bombBlast: { at, origin, hits: [] }, reaction: { at, line: bombReaction(pilot.pilot, 'backfire', random) },
      });
      for (const member of this.crew.ships()) this.damagePilot(member, damage, 'bomb');
      this.finishIfWiped(failed.reason);
      return;
    }

    rearmSolvedShot(pilot, question.prompt, at);
    const hits = this.sideShooter ? this.sideShooter.detonateMathBomb(pilot.id, BOMB.damage * scale, this.galleryDamageEvents('bomb')) :
      this.bombMathWave(pilot.id, BOMB.damage * scale);
    const outcome = hits.every(hit => hit.destroyed) ? 'destroyed' : 'hit';
    this.emit({
      type: 'bomb', actorId: pilot.id, bombBlast: { at, origin, hits },
      reaction: hits.length ? { at, line: bombReaction(pilot.pilot, outcome, random) } : undefined,
    });
    this.finishClearedMathWave();
  }

  private bombMathWave(actorId: string, damage: number): BombHit[] {
    return this.enemies.filter(enemy => enemy.shield > 0).map(enemy => {
      const position = this.mathEnemyPosition(enemy);
      const actual = this.damageEnemy(enemy, damage, actorId, 'bomb');
      return { id: enemy.id, kind: enemy.kind, position, damage: actual, destroyed: enemy.shield === 0 };
    });
  }

  private answer(player: CrewPilot, questionId: number, values: string[]): void {
    const bomb = this.bombChallenge;
    if (bomb) {
      if (bomb.pilot !== player || bomb.question.prompt.id !== questionId) return;
      const graded = gradeShot(bomb.question, values);
      this.resolveBomb(bomb, graded.reason === 'correct' ? undefined : graded);
      return;
    }
    if (this.phase !== 'flying' || this.stage?.kind !== 'combat' || !pilotCanFly(player)) return;
    const shot = resolveMathShot(player.weaponCycle, questionId, values, this.time);
    if (shot?.kind === 'solved') this.fireSolvedShot(player, shot.prompt);
    else if (shot?.kind === 'review') this.beginMathReview(player, shot.question, shot.failure);
  }

  private fireSolvedShot(player: CrewPilot, prompt: Question['prompt']): void {
    rearmSolvedShot(player, prompt, this.time);
    const { targetId, weapon } = prompt;
    const damageScale = pilotDamageScale(player.inSpacesuit);
    this.journal.attemptShot(player.id, true);
    if (typeof weapon !== 'object') throw new Error('Math Tunnel shots require an equipped weapon.');
    const target = this.enemies.find(enemy => enemy.id === targetId && enemy.shield > 0) ?? mathTarget(this.enemies, player.id);
    if (target) {
      const damage = weaponDamage(weapon, player.weapons) * damageScale;
      this.emit({
        type: 'shot', actorId: player.id, enemyId: target.id, amount: Math.min(target.shield, damage),
        fire: { platform: player.inSpacesuit ? 'spacesuit' : 'ship', at: this.time, rank: weapon.level, weapon: weapon.kind },
      });
      this.damageEnemy(target, damage, player.id);
    }
    this.finishClearedMathWave();
  }

  private finishClearedMathWave(): void {
    if (this.stage?.kind !== 'combat') return;
    if (this.remaining[0]?.kind === 'departure' && this.enemies.some(enemy => enemy.kind === 'elon' && enemy.shield === 0)) {
      this.nextStep();
    } else if (this.enemies.every(enemy => enemy.shield <= 0)) {
      if (this.stage.campaign?.slot === 'final') this.nextStep();
      else this.beginShieldRecovery(this.stage.id, !this.stage.campaign);
    }
  }

  private beginEarthDeparture(step: DepartureStep): void {
    const rocket = this.enemies.find(enemy => enemy.kind === 'elon' && enemy.shield === 0);
    if (!rocket) throw new Error('The orbital departure requires a defeated rocket.');
    // The rocket's death ends the encounter. Any remaining escorts go dark
    // with it, and the story plays after the last scored room has closed.
    this.earthVictory = { age: 0, wreck: { ...this.mathEnemyPosition(rocket), id: rocket.id } };
    this.enemies = [];
    this.shieldOrbs = [];
    this.stage = { kind: 'travel', id: step.id, label: step.label, seconds: 0 };
    this.stageStarted = this.time;
    this.beginDialogue(EARTH_VICTORY);
  }

  private beginShieldRecovery(encounterId: string, legacyGate: boolean): void {
    this.enemies = [];
    this.retireUnfiredShots();
    const id = `recovery-${encounterId}`;
    this.stage = {
      kind: 'recovery', id, label: wireText('stage.shieldRecovery'), seconds: RECOVERY_SECONDS,
      upgradeGate: legacyGate ? upgradeGateFor(id) : undefined,
    };
    // The existing orbital field carries its visible salvage into this pass.
    this.stageStarted = this.time;
  }

  private beginMathReview(player: CrewPilot, question: Question, failedAnswer: FailedAnswer): void {
    const cycle = mathReviewCycle(question, failedAnswer, 0, this.time);
    const { review } = cycle;
    player.weaponCycle = cycle;
    this.journal.attemptShot(player.id, false);
    const failure = { reason: review.reason, at: this.time };
    const timeout = review.reason === 'timeout';
    this.emit({
      type: timeout ? 'timeout' : 'misfire', actorId: player.id, failure,
      text: timeout ? 'Shot timed out' : 'Wrong answer · shot spent',
    });
  }

  private continueMathReview(player: CrewPilot, questionId: number): void {
    const cycle = player.weaponCycle;
    if (cycle.mode !== 'reviewing' || cycle.review.questionId !== questionId) return;
    player.weaponCycle = { mode: 'rearming', readyAt: Math.max(this.time, cycle.readyAt) };
  }

  private damagePilot(player: CrewPilot, damage: number, source: ImpactSource,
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
    this.journal.takeDamage(player.id, actual);
    this.emit({ type: 'impact', targetId: player.id, source, amount: actual, ...details });
    if (player.shield > 0) return true;
    this.journal.loseShip(player.id);
    if (this.crew.ships().length) {
      // The short grace period lets the suit leave the contact that destroyed the ship.
      player.inSpacesuit = true;
      player.spacesuitSafeUntil = at + EJECTION_CLEARANCE_SECONDS;
    } else {
      this.stopPilot(player, at);
    }
    const survivors = this.crew.flying().filter(member => member !== player).map(member => member.pilot);
    const line = crewLossReaction(player.pilot, player.inSpacesuit ? 'ejected' : 'lost', survivors, this.lastReaction, this.reactionRandom);
    this.lastReaction = line;
    this.emit({ type: 'down', targetId: player.id, source, reaction: { at, line } });
    return true;
  }

  private stopPilot(player: CrewPilot, at: number): void {
    if (player.weaponCycle.mode === 'answering') player.weaponCycle = { mode: 'rearming', readyAt: at };
    player.steering = NEUTRAL;
    this.sideShooter?.releaseFire(player.id);
  }

  private mathEnemyPosition(enemy: Enemy): RailPoint {
    const { x, y, depth } = enemyFlightOffset(enemy, this.time);
    return { x, y, station: trackDistance(this.time, this.course.track) + depth };
  }

  private damageEnemy(enemy: Enemy, amount: number, actorId: string, source?: 'bomb'): number {
    const before = enemyPhase(enemy);
    const damage = hitEnemy(enemy, amount);
    if (!damage) return 0;
    this.journal.dealDamage(actorId, damage);
    if (enemy.shield === 0) {
      this.recordKill(enemy, actorId, undefined, source);
      const anchor = trackDistance(this.time, this.course.track);
      this.shieldOrbs.push(...scatterShieldOrbs(enemy, this.time, anchor, this.wavePilots, this.dropRandom, () => ++this.serial));
      return damage;
    }
    if (!isMathBoss(enemy.kind)) return damage;
    const after = enemyPhase(enemy);
    if (before === after) return damage;
    const anchor = trackDistance(this.time, this.course.track);
    for (const phase of [2, 3] as const) {
      if (before >= phase || after < phase) continue;
      this.shieldOrbs.push(ventBossShield(enemy, phase, this.time, anchor, ++this.serial, this.course.grade === 1));
      this.announceBoss(enemy.kind, this.time, enemy.id, phase);
    }
    enemy.attackAt = Math.max(enemy.attackAt, this.time + 0.95);
    return damage;
  }

  private announceBoss(boss: BossId, at: number, enemyId?: number, phase?: 2 | 3, hitPosition?: GameEvent['hitPosition']): void {
    const random = randomFor(this.course.seed, `boss:${boss}:${phase ?? 'arrival'}`);
    const line = phase ? bossVent(phase, random) : bossArrival(boss, random);
    this.emit({ type: phase ? 'boss-phase' : 'boss-cue', boss, enemyId, hitPosition, reaction: { at, line } });
  }

  private recordKill(enemy: Pick<Enemy, 'id' | 'kind'>, actorId: string, wreckPosition?: RailPoint, source?: 'bomb'): void {
    this.journal.destroyEnemy(actorId);
    if (isMathBoss(enemy.kind) || isGalleryBoss(enemy.kind)) this.journal.resolveBoss(enemy.kind, 'defeated', this.time);
    this.emit({ type: 'destroy', actorId, enemyId: enemy.id, enemyKind: enemy.kind, wreckPosition, source,
      text: `${en[ENEMIES[enemy.kind].nameKey]} cleared` });
  }

  private finishIfWiped(bombFailure?: MathFailureReason): boolean {
    // An intact ship can carry the contract on while its human pilot reconnects.
    if (this.crew.ships().length) return false;
    this.finish('wipe', bombFailure);
    return true;
  }

  private finish(reason: RunResult['reason'], bombFailure?: MathFailureReason): void {
    this.closeFastMathRoom();
    if (this.magneticRace && this.magneticRace.phase !== 'regroup') this.recordSprint(this.magneticRace);
    this.journal.scoring.close(this.time, reason === 'complete');
    this.phase = reason === 'complete' ? 'won' : 'lost';
    this.paused = false;
    this.dialogue = null;
    this.earthVictory = undefined;
    this.bossIntro = undefined;
    this.modeRecap = undefined;
    this.shieldOrbs = [];
    this.upgrade = null;
    this.bombChallenge = null;
    if (reason === 'wipe') for (const pilot of this.crew.members) pilot.inSpacesuit = false;
    this.retireUnfiredShots();
    this.result = {
      reason, time: this.time, route: this.course.lastChoice, crewSize: this.crew.flight.length,
      autopilotCount: this.crew.flight.filter(pilot => !pilot.connected).length,
      job: this.course.track.orbit ? wireText('orbit.job') : this.job.label,
      ...this.journal.combatTotals(), report: this.journal.finish(),
    };
    if (bombFailure) this.result.bombFailure = bombFailure;
  }

  private retireUnfiredShots(): void {
    for (const player of this.crew.members) {
      if (player.weaponCycle.mode === 'answering') player.weaponCycle = { mode: 'rearming', readyAt: this.time };
    }
  }

  private emit(event: Omit<GameEvent, 'id'>, id = ++this.serial): void {
    this.events.push({ id, ...event });
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }
}
