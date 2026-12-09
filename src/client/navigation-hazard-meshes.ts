import {
  ConeGeometry, CylinderGeometry, DodecahedronGeometry, ExtrudeGeometry, Group, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import type { DebrisView } from '../shared/model.ts';

type Point = readonly [x: number, y: number, z: number];

const FACET = new IcosahedronGeometry(1, 0);
const BODY = new DodecahedronGeometry(1, 0);
const PIPE = new CylinderGeometry(1, 1, 1, 8);
const EAR = new ConeGeometry(1, 1, 3);

function part(geometry: BufferGeometry, paint: Material, position: Point, size: Point): Mesh {
  const mesh = new Mesh(geometry, paint);
  mesh.position.set(...position);
  mesh.scale.set(...size);
  return mesh;
}

function paint(color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.79, flatShading: true });
}

function bladeGeometry(): BufferGeometry {
  const shape = new Shape();
  for (let tooth = 0; tooth < 14; tooth++) {
    const root = tooth * Math.PI * 2 / 14;
    for (const [phase, radius] of [[0, 0.79], [0.09, 0.99], [0.20, 1], [0.32, 0.84]]) {
      const x = Math.cos(root + phase) * radius;
      const y = Math.sin(root + phase) * radius;
      if (tooth === 0 && phase === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }).translate(0, 0, -0.11);
}

const BLADE = bladeGeometry();

export class SawMesh extends Group {
  private readonly blade = new Group();

  constructor(radius: number) {
    super();
    this.scale.setScalar(radius);
    const teeth = paint('#b6ccd7');
    const rotor = paint('#526273');
    const amber = new MeshBasicMaterial({ color: '#ffc16d' });
    const disc = part(PIPE, rotor, [0, 0, 0.13], [0.69, 0.08, 0.69]);
    disc.rotation.x = Math.PI / 2;
    this.blade.add(new Mesh(BLADE, teeth), disc);
    for (let notch = 0; notch < 4; notch++) {
      const angle = notch * Math.PI / 2;
      const patch = part(FACET, amber, [Math.cos(angle) * 0.46, Math.sin(angle) * 0.46, 0.19], [0.17, 0.085, 0.02]);
      patch.rotation.z = angle + Math.PI / 3;
      this.blade.add(patch);
    }
    this.add(this.blade, part(FACET, paint('#343243'), [0, 0, 0.20], [0.27, 0.27, 0.09]),
      part(FACET, amber, [0, 0, 0.29], [0.09, 0.09, 0.022]));
  }

  spin(time: number, reducedMotion: boolean): void {
    this.blade.rotation.z = reducedMotion ? 0.27 : -time * 9.5;
  }
}

type FlyingCat = Extract<DebrisView, { kind: 'cat' }>;

const COATS = {
  ginger: { fur: '#de8553', muzzle: '#fff2ca', tips: '#b9554b' },
  tuxedo: { fur: '#625974', muzzle: '#f5eadc', tips: '#40354d' },
  lilac: { fur: '#ae9fdb', muzzle: '#f9e3ed', tips: '#72598e' },
} satisfies Record<FlyingCat['coat'], { fur: string; muzzle: string; tips: string }>;

export class FlyingCatMesh extends Group {
  private readonly paws: Group[] = [];
  private readonly tail = new Group();

  constructor(coat: FlyingCat['coat']) {
    super();
    const colors = COATS[coat];
    const fur = paint(colors.fur);
    const muzzle = paint(colors.muzzle);
    const tips = paint(colors.tips);
    const pads = paint('#e386a0');
    muzzle.emissive.copy(muzzle.color).multiplyScalar(0.16);
    pads.emissive.copy(pads.color).multiplyScalar(0.22);
    const dark = new MeshBasicMaterial({ color: '#2d2235' });
    const eyes = new MeshBasicMaterial({ color: '#e5f692' });
    this.add(
      part(BODY, fur, [0, -0.24, -0.18], [0.59, 0.77, 0.44]),
      part(FACET, muzzle, [0, -0.24, 0.18], [0.46, 0.54, 0.15]),
      part(BODY, fur, [0, 0.53, 0.12], [0.63, 0.51, 0.40]),
      part(FACET, dark, [0, 0.45, 0.58], [0.095, 0.061, 0.05]),
      part(FACET, dark, [0, 0.30, 0.51], [0.085, 0.065, 0.045]),
    );
    for (const side of [-1, 1]) {
      const ear = part(EAR, tips, [side * 0.44, 0.99, 0.15], [0.24, 0.49, 0.25]);
      ear.rotation.z = -side * 0.26;
      const inlay = part(EAR, pads, [side * 0.45, 1.01, 0.25], [0.15, 0.33, 0.15]);
      inlay.rotation.z = ear.rotation.z;
      const eye = part(FACET, eyes, [side * 0.25, 0.63, 0.465], [0.15, 0.095, 0.045]);
      eye.rotation.z = side * 0.13;
      const pupil = part(FACET, dark, [side * 0.239, 0.63, 0.507], [0.043, 0.079, 0.022]);
      this.add(ear, inlay, eye, pupil,
        part(FACET, muzzle, [side * 0.18, 0.40, 0.47], [0.23, 0.13, 0.13]));
      this.addPaw(side, true, fur, muzzle, pads);
      this.addPaw(side, false, fur, muzzle, pads);
    }
    this.tail.position.set(0.39, -0.37, -0.43);
    const stem = part(BODY, fur, [0.24, 0.39, 0], [0.17, 0.51, 0.16]);
    stem.rotation.z = -0.60;
    const curl = part(BODY, tips, [0.39, 0.79, 0], [0.18, 0.34, 0.16]);
    curl.rotation.z = 0.13;
    this.tail.add(stem, curl);
    this.add(this.tail);
  }

  private addPaw(side: number, foreleg: boolean, fur: Material, muzzle: Material, pads: Material): void {
    const leg = new Group();
    leg.position.set(side * 0.36, foreleg ? 0.10 : -0.51, 0.04);
    const reach = foreleg ? 0.66 : 0.60;
    const rise = foreleg ? 0.25 : -0.41;
    const arm = part(BODY, fur, [side * reach * 0.47, rise * 0.48, 0.11], [0.46, 0.17, 0.20]);
    arm.rotation.z = side * Math.atan2(rise, reach);
    const paw = new Group();
    paw.position.set(side * reach, rise, 0.36);
    paw.rotation.z = side * (foreleg ? -0.22 : 0.32);
    paw.add(part(BODY, muzzle, [0, 0, 0], [0.29, 0.25, 0.18]),
      part(FACET, pads, [0, -0.055, 0.16], [0.133, 0.088, 0.047]));
    for (let toe = -1; toe <= 1; toe++) {
      paw.add(part(FACET, pads, [toe * 0.132, toe === 0 ? 0.13 : 0.087, 0.16], [0.052, 0.058, 0.038]));
    }
    leg.add(arm, paw);
    this.paws.push(leg);
    this.add(leg);
  }

  reach(progress: number, time: number, reducedMotion: boolean): void {
    for (const [index, paw] of this.paws.entries()) {
      paw.rotation.x = reducedMotion ? 0 : (1 - progress) * (index % 2 ? -0.52 : 0.73);
    }
    this.tail.rotation.y = reducedMotion ? 0 : 0.44 * Math.sin(time * 3);
  }
}
