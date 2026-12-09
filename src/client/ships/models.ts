import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, Shape, SphereGeometry, TorusGeometry,
} from 'three';
import type { PilotId } from '../../shared/model.ts';
import { SHIP_DESIGNS } from './designs.ts';

const box = new BoxGeometry(1, 1, 1);
const sphere = new SphereGeometry(1, 8, 5);
const jewel = new OctahedronGeometry(1);
const cylinder = new CylinderGeometry(1, 1, 1, 10);
const nozzleRing = new TorusGeometry(1, 0.1, 5, 12);

type HullMaterial = MeshStandardMaterial | MeshBasicMaterial;
type Coordinate = readonly [x: number, z: number];
type Station = readonly [z: number, width: number, roof: number, bottom: number];
type ProfilePoint = readonly [z: number, value: number];

function plate(color: string, metalness = 0.16): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.72, metalness, flatShading: true });
}

function lit(color: string): MeshBasicMaterial {
  return new MeshBasicMaterial({ color });
}

function piece(geometry: BufferGeometry, material: HullMaterial,
  x: number, y: number, z: number, width = 1, height = 1, depth = 1): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  return mesh;
}

function shape(outline: readonly Coordinate[]): Shape {
  const profile = new Shape();
  for (const [index, [x, z]] of outline.entries()) {
    if (index) profile.lineTo(x, z);
    else profile.moveTo(x, z);
  }
  profile.closePath();
  return profile;
}

function extrusion(outline: readonly Coordinate[], depth: number, bevel: number): ExtrudeGeometry {
  const geometry = new ExtrudeGeometry(shape(outline), {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1,
  });
  geometry.userData.ownedByModel = true;
  return geometry;
}

function deck(outline: readonly Coordinate[], y: number, depth: number, material: HullMaterial, bevel = 0.035): Mesh {
  const geometry = extrusion(outline, depth, bevel);
  geometry.rotateX(Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.y = y + depth * 0.5;
  return mesh;
}

function pairDeck(
  root: Group, profile: readonly Coordinate[], y: number, depth: number, material: HullMaterial, bevel?: number,
): void {
  for (const sign of [-1, 1]) root.add(deck(profile.map(([x, z]) => [sign * x, z]), y, depth, material, bevel));
}

function modelGeometry(positions: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.userData.ownedByModel = true;
  return geometry;
}

function hull(stations: readonly Station[], material: MeshStandardMaterial): Mesh {
  // Six-sided stations give each fuselage its own profile while keeping the
  // nose on negative Z for flight, turntable views, and existing shot effects.
  const rings = stations.map(([z, w, top, bottom]) => [
    [-w, 0, z], [-w * 0.56, top, z], [w * 0.56, top, z], [w, 0, z],
    [w * 0.58, bottom, z], [-w * 0.58, bottom, z],
  ]);
  const positions: number[] = [];
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let face = 0; face < 6; face++) {
      const next = (face + 1) % 6;
      positions.push(
        ...rings[ring][face], ...rings[ring + 1][next], ...rings[ring][next],
        ...rings[ring][face], ...rings[ring + 1][face], ...rings[ring + 1][next],
      );
    }
  }
  const first = rings[0];
  const last = rings[rings.length - 1];
  for (let index = 1; index < 5; index++) {
    positions.push(...first[0], ...first[index], ...first[index + 1], ...last[0], ...last[index + 1], ...last[index]);
  }
  const mesh = new Mesh(modelGeometry(positions), material);
  mesh.name = 'Fuselage';
  return mesh;
}

function profileAt(profile: readonly ProfilePoint[], z: number): number {
  const end = profile.findIndex(([cut], index) => index > 0 && cut >= z);
  const [from, a] = profile[end - 1];
  const [to, b] = profile[end];
  return a + (b - a) * (z - from) / (to - from);
}

function roofStripe(stations: readonly Station[], widths: readonly ProfilePoint[], material: MeshStandardMaterial): Mesh {
  const roof: ProfilePoint[] = stations.map(([z, , y]) => [z, y]);
  const from = widths[0][0];
  const to = widths[widths.length - 1][0];
  const cuts = new Set(widths.map(([z]) => z));
  for (const [z] of stations) if (z > from && z < to) cuts.add(z);
  const sections = [...cuts].sort((a, b) => a - b).map(z => [profileAt(widths, z), profileAt(roof, z), z]);
  const positions: number[] = [];
  for (let index = 1; index < sections.length; index++) {
    const [a, topA, zA] = sections[index - 1];
    const [b, topB, zB] = sections[index];
    positions.push(-a, topA, zA, -b, topB, zB, a, topA, zA, a, topA, zA, -b, topB, zB, b, topB, zB);
  }
  // Split the paint at each hull bend. Depth bias lets it sit on the roof
  // without fighting the underlying face or leaving a gap at the nose.
  const paint = material.clone();
  paint.polygonOffset = true;
  paint.polygonOffsetFactor = -1;
  paint.polygonOffsetUnits = -1;
  const stripe = new Mesh(modelGeometry(positions), paint);
  stripe.name = 'Fuselage stripe';
  return stripe;
}

function optic(root: Group, glass: MeshStandardMaterial, x: number, y: number, z: number,
  w: number, h: number, d: number): void {
  root.add(piece(sphere, glass, x, y, z, w, h, d));
}

function thruster(root: Group, body: MeshStandardMaterial, glow: MeshBasicMaterial,
  x: number, y: number, z: number, radius: number, depth: number): void {
  const shell = piece(cylinder, body, x, y, z, radius, depth, radius);
  shell.rotation.x = Math.PI / 2;
  const aperture = piece(cylinder, glow, x, y, z + depth * 0.5, radius * 0.7, 0.032, radius * 0.7);
  aperture.rotation.x = Math.PI / 2;
  aperture.name = 'Engine aperture';
  root.add(shell, aperture, piece(nozzleRing, body, x, y, z + depth * 0.52, radius * 0.83, radius * 0.83, 0.64));
}

function finePrint(paint: string): Group {
  const root = new Group();
  const graphite = plate('#292e3a');
  const green = plate(paint);
  const ivory = plate('#f2e8cc');
  const glass = plate('#344d56', 0.38);
  const drive = lit('#d6ff8c');

  const stations: Station[] = [[-2.34, 0.26, 0.07, -0.07], [-1.53, 0.74, 0.27, -0.22], [-0.25, 0.91, 0.39, -0.31],
    [0.83, 0.91, 0.38, -0.27], [1.71, 0.53, 0.15, -0.16]];
  root.add(hull(stations, graphite), roofStripe(stations, [[-1.97, 0.115], [-0.8, 0.25], [0.99, 0.3], [1.45, 0.15]], ivory));
  // The fuselage narrows ahead of the trailing edge. The wing roots bridge
  // that taper beneath the green decks.
  pairDeck(root, [[0.41, 0.63], [0.81, 0.67], [1.45, 1.4], [1.36, 1.52], [0.3, 1.52]], 0.015, 0.2, graphite, 0.027);
  pairDeck(root, [[0.59, -1.15], [1.48, -0.77], [2.22, 0.23], [2.12, 1.33], [1.47, 1.62], [0.72, 1.15]], 0.06, 0.23, green);
  pairDeck(root, [[1.24, -0.71], [1.61, -0.59], [1.95, 0.23], [1.89, 1.21],
    [1.56, 1.46], [1.22, 1.1]], 0.24, 0.22, graphite, 0.065);
  pairDeck(root, [[1.57, -0.5], [1.69, -0.37], [1.87, 0.33], [1.84, 0.98], [1.66, 1.17]], 0.405, 0.044, green, 0.014);
  optic(root, glass, 0, 0.404, -0.69, 0.4, 0.27, 0.62);
  for (const side of [-1, 1]) {
    // Keep the entire nozzle rim aft of the wing's outer bevel.
    thruster(root, graphite, drive, side * 1.59, 0.17, 1.44, 0.26, 0.6);
    root.add(piece(box, ivory, side * 0.88, 0.214, 0.83, 0.14, 0.056, 0.62));
    root.add(piece(box, drive, side * 2.0, 0.225, 0.58, 0.17, 0.04, 0.43));
  }
  return root;
}

function exitFee(paint: string): Group {
  const root = new Group();
  const vermilion = plate(paint);
  const rust = plate('#a53836');
  const pearl = plate('#ffe4b9');
  const graphite = plate('#302731');
  const glass = plate('#413742', 0.42);
  const drive = lit('#ffd086');
  const stations: Station[] = [[-2.64, 0.06, 0.04, -0.03], [-1.78, 0.32, 0.19, -0.15], [-0.38, 0.53, 0.34, -0.29],
    [0.78, 0.5, 0.23, -0.24], [1.58, 0.38, 0.17, -0.16]];
  root.add(hull(stations, vermilion), roofStripe(stations, [[-2.21, 0.065], [-0.94, 0.17]], pearl));
  pairDeck(root, [[0.36, -0.68], [0.85, -0.31], [2.11, 0.86], [2.08, 1.31], [0.98, 1.04], [0.43, 0.68]], 0.012, 0.115, vermilion);
  pairDeck(root, [[1.02, 0.05], [1.81, 0.79], [2.05, 1.0], [1.93, 1.17], [0.99, 0.75]], 0.085, 0.037, rust, 0.009);
  pairDeck(root, [[0.74, 0.08], [0.91, 0.21], [1.6, 0.88], [1.49, 0.94], [0.8, 0.55]], 0.109, 0.021, pearl, 0.004);
  pairDeck(root, [[0.42, 0.05], [0.74, 0.4], [0.81, 1.47], [0.58, 1.42], [0.39, 0.88]], 0.21, 0.23, graphite);
  optic(root, glass, 0, 0.315, -0.6, 0.33, 0.27, 0.72);
  thruster(root, graphite, drive, 0, -0.02, 1.46, 0.39, 0.76);
  for (const side of [-1, 1]) {
    root.add(piece(box, drive, side * 1.99, 0.1, 1.07, 0.13, 0.055, 0.2));
    root.add(piece(box, pearl, side * 0.62, 0.37, 1.03, 0.1, 0.024, 0.42));
  }
  const vent = piece(box, graphite, 0.31, 0.15, -1.1, 0.14, 0.07, 0.32);
  vent.rotation.set(-0.2, 0, -0.65);
  root.add(vent);
  return root;
}

function patchwork(paint: string): Group {
  const root = new Group();
  const turquoise = plate(paint);
  const primer = plate('#25686b');
  const copper = plate('#cc8549', 0.26);
  const graphite = plate('#33363c');
  const glass = plate('#4d887c', 0.4);
  const drive = lit('#8ef7ed');
  root.add(hull([[-1.42, 0.44, 0.14, -0.24], [-0.84, 0.86, 0.38, -0.35], [0.87, 0.88, 0.43, -0.39],
    [1.46, 0.59, 0.26, -0.22]], primer));
  root.add(deck([[-0.75, -0.63], [-0.6, -0.94], [0.6, -0.94], [0.77, -0.64],
    [0.77, 0.62], [-0.77, 0.62]], 0.38, 0.22, turquoise, 0.075));
  optic(root, glass, 0, 0.51, -0.42, 0.51, 0.21, 0.47);
  pairDeck(root, [[0.74, -1.26], [1.38, -1.42], [1.97, -0.32], [1.98, 1.39], [1.49, 1.74], [0.78, 1.39]], -0.01, 0.49, turquoise, 0.095);
  pairDeck(root, [[0.76, -0.89], [1.55, -0.87], [1.53, -1.99], [1.1, -2.2],
    [0.7, -2.1], [0.76, -1.77], [1.07, -1.76], [1.09, -1.4], [0.79, -1.39]], -0.11, 0.23, graphite);
  pairDeck(root, [[1.1, -1.92], [1.42, -1.87], [1.42, -1.58], [1.08, -1.58]], 0.073, 0.09, copper, 0.018);
  for (const side of [-1, 1]) {
    // The aft pod bevel is wider than its outline. Seat the exhaust beyond
    // that peak so a sliver of armor cannot cut across the glowing face.
    thruster(root, graphite, drive, side * 1.35, -0.02, 1.6, 0.43, 0.63);
    for (let line = 0; line < 3; line++) {
      const pipe = piece(cylinder, copper, side * (1.13 + line * 0.147), 0.36, 0.42, 0.051, 1.19, 0.051);
      pipe.rotation.x = Math.PI / 2;
      root.add(pipe);
    }
    root.add(piece(box, graphite, side * 1.8, 0.25, 0.25, 0.13, 0.14, 1.16));
    root.add(piece(box, drive, side * 1.83, 0.29, -0.34, 0.19, 0.068, 0.22));
  }
  root.add(piece(box, copper, -0.35, 0.52, 0.29, 0.47, 0.11, 0.57));
  root.add(piece(box, graphite, 0.38, 0.45, 0.93, 0.55, 0.22, 0.51));
  return root;
}

function hardReset(paint: string): Group {
  const root = new Group();
  const violet = plate(paint);
  const pearl = plate('#e2dce9');
  const graphite = plate('#2b2538');
  const glass = plate('#544769', 0.36);
  const core = lit('#dfb5ff');
  root.add(hull([[-1.68, 0.23, 0.08, -0.12], [-0.89, 0.4, 0.25, -0.24], [0.66, 0.55, 0.48, -0.31],
    [1.65, 0.41, 0.32, -0.23]], graphite));
  // Bed the outriggers into the aft hull while keeping the split bow open.
  pairDeck(root, [[0.27, 0.51], [0.92, 0.5], [1.23, 0.99], [0.83, 1.22], [0.36, 1.11]], 0.015, 0.17, graphite, 0.022);
  pairDeck(root, [[0.81, -2.27], [1.11, -2.19], [1.79, -0.72], [2.14, 0.2], [1.88, 1.23],
    [0.91, 1.44], [0.54, 0.78], [0.85, 0.37], [1.04, -0.28], [0.76, -1.61]], 0.1, 0.21, violet, 0.048);
  pairDeck(root, [[0.86, -2.16], [1.01, -2.14], [1.59, -0.77], [1.87, 0.0], [1.74, 0.36],
    [1.39, -0.29]], 0.246, 0.048, pearl, 0.012);
  pairDeck(root, [[1.06, 0.47], [1.77, 0.36], [1.59, 1.48], [0.91, 1.52]], 0.23, 0.24, graphite);
  root.add(piece(jewel, core, 0, 0.49, -0.41, 0.26, 0.3, 0.84));
  optic(root, glass, 0, 0.4, 0.52, 0.38, 0.34, 0.57);
  for (const side of [-1, 1]) {
    const surface = extrusion([[-1.41, -0.11], [-0.78, 0.96], [0.26, 0.77], [0.45, -0.09]], 0.105, 0.025);
    surface.rotateY(Math.PI / 2);
    const fin = new Mesh(surface, violet);
    fin.position.set(side * 1.2 - 0.052, 0.27, 0.13);
    fin.rotation.z = -side * 0.16;
    root.add(fin);
    root.add(piece(box, pearl, side * 1.21, 0.32, 1.08, 0.36, 0.07, 0.54));
    root.add(piece(box, core, side * 0.95, 0.254, -1.51, 0.12, 0.027, 0.38));
    thruster(root, graphite, core, side * 1.26, 0.12, 1.42, 0.24, 0.49);
  }
  thruster(root, graphite, core, 0, 0.04, 1.53, 0.27, 0.55);
  return root;
}

const factories: Record<PilotId, (paint: string) => Group> = {
  vesper: finePrint, tali: exitFee, molt: patchwork, general: hardReset,
};

/** Shipyard and flight both render these hulls. Paint overrides are for previews. */
export function shipMesh(pilot: PilotId, paint: string = SHIP_DESIGNS[pilot].color): Group {
  const ship = factories[pilot](paint);
  ship.name = SHIP_DESIGNS[pilot].name;
  return ship;
}
