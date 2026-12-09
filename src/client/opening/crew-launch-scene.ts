import { CircleGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, MeshBasicMaterial, PerspectiveCamera, Scene } from 'three';
import type { WebGLRenderer } from 'three';
import { LEVEL_ONE_OPENING_SECONDS } from '../../shared/campaign.ts';
import { clamp } from '../../shared/model.ts';
import type { PilotId } from '../../shared/model.ts';
import { CrewRunner } from './crew-runner.ts';
import { box, light, matte, piece } from '../model-geometry.ts';
import { RUN_SPEED } from './run-cycle.ts';

const DECK_START = -13;
const FORMATION = [
  { pilot: 'vesper', wideX: -0.75, narrowX: -0.52, ahead: 0.53, phase: 0.16 },
  { pilot: 'tali', wideX: 0.93, narrowX: 0.60, ahead: 0.22, phase: 0.50 },
  { pilot: 'molt', wideX: -2.35, narrowX: -1.35, ahead: -0.59, phase: 0.72 },
  { pilot: 'general', wideX: 2.45, narrowX: 1.42, ahead: -0.91, phase: 0.31 },
] as const satisfies readonly { pilot: PilotId; wideX: number; narrowX: number; ahead: number; phase: number }[];

const shadowDisc = new CircleGeometry(1, 16);
const shadowInk = new MeshBasicMaterial({ color: '#14121e', transparent: true, opacity: 0.22, depthWrite: false });

function contactShadow(): Group {
  const shadow = new Group();
  for (const [radius, y] of [[1, 0.025], [0.72, 0.027]]) {
    piece(shadow, shadowDisc, shadowInk, [0, y, -0.074], [0.52 * radius, 0.59 * radius, 1], [-Math.PI / 2, 0, 0]);
  }
  return shadow;
}

function cargoGantry(scene: Scene): void {
  const steel = matte('#393b4a');
  const rib = matte('#343440');
  const wall = matte('#282936');
  const grating = matte('#262634');
  const seam = matte('#535165');
  const cargo = matte('#574150');
  const edge = matte('#976346');
  const markings = matte('#b18f55');
  const apron = matte('#454455');
  const amber = light('#d7a367');
  const teal = light('#7bafb3');
  const lamp = light('#e9c7a6');

  piece(scene, box, steel, [0, -0.11, 0], [15.2, 0.22, 65]);
  piece(scene, box, apron, [0, -0.035, -1.6], [8.52, 0.074, 58]);
  piece(scene, box, wall, [0, 5.14, 0], [14.2, 0.31, 65]);
  for (const side of [-1, 1]) {
    piece(scene, box, wall, [side * 6.8, 2.49, 0], [0.4, 5.2, 65]);
    piece(scene, box, grating, [side * 4.77, -0.018, 0], [1.05, 0.06, 63]);
    piece(scene, box, rib, [side * 4.37, 0.61, 0], [0.091, 0.11, 62]);
    piece(scene, box, teal, [side * 5.80, 2.05, -4], [0.043, 0.065, 20]);
  }
  for (let z = -28; z <= 28; z += 5.6) {
    piece(scene, box, seam, [0, 0.009, z + 0.57], [8.3, 0.015, 0.037]);
    piece(scene, box, rib, [0, 4.47, z], [11.8, 0.29, 0.34]);
    piece(scene, box, lamp, [0, 4.302, z + 0.02], [2.4, 0.05, 0.12]);
    for (const side of [-1, 1]) {
      piece(scene, box, steel, [side * 5.7, 2.31, z], [0.47, 4.8, 0.47]);
      piece(scene, box, seam, [side * 5.27, 3.87, z], [0.27, 1.47, 0.40], [0, 0, -side * 0.55]);
      piece(scene, box, grating, [side * 4.39, 0.32, z], [0.14, 0.66, 0.16]);
      piece(scene, box, amber, [side * 5.44, 1.56, z], [0.059, 0.29, 0.10]);
      for (let mark = 0; mark < 4; mark++) {
        piece(scene, box, markings, [side * 3.98, 0.015, z + mark * 0.43 + 0.91], [0.24, 0.018, 0.067], [0, -side * 0.55, 0]);
      }
    }
  }
  for (const [side, z, height] of [[-1, -22, 1.5], [1, -17, 1.91], [-1, -8, 1.15], [1, -5, 1.34], [-1, 4, 1.2], [1, 6, 1.68]]) {
    piece(scene, box, cargo, [side * 5.87, height * 0.5, z], [1.18, height, 1.95]);
    piece(scene, box, edge, [side * 5.86, height - 0.11, z], [1.22, 0.12, 1.98]);
    piece(scene, box, rib, [side * 5.86, height * 0.55, z + 0.984], [0.72, 0.18, 0.036]);
    piece(scene, box, teal, [side * 5.99, height * 0.55, z + 1.006], [0.21, 0.044, 0.015]);
  }
  piece(scene, box, rib, [0, 2.4, -26.9], [11, 4.8, 0.29]);
  piece(scene, box, grating, [0, 1.86, -26.72], [6.8, 3.72, 0.18]);
  for (const x of [-3.35, 3.35]) piece(scene, box, teal, [x, 1.91, -26.59], [0.09, 3.75, 0.07]);
  piece(scene, box, lamp, [0, 3.76, -26.58], [6.8, 0.10, 0.07]);
}

export class CrewLaunchScene {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(38, 1, 0.16, 86);
  private readonly crew = FORMATION.map(spot => ({ spot, runner: new CrewRunner(spot.pilot), shadow: contactShadow() }));

  constructor() {
    this.scene.background = new Color('#191925');
    this.scene.fog = new Fog('#191925', 15, 47);
    const key = new DirectionalLight('#ffe3c2', 2.55);
    key.position.set(-5.3, 7.5, 6.4);
    const rim = new DirectionalLight('#9fc7f5', 1.8);
    rim.position.set(6, 4.3, -6.5);
    this.scene.add(new HemisphereLight('#c7d7e9', '#6a454e', 1.22), key, rim);
    cargoGantry(this.scene);
    for (const { runner, shadow } of this.crew) this.scene.add(shadow, runner);
  }

  draw(renderer: WebGLRenderer, aspect: number, elapsed: number, reduced: boolean): void {
    const age = reduced ? 1.1 : elapsed;
    const progress = clamp(age / LEVEL_ONE_OPENING_SECONDS, 0, 1);
    const sweep = progress * progress * (3 - 2 * progress);
    const width = clamp((aspect - 0.60) / 0.68, 0, 1);
    const station = DECK_START + age * RUN_SPEED;
    for (const { spot, runner, shadow } of this.crew) {
      const x = spot.narrowX + (spot.wideX - spot.narrowX) * width;
      runner.position.set(x, 0, station + spot.ahead);
      runner.run(age, spot.phase);
      shadow.position.copy(runner.position);
    }
    // Narrow views tuck the formation and camera into the same aisle, so every
    // runner stays in the shot even with room reserved for the briefing.
    const setback = Math.max(7.5 - sweep * 0.65, 4.24 / (2 * Math.tan(Math.PI * 19 / 180) * aspect));
    const lateral = (-1.9 + sweep * 3.3) * (0.32 + width * 0.68);
    this.camera.aspect = aspect;
    this.camera.position.set(lateral, 2.27 - sweep * 0.23, station + setback);
    this.camera.lookAt(0, 0.91, station - 0.08);
    this.camera.updateProjectionMatrix();
    renderer.render(this.scene, this.camera);
  }
}
