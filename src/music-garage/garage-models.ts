import {
  BoxGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Shape, TubeGeometry, Vector3,
} from 'three';
import type { Material } from 'three';

const BOX = new BoxGeometry(1, 1, 1);
const DISC = new CylinderGeometry(1, 1, 1, 18);
const SHADOW = new CircleGeometry(1, 18).rotateX(-Math.PI / 2);

function paint(color: string, metalness = .12): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: .8, metalness, flatShading: true });
}

function box(group: Group, material: Material, x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const mesh = new Mesh(BOX, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  group.add(mesh);
  return mesh;
}

function disc(group: Group, material: Material, x: number, y: number, z: number, radius: number, thickness: number): Mesh {
  const mesh = new Mesh(DISC, material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.scale.set(radius, thickness, radius);
  group.add(mesh);
  return mesh;
}

function arch(group: Group, material: Material, radius: number, shoulder: number, bottom: number, z: number, thickness: number): void {
  const outline = new Shape();
  outline.moveTo(-radius, bottom);
  outline.lineTo(radius, bottom);
  outline.lineTo(radius, shoulder);
  outline.absarc(0, shoulder, radius, 0, Math.PI, false);
  outline.lineTo(-radius, bottom);
  const shell = new Mesh(new ExtrudeGeometry(outline, { depth: thickness, bevelEnabled: false, curveSegments: 9 }), material);
  shell.position.z = z;
  group.add(shell);
}

function tubing(group: Group, material: Material, points: readonly (readonly [number, number, number])[], width: number): void {
  const path = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  group.add(new Mesh(new TubeGeometry(path, points.length * 3, width, 5, false), material));
}

function shadow(group: Group, x: number, z: number, radius: number, length: number): void {
  const mesh = new Mesh(SHADOW, new MeshBasicMaterial({ color: '#140f15', transparent: true, opacity: .46, depthWrite: false }));
  mesh.position.set(x, .014, z);
  mesh.scale.set(radius, 1, length);
  group.add(mesh);
}

export function jukebox(): { cabinet: Group; vinyl: Group; light: MeshStandardMaterial } {
  const cabinet = new Group();
  const casework = paint('#2b6964');
  const brass = paint('#bc8961', .32);
  const ivory = paint('#edc7a2');
  const copper = paint('#8d4137');
  const plate = paint('#202c2f');
  const dark = paint('#151c22');
  const glass = paint('#293d3b', .36);
  const light = new MeshStandardMaterial({ color: '#a9e0aa', emissive: '#68db87', emissiveIntensity: .35, roughness: .42 });
  const amber = new MeshBasicMaterial({ color: '#ffba6f' });
  const chromed = paint('#7a8a82', .32);
  box(cabinet, dark, 0, .085, .01, 1.58, .17, .99);
  arch(cabinet, casework, .74, 1.78, .11, -.43, .81);
  arch(cabinet, brass, .73, 1.78, .19, .38, .08);
  arch(cabinet, copper, .663, 1.78, .24, .465, .033);
  arch(cabinet, plate, .577, 1.78, .33, .50, .035);
  arch(cabinet, glass, .485, 1.77, 1.42, .539, .018);
  const halo = Array.from({ length: 10 }, (_, index) => {
    const angle = index * Math.PI / 9;
    return [Math.cos(angle) * .614, 1.78 + Math.sin(angle) * .614, .511] as const;
  });
  tubing(cabinet, light, [[.614, .64, .511], [.614, 1.66, .511], ...halo, [-.614, 1.64, .511], [-.614, .64, .511]], .031);
  box(cabinet, copper, 0, 1.298, .56, 1.19, .135, .12);
  box(cabinet, light, 0, 1.305, .623, .66, .06, .013);
  for (const sign of [-1, 1]) {
    box(cabinet, ivory, sign * .47, 1.296, .63, .18, .07, .035);
    box(cabinet, dark, sign * .49, .86, .599, .084, .47, .049);
    for (let index = 0; index < 3; index++) box(cabinet, index === 1 ? amber : chromed, sign * (.25 + index * .07), 1.16, .608, .042, .038, .024);
  }
  box(cabinet, dark, 0, .75, .565, .79, .64, .036);
  for (let index = 0; index < 8; index++) {
    box(cabinet, index % 4 === 0 ? brass : chromed, 0, .49 + index * .071, .593, .75, .016, .022);
  }
  const vinyl = new Group();
  vinyl.position.set(0, 1.775, .567);
  cabinet.add(vinyl);
  disc(vinyl, dark, 0, 0, 0, .319, .034);
  const grooves = [paint('#353b3b'), dark, paint('#343c3e'), dark];
  for (const [index, shade] of grooves.entries()) disc(vinyl, shade, 0, 0, .019 + index * .005, .291 - index * .037, .004);
  disc(vinyl, copper, 0, 0, .047, .109, .014);
  disc(vinyl, ivory, 0, 0, .056, .031, .009);
  box(vinyl, ivory, .081, 0, .058, .045, .023, .008);
  tubing(cabinet, ivory, [[.359, 2.035, .602], [.326, 1.91, .637], [.213, 1.70, .651]], .015);
  box(cabinet, brass, .212, 1.705, .651, .066, .04, .033).rotation.z = -.45;
  cabinet.position.z = -.61;
  return { cabinet, vinyl, light };
}

export function speakers(): { stereo: Group; cones: Group[] } {
  const stereo = new Group();
  const cones: Group[] = [];
  const wood = paint('#82564b');
  const face = paint('#191f24');
  const trim = paint('#747970', .25);
  const rubber = paint('#303338');
  const paper = paint('#515657');
  const center = paint('#ba865e');
  for (const sign of [-1, 1]) {
    const speaker = new Group();
    stereo.add(speaker);
    speaker.position.set(sign * 1.43, 0, -.49);
    speaker.rotation.y = -sign * .13;
    box(speaker, wood, 0, .65, 0, .83, 1.29, .72);
    box(speaker, face, 0, .65, .363, .71, 1.17, .052);
    box(speaker, face, 0, .05, .01, .87, .1, .77);
    disc(speaker, trim, 0, .55, .395, .291, .036);
    disc(speaker, rubber, 0, .55, .419, .25, .040);
    disc(speaker, trim, 0, 1.028, .396, .116, .025);
    disc(speaker, paper, 0, 1.028, .42, .077, .031);
    const woofer = new Group();
    woofer.position.set(0, .55, .441);
    speaker.add(woofer);
    disc(woofer, paper, 0, 0, 0, .214, .025);
    disc(woofer, face, 0, 0, .019, .147, .022);
    disc(woofer, center, 0, 0, .038, .073, .045);
    for (const screw of [-1, 1]) box(speaker, trim, screw * .31, .178, .4, .037, .047, .018);
    cones.push(woofer);
  }
  return { stereo, cones };
}

export function workshop(): Group {
  const room = new Group();
  const floor = paint('#4b4644');
  const sand = paint('#62564f');
  const wall = paint('#323a3f');
  const panel = paint('#444b4c');
  const rail = paint('#222a2e');
  const trim = paint('#6e6f63', .25);
  const rust = paint('#905341');
  const stripe = paint('#bb8e4e');
  const lamp = new MeshBasicMaterial({ color: '#ffce90' });
  box(room, floor, 0, -.14, .3, 10.6, .28, 8.0);
  box(room, wall, 0, 2.05, -2.95, 10.6, 4.1, .18);
  box(room, rail, -4.92, 1.60, -1.50, .23, 3.2, 2.83);
  box(room, panel, -4.80, 1.37, -1.5, .052, 2.54, 2.68);
  box(room, rail, 0, 3.99, -2.78, 10.75, .28, .42);
  box(room, rail, 0, .13, -2.83, 10.6, .26, .29);
  box(room, sand, .10, .005, .26, 4.41, .016, 2.47);
  for (const sign of [-1, 1]) {
    box(room, stripe, sign * 2.34, .018, .43, .08, .02, 2.74);
    box(room, trim, sign * 2.27, .019, 1.83, .4, .018, .074);
    shadow(room, sign * 1.43, -.38, .65, .55);
  }
  shadow(room, 0, -.57, 1.19, .73);
  // The door, bench, and conduit make the listening area part of the repair bay.
  box(room, rail, -2.52, 1.51, -2.80, 3.68, 3.04, .23);
  for (let slat = 0; slat < 13; slat++) {
    box(room, slat % 4 === 0 ? trim : panel, -2.52, .23 + slat * .21, -2.66, 3.37, .168, .083);
  }
  box(room, rail, 2.81, .98, -1.91, 2.90, .15, .95);
  box(room, rust, 2.81, 1.098, -1.91, 2.94, .09, .99);
  for (const x of [1.50, 4.12]) box(room, rail, x, .48, -1.88, .16, .96, .77);
  box(room, stripe, 3.44, .45, -1.96, 1.10, .74, .65);
  for (let drawer = 0; drawer < 3; drawer++) {
    const y = .23 + drawer * .22;
    box(room, rust, 3.45, y, -1.61, 1.02, .183, .09);
    box(room, trim, 3.45, y + .018, -1.552, .28, .039, .035);
  }
  box(room, panel, 2.91, 1.88, -2.79, 2.53, 1.28, .15);
  for (const [index, x] of [2.01, 2.36, 2.76, 3.32, 3.70].entries()) {
    box(room, rust, x, 1.79 + (index % 2) * .22, -2.64, .07, .46, .10).rotation.z = index % 2 ? .11 : -.16;
    box(room, trim, x + .012, 2.025 + (index % 2) * .22, -2.64, .16, .11, .13).rotation.z = -.18;
  }
  box(room, rail, 2.91, 2.61, -2.54, 2.68, .10, .49);
  for (const [index, x] of [1.93, 2.59, 3.64].entries()) {
    box(room, index === 1 ? stripe : rust, x, 2.82, -2.54, .52, .32, .39);
  }
  tubing(room, trim, [[-4.35, 3.24, -2.66], [-2.7, 3.24, -2.66], [.93, 3.24, -2.66], [3.78, 3.24, -2.66], [4.23, 3.03, -2.66], [4.23, 1.43, -2.66]], .047);
  box(room, rail, .49, 3.57, -1.43, 3.24, .18, .37);
  box(room, lamp, .49, 3.464, -1.43, 2.99, .049, .20);
  for (const x of [-.90, 1.89]) box(room, trim, x, 3.76, -1.43, .06, .47, .063);
  for (const sign of [-1, 1]) {
    tubing(room, rail, [[sign * .42, .12, -.98], [sign * .62, .032, -1.34], [sign * 1.39, .03, -1.31], [sign * 1.51, .28, -.84]], .026);
  }
  return room;
}
