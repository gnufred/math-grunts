import {
  AdditiveBlending, AmbientLight, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage,
  Float32BufferAttribute, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, PerspectiveCamera, RingGeometry, Scene, Vector3, WebGLRenderer,
} from 'three';
import { EarthVictoryScene } from './earth/victory-scene.ts';
import { flightHull, FLIGHT_SHIP_SCALE } from './ships/flight-hull.ts';
import { OrbitScene } from './earth/orbit-scene.ts';
import { OrbitMissile, ORBIT_MISSILE_HIT } from './earth/missile.ts';
import { OrbitalPatrol } from './earth/orbit-models.ts';
import { SALVAGE_GOLD } from '../shared/orbit-salvage.ts';
import { enemyFlightOffset, firesOrbitMissiles } from '../shared/enemy-flight.ts';
import { clamp, PILOTS, pilotCanFly } from '../shared/model.ts';
import type { DebrisImpact, EnemyKind, GameEvent, PickupResult, PickupView, PilotId, ShieldPickup, Snapshot, WeaponFire } from '../shared/model.ts';
import { angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_SHIP_RADIUS, MAGNETIC_SPEED, magneticBendX, magneticHullRadius, magneticPoint, magneticRoundness } from '../shared/magnetic-track.ts';
import type { MagneticRacerView, MagneticSection } from '../shared/magnetic-track.ts';
import { PICKUP_DETAILS } from '../game/pickups.ts';
import { BOMB, bombDropPosition } from '../shared/math-bomb.ts';
import type { BombBlast, BombPickup } from '../shared/math-bomb.ts';
import { GALLERY_POWER_DOWN_COLOR, GALLERY_POWER_UP_COLOR } from '../shared/gallery-math.ts';
import { FlightEffects } from './effects.ts';
import { bombPodMesh, debrisMesh, enemyMesh, pickupMesh } from './meshes.ts';
import { releaseModel } from './release-model.ts';
import { shipMesh } from './ships/models.ts';
import { Spacesuit, SPACESUIT_MUZZLE } from './ships/spacesuits.ts';
import { CrewLaunchScene } from './opening/crew-launch-scene.ts';
import { FORWARD_SPEED, trackDistance, trackSpeed } from '../shared/flight-path.ts';
import { flightSection, FLIGHT_CENTER_Y, railX, trackLandmarks } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';
import { sideTurnBlend } from '../shared/side-shooter.ts';
import { TunnelTrack } from './tunnel.ts';
import { lightColor, TunnelScenery } from './tunnel-scenery.ts';
import { WingmateLayer } from './wingmate-layer.ts';
import { PICKUP_CUE_MAX_AGE } from './weapon-feedback.ts';
import { pickupIconTexture } from './pickup-icons.ts';
import { placeShieldOrb, ShieldOrbLayer } from './shield-orb-layer.ts';
import { MagneticMotion } from './magnetic-motion.ts';
import { MagneticField } from './magnetic-field.ts';
import { MagneticScenery } from './magnetic-scenery.ts';
import { MineMesh } from './mine-mesh.ts';
import { RepoClampMesh, SawMesh } from './navigation-hazard-meshes.ts';
import { hazardSweepProgress, isLooseDebris } from '../shared/obstacles.ts';
import { SideShooterScene, turnSideCamera } from './side-shooter-scene.ts';
import { MATH_BOOST_THRUST, observedSprintThrottle } from './sprint-propulsion.ts';
import type { SprintPropulsion } from './sprint-propulsion.ts';
import { BOSS_INTRO_SECONDS, bossIntroHoldsRail, isMathBoss } from '../shared/boss-encounters.ts';
import { BossHull } from './boss-meshes.ts';
import { SPIDER_CELL_ID } from '../shared/sprint-spider.ts';
import { shipBreakupSeconds } from './ship-loss.ts';
import type { ShipLoss } from './ship-loss.ts';
import {
  blasterStyle, BOSS_FIRE, EnemyCharge, ENEMY_FIRE, mathFireStyle, recoilOffset, TOWARD_CREW, TOWARD_PATROL,
} from './weapon-effects.ts';
import type { Recoil, WeaponFrame, WeaponStyle } from './weapon-effects.ts';

const PREVIEW_X = 3.8;
const DUST_COUNT = 34;
const FEED_DELAY = 0.055;
const PICKUP_HEIGHT = FLIGHT_CENTER_Y + 0.22;
const COMMS_SPEED = 7.5;
const COMMS_VISIBILITY = 68;
const FLIGHT_VISIBILITY = 128;
const DEBRIS_EFFECT_MAX_AGE = 0.45;
const WEAPON_EFFECT_MAX_AGE = 0.36;
const FAST_MATH_WINGMATE_SHOT_LENGTH = 32;
// The twin origins sit at the pods, blade roots, grabber tips, and split bow respectively.
const SHIP_MUZZLES: Record<PilotId, readonly [x: number, y: number, z: number]> = {
  vesper: [1.32, 0.32, -0.78],
  tali: [0.19, 0.09, -2.25],
  molt: [1.18, 0.02, -2.19],
  general: [0.96, 0.23, -2.32],
};
interface Ship {
  group: Group;
  hull: Group;
  propulsion: SprintPropulsion;
  pilot: PilotId;
  localX: number;
  lead: number;
  heading: number;
  roll: number;
  field?: MagneticField;
  recoil?: Recoil;
}

interface Hostile {
  group: Group;
  kind: EnemyKind;
  charge: EnemyCharge;
  missile?: OrbitMissile;
  recoil?: Recoil;
}

interface Pickup {
  group: Group;
  at: number;
  x: number;
  spottedAt: number;
}

function pickupKey(stageId: string, { x, at }: PickupView): string {
  return `${stageId}:${x}:${at}`;
}

function releaseShip(ship: Ship): void {
  if (ship.field) releaseModel(ship.field);
  releaseModel(ship.group);
}

function holdsCourseRail(state: Snapshot | null): boolean {
  return state?.phase === 'dialogue' && !state.dialogue?.opening && !state.earthVictory;
}

export class TunnelScene {
  private readonly renderer: WebGLRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly scene = new Scene();
  private readonly fastMathTarget = new Mesh(new RingGeometry(1.55, 1.62, 24), new MeshBasicMaterial({
    color: '#d3ef83', transparent: true, opacity: 0.82, depthWrite: false,
  }));
  private readonly camera = new PerspectiveCamera(65, 1, 0.12, 170);
  private readonly appearance = new TunnelScenery();
  private readonly track = new TunnelTrack(this.appearance);
  private readonly coastingTrack = new TunnelTrack(this.appearance);
  private magneticScenery = new MagneticScenery();
  private magneticPreview = new MagneticScenery();
  private readonly magneticMotion = new MagneticMotion();
  private readonly sideScene = new SideShooterScene();
  private readonly courseObjects = new Group();
  private readonly ships = new Map<string, Ship>();
  private readonly enemies = new Map<number, Hostile>();
  private readonly pickups = new Map<string, Pickup>();
  private readonly bombPod = bombPodMesh();
  private readonly bombCharge = pickupMesh('bomb');
  private readonly shieldOrbs = new ShieldOrbLayer();
  private readonly obstacles = new Map<number, Group>();
  private readonly effects = new FlightEffects();
  private readonly wingmates: WingmateLayer;
  private readonly hangar = new Group();
  private readonly fogColor = new Color('#392930');
  private readonly fog = new Fog(this.fogColor, 14, FLIGHT_VISIBILITY);
  private readonly desiredFog = new Color('#392930');
  private readonly gaze = new Vector3(0, 0.7, -24);
  private readonly streaks = new Float32BufferAttribute(new Float32Array(DUST_COUNT * 6), 3).setUsage(DynamicDrawUsage);
  private readonly dustMaterial = new LineBasicMaterial({
    color: '#b8aeb7', vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false,
  });
  private state: Snapshot | null = null;
  private marks: Landmarks = [];
  private receivedAt = 0;
  private lastFrame = 0;
  private launchScene?: CrewLaunchScene;
  private orbitScene?: OrbitScene;
  private victoryScene?: EarthVictoryScene;
  private victoryReceivedAt = 0;
  private victoryAge = 0;
  private launchReceivedAt = 0;
  private launchAge = 0;
  private introReceivedAt = 0;
  private needsDraw = true;
  private renderedTime = 0;
  private lastEvent = 0;
  private lastRun: string | null = null;
  private wreckFocus: { point: Vector3; until: number } | null = null;
  private selection = 0;
  private baseFov = 65;
  private sprintLens = 0;
  private dustDistance = 0;
  private sceneryOffset = 0;
  private readonly reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    canvas.dataset.renderer = 'webgl2';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene.background = this.fogColor;
    this.scene.fog = this.fog;
    this.camera.position.set(0, 3.7, 11.6);
    this.camera.lookAt(this.gaze);
    const light = new DirectionalLight('#f1b689', 2.25);
    light.position.set(5, 6, 5);
    const lights = [new HemisphereLight('#c3a9d8', '#372a3e', 1.5), new AmbientLight('#d9a593', 0.45), light];
    this.scene.add(...lights);
    this.wingmates = new WingmateLayer(this.scene.fog, lights);
    this.hangar.add(shipMesh('vesper'));
    this.fastMathTarget.visible = false;
    this.bombPod.visible = this.bombCharge.visible = false;
    this.courseObjects.add(this.shieldOrbs.group, this.sideScene.group, this.fastMathTarget, this.bombPod, this.bombCharge);
    this.scene.add(this.hangar, this.track.group, this.coastingTrack.group, this.courseObjects,
      this.magneticScenery.group, this.magneticPreview.group, this.effects.group);
    this.makeDust();
    this.resize(canvas);
    new ResizeObserver(() => { this.resize(canvas); }).observe(canvas);
    canvas.addEventListener('webglcontextrestored', () => { this.needsDraw = true; });
    this.reduceMotion.addEventListener('change', () => { this.needsDraw = true; });
  }

  setLane(index: number): void {
    if (this.selection !== index) this.needsDraw = true;
    this.selection = index;
  }

  update(state: Snapshot | null, losses: readonly ShipLoss[] = [], focusId?: string, milliseconds = performance.now()): void {
    this.needsDraw = true;
    const now = milliseconds / 1000;
    const run = state?.runId ?? null;
    const newRun = run !== this.lastRun;
    if (newRun) {
      this.lastRun = run;
      this.lastEvent = 0;
      this.wreckFocus = null;
      this.renderedTime = state?.time ?? 0;
      this.launchAge = 0;
      this.sprintLens = 0;
      this.sceneryOffset = 0;
      this.track.setSceneryOffset(0);
      this.magneticScenery.sync(undefined);
      this.magneticPreview.sync(undefined);
      this.magneticMotion.sync(null, now);
      this.effects.clear();
      this.clearPickups();
    }
    const previousFork = this.state?.track.junctions.at(-1);
    const fork = state?.track.junctions.at(-1);
    // Older forks are fixed. The newest fork changes when it appears or
    // locks, even though each WebSocket packet contains a fresh track object.
    if (newRun || previousFork?.id !== fork?.id || previousFork?.route !== fork?.route) {
      this.marks = trackLandmarks(state?.track);
      this.track.setTrack(this.marks);
    }
    const sprints = state?.track.magneticSections ?? [];
    const section = sprints.at(-1);
    const preview = state?.track.magneticPreview;
    this.track.setMagneticSections(preview ? [...sprints, preview] : sprints);
    this.track.setSideGalleries(state?.track.sideGalleries?.map(gallery => gallery.station) ?? []);
    this.track.refreshScenery(this.appearance.sync(state, this.marks));
    this.sideScene.sync(state?.sideShooter ?? null);
    if (section && this.state?.track.magneticPreview?.station === section.station) {
      // The visible next room becomes active with its existing meshes.
      [this.magneticScenery, this.magneticPreview] = [this.magneticPreview, this.magneticScenery];
    }
    this.magneticScenery.sync(section);
    this.magneticPreview.sync(preview);
    if (state?.magneticRace && section && !section.connections?.fromPrevious &&
        section.station !== this.state?.track.magneticSections?.at(-1)?.station) {
      this.renderedTime = section.startAt;
    }
    this.magneticMotion.sync(state?.magneticRace && section ? { race: state.magneticRace, section, time: state.time } : null, now);
    const wasHeld = holdsCourseRail(this.state);
    const held = holdsCourseRail(state);
    if (state && held && (!wasHeld || newRun)) {
      const station = trackDistance(state.time, state.track);
      const { channel, profile } = flightSection(station, this.marks);
      // Scroll one cross-section from the held route. The real course keeps
      // its branches and hazards ready behind this view.
      this.coastingTrack.setCorridor(channel, profile, station);
    } else if (wasHeld && !held) {
      // Keep every nearby rib and light at its last visual position when the
      // scan of the real track resumes at the same race station.
      this.track.setSceneryOffset(this.sceneryOffset);
      this.coastingTrack.clearCells();
    }
    if (this.state?.time !== state?.time || this.state?.phase !== state?.phase || this.state?.paused !== state?.paused || wasHeld !== held) {
      this.receivedAt = now;
    }
    if (this.state?.bossIntro?.age !== state?.bossIntro?.age || this.state?.paused !== state?.paused) this.introReceivedAt = now;
    if (this.state?.dialogue?.opening?.age !== state?.dialogue?.opening?.age || this.state?.paused !== state?.paused) {
      this.launchReceivedAt = now;
    }
    if (state?.earthVictory?.age !== this.state?.earthVictory?.age || state?.paused !== this.state?.paused) {
      this.victoryReceivedAt = now;
    }
    if (!state?.earthVictory && this.state?.earthVictory) {
      this.victoryScene?.clear();
      this.victoryAge = 0;
      if (this.orbitScene) this.scene.add(this.orbitScene.group);
      delete this.canvas.dataset.victory;
    }
    if (state?.bombChallenge && !this.state?.bombChallenge) this.effects.cancelPickupTransfer(pickupIconTexture('bomb'));
    this.state = state;
    this.fastMathTarget.visible = false;
    this.syncEnemies(state);
    // Keep the previous model positions until this packet's bursts have an
    // origin, even when the last enemy also advanced the stage.
    for (const event of state?.events ?? []) {
      if (event.id > this.lastEvent) {
        this.effect(event, now);
        this.lastEvent = event.id;
      }
    }
    for (const [id, model] of this.enemies) {
      if (!state?.enemies.some(enemy => enemy.id === id)) {
        releaseModel(model.group);
        if (model.missile) releaseModel(model.missile);
        this.enemies.delete(id);
      }
    }
    if (state) for (const loss of losses) this.breakShip(state, loss, now, loss.id === focusId);
    this.syncShips(state);
    this.syncPickups(state, now);
    this.shieldOrbs.sync(state?.shieldOrbs ?? []);
    this.canvas.dataset.shieldOrbs = String(state?.shieldOrbs.length ?? 0);
    this.syncDebris(state);
  }

  draw(milliseconds: number, shake: number, throttle: number): void {
    const state = this.state;
    // The preview canvas owns the motion in the crew bay. During a team pause
    // the same world frame can stay on screen until state or size changes.
    const still = state ? state.paused || state.phase === 'lobby' : this.reduceMotion.matches;
    if (still && !this.needsDraw) return;
    this.needsDraw = false;
    const now = milliseconds / 1000;
    const dt = this.lastFrame ? clamp(now - this.lastFrame, 0, 0.075) : 1 / 60;
    this.lastFrame = now;
    if (state?.earthVictory) {
      const victory = state.earthVictory;
      this.orbitScene ??= new OrbitScene();
      this.victoryScene ??= new EarthVictoryScene();
      const elapsed = victory.age + (state.paused ? 0 : clamp(now - this.victoryReceivedAt, 0, 0.075));
      this.victoryAge = state.paused ? victory.age : Math.max(this.victoryAge, elapsed);
      const act = victory.departureAt === undefined ? 'defeat' : 'departure';
      if (this.canvas.dataset.victory !== act) this.canvas.dataset.victory = act;
      this.victoryScene.draw(this.renderer, state, victory, this.victoryAge, dt, this.camera.aspect,
        this.orbitScene, this.marks, this.reduceMotion.matches);
      return;
    }
    const launch = state?.dialogue?.opening;
    if (launch) {
      this.launchScene ??= new CrewLaunchScene();
      const elapsed = launch.age + (state.paused ? 0 : clamp(now - this.launchReceivedAt, 0, 0.075));
      this.launchAge = state.paused ? launch.age : Math.min(launch.duration, Math.max(this.launchAge, elapsed));
      this.launchScene.draw(this.renderer, this.camera.aspect, this.launchAge, this.reduceMotion.matches);
      const level = String(launch.level);
      if (this.canvas.dataset.opening !== level) this.canvas.dataset.opening = level;
      return;
    }
    if (this.canvas.dataset.opening) delete this.canvas.dataset.opening;
    const atBay = !state || state.phase === 'lobby';
    const held = holdsCourseRail(state);
    const flightTime = this.flightTime(now, dt);
    const racers = this.magneticMotion.sample(now);
    const me = state?.players.find(player => player.id === state.selfId && player.connected);
    const holdWreck = this.wreckFocus && now < this.wreckFocus.until;
    const localRacer = me && (pilotCanFly(me) || holdWreck) ? racers.find(racer => racer.id === me.id) : undefined;
    const follow = localRacer ?? racers.find(racer => racer.id === state?.leaderId) ?? racers.at(0);
    const section = state?.track.magneticSections?.at(-1);
    const sprinting = follow && section ? { follow, section, contact: magneticRoundness(follow.distance, section.connections) } : null;
    const intro = state?.bossIntro;
    const heldIntro = bossIntroHoldsRail(intro?.kind);
    // Sample a moving reveal on the same interpolated clock as its tunnel and boss model.
    const introAge = intro ? heldIntro ? intro.age + (state.paused ? 0 : clamp(now - this.introReceivedAt, 0, 0.07)) :
      Math.max(0, flightTime - (state.time - intro.age)) : 0;
    const reel = intro ? clamp(introAge / intro.duration, 0, 1) : 1;
    const cinematic = intro && !this.reduceMotion.matches ? Math.sin(Math.PI * reel) ** 2 : 0;
    const distance = sprinting ? sprinting.section.station + sprinting.follow.distance :
      atBay ? 2.2 : trackDistance(flightTime, state.track);
    const speed = state?.phase === 'flying' ? (follow?.speed ?? trackSpeed(flightTime, state.track)) : FORWARD_SPEED;
    const scenerySpeed = held || state?.bombChallenge ? COMMS_SPEED * (this.reduceMotion.matches ? 0.5 : 1) : heldIntro ? 2 : speed;
    const boost = follow ? clamp((speed - MAGNETIC_SPEED.cruise) / (MAGNETIC_SPEED.boost - MAGNETIC_SPEED.cruise), 0, 1) :
      clamp((speed / FORWARD_SPEED - 1) / 2.8, 0, 1);
    const magneticRace = state?.phase === 'flying' ? state.magneticRace : null;
    const mathThrust = localRacer && localRacer.mathBoost > 0 && localRacer.penalty === 0 && throttle >= 0;
    const sprintThrottle = magneticRace?.phase === 'racing' && me && pilotCanFly(me) && localRacer ?
      (mathThrust ? MATH_BOOST_THRUST : throttle) : 0;
    const lensTarget = sprintThrottle * (sprintThrottle < 0 ? 2.8 : 3.4);
    if (this.reduceMotion.matches) this.sprintLens = 0;
    else if (!state?.paused) this.sprintLens += (lensTarget - this.sprintLens) * -Math.expm1(-10 * dt);
    // Speed cues change the lens only. The camera and craft still use the
    // same stations, collision line, and magnetic orbit.
    const fov = this.baseFov + (this.reduceMotion.matches ? 0 : this.sprintLens + (sprinting ? 0 : 6 * boost)) - 4.8 * cinematic;
    const center = railX(distance, this.marks) + (sprinting ? magneticBendX(sprinting.section.bends, sprinting.follow.distance) : 0);
    const side = state?.sideShooter;
    const sideAge = state?.stage ? flightTime - (state.time - state.stage.age) : 0;
    const sideMix = side ? sideTurnBlend(sideAge, state.track.sideGalleries?.at(-1)?.connections) : 0;

    const ahead = held ? center : railX(distance + 16, this.marks) +
      (sprinting ? magneticBendX(sprinting.section.bends, sprinting.follow.distance + 16) : 0);
    this.aimCamera(atBay, held, now, dt, center, ahead, fov, follow?.angle ?? 0, sprinting?.contact ?? 0, sideMix, cinematic);
    const orbit = !atBay && state.track.orbit === true;
    const far = orbit ? 284 : 170;
    if (this.camera.far !== far) {
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
    this.setFog(distance, held, dt, sideMix, orbit);
    if (orbit) {
      if (!this.orbitScene) {
        this.orbitScene = new OrbitScene();
        this.scene.add(this.orbitScene.group);
      }
      this.scene.background = this.orbitScene.background;
      this.orbitScene.draw(state, this.camera, distance, this.marks, flightTime, this.reduceMotion.matches, held);
    } else this.scene.background = this.fogColor;
    if (this.orbitScene) this.orbitScene.group.visible = orbit;
    this.track.group.visible = !held && !orbit;
    this.coastingTrack.group.visible = held && !orbit;
    this.courseObjects.visible = !atBay && !held && !sprinting;
    this.magneticScenery.group.visible = this.magneticPreview.group.visible = !atBay && !held;
    if (held) {
      this.sceneryOffset += scenerySpeed * dt;
      if (!orbit) this.coastingTrack.draw(distance + this.sceneryOffset);
    } else {
      if (!orbit) this.track.draw(distance);
      this.magneticScenery.draw(distance, flightTime, this.reduceMotion.matches, section && magneticRace ? {
        elapsed: Math.min(magneticRace.elapsed, Math.max(0, flightTime - section.startAt - MAGNETIC_ENTRY_SECONDS)),
        mathCue: magneticRace.mathCue, angle: follow?.angle,
      } : undefined);
      this.magneticPreview.draw(distance, flightTime, this.reduceMotion.matches);
    }
    this.dustDistance += scenerySpeed * dt;
    this.drawDust(center, (atBay ? 0.035 : held ? 0.25 : 0.32) * (1 - 0.7 * sideMix), boost);
    this.hangar.visible = atBay;
    if (atBay) this.drawHangar(now, dt);
    else if (sprinting) {
      this.drawMagneticShips(state, racers, sprinting.follow, sprinting.section, now, state.paused ? 0 : dt, shake, sprintThrottle);
    } else {
      this.drawShips(state, distance, speed, now, dt, shake, sideMix);
      if (cinematic > 0) this.poseSquad(cinematic);
      if (!held) {
        this.drawEnemies(state, distance, flightTime, now, introAge, reel);
        this.drawPickups(state, distance, now);
        this.shieldOrbs.draw(state, flightTime, distance, this.marks);
        this.drawMathBomb(state, flightTime, distance, now);
        this.drawDebris(state, distance, flightTime);
        if (side) this.sideScene.draw(side, distance, center, flightTime, state.time, now, this.reduceMotion.matches);
      }
    }
    this.effects.draw(now, distance);
    this.renderer.render(this.scene, this.camera);
    if (!atBay) this.wingmates.draw(this.renderer, this.camera);
  }

  private flightTime(now: number, dt: number): number {
    if (!this.state) return 0;
    if (this.state.paused) return this.renderedTime;
    if (this.state.bombChallenge || bossIntroHoldsRail(this.state.bossIntro?.kind)) {
      this.renderedTime = this.state.time;
      return this.renderedTime;
    }
    if (this.state.phase !== 'flying') {
      this.renderedTime = this.state.time;
      return this.renderedTime;
    }
    // A held arrow, answer, and room ticks can all send snapshots. Sampling
    // slightly behind the race clock lets the scene advance through their
    // timing jitter without moving the tunnel backward on packet arrival.
    const lock = this.state.track.junctions.findLast(junction => junction.route === null)?.lockAt ?? Infinity;
    // The local rail can move independently through the sprint. On the way
    // out, anchor the regular camera to the exact shared turnout station.
    const exit = this.state.track.magneticSections?.at(-1)?.exitAt;
    if (!this.state.magneticRace && exit != null) this.renderedTime = Math.max(exit, this.renderedTime);
    const estimate = Math.min(lock, this.state.time + clamp(now - this.receivedAt, 0, 0.085) - FEED_DELAY);
    const gap = Math.max(0, estimate - this.renderedTime);
    this.renderedTime += Math.min(gap, dt * clamp(1 + (gap - dt) * 8, 0.65, 2.2));
    return this.renderedTime;
  }

  private aimCamera(atBay: boolean, held: boolean, now: number, dt: number, center: number, ahead: number,
    fov: number, angle: number, contact: number, sideMix: number, cinematic: number): void {
    // Keep the squad above the answer console and touch controls on narrow screens.
    const narrowFastMath = this.state?.flightMode === 'fast-math' && this.camera.aspect < 0.68;
    const y = (narrowFastMath ? 1.87 : 3.52) + Math.sin(now * 1.45) * (held ? 0.085 : 0.032);
    const orbit = magneticPoint(angle, 2.45);
    // Frame the wall contact below the hull, with room for the sprint HUD.
    const aim = magneticPoint(angle, 3.8);
    this.camera.position.set(center + orbit.x * contact + cinematic * 0.47, y + (orbit.y - y) * contact + cinematic * 0.54, 11.6);
    const target = new Vector3(atBay ? 0 : center + (ahead - center) * 0.69 + aim.x * contact,
      0.68 + (aim.y - 0.68) * contact + cinematic * 0.68, -24);
    if (sideMix > 0) turnSideCamera(this.camera, target, center, sideMix, fov);
    if (this.wreckFocus && now >= this.wreckFocus.until) this.wreckFocus = null;
    if (this.wreckFocus) {
      target.copy(this.wreckFocus.point);
      target.y += 0.4;
    }
    const cameraEase = this.wreckFocus && this.reduceMotion.matches ? 1 : 1 - Math.exp(-7 * dt);
    this.gaze.lerp(target, cameraEase);
    const roll = this.reduceMotion.matches ? 0 : angleBetween(0, angle) * contact;
    this.camera.up.set(-Math.sin(roll), Math.cos(roll), 0);
    this.camera.lookAt(this.gaze);
    if (Math.abs(this.camera.fov - fov) > 0.005) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }

  private setFog(distance: number, held: boolean, dt: number, sideMix: number, orbit: boolean): void {
    const { channel } = flightSection(distance, this.marks);
    if (orbit) this.desiredFog.set('#080f25');
    else lightColor(this.desiredFog, this.appearance.lightAt(distance, channel), 'fog');
    this.fogColor.lerp(this.desiredFog, 1 - Math.exp(-2.2 * dt));
    this.fog.color.copy(this.fogColor);
    const range = orbit ? 195 : held ? COMMS_VISIBILITY : FLIGHT_VISIBILITY;
    this.fog.near = 14 + sideMix * 13;
    this.fog.far += (range - this.fog.far) * (1 - Math.exp(-3.2 * dt));
  }

  private drawHangar(now: number, dt: number): void {
    const position = this.camera.aspect < 0.9 ? 1.35 : PREVIEW_X;
    const targetX = position + (this.selection - 1) * 1.1;
    const reduced = this.reduceMotion.matches;
    const ease = reduced ? 1 : 1 - Math.exp(-5.4 * dt);
    this.hangar.position.x += (targetX - this.hangar.position.x) * ease;
    this.hangar.position.y = 1.24 + (reduced ? 0 : Math.sin(now * 1.08) * 0.15);
    this.hangar.position.z = 0.91;
    this.hangar.rotation.set(-0.08, reduced ? -0.59 : -0.59 + Math.sin(now * 0.54) * 0.11,
      reduced ? 0 : Math.sin(now * 0.95) * 0.074);
    this.hangar.scale.setScalar(this.camera.aspect < 0.9 ? 0.85 : 1.33);
  }

  private resize(canvas: HTMLCanvasElement): void {
    this.needsDraw = true;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.baseFov = this.camera.aspect < 0.9 ? 76 : 65;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  private syncShips(state: Snapshot | null): void {
    const active = state?.runId ? state.players.filter(pilotCanFly) : [];
    const ids = new Set(active.map(player => player.id));
    const distance = trackDistance(state?.time ?? 0, state?.track);
    const center = railX(distance, this.marks);
    for (const player of active) {
      const parent = player.id === state?.selfId ? this.scene : this.wingmates.ships;
      this.addShip(player.id, player.pilot, center, player.x, FLIGHT_CENTER_Y + player.y, parent, player.inSpacesuit);
    }
    for (const [id, model] of this.ships) {
      if (!ids.has(id)) {
        releaseShip(model);
        this.ships.delete(id);
      }
    }
    this.canvas.dataset.ships = String(this.ships.size);
    this.canvas.dataset.spacesuits = String(active.filter(player => player.inSpacesuit).length);
  }

  private breakShip(state: Snapshot, loss: ShipLoss, time: number, focus: boolean): void {
    const ship = this.ships.get(loss.id);
    let hull = ship?.hull;
    if (ship) releaseModel(ship.propulsion);
    if (!hull) {
      const player = state.players.find(member => member.id === loss.id);
      if (!player) return;
      // A room may publish a reconnect and a fatal hit in the same snapshot.
      hull = shipMesh(player.pilot);
      hull.scale.setScalar(FLIGHT_SHIP_SCALE);
      const distance = trackDistance(state.time, state.track);
      hull.position.set(railX(distance, this.marks) + player.x, FLIGHT_CENTER_Y + player.y, 0);
    }
    const reduced = this.reduceMotion.matches;
    const point = this.effects.destroyShip(hull, time, loss.seed, reduced);
    if (focus) this.wreckFocus = { point, until: time + shipBreakupSeconds(reduced) };
  }

  private addShip(id: string, pilot: PilotId, rail: number, x: number, y: number, parent: Group | Scene,
    inSpacesuit: boolean): void {
    const current = this.ships.get(id);
    const composited = parent === this.wingmates.ships;
    if (current?.pilot === pilot && current.group.parent === parent) {
      if ((current.hull instanceof Spacesuit) !== inSpacesuit) {
        // Keep the smoothed rail position and magnetic angle at ejection.
        releaseModel(current.hull);
        const { hull, propulsion } = flightHull(pilot, inSpacesuit, composited);
        current.hull = hull;
        current.propulsion = propulsion;
        current.group.add(hull);
      }
      return;
    }
    if (current) releaseShip(current);
    const model = flightHull(pilot, inSpacesuit, composited);
    const group = new Group().add(model.hull);
    group.position.set(rail + x, y, 0);
    this.ships.set(id, { group, ...model, pilot, localX: x, lead: 0, heading: rail + x, roll: 0 });
    parent.add(group);
  }

  private drawShips(state: Snapshot, distance: number, speed: number, now: number, dt: number, shake: number, sideMix: number): void {
    for (const ship of this.ships.values()) if (ship.field) ship.field.visible = false;
    const gallery = state.sideShooter;
    const snapshotRail = railX(trackDistance(state.time, state.track), this.marks);
    const ease = 1 - Math.exp(-(gallery ? 29 : 13) * dt);
    for (const player of state.players) {
      const ship = this.ships.get(player.id);
      if (!ship) continue;
      // The gallery lets every pilot slide forward or back on that rail.
      const y = FLIGHT_CENTER_Y + player.y;
      const lead = gallery?.pilots.find(pose => pose.id === player.id)?.lead ?? 0;
      ship.lead = gallery ? ship.lead + (lead - ship.lead) * ease : 0;
      const rail = railX(distance + ship.lead, this.marks);
      const holdsHeading = player.connected && !gallery;
      const x = holdsHeading ? player.x + (snapshotRail - rail) : player.x;
      // Smooth a human ship in world space so the rendered rail cannot pull it around a bend.
      if (holdsHeading) ship.localX = ship.group.position.x - rail;
      ship.roll += (player.roll - ship.roll) * (this.reduceMotion.matches ? 1 : 1 - Math.exp(-34 * dt));
      this.positionShip(ship, rail, x, y, -ship.lead, dt, ease, ship.roll);
      ship.hull.rotation.set(0, 0, ship.roll);
      ship.hull.position.set(0, 0, 0);
      if (ship.hull instanceof Spacesuit) {
        ship.propulsion.drawCruise(now, this.reduceMotion.matches, clamp(speed / FORWARD_SPEED - 0.7, 0, 1));
      } else ship.propulsion.hide();
      if (player.id === state.selfId) {
        // The hull can jolt without moving the rail position, aim, or camera.
        ship.hull.position.set(shake * 0.34 * (1 - sideMix), Math.abs(shake) * 0.10, shake * 0.24 * sideMix);
        ship.hull.rotation.z -= shake * 0.13;
      }
      ship.hull.position.z += recoilOffset(ship.recoil, now, this.reduceMotion.matches);
    }
  }

  private drawMagneticShips(state: Snapshot, racers: readonly MagneticRacerView[], follow: MagneticRacerView,
    section: MagneticSection, now: number, dt: number, shake: number, localThrottle: number): void {
    const racing = state.phase === 'flying' && state.magneticRace?.phase === 'racing';
    for (const player of state.players) {
      const ship = this.ships.get(player.id);
      const racer = racers.find(candidate => candidate.id === player.id);
      if (!ship) continue;
      if (!racer) {
        if (ship.field) ship.field.visible = false;
        continue;
      }
      const contact = this.positionMagneticShip(ship, player, section, follow.distance, racer);
      ship.roll = racer.roll;
      // The wall contact and camera follow the orbit. Only the hull rolls and lifts
      // inward to leave room for the wing nearest the curved wall.
      ship.hull.position.set(0, (MAGNETIC_SHIP_RADIUS - magneticHullRadius(ship.roll, player.inSpacesuit)) * contact, 0);
      ship.hull.rotation.z = ship.roll;
      const local = player.id === state.selfId;
      const throttle = local ? localThrottle : racing ? observedSprintThrottle(racer) : 0;
      ship.propulsion.drawSprint(now, dt, this.reduceMotion.matches, throttle);
      if (local) {
        ship.hull.position.x = shake * 0.34;
        ship.hull.position.y += Math.abs(shake) * 0.10;
        ship.hull.rotation.z -= shake * 0.13;
      }
      if (!ship.field) {
        // Draw the field against world depth for both seats. The translucent
        // wingmate pass composites the hull alone, without darkening its glow.
        ship.field = new MagneticField(local ? 1 : 0.54);
        this.scene.add(ship.field);
      }
      ship.field.draw(ship.group, ship.hull, contact, now, this.reduceMotion.matches, player.inSpacesuit);
    }
  }

  private positionMagneticShip(ship: Ship, player: { x: number; y: number }, section: MagneticSection, observer: number,
    { angle, distance }: MagneticRacerView): number {
    const contact = magneticRoundness(distance, section.connections);
    const bend = magneticBendX(section.bends, distance);
    const rail = railX(section.station + distance, this.marks) + bend;
    const point = magneticPoint(angle, MAGNETIC_SHIP_RADIUS);
    const freeY = FLIGHT_CENTER_Y + player.y;
    ship.localX = player.x + (point.x - player.x) * contact;
    const model = ship.group;
    model.position.set(rail + ship.localX, freeY + (point.y - freeY) * contact, observer - distance);
    const heading = -Math.atan2(magneticBendX(section.bends, distance + 2) - magneticBendX(section.bends, distance - 2), 4);
    model.rotation.set(0, heading, angleBetween(0, angle) * contact);
    ship.heading = model.position.x;
    return contact;
  }

  private positionShip(ship: Ship, rail: number, x: number, y: number, z: number, dt: number, ease: number, roll = 0): void {
    const model = ship.group;
    // Smooth personal steering in rail coordinates. Smoothing world X as
    // well would make the hull lag behind the chamber on the boosted turn.
    ship.localX += (x - ship.localX) * ease;
    model.position.x = rail + ship.localX;
    model.position.y += (y - model.position.y) * ease;
    model.position.z = z;
    const turn = clamp((model.position.x - ship.heading) * -0.045 / Math.max(dt, 0.01), -0.53, 0.53);
    model.rotation.z += (turn * Math.cos(roll) - model.rotation.z) * ease;
    // The ships face negative Z, so positive pitch lifts the nose as they climb.
    const pitch = clamp((y - model.position.y) * 0.36, -0.18, 0.18);
    model.rotation.x += (pitch - model.rotation.x) * ease;
    ship.heading = model.position.x;
  }

  private syncEnemies(state: Snapshot | null): void {
    if (!state) return;
    const station = trackDistance(state.time, state.track);
    for (const enemy of state.enemies) {
      if (this.enemies.has(enemy.id)) continue;
      const group = enemyMesh(enemy.kind);
      const { x, y, depth } = enemyFlightOffset(enemy, state.time);
      group.position.set(railX(station + depth, this.marks) + x, FLIGHT_CENTER_Y + y, -depth);
      group.scale.setScalar(0.35);
      const charge = new EnemyCharge(enemy.kind);
      group.add(charge);
      const missile = firesOrbitMissiles(enemy.kind) ? new OrbitMissile() : undefined;
      if (missile) this.courseObjects.add(missile);
      this.enemies.set(enemy.id, { group, kind: enemy.kind, charge, missile });
      this.courseObjects.add(group);
    }
  }

  private poseSquad(amount: number): void {
    for (const [index, ship] of [...this.ships.values()].entries()) {
      const side = index % 2 ? -1 : 1;
      const hull = ship.hull;
      // Fan out through the reveal and ease back onto the authoritative rail.
      hull.position.x = side * amount * 0.24;
      hull.position.y += (0.32 - index * 0.09) * amount;
      hull.position.z += index * 0.46 * amount;
      hull.rotation.x = -0.13 * amount;
      hull.rotation.z += side * 0.23 * amount;
    }
  }

  private drawEnemies(state: Snapshot, distance: number, time: number, now: number, introAge: number, reel: number): void {
    this.fastMathTarget.visible = false;
    for (const enemy of state.enemies) {
      const model = this.enemies.get(enemy.id);
      if (!model) continue;
      const { group } = model;
      const { kind } = enemy;
      const boss = isMathBoss(kind);
      const reduced = this.reduceMotion.matches;
      const reveal = state.bossIntro?.enemyId === enemy.id;
      const remaining = reveal && !reduced ? (1 - reel) ** 2 : 0;
      const flourish = reveal && !reduced ? Math.sin(Math.PI * reel) : 0;
      const bossAge = time - enemy.spawnedAt;
      const poseTime = boss ? (reveal ? introAge : bossAge + (bossIntroHoldsRail(kind) ? BOSS_INTRO_SECONDS : 0)) : time;
      const { x, y, depth, arrival } = enemyFlightOffset(enemy, time);
      group.position.set(railX(distance + depth, this.marks) + x + remaining * 1.8, FLIGHT_CENTER_Y + y + remaining * 1.4,
        -depth - 16 * remaining - recoilOffset(model.recoil, now, reduced));
      if (state.fastMath && enemy.id === state.question?.targetId) {
        this.fastMathTarget.visible = true;
        this.fastMathTarget.position.copy(group.position);
        this.fastMathTarget.position.z += 0.86;
      }
      group.rotation.x = -0.19 * remaining;
      group.rotation.z = (boss && reduced ? 0 : Math.sin(poseTime * 2.1 + enemy.id) * (boss ? 0.035 : 0.16)) + remaining * 0.23;
      group.rotation.y = (boss && reduced ? 0 : Math.sin(poseTime * 1.2 + enemy.id) * 0.18) - remaining * 0.72;
      const scale = (boss ? 1.50 : 1.24) * (0.36 + 0.64 * Math.sqrt(arrival));
      group.scale.setScalar(scale);
      const timeToFire = enemy.attackingIn + state.time - time;
      const charge = clamp(1 - timeToFire / (boss ? 1.20 : 0.68), 0, 1);
      model.charge.draw(reveal ? 0 : charge);
      if (group instanceof BossHull) group.draw(poseTime, enemy.phase, reveal ? 0.90 * flourish : charge, reduced);
      else if (group instanceof OrbitalPatrol) group.draw(bossAge, charge, reduced);
      if (model.missile) {
        const targetId = enemy.targetIds.includes(state.selfId) ? state.selfId : enemy.targetIds[0];
        const target = targetId ? this.ships.get(targetId)?.hull : undefined;
        const armed = timeToFire > 0 && timeToFire < 0.68 && !reveal && !reduced;
        const muzzle = armed ? model.charge.origins().at(0) : undefined;
        model.missile.draw(muzzle, armed ? target?.localToWorld(new Vector3(0, 0.29, -0.56)) : undefined,
          timeToFire, enemy.id % 2 ? -1 : 1);
      }
    }
  }

  private syncPickups(state: Snapshot | null, now: number): void {
    const stage = state?.stage;
    if (!state?.runId || !stage) return;
    for (const pickup of stage.pickups) {
      const gate = pickupKey(stage.id, pickup);
      if (this.pickups.has(gate) || pickup.at <= stage.age) continue;
      const group = pickupMesh(pickup.item?.kind ?? 'skip');
      this.pickups.set(gate, { group, x: pickup.x, at: state.time - stage.age + pickup.at, spottedAt: now });
      this.courseObjects.add(group);
    }
  }

  private drawPickups(state: Snapshot, distance: number, now: number): void {
    for (const [key, pickup] of this.pickups) {
      const station = trackDistance(pickup.at, state.track);
      const offset = distance - station;
      if (offset > 4) {
        releaseModel(pickup.group);
        this.pickups.delete(key);
        continue;
      }
      pickup.group.position.set(pickup.x + railX(station, this.marks), PICKUP_HEIGHT, offset);
      const arrival = 0.43 + clamp((now - pickup.spottedAt) * 1.8, 0, 0.57);
      const passing = 1 - clamp((offset - 1) / 3, 0, 1);
      pickup.group.scale.setScalar(arrival * passing);
    }
  }

  private drawMathBomb({ bombDrop, bombChallenge }: Snapshot, flightTime: number, distance: number, now: number): void {
    this.bombPod.visible = Boolean(bombDrop) && !bombChallenge;
    if (bombDrop && this.bombPod.visible) {
      placeShieldOrb(this.bombPod.position, bombDropPosition(bombDrop, flightTime), distance, this.marks);
      const age = Math.max(0, flightTime - bombDrop.releasedAt);
      this.bombPod.scale.setScalar(clamp(0.5 + age * 3, 0.5, 1));
      this.bombPod.rotation.y = this.reduceMotion.matches ? 0 : age * 2.8;
    }

    const pilot = bombChallenge && this.ships.get(bombChallenge.pilotId);
    this.bombCharge.visible = Boolean(pilot);
    if (bombChallenge && pilot) {
      this.bombCharge.position.copy(pilot.group.position);
      this.bombCharge.position.y += 0.78;
      this.bombCharge.position.z -= 1.65;
      this.bombCharge.scale.setScalar(0.42 + 0.20 * (1 - bombChallenge.remaining / BOMB.time));
      this.bombCharge.rotation.z = this.reduceMotion.matches ? 0 : now * 2;
    }
  }

  private clearPickups(): void {
    for (const { group } of this.pickups.values()) releaseModel(group);
    this.pickups.clear();
  }

  private syncDebris(state: Snapshot | null): void {
    const active = state?.debris ?? [];
    for (const obstacle of active) {
      if (this.obstacles.has(obstacle.id)) continue;
      const group = debrisMesh(obstacle);
      this.obstacles.set(obstacle.id, group);
      this.courseObjects.add(group);
    }
    for (const [id, group] of this.obstacles) {
      if (!active.some(obstacle => obstacle.id === id)) {
        releaseModel(group);
        this.obstacles.delete(id);
      }
    }
    this.canvas.dataset.debris = String(this.obstacles.size);
  }

  private drawDebris(state: Snapshot, distance: number, time: number): void {
    for (const obstacle of state.debris) {
      const group = this.obstacles.get(obstacle.id);
      if (!group) continue;
      const { station } = obstacle;
      group.position.set(obstacle.x + railX(station, this.marks), FLIGHT_CENTER_Y + obstacle.y, distance - station);
      const progress = 'sweep' in obstacle ? hazardSweepProgress(station - distance) : 1;
      if ('sweep' in obstacle) group.position.x += obstacle.sweep * (progress - 1);
      const reduced = this.reduceMotion.matches;
      if (group instanceof MineMesh) group.pulse(time, reduced);
      else if (group instanceof SawMesh) group.spin(time, reduced);
      else if (group instanceof RepoClampMesh) {
        group.position.y += (1 - progress) * 1.3;
        group.reach(progress, reduced);
      } else if (isLooseDebris(obstacle)) group.rotation.set(obstacle.id + time * 0.26, obstacle.id * 0.7 + time * 0.29, obstacle.id * 0.5);
    }
  }

  private makeDust(): void {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.streaks);
    const colors = new Float32Array(DUST_COUNT * 6);
    for (let index = 0; index < DUST_COUNT; index++) {
      colors.set([0, 0, 0, 0.42, 0.39, 0.43], index * 6);
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    const dust = new LineSegments(geometry, this.dustMaterial);
    dust.frustumCulled = false;
    this.scene.add(dust);
  }

  private drawDust(center: number, opacity: number, boost: number): void {
    // Glints travel at the same rate as the tunnel shown in the cockpit.
    this.dustMaterial.opacity = opacity;
    for (let index = 0; index < DUST_COUNT; index++) {
      const x = center + Math.sin(index * 17.73) * 8.3;
      const y = Math.cos(index * 8.24) * 2.95 + 0.62;
      const depth = ((index * 7.61 + this.dustDistance * (0.91 + (index % 4) * 0.09)) % 92) - 78;
      const length = Math.min(1, (depth + 78) * 0.11, (14 - depth) * 0.18);
      this.streaks.setXYZ(index * 2, x, y, depth - length * (1.26 + 2.4 * boost));
      this.streaks.setXYZ(index * 2 + 1, x, y, depth);
    }
    this.streaks.needsUpdate = true;
  }

  private effect(event: GameEvent, time: number): void {
    if (event.fire) {
      this.playWeapon(event, event.fire, time);
      return;
    }
    const state = this.state;
    const hostile = event.enemyId === undefined ? undefined : this.enemies.get(event.enemyId);
    const ship = event.actorId ? this.ships.get(event.actorId)?.group.position : undefined;
    const target = event.targetId ? this.ships.get(event.targetId)?.group.position : undefined;
    if (event.pickup) this.playPickup(event.pickup, ship, time, event.id, event.actorId === state?.selfId);
    if (event.bombPickup) this.playBombPickup(event.bombPickup, ship, time, event.id);
    if (event.shieldPickup) this.playShieldPickup(event.shieldPickup, ship, time, event.id);
    if (event.orbitalSalvage && state && state.time - event.orbitalSalvage.at < PICKUP_CUE_MAX_AGE) {
      const rail = trackDistance(this.renderedTime, state.track);
      const contact = placeShieldOrb(new Vector3(), event.orbitalSalvage, rail, this.marks);
      this.effects.burst(contact, 1.26, ['#fff0c1', SALVAGE_GOLD, '#b87544'], time, event.id, rail);
    }
    const galleryPickup = event.galleryPickup;
    if (galleryPickup && state?.sideShooter && state.time - galleryPickup.at < PICKUP_CUE_MAX_AGE) {
      const rail = trackDistance(this.renderedTime, state.track);
      const contact = placeShieldOrb(new Vector3(), { ...galleryPickup, x: 0 }, rail, this.marks);
      const color = galleryPickup.upgrade ? GALLERY_POWER_UP_COLOR : GALLERY_POWER_DOWN_COLOR;
      this.effects.burst(contact, 1.1, ['#fff0d6', color, color, '#a79183'], time, event.id, rail);
    }
    if (event.debrisImpact) this.playDebrisImpact(event.debrisImpact, time, event.id);
    if (event.type === 'race-bump' && this.state?.magneticRace?.phase === 'racing') {
      const contact = ship && target ? ship.clone().lerp(target, 0.5) : ship ?? target;
      if (contact) this.effects.burst(contact, 0.78, ['#fff0c8', '#ffbc73', '#b87854'], time, event.id);
    }
    if (event.type === 'spacesuit-down' && target) {
      this.effects.burst(target, 0.72, ['#fff0c8', '#ffbc73', '#b87854'], time, event.id);
    }
    if (event.type === 'impact' && target && !event.debrisImpact) {
      if ((event.source === 'bomb' || event.targetId !== state?.selfId) &&
          state?.players.some(player => player.id === event.targetId && player.shield > 0)) {
        const strength = event.source === 'wall' ? 0.85 : event.source === 'debris' ? 1.6 : 2.65;
        this.effects.burst(target, strength, event.source === 'bomb' ? 'backblast' : 'fire', time, event.id);
      }
    }
    if (event.type === 'destroy' && event.source !== 'bomb') {
      const wreck = event.wreckPosition;
      if (wreck && this.state) {
        const railAt = trackDistance(this.renderedTime, this.state.track);
        const destroyAt = placeShieldOrb(new Vector3(), wreck, railAt, this.marks);
        this.explodeEnemy(destroyAt, event.enemyKind, time, event.id, railAt);
      } else if (hostile) {
        this.explodeEnemy(hostile.group.position, hostile.kind, time, event.id);
      }
    }
    if (event.type === 'boss-phase' && event.reaction && state && state.time - event.reaction.at < 0.58) {
      const railAt = trackDistance(this.renderedTime, state.track);
      const origin = event.hitPosition ? placeShieldOrb(new Vector3(), event.hitPosition, railAt, this.marks) : hostile?.group.position;
      if (origin) this.effects.burst(origin, 2.28, ['#ebffff', SHIELD_ORB_COLOR, '#3e95a9'], time, event.id,
        event.hitPosition ? railAt : undefined);
    }
    if (event.bombBlast) this.playBombBlast(event.bombBlast, event, time);
  }

  private playBombBlast(blast: BombBlast, event: GameEvent, time: number): void {
    const state = this.state;
    if (!state || state.time - blast.at > 0.8) return;
    const rail = trackDistance(this.renderedTime, state.track);
    const origin = placeShieldOrb(new Vector3(), blast.origin, rail, this.marks);
    origin.y += 0.55;
    const backfire = Boolean(event.failure);
    this.effects.burst(origin, backfire ? 3.9 : 3.15, backfire ? 'backblast' : 'math', time, event.id, rail);
    const actor = event.actorId ? this.ships.get(event.actorId) : undefined;
    if (actor) actor.recoil = { at: time, distance: backfire ? 1.12 : 0.82 };
    if (!this.reduceMotion.matches) {
      const reach = Math.max(25, ...blast.hits.map(hit => hit.position.station - blast.origin.station));
      const end = backfire ? origin : origin.clone().add(new Vector3(0, 0, -reach));
      this.effects.bombShockwave(origin, end, time, rail, backfire);
    }
    for (const hit of blast.hits) {
      const position = placeShieldOrb(new Vector3(), hit.position, rail, this.marks);
      const boss = hit.kind === 'repo-tug' || isMathBoss(hit.kind);
      this.effects.burst(position, boss ? 4.5 : 2.85, 'math', time, hit.id + event.id, rail);
      if (hit.destroyed) this.explodeEnemy(position, hit.kind, time, event.id + hit.id * 3, rail);
    }
  }

  private playWeapon(event: GameEvent, fire: WeaponFire, now: number): void {
    const state = this.state;
    if (!state || state.time - fire.at > WEAPON_EFFECT_MAX_AGE) return;
    const frame = {
      now, railAt: trackDistance(this.renderedTime, state.track), reduced: this.reduceMotion.matches,
    };
    const actor = event.actorId ? this.ships.get(event.actorId) : undefined;
    const hostile = event.enemyId === undefined ? undefined : this.enemies.get(event.enemyId);
    const wingmateShot = state.fastMath && event.actorId !== state.selfId && event.enemyId === undefined;
    if (event.type === 'shot' && actor && (hostile || wingmateShot)) {
      const style = mathFireStyle(fire.platform, fire.rank, PILOTS[actor.pilot].color, fire.weapon);
      actor.recoil = { at: now, distance: style.recoil };
      const [x, y, z] = SHIP_MUZZLES[actor.pilot];
      const origins = fire.platform === 'spacesuit' ? [actor.hull instanceof Spacesuit ?
        actor.hull.muzzle.getWorldPosition(new Vector3()) : actor.hull.localToWorld(SPACESUIT_MUZZLE.clone())] :
        [actor.hull.localToWorld(new Vector3(-x, y, z)), actor.hull.localToWorld(new Vector3(x, y, z))];
      if (hostile) {
        const contact = hostile.group.position.clone().add(new Vector3(0, 0.23, isMathBoss(hostile.kind) ? 2.05 : 0.82));
        this.laserVolley(origins, contact, style, frame, event.id);
      } else {
        // Wingmates' private targets are outside this pilot's view.
        for (const origin of origins) {
          const end = origin.clone().addScaledVector(TOWARD_PATROL, FAST_MATH_WINGMATE_SHOT_LENGTH);
          this.effects.weapons.laser(origin, end, style, frame);
        }
      }
      return;
    }

    const style = blasterStyle(fire.platform, fire.galleryPower);
    const direction = fire.platform === 'enemy' ? TOWARD_CREW : TOWARD_PATROL;
    if (fire.origin) {
      // Use the bolt's published launch pose, even if a patrol or pilot model
      // disappeared in the same packet.
      const muzzle = placeShieldOrb(new Vector3(), fire.origin, frame.railAt, this.marks);
      this.effects.weapons.muzzle(muzzle, direction, style, frame);
      if (actor) actor.recoil = { at: now, distance: style.recoil };
      if (event.type === 'patrol-fire' && event.enemyId !== undefined) this.sideScene.patrolFired(event.enemyId, now);
    } else if (event.hitPosition) {
      const contact = placeShieldOrb(new Vector3(), event.hitPosition, frame.railAt, this.marks);
      this.effects.weaponImpact(contact, direction, style, frame, event.id);
    } else if (event.type === 'impact' && hostile && event.targetId) {
      const target = this.ships.get(event.targetId)?.hull;
      if (!target) return;
      const hostileStyle = fire.missile ? ORBIT_MISSILE_HIT : isMathBoss(hostile.kind) ? BOSS_FIRE : ENEMY_FIRE;
      const contact = target.localToWorld(new Vector3(0, 0.31, -0.77));
      if (fire.missile) {
        this.effects.weaponImpact(contact, TOWARD_CREW, hostileStyle, frame, event.id);
        for (const origin of hostile.charge.origins()) this.effects.weapons.muzzle(origin, TOWARD_CREW, hostileStyle, frame);
      } else this.laserVolley(hostile.charge.origins(), contact, hostileStyle, frame, event.id);
      hostile.recoil = { at: now, distance: hostileStyle.recoil };
    }
  }

  private laserVolley(origins: readonly Vector3[], to: Vector3, style: WeaponStyle, frame: WeaponFrame, seed: number): void {
    const first = origins.at(0);
    if (!first) return;
    let delay = 0;
    for (const origin of origins) delay = Math.max(delay, this.effects.weapons.laser(origin, to, style, frame));
    const direction = to.clone().sub(first).normalize();
    this.effects.weaponImpact(to, direction, style, { ...frame, now: frame.now + delay }, seed);
  }

  private explodeEnemy(enemy: Vector3, kind: EnemyKind | undefined, time: number, seed: number, railAt?: number): void {
    if (kind === 'moon') {
      this.effects.burst(enemy, 6.5, 'fire', time, seed, railAt);
      this.effects.burst(enemy.clone().add(new Vector3(-2.7, 1.3, 0.8)), 4.65, 'fire', time + 0.12, seed + 7, railAt);
      this.effects.burst(enemy.clone().add(new Vector3(2.4, -0.3, 0.3)), 4.3, 'math', time + 0.29, seed + 13, railAt);
      this.effects.burst(enemy.clone().add(new Vector3(0, 0.58, 1.4)), 7.1, 'fire', time + 0.47, seed + 23, railAt);
    } else if (kind && (isMathBoss(kind) || kind === 'repo-tug')) {
      this.effects.burst(enemy, 4.8, 'fire', time, seed, railAt);
      this.effects.burst(enemy.clone().add(new Vector3(-1.5, 0.72, 0.76)), 3.2, 'fire', time + 0.19, seed + 4, railAt);
      this.effects.burst(enemy.clone().add(new Vector3(1.7, -0.37, 0.53)), 2.5, 'math', time + 0.37, seed + 10, railAt);
    } else {
      this.effects.burst(enemy, 2.2, 'fire', time, seed, railAt);
      this.effects.burst(enemy.clone().add(new Vector3(0.36, 0.34, 0.9)), 1.3, 'fire', time + 0.16, seed + 1, railAt);
    }
    this.effects.burst(enemy, 0.95, ['#ebffff', SHIELD_ORB_COLOR, '#2799ad'], time + 0.05, seed + 3, railAt);
  }

  private playDebrisImpact(impact: DebrisImpact, time: number, seed: number): void {
    const state = this.state;
    if (!state || state.time - impact.at > DEBRIS_EFFECT_MAX_AGE) return;
    const distance = trackDistance(this.renderedTime, state.track);
    const { obstacle, point } = impact;
    const centerX = obstacle.x + railX(obstacle.station, this.marks);
    const contact = new Vector3(point.x, FLIGHT_CENTER_Y + point.y, distance - point.station);
    this.effects.hitDebris(impact, centerX, contact, time, seed);
  }

  private playPickup(pickup: PickupResult, ship: Vector3 | undefined, time: number, seed: number, local: boolean): void {
    const state = this.state;
    if (state?.phase !== 'flying' || state.time - pickup.at > PICKUP_CUE_MAX_AGE) return;
    const { item, x } = pickup.gate;
    const { color } = PICKUP_DETAILS[item.kind];
    const station = trackDistance(pickup.at, state.track);
    const origin = new Vector3(
      x + railX(station, this.marks), PICKUP_HEIGHT,
      trackDistance(this.renderedTime, state.track) - station,
    );
    const key = pickupKey(pickup.stageId, pickup.gate);
    // The local gate may offer a different weapon than a wingmate's gate in the same lane.
    const model = local ? this.pickups.get(key) : undefined;
    if (model) {
      releaseModel(model.group);
      this.pickups.delete(key);
      this.effects.pickupBurst(origin, color, time, seed);
    }
    if (ship) {
      this.effects.transferPickup(origin, ship, pickupIconTexture(item.kind), color, time);
    }
  }

  private playShieldPickup(pickup: ShieldPickup, ship: Vector3 | undefined, time: number, seed: number): void {
    const state = this.state;
    if (state?.phase !== 'flying' || state.time - pickup.at > PICKUP_CUE_MAX_AGE) return;
    const distance = trackDistance(this.renderedTime, state.track);
    const racePickup = pickup.orbId === SPIDER_CELL_ID;
    if (racePickup && !ship) return;
    const origin = racePickup && ship ? ship.clone().add(new Vector3(0, 0.1, 0)) :
      placeShieldOrb(new Vector3(), pickup.position, distance, this.marks);
    this.effects.burst(origin, 1.05, ['#e5ffff', SHIELD_ORB_COLOR, '#53adc5'], time, seed);
    if (ship && pickup.restored > 0) {
      this.effects.transferPickup(origin, ship, pickupIconTexture('shield'), SHIELD_ORB_COLOR, time);
    }
  }

  private playBombPickup(pickup: BombPickup, ship: Vector3 | undefined, time: number, seed: number): void {
    const state = this.state;
    if (state?.phase !== 'flying' || state.bombChallenge || state.time - pickup.at > PICKUP_CUE_MAX_AGE) return;
    const rail = trackDistance(this.renderedTime, state.track);
    const origin = placeShieldOrb(new Vector3(), pickup.position, rail, this.marks);
    this.effects.pickupBurst(origin, BOMB.color, time, seed);
    if (ship) this.effects.transferPickup(origin, ship, pickupIconTexture('bomb'), BOMB.color, time);
  }
}
