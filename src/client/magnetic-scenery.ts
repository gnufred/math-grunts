import {
  AdditiveBlending, BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Group,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry,
} from 'three';
import {
  MAGNETIC_ACCENT, MAGNETIC_CENTER_Y, MAGNETIC_FINISH, MAGNETIC_PLATE_HALF_DEPTH, MAGNETIC_RADIUS, MAGNETIC_SHIP_RADIUS,
  MAGNETIC_START, magneticPlateArcs, magneticPoint,
} from '../shared/magnetic-track.ts';
import type { MagneticObstacle, MagneticSection } from '../shared/magnetic-track.ts';
import { MINE_RADIUS } from '../shared/obstacles.ts';
import { profileX, TUNNEL_POINTS } from '../shared/track-layout.ts';
import type { ChannelProfile } from '../shared/track-layout.ts';
import { isMesh, releaseModel } from './release-model.ts';
import { MineMesh } from './mine-mesh.ts';
import { SPIDER_LEG_HALF_DEPTH, SPIDER_LEG_INNER_RADIUS } from '../shared/sprint-spider.ts';
import { SprintSpiderMesh } from './sprint-spider-mesh.ts';
import { SprintMathScenery } from './sprint-math-scenery.ts';
import type { SprintMathCue } from '../shared/sprint-math.ts';

const SUBDIVISIONS = 8;
const RAILS = TUNNEL_POINTS.flatMap(([x, y], facet) => {
  const [nextX, nextY] = TUNNEL_POINTS[(facet + 1) % TUNNEL_POINTS.length];
  return Array.from({ length: SUBDIVISIONS }, (_, index) => {
    const along = index / SUBDIVISIONS;
    const angle = Math.atan2(x + (nextX - x) * along, MAGNETIC_CENTER_Y - (y + (nextY - y) * along));
    return { x, nextX, y: y + (nextY - y) * along, along, angle };
  });
});
export const ROUND_FACETS = RAILS.length;

export function roundedFrame(facet: number, profile: ChannelProfile, z: number, inset: number, blend: number): [number, number, number] {
  const rail = RAILS[facet];
  const flatX = profileX(profile, rail.x * inset) * (1 - rail.along) + profileX(profile, rail.nextX * inset) * rail.along;
  const flatY = rail.y * inset;
  const round = magneticPoint(rail.angle, MAGNETIC_RADIUS * inset);
  return [flatX + (round.x + profile.x - flatX) * blend, flatY + (round.y - flatY) * blend, z];
}

const PLATE = new MeshStandardMaterial({
  color: '#b04e29', emissive: '#511b10', emissiveIntensity: 0.62, roughness: 0.72, side: DoubleSide,
});
const STRIPE = new MeshBasicMaterial({ color: '#ffb060', side: DoubleSide });
const PITCH = new MeshBasicMaterial({ color: '#582b26', side: DoubleSide });
const START_GATE = new MeshBasicMaterial({ color: MAGNETIC_ACCENT, side: DoubleSide });
const FINISH_GATE = new MeshBasicMaterial({ color: '#f5efb9', side: DoubleSide });
const CHECKER = new MeshBasicMaterial({ color: '#24464b', side: DoubleSide });
const SLOT_EDGE = new MeshBasicMaterial({ color: '#8fffd9', side: DoubleSide });
const PLATE_INNER_RADIUS = MAGNETIC_RADIUS - 2.45;

function sector(angle: number, halfArc: number, inner: number, outer: number, depth: number): BufferGeometry {
  const vertices: number[] = [];
  type Point = [number, number, number];
  const point = (at: number, radius: number, z: number): Point => {
    const { x, y } = magneticPoint(at, radius);
    return [x, y, z];
  };
  const face = (a: Point, b: Point, c: Point, d: Point) => vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  const pieces = Math.max(1, Math.ceil(halfArc * 15));
  const start = angle - halfArc;
  const end = angle + halfArc;
  const front = depth / 2;
  const back = -front;
  for (let index = 0; index < pieces; index++) {
    const from = start + 2 * halfArc * index / pieces;
    const to = start + 2 * halfArc * (index + 1) / pieces;
    face(point(from, inner, front), point(from, outer, front), point(to, outer, front), point(to, inner, front));
    face(point(from, inner, back), point(from, inner, front), point(to, inner, front), point(to, inner, back));
    face(point(to, inner, back), point(to, outer, back), point(from, outer, back), point(from, inner, back));
  }
  for (const at of [start, end]) face(point(at, inner, front), point(at, inner, back), point(at, outer, back), point(at, outer, front));
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function hazardPlate({ angle, halfArc }: Pick<MagneticObstacle, 'angle' | 'halfArc'>): Group {
  const group = new Group();
  const inner = PLATE_INNER_RADIUS;
  group.add(new Mesh(sector(angle, halfArc, inner, MAGNETIC_RADIUS, 2 * MAGNETIC_PLATE_HALF_DEPTH), PLATE));
  const lip = new Mesh(sector(angle, halfArc, inner, inner + 0.17, 0.05), STRIPE);
  lip.position.z = 1.28;
  group.add(lip);
  const bands = Math.ceil(halfArc * 5);
  for (let index = 0; index < bands; index++) {
    const at = angle - halfArc + (index + 0.5) * 2 * halfArc / bands;
    const marker = new Mesh(sector(at, halfArc * 0.36 / bands, inner + 0.34, MAGNETIC_RADIUS - 0.16, 0.05),
      index % 2 === 0 ? STRIPE : PITCH);
    marker.position.z = 1.29;
    group.add(marker);
  }
  return group;
}

function obstacleMesh(obstacle: MagneticObstacle): Group {
  if (obstacle.kind === 'mine') {
    const mine = new MineMesh(MINE_RADIUS, obstacle.angle);
    const { x, y } = magneticPoint(obstacle.angle, MAGNETIC_SHIP_RADIUS);
    mine.position.set(x, y, 0);
    return mine;
  }
  if (obstacle.slotHalfArc === undefined) return hazardPlate(obstacle);
  const group = new Group();
  for (const plate of magneticPlateArcs(obstacle)) group.add(hazardPlate(plate));
  for (const side of [-1, 1]) {
    const edge = obstacle.angle + side * (obstacle.slotHalfArc + 0.018);
    const stripe = new Mesh(sector(edge, 0.018, PLATE_INNER_RADIUS, MAGNETIC_RADIUS - 0.06, 0.06), SLOT_EDGE);
    stripe.position.z = MAGNETIC_PLATE_HALF_DEPTH + 0.065;
    group.add(stripe);
  }
  return group;
}

function gate(finish: boolean): Group {
  const group = new Group();
  const panels = 24;
  for (let panel = 0; panel < panels; panel++) {
    const angle = panel * 2 * Math.PI / panels;
    const material = finish ? (panel % 2 === 0 ? FINISH_GATE : CHECKER) : START_GATE;
    group.add(new Mesh(sector(angle, Math.PI / panels - 0.015, MAGNETIC_RADIUS - 0.39, MAGNETIC_RADIUS, 0.47), material));
  }
  return group;
}

export class MagneticScenery {
  readonly group = new Group();
  private readonly math = new SprintMathScenery();
  private station: number | undefined;
  private fixtures: { group: Group; distance: number }[] = [];
  private spider?: SprintSpiderMesh;

  sync(section: MagneticSection | undefined): void {
    if (section?.station === this.station) return;
    this.station = section?.station;
    for (const fixture of this.fixtures) {
      if (fixture.group instanceof MineMesh) releaseModel(fixture.group);
      else fixture.group.traverse(model => { if (isMesh(model)) model.geometry.dispose(); });
    }
    if (this.spider) releaseModel(this.spider);
    this.group.clear();
    this.fixtures = section ? [
      { group: gate(false), distance: MAGNETIC_START },
      ...section.obstacles.map(obstacle => ({ group: obstacleMesh(obstacle), distance: obstacle.distance })),
      { group: gate(true), distance: MAGNETIC_FINISH },
    ] : [];
    for (const fixture of this.fixtures) this.group.add(fixture.group);
    this.spider = section?.spider && new SprintSpiderMesh(section.spider, halfArc =>
      sector(0, halfArc, SPIDER_LEG_INNER_RADIUS, MAGNETIC_RADIUS - 0.13, SPIDER_LEG_HALF_DEPTH * 2)
        .translate(0, -MAGNETIC_CENTER_Y, 0));
    if (this.spider) this.group.add(this.spider);
    this.math.sync(section?.mathGates ?? []);
    if (section) this.group.add(this.math.group);
  }

  draw(distance: number, time: number, reducedMotion: boolean,
    flight?: { elapsed: number; mathCue: SprintMathCue | null; angle?: number }): void {
    if (this.station === undefined) return;
    const local = distance - this.station;
    this.spider?.draw(local, flight?.elapsed ?? 0, reducedMotion);
    this.math.draw(local, flight?.mathCue ?? null, flight?.angle);
    for (const fixture of this.fixtures) {
      const z = local - fixture.distance;
      fixture.group.position.z = z;
      fixture.group.visible = z < 24 && z > -145;
      if (fixture.group.visible && fixture.group instanceof MineMesh) fixture.group.pulse(time, reducedMotion);
    }
  }
}

const FIELD_RING = new RingGeometry(0.61, 0.69, 24);
const FIELD_STRAND = new BoxGeometry(0.07, 1, 0.11);

export class MagneticField {
  readonly group = new Group();
  private readonly light = new MeshBasicMaterial({
    color: MAGNETIC_ACCENT, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
  });

  constructor(composited: boolean) {
    // The wingmate compositor reads depth before blending the completed hull.
    this.light.depthWrite = composited;
    const contact = new Mesh(FIELD_RING, this.light);
    contact.rotation.x = -Math.PI / 2;
    contact.scale.set(1.63, 2.08, 1);
    contact.position.y = MAGNETIC_SHIP_RADIUS - MAGNETIC_RADIUS + 0.24;
    this.group.add(contact);
    for (const side of [-1, 1]) {
      for (const offset of [-0.44, 0.44]) {
        const strand = new Mesh(FIELD_STRAND, this.light);
        strand.position.set(side * 0.66, -0.68, offset);
        strand.rotation.z = side * 0.58;
        strand.scale.y = 0.88;
        this.group.add(strand);
      }
    }
  }

  draw(contact: number, time: number, reduced: boolean): void {
    this.group.visible = contact > 0.025;
    this.light.opacity = contact * (reduced ? 0.58 : 0.62 + Math.sin(time * 10) * 0.11);
  }
}
