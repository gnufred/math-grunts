import {
  AdditiveBlending, BufferGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group,
  HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3,
} from 'three';
import type { WebGLRenderer } from 'three';
import { EARTH_DEPARTURE_SECONDS } from '../../shared/earth-victory.ts';
import type { EarthVictoryView } from '../../shared/earth-victory.ts';
import { trackDistance } from '../../shared/flight-path.ts';
import { clamp, pilotCanFly } from '../../shared/model.ts';
import type { PilotId, Snapshot } from '../../shared/model.ts';
import { FLIGHT_CENTER_Y, railX } from '../../shared/track-layout.ts';
import type { Landmarks } from '../../shared/track-layout.ts';
import { BossHull } from '../boss-meshes.ts';
import { FlightEffects } from '../effects.ts';
import { releaseModel } from '../release-model.ts';
import { placeShieldOrb } from '../shield-orb-layer.ts';
import { flightHull } from '../ships/flight-hull.ts';
import { MATH_BOOST_THRUST } from '../sprint-propulsion.ts';
import type { OrbitScene } from './orbit-scene.ts';

const BREAKUP_AT = 0.18;
const LAUNCH_POSITIONS = {
  vesper: { x: -0.75, y: 0.18, z: -1.20, branch: -4.6, climb: 2.4, delay: 0.04 },
  tali: { x: 2.80, y: 0.58, z: 0.18, branch: 7.9, climb: 1.4, delay: 0.22 },
  molt: { x: -3.33, y: -0.14, z: 0.54, branch: -8.7, climb: 0.84, delay: 0.40 },
  general: { x: 0.75, y: 1.65, z: 1.05, branch: 3.8, climb: 4.8, delay: 0.57 },
} as const satisfies Record<PilotId, { x: number; y: number; z: number; branch: number; climb: number; delay: number }>;

interface FlyoutCraft extends ReturnType<typeof flightHull> {
  rig: Group;
  wake: Mesh<BufferGeometry, MeshBasicMaterial>;
  slot: typeof LAUNCH_POSITIONS[PilotId];
}

function ease(progress: number): number {
  const t = clamp(progress, 0, 1);
  return t * t * (3 - 2 * t);
}

function wakeRibbonGeometry(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  // The slipstreams open at the shoulders, then taper aft into the thrust.
  const knots = [0, 0.13, 0.34, 0.64, 1] as const;
  function vertex(side: number, stream: number, t: number, edge: number): void {
    const fade = Math.sin(Math.PI * t) * (1 - 0.46 * t);
    const x = 0.50 + stream * 0.27 + t * (0.50 + 0.26 * stream);
    const y = 0.20 + stream * 0.15 - t * 0.32;
    const thickness = 0.079 * fade * (1 - stream * .16);
    positions.push(side * (x + edge * thickness), y + edge * thickness * 0.28, 0.18 + t * (6.2 + stream * 1.85));
    colors.push(0.66, 0.91, 1, fade);
  }
  for (const side of [-1, 1]) for (let stream = 0; stream < 3; stream++) {
    for (let index = 1; index < knots.length; index++) {
      const first = knots[index - 1];
      const next = knots[index];
      vertex(side, stream, first, -1); vertex(side, stream, first, 1); vertex(side, stream, next, 1);
      vertex(side, stream, first, -1); vertex(side, stream, next, 1); vertex(side, stream, next, -1);
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 4));
}

const WAKE = wakeRibbonGeometry();

function makeCraft(pilot: PilotId, inSpacesuit: boolean): FlyoutCraft {
  const rig = new Group();
  rig.name = pilot;
  const model = flightHull(pilot, inSpacesuit);
  const wake = new Mesh(WAKE, new MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide,
    blending: AdditiveBlending, toneMapped: false,
  }));
  if (inSpacesuit) wake.scale.setScalar(0.55);
  wake.visible = false;
  rig.add(model.hull, wake);
  return { ...model, rig, wake, slot: LAUNCH_POSITIONS[pilot] };
}

export class EarthVictoryScene {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(55, 1, 0.1, 284);
  private readonly effects = new FlightEffects();
  private readonly wreckPosition = new Vector3();
  private readonly gaze = new Vector3();
  private readonly squad: FlyoutCraft[] = [];
  private rocket?: BossHull;
  private wreckId?: number;
  private rail = 0;
  private center = 0;

  constructor() {
    const sun = new DirectionalLight('#ffe3b6', 2.55);
    sun.position.set(-5.4, 7.8, 6);
    const rim = new DirectionalLight('#89beff', 1.75);
    rim.position.set(6, 2.8, -8);
    this.scene.add(sun, rim, new HemisphereLight('#b7d3ff', '#55506d', 1.5), this.effects.group);
  }

  draw(renderer: WebGLRenderer, state: Snapshot, victory: EarthVictoryView, age: number, dt: number,
    aspect: number, backdrop: OrbitScene, marks: Landmarks, reduced: boolean): void {
    if (this.wreckId !== victory.wreck.id) this.stage(state, victory, marks);
    if (backdrop.group.parent !== this.scene) this.scene.add(backdrop.group);
    backdrop.group.visible = true;
    this.scene.background = backdrop.background;
    const flyTime = victory.departureAt === undefined ? 0 : clamp(age - victory.departureAt, 0, EARTH_DEPARTURE_SECONDS);
    const chase = reduced ? 0 : ease(flyTime / 1.37);
    const narrow = clamp((1.22 - aspect) / 0.72, 0, 1);
    this.camera.aspect = aspect;
    this.camera.fov = 52 + 16 * narrow + 9 * chase;
    this.camera.position.set(this.center + (0.45 - 1.65 * chase) * (1 - narrow * 0.5),
      3.12 + chase * 2.05, 11.7 + 4.1 * narrow - (reduced ? 0 : 4.4 * flyTime + 3.15 * flyTime ** 2));
    this.gaze.set(this.center + (this.wreckPosition.x - this.center) * (1 - chase) * 0.33,
      1.24 + chase * 1.8, this.camera.position.z - 29 - 22 * chase);
    this.camera.lookAt(this.gaze);
    this.camera.updateProjectionMatrix();

    if (this.rocket) {
      this.rocket.draw(age, 3, 0.76, reduced);
      if (age >= BREAKUP_AT) {
        const origin = this.effects.destroyShip(this.rocket, BREAKUP_AT, victory.wreck.id, reduced);
        if (!reduced) {
          this.effects.burst(origin.clone().add(new Vector3(-1.32, 0.84, 0.23)), 3.7, 'backblast', 0.42, victory.wreck.id + 4);
          this.effects.burst(origin.clone().add(new Vector3(1.59, 0.16, -0.28)), 2.7, 'fire', 0.72, victory.wreck.id + 7);
        }
        this.rocket = undefined;
      }
    }
    for (const craft of this.squad) this.fly(craft, age, flyTime, dt, narrow, reduced);
    backdrop.draw(state, this.camera, this.rail, marks, state.time + age * 0.7, reduced, true);
    this.effects.draw(age, this.rail);
    renderer.render(this.scene, this.camera);
  }

  private stage(state: Snapshot, victory: EarthVictoryView, marks: Landmarks): void {
    this.clear();
    this.wreckId = victory.wreck.id;
    this.rail = trackDistance(state.time, state.track);
    this.center = railX(this.rail, marks);
    this.rocket = new BossHull('elon');
    this.rocket.scale.setScalar(1.67);
    placeShieldOrb(this.wreckPosition, victory.wreck, this.rail, marks);
    this.rocket.position.copy(this.wreckPosition);
    this.scene.add(this.rocket);
    for (const player of state.players.filter(pilotCanFly)) {
      const craft = makeCraft(player.pilot, player.inSpacesuit);
      this.squad.push(craft);
      this.scene.add(craft.rig);
    }
  }

  private fly({ rig, propulsion, wake, slot }: FlyoutCraft, age: number, flyTime: number, dt: number,
    narrow: number, reduced: boolean): void {
    const run = Math.max(0, flyTime - slot.delay);
    const surge = ease(run / 0.45);
    const peel = reduced ? 0 : ease(run / 1.42);
    const distance = reduced ? 0 : 7.6 * run + 13.2 * run ** 2;
    const sway = reduced ? 0 : 0.095 * Math.sin(age * 2.74 + slot.delay * 9.6);
    rig.position.set(this.center + slot.x * (1 - 0.29 * narrow) + slot.branch * peel,
      FLIGHT_CENTER_Y + slot.y + slot.climb * peel + sway, slot.z - distance);
    const turn = Math.sin(Math.PI * peel);
    rig.rotation.set(surge * (0.04 + slot.climb * 0.018), -Math.sign(slot.branch) * turn * 0.23,
      -Math.sign(slot.branch) * turn * 0.48);
    if (run > 0) propulsion.drawSprint(age, dt, reduced, reduced ? 0.46 : surge * MATH_BOOST_THRUST);
    else propulsion.drawCruise(age, reduced, 0.50);
    wake.visible = !reduced && surge > 0.01;
    wake.material.opacity = surge * (0.76 + 0.20 * Math.sin(age * 13 + slot.delay));
  }

  clear(): void {
    if (this.rocket) releaseModel(this.rocket);
    this.rocket = undefined;
    for (const craft of this.squad) releaseModel(craft.rig);
    this.squad.length = 0;
    this.effects.clear();
    this.wreckId = undefined;
  }
}
