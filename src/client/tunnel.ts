import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, Vector3,
} from 'three';
import type { Material } from 'three';
import { seededRandom } from '../game/random.ts';
import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { MAGNETIC_LENGTH, MAGNETIC_RADIUS, magneticBendX, magneticPoint, magneticRoundness } from '../shared/magnetic-track.ts';
import type { MagneticLayout } from '../shared/magnetic-track.ts';
import type { Difficulty } from '../shared/model.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import {
  CELL_LENGTH, cellSpans, passageProfile, profileX, trunkProfile,
  TUNNEL_HALF_WIDTH, TUNNEL_POINTS,
} from '../shared/track-layout.ts';
import type { Channel, ChannelProfile, ChannelSpan, JunctionLandmark, Landmarks } from '../shared/track-layout.ts';
import { ROUND_FACETS, roundedFrame } from './magnetic-scenery.ts';
import { isMesh } from './release-model.ts';
import { fixtureStyle, lightColor, TunnelScenery } from './tunnel-scenery.ts';
import type { TunnelLight, TunnelStyle } from './tunnel-scenery.ts';

const AHEAD = 148;
const BEHIND = 27;
const LAMP_STATION = 4.7;
const FACET_SHADE = [0.96, 1.10, 0.86, 1.13, 0.76, 0.96, 0.83, 1.04];
const RIBS_BY_GRADE: Record<Difficulty, readonly number[]> = {
  1: [0.2, 8.15], 2: [0.2, 8.15, 13.3], 3: [0.2, 6.7, 11.6],
  4: [0.2, 6.7, 11.6, 14.8], 5: [0.2, 6.7, 9.2, 11.6, 14.8],
};
const MARKERS_BY_GRADE: Record<Difficulty, readonly number[]> = {
  1: [], 2: [11.4], 3: [9.6, 11.4], 4: [9.6, 11.4, 13.2], 5: [9.6, 11.4, 13.2, 15],
};
const bodyMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: DoubleSide });
const drainMaterial = new MeshStandardMaterial({ color: '#655961', roughness: 0.9, side: DoubleSide });
const trimBox = new BoxGeometry(1, 1, 1);
const tinyLamp = new MeshBasicMaterial();
const gateColors = { bypass: new MeshBasicMaterial({ color: '#bdd776' }), pressure: new MeshBasicMaterial({ color: '#f4a078' }) };
const galleryFixture = new MeshStandardMaterial({ roughness: 0.9 });

type Frame = [number, number, number];
type FixtureBatches = Map<Material, { matrix: Matrix4; color: Color }[]>;
type LightAt = (station: number) => TunnelLight;

interface Cell {
  group: Group;
  station: number;
}

interface Portal {
  group: Group;
  station: number;
}

interface Corridor {
  channel: Channel;
  profile: ChannelProfile;
  station: number;
}

interface SceneryCell {
  index: number;
  start: number;
}

function sceneryCells(span: Pick<ChannelSpan, 'start' | 'end'>, offset: number): SceneryCell[] {
  const first = Math.floor((span.start + offset) / CELL_LENGTH);
  const last = Math.floor((span.end + offset) / CELL_LENGTH);
  const cells: SceneryCell[] = [];
  for (let index = first; index <= last; index++) cells.push({ index, start: index * CELL_LENGTH - offset });
  return cells;
}

function quad(positions: number[], colors: number[], front: Color, back: Color, a: Frame, b: Frame, c: Frame, d: Frame): void {
  const points = [a, b, c, a, c, d];
  for (const [index, point] of points.entries()) {
    const tint = index < 2 || index === 3 ? front : back;
    positions.push(...point);
    colors.push(tint.r, tint.g, tint.b);
  }
}

function framePoint(facet: number, fitted: ChannelProfile, z: number, inset: number): Frame {
  const [x, y] = TUNNEL_POINTS[facet];
  return [profileX(fitted, x * inset), y * inset, z];
}

function magneticRail(profile: ChannelProfile, side: number, z: number, edge: number, blend: number): Frame {
  const flatX = profileX(profile, side * 5.85) + edge * 0.026;
  if (blend === 0) return [flatX, -2.927, z];
  const round = magneticPoint(side * 0.76 + edge * 0.012, MAGNETIC_RADIUS - 0.15);
  return [flatX + (round.x + profile.x - flatX) * blend, -2.927 + (round.y + 2.927) * blend, z];
}

function overlapsMagnetic(start: number, end: number, section: MagneticLayout): boolean {
  return start < section.station + MAGNETIC_LENGTH && end > section.station;
}

function overlapsGallery(start: number, end: number, station: number): boolean {
  return start < station + SIDE_SECONDS * FORWARD_SPEED + 27 && end > station - 23;
}

function magneticSectionAt(station: number, sprints: readonly MagneticLayout[]): MagneticLayout | undefined {
  return sprints.find(room => station >= room.station && station <= room.station + MAGNETIC_LENGTH);
}

function roundnessAt(station: number, sprints: readonly MagneticLayout[]): number {
  const section = magneticSectionAt(station, sprints);
  return section ? magneticRoundness(station - section.station, section.connections) : 0;
}

function sameMagneticShape(before: MagneticLayout, after: MagneticLayout): boolean {
  return before.station === after.station && before.connections?.fromPrevious === after.connections?.fromPrevious &&
    before.connections?.toNext === after.connections?.toNext && before.bends.length === after.bends.length &&
    before.bends.every((bend, index) => bend.every((value, field) => value === after.bends[index][field]));
}

function addFixture(batches: FixtureBatches, material: Material, color: Color, position: Frame, size: Frame, rotation = 0): void {
  const matrix = rotation === 0 ? new Matrix4().makeScale(...size) : new Matrix4().makeRotationZ(rotation).scale(new Vector3(...size));
  matrix.setPosition(...position);
  const instance = { matrix, color };
  const batch = batches.get(material);
  if (batch) batch.push(instance);
  else batches.set(material, [instance]);
}

function addGalleryFixtures(batches: FixtureBatches, profile: ChannelProfile, z: number, style: TunnelStyle, lamp: Color): void {
  const wallX = profileX(profile, -TUNNEL_HALF_WIDTH);
  addFixture(batches, galleryFixture, style.floor, [wallX + 0.055, 1.34, z], [0.11, 3.15, 5.2]);
  for (const y of [0.12, 1.5, 2.55]) {
    addFixture(batches, tinyLamp, lamp, [wallX + 0.13, y, z - 0.55], [0.055, 0.085, 2.75]);
  }
}

function addRailLamps(batches: FixtureBatches, profile: ChannelProfile, z: number,
  roundness: number, style: TunnelStyle, lamp: Color, marker: boolean): void {
  if (roundness > 0) {
    // Follow the skin all the way through the turnout. A fixed circular
    // radius would put the lights in the flight lane during the transition.
    const facets = marker ? [12, 44] : [5, 22, 38, 55];
    for (const facet of facets) {
      const [x, y] = roundedFrame(facet, profile, z, 0.98, roundness);
      const [nextX, nextY] = roundedFrame(facet + 1, profile, z, 0.98, roundness);
      addFixture(batches, tinyLamp, lamp, [x, y, z], [0.28, 0.055, marker ? 0.42 : 2.15], Math.atan2(nextY - y, nextX - x));
    }
    return;
  }

  for (const side of [-1, 1]) {
    if (marker) {
      addFixture(batches, tinyLamp, lamp, [profileX(profile, side * 6.17), 6.02, z], [0.24, 0.07, 0.53]);
    } else if (style.mount === 'ceiling') {
      addFixture(batches, tinyLamp, lamp, [profileX(profile, side * 4.45), 6.02, z], [0.47, 0.075, 2.36]);
    } else {
      const upright = style.mount === 'upright';
      addFixture(batches, tinyLamp, lamp, [profileX(profile, side * 9.49), upright ? 3.13 : 3.56, z],
        [0.08, upright ? 1.16 : 0.13, upright ? 0.33 : 3.26]);
    }
  }
}

function litPanel(tint: Color, sample: TunnelLight, lamp: Color, wall: number, wash: number, trim: boolean): Color {
  const base = trim ? 'rib' : wall === 0 ? 'floor' : 'wall';
  return lightColor(tint, sample, base).multiplyScalar(FACET_SHADE[wall])
    .lerp(lamp, wash * (wall === 0 || trim ? 0.045 : 0.12));
}

function skin(span: Pick<ChannelSpan, 'start' | 'end'>, origin: number, offset: number,
  profileAt: (station: number) => ChannelProfile, lightAt: LightAt, scenery: SceneryCell[],
  sprints: readonly MagneticLayout[], galleries: readonly number[]): Mesh {
  const positions: number[] = [];
  const colors: number[] = [];
  const facets = sprints.length ? ROUND_FACETS : TUNNEL_POINTS.length;
  const frame = sprints.length ? roundedFrame : framePoint;
  const frontTint = new Color();
  const backTint = new Color();
  const frontLamp = new Color();
  const backLamp = new Color();
  // Bake a gentle falloff around the main lamp into the skin itself. The
  // effect needs no point lights, shadow maps or per-frame animation.
  const washAt = (station: number) => 0.5 + 0.5 * Math.cos((station + offset - LAMP_STATION) * 2 * Math.PI / CELL_LENGTH);
  function sweep(start: number, end: number, inset: number, trimPass: boolean): void {
    const front = profileAt(start);
    const back = profileAt(end);
    const frontLight = lightAt(start);
    const backLight = lightAt(end);
    lightColor(frontLamp, frontLight, 'lamp');
    lightColor(backLamp, backLight, 'lamp');
    const frontWash = washAt(start);
    const backWash = washAt(end);
    const za = origin - start;
    const zb = origin - end;
    const from = roundnessAt(start, sprints);
    const to = roundnessAt(end, sprints);
    // The Gallery cutaway can share a cell with the Sprint's flat entrance.
    // Keep it open until the cylinder itself starts rounding out.
    const gallery = from + to === 0 && galleries.some(station => overlapsGallery(start, end, station));
    for (let side = 0; side < facets; side++) {
      const wall = Math.floor(side * TUNNEL_POINTS.length / facets);
      // Remove only the camera-facing skin and ribs. The physical collision
      // planes stay intact, with floor and ceiling visible from the side.
      if (gallery && wall >= 1 && wall <= 3) continue;
      const next = (side + 1) % facets;
      litPanel(frontTint, frontLight, frontLamp, wall, frontWash, trimPass);
      litPanel(backTint, backLight, backLamp, wall, backWash, trimPass);
      quad(positions, colors, frontTint, backTint,
        frame(side, front, za, inset, from), frame(next, front, za, inset, from),
        frame(next, back, zb, inset, to), frame(side, back, zb, inset, to));
    }
    if (trimPass) return;
    for (const side of [-1, 1]) {
      lightColor(frontTint, frontLight, 'rail');
      lightColor(backTint, backLight, 'rail');
      quad(positions, colors, frontTint, backTint, magneticRail(front, side, za, -1, from), magneticRail(front, side, za, 1, from),
        magneticRail(back, side, zb, 1, to), magneticRail(back, side, zb, -1, to));
    }
  }
  for (let station = span.start; station < span.end; station += 4) sweep(station, Math.min(station + 4, span.end), 1, false);
  for (const cell of scenery) {
    const style = fixtureStyle(lightAt(Math.min(span.end, Math.max(span.start, cell.start + LAMP_STATION))));
    const ribs = RIBS_BY_GRADE[style.grade];
    for (const band of ribs) {
      const start = Math.max(span.start, cell.start + band);
      const end = Math.min(span.end, cell.start + band + (band < 1 ? 1.15 : 0.31));
      if (end > start) sweep(start, end, band < 1 ? 0.969 : 0.99, true);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, bodyMaterial);
}

function createCell(index: number, marks: Landmarks, offset: number, appearance: TunnelScenery,
  sprints: readonly MagneticLayout[], galleries: readonly number[], corridor?: Corridor): Cell {
  const station = index * CELL_LENGTH;
  const group = new Group();
  const fixtures: FixtureBatches = new Map();
  const spans = corridor ? [{ channel: corridor.channel, start: station, end: station + CELL_LENGTH }] : cellSpans(index, marks);
  for (const span of spans) {
    const round = span.channel === 'trunk' ? sprints.filter(section => overlapsMagnetic(span.start, span.end, section)) : [];
    const profileAt = (at: number) => {
      const base = corridor?.profile ?? ('junction' in span ?
        passageProfile(span.channel, at, span.junction) : trunkProfile(at, marks));
      const section = magneticSectionAt(at, round);
      const shift = section ? magneticBendX(section.bends, at - section.station) : 0;
      return shift === 0 ? base : { ...base, x: base.x + shift };
    };
    const scenery = sceneryCells(span, offset);
    const cutaways = span.channel === 'trunk' ? galleries.filter(station => overlapsGallery(span.start, span.end, station)) : [];
    const lightAt = (at: number) => appearance.lightAt(corridor?.station ?? at, span.channel);
    group.add(skin(span, station, offset, profileAt, lightAt, scenery, round, cutaways));
    const channelId = span.channel === 'trunk' ? 71 : span.channel === 'bypass' ? 31 : 87;
    for (const cell of scenery) {
      const random = seededRandom(Math.imul(cell.index, 4567) + channelId);
      const at = cell.start + LAMP_STATION + (random() - 0.5) * 1.5;
      const sample = lightAt(Math.min(span.end, Math.max(span.start, at)));
      const style = fixtureStyle(sample);
      if (at >= span.start && at < span.end) {
        const lamp = lightColor(new Color(), sample, 'lamp');
        const profile = profileAt(at);
        const blend = roundnessAt(at, round);
        if (blend === 0 && cutaways.some(start => overlapsGallery(at, at, start))) {
          addGalleryFixtures(fixtures, profile, station - at, style, lamp);
        } else addRailLamps(fixtures, profile, station - at, blend, style, lamp, false);
      }
      const markerColor = lightColor(new Color(), sample, 'lamp').multiplyScalar(0.43 + 0.055 * style.grade);
      for (const position of MARKERS_BY_GRADE[style.grade]) {
        const crossing = cell.start + position;
        if (crossing < span.start || crossing >= span.end) continue;
        const profile = profileAt(crossing);
        const blend = roundnessAt(crossing, round);
        if (blend === 0 && cutaways.some(start => overlapsGallery(crossing, crossing, start))) {
          addFixture(fixtures, tinyLamp, markerColor, [profileX(profile, -9.49), 3.32, station - crossing], [0.09, 0.13, 0.62]);
        } else addRailLamps(fixtures, profile, station - crossing, blend, style, markerColor, true);
      }
    }
  }
  // Batch repeated fixtures within a cell so each material needs one draw.
  // Keeping the batches local preserves cell culling and the scenery offset.
  for (const [material, instances] of fixtures) {
    const batch = new InstancedMesh(trimBox, material, instances.length);
    instances.forEach(({ matrix, color }, index) => {
      batch.setMatrixAt(index, matrix);
      batch.setColorAt(index, color);
    });
    group.add(batch);
  }
  return { group, station };
}

function makePortal(junction: JunctionLandmark, station: number): Portal {
  const outline = new Shape();
  outline.moveTo(-25, -3.2);
  outline.lineTo(25, -3.2);
  outline.lineTo(25, 6.4);
  outline.lineTo(-25, 6.4);
  outline.closePath();
  const group = new Group();
  for (const channel of ['bypass', 'pressure'] as const) {
    const profile = passageProfile(channel, station, junction);
    const hole = new Path();
    for (const [index, [dx, y]] of [...TUNNEL_POINTS].reverse().entries()) {
      if (index === 0) hole.moveTo(profileX(profile, dx), y);
      else hole.lineTo(profileX(profile, dx), y);
    }
    hole.closePath();
    outline.holes.push(hole);

    // Both openings are actual holes in the bulkhead, and each joins its own
    // tube. The thin colored strips are navigation cues rather than route doors.
    for (const [index, [x, y]] of TUNNEL_POINTS.entries()) {
      const [nextX, nextY] = TUNNEL_POINTS[(index + 1) % TUNNEL_POINTS.length];
      const start = new Vector3(profileX(profile, x), y, 0);
      const end = new Vector3(profileX(profile, nextX), nextY, 0);
      const strip = new Mesh(trimBox, gateColors[channel]);
      strip.position.copy(start.clone().lerp(end, 0.5));
      strip.scale.set(start.distanceTo(end), 0.085, 0.10);
      strip.rotation.z = Math.atan2(end.y - start.y, end.x - start.x);
      group.add(strip);
    }
  }
  group.add(new Mesh(new ShapeGeometry(outline), drainMaterial));
  return { group, station };
}

function freeCell(cell: Cell): void {
  for (const object of cell.group.children) {
    if (object instanceof InstancedMesh) object.dispose();
    else if (isMesh(object) && object.geometry !== trimBox) object.geometry.dispose();
  }
  cell.group.removeFromParent();
}

export class TunnelTrack {
  readonly group = new Group();
  private readonly appearance: TunnelScenery;
  private readonly cells = new Map<number, Cell>();
  private portals: Portal[] = [];
  private marks: Landmarks = [];
  private geometryKeys: string[] = [];
  private corridor?: Corridor;
  private sceneryOffset = 0;
  private sprints: readonly MagneticLayout[] = [];
  private galleryStations: readonly number[] = [];

  constructor(appearance = new TunnelScenery()) {
    this.appearance = appearance;
  }

  setCorridor(channel: Channel, profile: ChannelProfile, station: number): void {
    this.clearCells();
    this.corridor = { channel, profile, station };
  }

  setSceneryOffset(offset: number): void {
    if (this.sceneryOffset === offset) return;
    this.sceneryOffset = offset;
    this.clearCells();
  }

  clearCells(): void {
    for (const cell of this.cells.values()) freeCell(cell);
    this.cells.clear();
  }

  refreshScenery(firstChangedStation: number): void {
    if (firstChangedStation === Infinity) return;
    for (const [index, cell] of this.cells) {
      if (cell.station + CELL_LENGTH < firstChangedStation) continue;
      freeCell(cell);
      this.cells.delete(index);
    }
  }

  setMagneticSections(sections: readonly MagneticLayout[]): void {
    this.sprints = this.updateSections(this.sprints, sections, overlapsMagnetic, sameMagneticShape);
  }

  setSideGalleries(stations: readonly number[]): void {
    this.galleryStations = this.updateSections(this.galleryStations, stations, overlapsGallery);
  }

  private updateSections<T>(before: readonly T[], next: readonly T[],
    overlaps: (start: number, end: number, section: T) => boolean, same: (a: T, b: T) => boolean = Object.is): readonly T[] {
    if (before.length === next.length && before.every((section, index) => same(section, next[index]))) return before;
    // Keep cells behind the latest room intact as the camera travels across
    // the boundary. Only changed entrances and exits need new geometry.
    const changed = [
      ...before.filter(section => !next.some(candidate => same(section, candidate))),
      ...next.filter(section => !before.some(candidate => same(section, candidate))),
    ];
    for (const [index, cell] of this.cells) {
      const end = cell.station + CELL_LENGTH;
      if (!changed.some(section => overlaps(cell.station, end, section))) continue;
      freeCell(cell);
      this.cells.delete(index);
    }
    return next;
  }

  setTrack(next: Landmarks): void {
    const keys = next.map(junction => JSON.stringify([junction.approach, junction.split, junction.merge, junction.passages]));
    let unchanged = 0;
    while (unchanged < keys.length && keys[unchanged] === this.geometryKeys[unchanged]) unchanged++;
    if (unchanged === keys.length && unchanged === this.geometryKeys.length) return;

    const affected = Math.min(this.marks[unchanged]?.approach ?? Infinity, next[unchanged]?.approach ?? Infinity);
    this.refreshScenery(affected);
    this.marks = next;
    this.geometryKeys = keys;
    for (const portal of this.portals) {
      portal.group.traverse(object => { if (isMesh(object) && object.geometry !== trimBox) object.geometry.dispose(); });
      portal.group.removeFromParent();
    }
    this.portals = next.flatMap(junction => [makePortal(junction, junction.split), makePortal(junction, junction.merge)]);
    for (const portal of this.portals) this.group.add(portal.group);
  }

  draw(distance: number): void {
    const first = Math.floor((distance - BEHIND) / CELL_LENGTH);
    const last = Math.floor((distance + AHEAD) / CELL_LENGTH);
    // Keep scenery anchored per cell. Collidable debris comes from the
    // course snapshot, so this decorative layer never spawns loose objects.
    for (const [index, cell] of this.cells) {
      if (index < first || index > last) {
        freeCell(cell);
        this.cells.delete(index);
      }
    }
    for (let index = first; index <= last; index++) {
      let cell = this.cells.get(index);
      if (!cell) {
        cell = createCell(index, this.marks, this.sceneryOffset, this.appearance, this.sprints, this.galleryStations, this.corridor);
        this.cells.set(index, cell);
        this.group.add(cell.group);
      }
      cell.group.position.z = distance - cell.station;
    }
    for (const portal of this.portals) {
      portal.group.position.z = distance - portal.station;
      portal.group.visible = portal.group.position.z > -AHEAD && portal.group.position.z < BEHIND;
    }
  }
}
