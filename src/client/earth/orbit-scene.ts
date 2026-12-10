import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Euler, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  Points, PointsMaterial, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3,
} from 'three';
import type { PerspectiveCamera } from 'three';
import { trackDistance } from '../../shared/flight-path.ts';
import { MAGNETIC_LENGTH, MAGNETIC_RADIUS, magneticBendX, magneticPoint, magneticRoundness } from '../../shared/magnetic-track.ts';
import type { MagneticLayout } from '../../shared/magnetic-track.ts';
import type { Snapshot } from '../../shared/model.ts';
import { FLIGHT_CENTER_Y, passageProfile, railX } from '../../shared/track-layout.ts';
import type { JunctionLandmark, Landmarks } from '../../shared/track-layout.ts';
import { seededRandom } from '../../game/random.ts';
import { releaseModel } from '../release-model.ts';
import { placeShieldOrb } from '../shield-orb-layer.ts';
import { OrbitRubble } from './orbit-rubble.ts';
import { salvageTag, stationModel } from './orbit-models.ts';

const STAR_DISTANCE = 210;
const EARTH_RADIUS = 88;
const TUBE_FACETS = 28;
const TUBE_SEGMENTS = 90;
const EARTH_BACKGROUND = new Color('#080f25');
const TILT = new Quaternion().setFromEuler(new Euler(0, Math.PI / 4, -Math.PI / 2, 'YXZ'));
const SPIN_AXIS = new Vector3(0, 1, 0);
const marker = new RingGeometry(3.9, 4.0, 8);
const haloMaterial = new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: `
    varying vec3 normalView;
    varying vec3 eye;
    void main() {
      vec4 point = modelViewMatrix * vec4(position, 1.0);
      normalView = normalize(normalMatrix * normal);
      eye = -point.xyz;
      gl_Position = projectionMatrix * point;
    }`,
  fragmentShader: `
    varying vec3 normalView;
    varying vec3 eye;
    void main() {
      float edge = 1.0 - clamp(dot(normalize(normalView), normalize(eye)), 0.0, 1.0);
      gl_FragColor = vec4(0.20, 0.57, 1.0, 0.5 * pow(edge, 4.4));
    }`,
});

function stars(): Points {
  const random = seededRandom(3656);
  const positions: number[] = [];
  const colors: number[] = [];
  for (let index = 0; index < 630; index++) {
    const y = random() * 2 - 1;
    const angle = random() * 2 * Math.PI;
    const orbit = Math.sqrt(1 - y * y) * STAR_DISTANCE;
    positions.push(orbit * Math.cos(angle), STAR_DISTANCE * y, orbit * Math.sin(angle));
    const power = 0.17 + random() ** 2 * 0.65;
    colors.push(power * 0.81, power * 0.91, power);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new Points(geometry, new PointsMaterial({ size: 1.2, sizeAttenuation: false, vertexColors: true, fog: false }));
}

function airShell(section: MagneticLayout, marks: Landmarks): BufferGeometry {
  const positions: number[] = [];
  const flow: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= TUBE_SEGMENTS; row++) {
    const offset = row / TUBE_SEGMENTS * MAGNETIC_LENGTH;
    const center = railX(section.station + offset, marks) + magneticBendX(section.bends, offset);
    for (let index = 0; index <= TUBE_FACETS; index++) {
      const along = index / TUBE_FACETS;
      const point = magneticPoint(along * Math.PI * 2, MAGNETIC_RADIUS);
      positions.push(point.x + center, point.y, -offset);
      flow.push(along, offset, magneticRoundness(offset, section.connections));
      if (row === TUBE_SEGMENTS || index === TUBE_FACETS) continue;
      const vertex = row * (TUBE_FACETS + 1) + index;
      const next = vertex + TUBE_FACETS + 1;
      indices.push(vertex, next, next + 1, vertex, next + 1, vertex + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('flow', new Float32BufferAttribute(flow, 3));
  geometry.setIndex(indices);
  return geometry;
}

function twoFlightMarkers(junction: JunctionLandmark): Group {
  const group = new Group();
  for (const route of ['bypass', 'pressure'] as const) {
    const profile = passageProfile(route, junction.split, junction);
    const color = route === 'bypass' ? '#bce376' : '#f29374';
    const ring = new Mesh(marker, new MeshBasicMaterial({ color, transparent: true, opacity: 0.74, side: DoubleSide, fog: false }));
    ring.position.set(profile.x, FLIGHT_CENTER_Y, 0);
    ring.scale.y = 0.76;
    ring.rotation.z = Math.PI / 8;
    group.add(ring);
  }
  return group;
}

export class OrbitScene {
  readonly group = new Group();
  readonly background = EARTH_BACKGROUND;
  private readonly globe = new Group();
  private readonly night = stars();
  private readonly rubble = new OrbitRubble();
  private readonly landmark = stationModel();
  private readonly position = new Vector3();
  private readonly longitude = new Quaternion();
  private readonly tagged = new Map<number, Group>();
  private field: Mesh<BufferGeometry, ShaderMaterial> | null = null;
  private surveyed: MagneticLayout | undefined;
  private route: { id: string; split: number; signage: Group } | undefined;
  private stationAt: number | undefined;
  private runId: string | null = null;
  private readonly air = new ShaderMaterial({
    uniforms: { seconds: { value: 0 } },
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, forceSinglePass: true,
    vertexShader: `
      attribute vec3 flow;
      varying vec3 track;
      void main() {
        track = flow;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float seconds;
      varying vec3 track;
      void main() {
        float ribs = pow(0.5 + 0.5 * cos(track.y * 0.39), 14.0);
        float rail = pow(0.5 + 0.5 * cos(track.x * 50.2655), 14.0);
        float drift = pow(0.5 + 0.5 * cos(track.y * 0.48 + seconds * 7.0 + track.x * 18.8496), 7.0);
        float opacity = (0.036 + ribs * 0.085 + rail * (0.13 + drift * 0.33)) * track.z;
        gl_FragColor = vec4(0.24, 0.72, 0.91, opacity);
      }`,
  });

  constructor() {
    const map = new TextureLoader().load(`${import.meta.env.BASE_URL}art/orbit-earth.webp`);
    map.colorSpace = SRGBColorSpace;
    const planet = new Mesh(new SphereGeometry(EARTH_RADIUS, 64, 36), new MeshBasicMaterial({ map, color: '#b8d7f0', fog: false }));
    const horizon = new Mesh(new SphereGeometry(EARTH_RADIUS + 1.7, 48, 28), haloMaterial);
    this.globe.add(planet, horizon);
    this.landmark.scale.setScalar(1.46);
    this.group.add(this.night, this.globe, this.landmark, this.rubble);
  }

  draw(state: Snapshot, camera: PerspectiveCamera, distance: number, marks: Landmarks, elapsed: number, reduced: boolean,
    held: boolean): void {
    if (state.runId !== this.runId) {
      this.runId = state.runId;
      this.stationAt = undefined;
      if (this.route) releaseModel(this.route.signage);
      this.route = undefined;
    }
    const ahead = camera.getWorldDirection(this.position);
    ahead.y = 0;
    this.globe.position.copy(camera.position).addScaledVector(ahead.normalize(), 110);
    this.globe.position.y = -91.5;
    // Keep the texture poles away from the flight horizon in the chase
    // and side cameras. The slow rotation happens around Earth's own axis.
    this.longitude.setFromAxisAngle(SPIN_AXIS, 2.91 + (reduced ? 0 : elapsed * 0.0043));
    this.globe.quaternion.copy(TILT).multiply(this.longitude);
    this.night.position.copy(camera.position);
    this.rubble.draw(railX(distance, marks), distance, reduced ? 0 : elapsed);
    this.drawStation(state, distance, marks, elapsed, reduced);
    this.drawLaneMarkers(state, distance, marks, held);
    this.drawAirCorridor(held ? undefined : state.track.magneticSections?.at(-1), distance, marks, reduced ? 0 : elapsed);
    this.drawSalvage(state, distance, marks, reduced ? 0 : elapsed, held);
  }

  private drawStation(state: Snapshot, distance: number, marks: Landmarks, elapsed: number, reduced: boolean): void {
    if (this.stationAt === undefined) {
      const flyby = state.track.junctions.find(junction => junction.landmark === 'iss');
      if (flyby) this.stationAt = trackDistance(flyby.splitAt, state.track) + 32;
    }
    const at = this.stationAt;
    this.landmark.visible = at !== undefined && at > distance - 8 && at - distance < 108;
    if (at === undefined || !this.landmark.visible) return;
    this.landmark.position.set(railX(at, marks) - 13.9, 5.85, distance - at);
    this.landmark.rotation.set(0.13, 0.55 + (reduced ? 0 : Math.sin(elapsed * 0.17) * 0.12), -0.18);
  }

  private drawLaneMarkers(state: Snapshot, distance: number, marks: Landmarks, held: boolean): void {
    const junction = marks.at(-1);
    if (junction && junction.id !== this.route?.id) {
      if (this.route) releaseModel(this.route.signage);
      const signage = twoFlightMarkers(junction);
      this.route = { id: junction.id, split: junction.split, signage };
      this.group.add(signage);
    }
    if (!this.route) return;
    this.route.signage.visible = Boolean(junction && !held && distance < this.route.split + 3);
    this.route.signage.position.z = distance - this.route.split;
    this.route.signage.children.forEach((lane, index) => {
      lane.visible = !junction?.route || junction.route === (index === 0 ? 'bypass' : 'pressure');
    });
  }

  private drawAirCorridor(section: MagneticLayout | undefined, distance: number, marks: Landmarks, elapsed: number): void {
    // Network frames reconstruct the section. Its start station is immutable once surveyed.
    if (section?.station !== this.surveyed?.station) {
      this.field?.geometry.dispose();
      this.field?.removeFromParent();
      this.field = section ? new Mesh(airShell(section, marks), this.air) : null;
      this.surveyed = section;
      if (this.field) this.group.add(this.field);
    }
    if (!this.field || !section) return;
    this.air.uniforms.seconds.value = elapsed;
    this.field.position.z = distance - section.station;
    this.field.visible = distance < section.station + MAGNETIC_LENGTH + 6;
  }

  private drawSalvage(state: Snapshot, distance: number, marks: Landmarks, elapsed: number, held: boolean): void {
    const salvage = held ? [] : state.orbitalSalvage ?? [];
    const active = new Set(salvage.map(pickup => pickup.id));
    for (const [id, model] of this.tagged) {
      if (active.has(id)) continue;
      releaseModel(model);
      this.tagged.delete(id);
    }
    for (const pickup of salvage) {
      let model = this.tagged.get(pickup.id);
      if (!model) {
        model = salvageTag();
        this.tagged.set(pickup.id, model);
        this.group.add(model);
      }
      placeShieldOrb(model.position, pickup, distance, marks);
      model.position.y += 0.02;
      model.rotation.set(0.19 * Math.sin(elapsed * 1.9), elapsed * 0.82, 0.19);
    }
  }
}
