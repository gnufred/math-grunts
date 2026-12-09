import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, Vector3,
} from 'three';
import type { Material } from 'three';
import { seededRandom } from '../game/random.ts';
import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { MAGNETIC_LENGTH, MAGNETIC_RADIUS, magneticPoint, magneticRoundness } from '../shared/magnetic-track.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import {
  CELL_LENGTH, cellSpans, passageProfile, profileX, trunkProfile,
  TUNNEL_HALF_WIDTH, TUNNEL_POINTS,
} from '../shared/track-layout.ts';
import type { Channel, ChannelProfile, ChannelSpan, JunctionLandmark, Landmarks } from '../shared/track-layout.ts';
import { ROUND_FACETS, roundedFrame } from './magnetic-scenery.ts';
import { isMesh } from './release-model.ts';

const AHEAD = 148;
const BEHIND = 27;
const COLORS: Record<Channel, string[]> = {
  trunk: ['#504550', '#5b3b3e', '#3d333c', '#503844', '#392d3b', '#4b3442', '#41343e', '#56383c'],
  bypass: ['#314a50', '#43575d', '#2c3f4a', '#41515b', '#2e3b46', '#394b54', '#304652', '#40565d'],
  pressure: ['#62464a', '#754f42', '#512f38', '#694141', '#462e3e', '#5d3742', '#523542', '#786054'],
};
const TRIM: Record<Channel, string> = { trunk: '#93665c', bypass: '#599594', pressure: '#b17455' };
const RAIL: Record<Channel, string> = { trunk: '#c28a69', bypass: '#88b4a1', pressure: '#e9a064' };
const bodyMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: DoubleSide });
const drainMaterial = new MeshStandardMaterial({ color: '#655961', roughness: 0.9, side: DoubleSide });
const trimBox = new BoxGeometry(1, 1, 1);
const tinyLamp = new MeshBasicMaterial({ color: '#f5bc8d' });
const gateColors = { bypass: new MeshBasicMaterial({ color: '#bdd776' }), pressure: new MeshBasicMaterial({ color: '#f4a078' }) };
const MAGNETIC_PANELS = ['#263d47', '#2d4852', '#34505a', '#2b414d'].map(tint => new Color(tint));
const MAGNETIC_RIB = new Color('#537e82');
const MAGNETIC_RAIL = new Color('#72bfb8');
const GALLERY_PANELS = ['#414a50', '#40515a', '#354349', '#344a4d'].map(tint => new Color(tint));
const GALLERY_RIB = new Color('#80725a');
const galleryFixture = new MeshStandardMaterial({ color: '#293940', roughness: 0.9 });
const galleryLamp = new MeshBasicMaterial({ color: '#87aaab' });

type Frame = [number, number, number];
type FixtureBatches = Map<Material, Matrix4[]>;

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

function quad(positions: number[], colors: number[], tint: Color, a: Frame, b: Frame, c: Frame, d: Frame): void {
  for (const point of [a, b, c, a, c, d]) {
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

function overlapsMagnetic(start: number, end: number, station: number | undefined): station is number {
  return station !== undefined && start < station + MAGNETIC_LENGTH && end > station;
}

function overlapsGallery(start: number, end: number, station: number | undefined): station is number {
  return station !== undefined && start < station + SIDE_SECONDS * FORWARD_SPEED + 27 && end > station - 23;
}

function addFixture(batches: FixtureBatches, material: Material, position: Frame, size: Frame): void {
  const instance = new Matrix4().makeScale(...size).setPosition(...position);
  const batch = batches.get(material);
  if (batch) batch.push(instance);
  else batches.set(material, [instance]);
}

function addGalleryFixtures(batches: FixtureBatches, profile: ChannelProfile, z: number): void {
  const wallX = profileX(profile, -TUNNEL_HALF_WIDTH);
  addFixture(batches, galleryFixture, [wallX + 0.06, 1.18, z], [0.13, 2.95, 4.65]);
  for (const y of [-0.08, 2.43]) {
    addFixture(batches, galleryLamp, [wallX + 0.14, y, z - 0.67], [0.07, 0.075, 2.85]);
  }
}

function skin(span: Pick<ChannelSpan, 'channel' | 'start' | 'end'>, origin: number,
  profileAt: (station: number) => ChannelProfile, scenery: SceneryCell[], magnetic?: number, galleryStation?: number): Mesh {
  const positions: number[] = [];
  const colors: number[] = [];
  const tones = COLORS[span.channel].map(value => new Color(value));
  const trim = new Color(TRIM[span.channel]);
  const rail = new Color(RAIL[span.channel]);
  const facets = magnetic === undefined ? TUNNEL_POINTS.length : ROUND_FACETS;
  const tint = new Color();
  function sweep(start: number, end: number, inset: number, trimPass: boolean): void {
    const front = profileAt(start);
    const back = profileAt(end);
    const za = origin - start;
    const zb = origin - end;
    const from = magnetic === undefined ? 0 : magneticRoundness(start - magnetic);
    const to = magnetic === undefined ? 0 : magneticRoundness(end - magnetic);
    const blend = (from + to) / 2;
    const frame = magnetic === undefined ? framePoint : roundedFrame;
    // The Gallery cutaway can share a cell with the Sprint's flat entrance.
    // Keep it open until the cylinder itself starts rounding out.
    const gallery = blend === 0 && overlapsGallery(start, end, galleryStation);
    for (let side = 0; side < facets; side++) {
      const wall = Math.floor(side * TUNNEL_POINTS.length / facets);
      // Remove only the camera-facing skin and ribs. The physical collision
      // planes stay intact, with floor and ceiling visible from the side.
      if (gallery && wall >= 1 && wall <= 3) continue;
      const next = (side + 1) % facets;
      const tone = tones[Math.floor(side * tones.length / facets)];
      tint.copy(trimPass ? trim : tone);
      if (blend > 0) tint.lerp(trimPass ? MAGNETIC_RIB : MAGNETIC_PANELS[Math.floor(side / 3) % 4], blend);
      if (gallery) tint.copy(trimPass ? GALLERY_RIB : GALLERY_PANELS[wall % 4]);
      quad(positions, colors, tint,
        frame(side, front, za, inset, from), frame(next, front, za, inset, from),
        frame(next, back, zb, inset, to), frame(side, back, zb, inset, to));
    }
    if (trimPass) return;
    for (const side of [-1, 1]) {
      tint.copy(rail).lerp(MAGNETIC_RAIL, blend);
      quad(positions, colors, tint, magneticRail(front, side, za, -1, from), magneticRail(front, side, za, 1, from),
        magneticRail(back, side, zb, 1, to), magneticRail(back, side, zb, -1, to));
    }
  }
  for (let station = span.start; station < span.end; station += 4) sweep(station, Math.min(station + 4, span.end), 1, false);
  const ribs = span.channel === 'pressure' ? [0.1, 6.4, 12.6] : [0.18, 8.15];
  for (const cell of scenery) {
    for (const offset of ribs) {
      const start = Math.max(span.start, cell.start + offset);
      const end = Math.min(span.end, cell.start + offset + (offset < 1 ? 1.15 : 0.31));
      if (end > start) sweep(start, end, offset < 1 ? 0.969 : 0.99, true);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, bodyMaterial);
}

function createCell(index: number, marks: Landmarks, offset: number, corridor?: Corridor, magnetic?: number, gallery?: number): Cell {
  const station = index * CELL_LENGTH;
  const group = new Group();
  const fixtures: FixtureBatches = new Map();
  const spans = corridor ? [{ channel: corridor.channel, start: station, end: station + CELL_LENGTH }] : cellSpans(index, marks);
  for (const span of spans) {
    const profileAt = (at: number) => corridor?.profile ?? ('junction' in span ?
      passageProfile(span.channel, at, span.junction) : trunkProfile(at, marks));
    const scenery = sceneryCells(span, offset);
    const round = span.channel === 'trunk' && overlapsMagnetic(span.start, span.end, magnetic) ? magnetic : undefined;
    group.add(skin(span, station, profileAt, scenery, round, span.channel === 'trunk' ? gallery : undefined));
    const channelId = span.channel === 'trunk' ? 71 : span.channel === 'bypass' ? 31 : 87;
    for (const cell of scenery) {
      const random = seededRandom(Math.imul(cell.index, 4567) + channelId);
      const at = cell.start + 2.2 + random() * 11;
      if (at < span.start || at >= span.end) continue;
      if (round !== undefined && magneticRoundness(at - round) > 0) continue;
      const profile = profileAt(at);
      if (span.channel === 'trunk' && overlapsGallery(at, at, gallery)) addGalleryFixtures(fixtures, profile, station - at);
      for (const sign of [-1, 1]) {
        addFixture(fixtures, tinyLamp, [profileX(profile, sign * 6.57), 5.85, station - at], [0.56, 0.07, 1.28]);
      }
    }
  }
  // Batch repeated fixtures within a cell so each material needs one draw.
  // Keeping the batches local preserves cell culling and the scenery offset.
  for (const [material, transforms] of fixtures) {
    const batch = new InstancedMesh(trimBox, material, transforms.length);
    transforms.forEach((transform, index) => batch.setMatrixAt(index, transform));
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
  private readonly cells = new Map<number, Cell>();
  private portals: Portal[] = [];
  private marks: Landmarks = [];
  private geometryKeys: string[] = [];
  private corridor?: Corridor;
  private sceneryOffset = 0;
  private magneticStation?: number;
  private galleryStation?: number;

  setCorridor(channel: Channel, profile: ChannelProfile): void {
    this.clearCells();
    this.corridor = { channel, profile };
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

  setMagneticSection(station: number | undefined): void {
    if (station === this.magneticStation) return;
    for (const [index, cell] of this.cells) {
      const end = cell.station + CELL_LENGTH;
      if (!overlapsMagnetic(cell.station, end, station) && !overlapsMagnetic(cell.station, end, this.magneticStation)) continue;
      freeCell(cell);
      this.cells.delete(index);
    }
    this.magneticStation = station;
  }

  setSideGallery(station: number | undefined): void {
    if (station === this.galleryStation) return;
    for (const [index, cell] of this.cells) {
      const end = cell.station + CELL_LENGTH;
      if (!overlapsGallery(cell.station, end, station) && !overlapsGallery(cell.station, end, this.galleryStation)) continue;
      freeCell(cell);
      this.cells.delete(index);
    }
    this.galleryStation = station;
  }

  setTrack(next: Landmarks): void {
    const keys = next.map(junction => JSON.stringify([junction.approach, junction.split, junction.merge, junction.passages]));
    let unchanged = 0;
    while (unchanged < keys.length && keys[unchanged] === this.geometryKeys[unchanged]) unchanged++;
    if (unchanged === keys.length && unchanged === this.geometryKeys.length) return;

    const affected = Math.min(this.marks[unchanged]?.approach ?? Infinity, next[unchanged]?.approach ?? Infinity);
    for (const [index, cell] of this.cells) {
      if (cell.station + CELL_LENGTH > affected) {
        freeCell(cell);
        this.cells.delete(index);
      }
    }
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
        cell = createCell(index, this.marks, this.sceneryOffset, this.corridor, this.magneticStation, this.galleryStation);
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
