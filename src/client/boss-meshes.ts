import {
  BoxGeometry, CylinderGeometry, DoubleSide, FrontSide, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry,
} from 'three';
import type { BufferGeometry, Material, Side } from 'three';
import { buildArrayMarshal, buildElon, buildNumberNerd } from './earth/orbit-models.ts';
import { buildRecallRelay } from './earth/recall-relay-model.ts';
import type { BossPhase, GalleryBossKind, MathBossKind } from '../shared/boss-encounters.ts';

const BOX = new BoxGeometry();
const CYLINDER = new CylinderGeometry(1, 1, 1, 8);
const BEVEL = new CylinderGeometry(0.82, 1, 1, 8);
const BAND = new TorusGeometry(1, 0.091, 4, 16);
const CORE = new OctahedronGeometry(1);
const STONE = new IcosahedronGeometry(1, 1);
const MOON_SHELL = new SphereGeometry(1, 13, 8, Math.PI / 2, Math.PI);

type HullPoint = readonly [x: number, y: number, z: number];
type ArmedBoss = MathBossKind | GalleryBossKind;
type Animate = (time: number, phase: BossPhase, charge: number) => void;

function armor(color: string, side: Side = FrontSide): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, side, metalness: 0.32, roughness: 0.62, flatShading: true });
}

function light(color: string): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, toneMapped: false });
}

function piece(root: Group, geometry: BufferGeometry, material: Material, position: HullPoint, size: HullPoint): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...size);
  root.add(mesh);
  return mesh;
}

function disk(root: Group, geometry: BufferGeometry, material: Material, position: HullPoint, size: HullPoint): Mesh {
  const mesh = piece(root, geometry, material, position, size);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function buildWarden(root: Group): Animate {
  const frame = armor('#3c363d');
  const mustard = armor('#e2a04b');
  const steel = armor('#9e7b66');
  const hazard = armor('#311f27');
  const cell = light('#95fff1');
  const status = light('#ffd771');
  disk(root, BEVEL, frame, [0, 0, -0.54], [2.26, 1.48, 1.86]);
  disk(root, BEVEL, mustard, [0, 0, -0.12], [2.20, 0.21, 1.82]);
  disk(root, CYLINDER, steel, [0, 0, 0.54], [1.71, 0.25, 1.50]);
  piece(root, BAND, status, [0, 0, 0.74], [1.42, 1.28, 1.1]);
  const core = piece(root, CORE, cell, [0, 0, 0.91], [0.51, 0.66, 0.45]);
  const doors: Group[] = [];
  for (const sign of [-1, 1]) {
    const door = new Group();
    root.add(door);
    doors.push(door);
    piece(door, BEVEL, mustard, [0, 0, 0], [1.04, 2.69, 0.66]).rotation.z = sign * 0.21;
    piece(door, BOX, hazard, [sign * 0.12, -0.42, 0.50], [0.81, 0.48, 0.15]).rotation.z = sign * 0.19;
    for (let index = 0; index < 3; index++) {
      piece(door, BOX, status, [-0.28 + index * 0.26, -0.42, 0.59], [0.11, 0.28, 0.042]).rotation.z = -0.32;
    }
    disk(root, CYLINDER, frame, [sign * 1.61, -0.76, 1.11], [0.36, 0.85, 0.36]);
    disk(root, CYLINDER, status, [sign * 1.61, -0.76, 1.55], [0.26, 0.028, 0.26]);
    piece(root, BOX, hazard, [sign * 1.82, 0.40, 0.13], [0.54, 1.07, 0.49]);
    piece(root, BOX, cell, [sign * 1.82, 0.61, 0.39], [0.19, 0.38, 0.04]);
    piece(root, BOX, steel, [sign * 0.91, 1.52, -0.18], [0.29, 0.92, 0.54]).rotation.z = -sign * 0.41;
  }
  return (time, phase, charge) => {
    core.rotation.set(time * 0.82, time * 1.15, 0.31);
    for (const [index, door] of doors.entries()) {
      const side = index ? 1 : -1;
      door.position.set(side * (0.96 + phase * 0.13 + charge * 0.68), 0.10, 0.86);
      door.rotation.y = side * (-0.19 - phase * 0.095 - charge * 0.38);
    }
    core.scale.setScalar(0.50 + charge * 0.21);
  };
}

function buildCompound(root: Group): Animate {
  const frame = armor('#194653');
  const silver = armor('#b0cac4');
  const plates = armor('#319494');
  const sea = light('#5affda');
  const amber = light('#ffb976');
  piece(root, STONE, frame, [0, 0, 0], [1.15, 1.14, 1.26]);
  const crystal = piece(root, CORE, sea, [0, 0, 0.63], [0.89, 0.89, 0.82]);
  const rings = [2.17, 1.74, 1.37].map((radius, index) => {
    const spin = new Group();
    root.add(spin);
    piece(spin, BAND, index === 1 ? silver : plates, [0, 0, 0], [radius, radius, 1.46]);
    piece(spin, BAND, sea, [0, 0, 0.11], [radius * 1.015, radius * 1.015, 0.52]);
    for (let segment = 0; segment < 4; segment++) {
      const angle = segment * Math.PI / 2 + index * 0.2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const mount = piece(spin, BOX, index === 2 ? silver : frame, [x, y, 0], [0.46, 0.61, 0.57]);
      mount.rotation.z = angle;
      piece(spin, BOX, segment % 2 ? sea : amber, [x, y, 0.31], [0.24, 0.29, 0.085]).rotation.z = angle;
    }
    return spin;
  });
  for (const sign of [-1, 1]) {
    disk(root, BEVEL, frame, [sign * 0.68, -0.47, 1.24], [0.24, 0.62, 0.24]);
    disk(root, CYLINDER, amber, [sign * 0.68, -0.47, 1.53], [0.18, 0.032, 0.18]);
  }
  return (time, phase, charge) => {
    crystal.rotation.set(time * 1.56, time * -1.02, time * 0.44);
    crystal.scale.setScalar(0.68 + charge * 0.19);
    for (const [index, spin] of rings.entries()) {
      const angle = time * (0.44 + index * 0.19);
      spin.rotation.set(0.46 + index * 0.57 + Math.sin(angle) * 0.40, angle * (index % 2 ? -1 : 1), index * 0.76);
      spin.position.z = (phase - 1) * (index - 1) * 0.26;
    }
  };
}

function buildMoon(root: Group): Animate {
  const graphite = armor('#38313e');
  const white = armor('#e8d0d5');
  const fracture = light('#ffc18b');
  const glass = light('#ed99ec');
  const rocks = [-1, 1].map(side => {
    const half = new Group();
    root.add(half);
    const shell = piece(half, MOON_SHELL, armor(side < 0 ? '#826eb2' : '#bd766e', DoubleSide),
      [0, 0.30, 0], [2.73, 2.45, 2.05]);
    if (side < 0) shell.rotation.y = Math.PI;
    const seam = piece(half, BAND, white, [0, 0.30, 0], [2.05, 2.43, 0.90]);
    seam.rotation.y = Math.PI / 2;
    for (let index = 0; index < 3; index++) {
      piece(half, STONE, graphite, [side * (1.43 + index * 0.15), 0.95 - index * 0.59, 1.51 + index * 0.10],
        [0.32 + index * 0.11, 0.27, 0.16]);
      piece(half, BOX, glass, [side * (1.52 + index * 0.12), 0.96 - index * 0.59, 1.62 + index * 0.10], [0.17, 0.074, 0.06]);
    }
    return half;
  });
  const heart = piece(root, CORE, fracture, [0, 0.24, 0.26], [0.48, 1.75, 0.82]);
  const brace = piece(root, BAND, graphite, [0, 0.24, 0.26], [1.23, 1.23, 1.93]);
  piece(root, BOX, graphite, [0, -0.61, 1.64], [3.38, 0.29, 0.46]);
  for (const side of [-1, 1]) {
    disk(root, BEVEL, graphite, [side * 1.52, -0.61, 1.83], [0.46, 1.47, 0.46]);
    disk(root, CYLINDER, fracture, [side * 1.52, -0.61, 2.63], [0.32, 0.06, 0.32]);
  }
  return (time, phase, charge) => {
    for (const [index, half] of rocks.entries()) {
      const side = index ? 1 : -1;
      half.position.x = side * (0.38 + phase * 0.26 + charge * 0.36);
      half.rotation.set(Math.sin(time * 0.63 + index) * 0.14, side * (0.05 + charge * 0.11), side * phase * 0.07);
    }
    heart.rotation.y = time * 1.4;
    heart.scale.set(0.49 + charge * 0.31, 1.56 + phase * 0.11, 0.70);
    brace.rotation.set(0.72, time * 0.43, -time * 0.24);
  };
}

function buildTug(root: Group): Animate {
  const frame = armor('#482f36');
  const enamel = armor('#c85735');
  const white = armor('#e3cda9');
  const glass = armor('#4a8394');
  const amber = light('#ffbd65');
  const reactor = light('#8feaff');
  piece(root, BEVEL, enamel, [0, 0.04, 0.08], [1.14, 4.34, 1.12]).rotation.x = Math.PI / 2;
  piece(root, BOX, white, [0, 0.72, 0.44], [1.65, 0.39, 3.80]);
  piece(root, STONE, glass, [0, 0.93, 1.21], [0.93, 0.57, 0.62]);
  const emitters: Mesh[] = [];
  for (const y of [-1.12, 0, 1.12]) {
    disk(root, BEVEL, frame, [0, y, 1.25], [0.38, 2.18, 0.38]);
    emitters.push(disk(root, CYLINDER, amber, [0, y, 2.41], [0.27, 0.06, 0.27]));
  }
  for (const side of [-1, 1]) {
    piece(root, BOX, frame, [side * 1.11, -0.44, 0.12], [0.97, 0.36, 3.36]);
    disk(root, CYLINDER, frame, [side * 1.37, -0.04, -0.62], [0.44, 2.2, 0.44]);
    disk(root, CYLINDER, reactor, [side * 1.37, -0.04, -1.76], [0.33, 0.05, 0.33]);
    piece(root, STONE, enamel, [side * 1.38, -0.26, 1.94], [0.51, 0.45, 0.90]).rotation.y = side * 0.25;
    piece(root, BOX, amber, [side * 1.40, -0.23, 2.48], [0.31, 0.17, 0.09]);
    for (let index = 0; index < 5; index++) {
      piece(root, BOX, index % 2 ? frame : white, [side * 1.78, 0.08, -0.84 + index * 0.37], [0.065, 0.41, 0.20]).rotation.x = 0.31;
    }
  }
  return (_time, phase, charge) => {
    root.rotation.z = (phase - 1) * -0.07;
    for (const emitter of emitters) emitter.scale.set(0.23 + charge * 0.12, 0.06, 0.23 + charge * 0.12);
  };
}

const HULLS: Record<ArmedBoss, (root: Group) => Animate> = {
  warden: buildWarden, compound: buildCompound, moon: buildMoon, 'repo-tug': buildTug,
  'recall-relay': buildRecallRelay,
  'number-nerd': buildNumberNerd, 'array-marshal': buildArrayMarshal, elon: buildElon,
};

export class BossHull extends Group {
  private readonly animate: Animate;

  constructor(kind: ArmedBoss) {
    super();
    const structure = new Group();
    this.add(structure);
    this.animate = HULLS[kind](structure);
    this.name = kind;
  }

  draw(time: number, phase: BossPhase, charge: number, reducedMotion: boolean): void {
    this.animate(reducedMotion ? 0 : time, phase, charge);
  }
}
