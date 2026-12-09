import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import type { RepoClampFinish } from '../shared/model.ts';

type Point = readonly [x: number, y: number, z: number];

const FACET = new IcosahedronGeometry(1, 0);
const PIPE = new CylinderGeometry(1, 1, 1, 8);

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

const FINISHES: Record<RepoClampFinish, string> = {
  ginger: '#b77741',
  tuxedo: '#526b87',
  lilac: '#52786b',
};

function prism(outline: readonly (readonly [number, number])[], depth: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(...outline[0]);
  for (const [x, y] of outline.slice(1)) shape.lineTo(x, y);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

const HOUSING = prism([
  [-0.76, -0.33], [-0.56, -0.61], [0.56, -0.61], [0.76, -0.33],
  [0.76, 0.36], [0.46, 0.64], [-0.46, 0.64], [-0.76, 0.36],
], 0.62);
const GRIPPER = prism([
  [0, -0.09], [0.27, 0.01], [0.61, 0.32], [0.66, 0.52], [0.56, 0.70],
  [0.37, 0.75], [0.38, 0.60], [0.47, 0.47], [0.42, 0.34], [0.17, 0.17], [0, 0.12],
], 0.28);
const PANEL = new BoxGeometry(1, 1, 1);
const SIDES = [-1, 1] as const;

export class RepoClampMesh extends Group {
  private readonly jaws: { joint: Group; side: number }[] = [];

  constructor(finish: RepoClampFinish) {
    super();
    const shell = paint(FINISHES[finish]);
    const steel = paint('#525869');
    const guard = paint('#272c39');
    const warning = paint('#f4b543');
    warning.emissive.set('#573219');
    const sensor = new MeshBasicMaterial({ color: '#ffcb68' });
    const exhaust = new MeshBasicMaterial({ color: '#8bdeef' });
    this.add(
      part(HOUSING, shell, [0, 0, -0.12], [1, 1, 1]),
      part(PANEL, guard, [0, 0.14, 0.25], [0.98, 0.33, 0.22]),
      part(PANEL, sensor, [0, 0.14, 0.37], [0.64, 0.095, 0.045]),
      part(PANEL, warning, [0, -0.32, 0.22], [0.78, 0.19, 0.09]),
    );
    for (const x of [-0.23, 0, 0.23]) {
      const stripe = part(PANEL, guard, [x, -0.32, 0.267], [0.085, 0.18, 0.012]);
      stripe.rotation.z = -0.49;
      this.add(stripe);
    }

    for (const side of SIDES) {
      this.add(part(PANEL, guard, [side * 0.42, 0, -0.49], [0.42, 0.57, 0.35]));
      this.add(part(PANEL, exhaust, [side * 0.42, 0, -0.672], [0.25, 0.34, 0.025]));
      for (const row of SIDES) {
        const hub = part(PIPE, steel, [side * 0.59, row * 0.39, 0.25], [0.16, 0.25, 0.16]);
        hub.rotation.x = Math.PI / 2;
        const joint = new Group();
        joint.position.set(side * 0.59, row * 0.39, 0.32);
        const jaw = new Group();
        jaw.scale.set(side, row, 1);
        jaw.add(
          new Mesh(GRIPPER, steel),
          part(PANEL, warning, [0.485, 0.648, 0.14], [0.15, 0.10, 0.08]),
          part(PANEL, warning, [0.55, 0.54, 0.14], [0.15, 0.095, 0.08]),
        );
        joint.add(jaw);
        this.jaws.push({ joint, side });
        this.add(hub, joint);
      }
    }
  }

  reach(progress: number, reducedMotion: boolean): void {
    const folded = reducedMotion ? 0 : 1 - progress;
    for (const { joint, side } of this.jaws) joint.rotation.y = side * folded * 1.15;
  }
}
