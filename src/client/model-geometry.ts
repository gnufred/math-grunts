import {
  BoxGeometry, BufferGeometry, ConeGeometry, DodecahedronGeometry, Float32BufferAttribute,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3,
} from 'three';
import type { Group, Material, Scene } from 'three';

type Triple = readonly [number, number, number];
type Section = readonly [height: number, width: number, depth: number];

export const box = new BoxGeometry();
export const facet = new DodecahedronGeometry(0.5);
export const tuft = new ConeGeometry(0.5, 1, 5);

export function matte(color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
}

export function light(color: string): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, toneMapped: false });
}

export function piece<T extends Material>(parent: Group | Scene, geometry: BufferGeometry, material: T,
  at: Triple, size: Triple, angles?: Triple): Mesh<BufferGeometry, T> {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.scale.set(...size);
  if (angles) mesh.rotation.set(...angles);
  parent.add(mesh);
  return mesh;
}

export function link(parent: Group, geometry: BufferGeometry, material: Material,
  from: Triple, to: Triple, width: number, depth = width): void {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const length = start.distanceTo(end);
  const center = start.clone().lerp(end, 0.5);
  const part = piece(parent, geometry, material, [center.x, center.y, center.z], [width, length, depth]);
  part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), end.sub(start).normalize());
}

const OCTAGON = [
  [-0.31, 0.5], [0.31, 0.5], [0.5, 0.28], [0.5, -0.28],
  [0.31, -0.5], [-0.31, -0.5], [-0.5, -0.28], [-0.5, 0.28],
] as const;

// A ring per height gives jackets and heads a fitted silhouette while leaving
// the bevels as individual facets. The same geometry can be stretched for limbs.
export function shell(sections: readonly Section[]): BufferGeometry {
  const vertices = sections.flatMap(([height, width, depth]) =>
    OCTAGON.flatMap(([x, z]) => [x * width, height, z * depth]));
  const stride = OCTAGON.length;
  const indices: number[] = [];
  for (let ring = 1; ring < sections.length; ring++) {
    const upper = ring * stride;
    const lower = upper - stride;
    for (let corner = 0; corner < stride; corner++) {
      const next = (corner + 1) % stride;
      indices.push(lower + corner, lower + next, upper + next, lower + corner, upper + next, upper + corner);
    }
  }
  const top = (sections.length - 1) * stride;
  for (let corner = 1; corner < stride - 1; corner++) {
    indices.push(0, corner + 1, corner, top, top + corner, top + corner + 1);
  }
  const hull = new BufferGeometry();
  hull.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  hull.setIndex(indices);
  hull.computeVertexNormals();
  return hull;
}
