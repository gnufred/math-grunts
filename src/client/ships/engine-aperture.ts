import { Mesh } from 'three';
import type { BufferGeometry, MeshBasicMaterial } from 'three';

export class EngineAperture extends Mesh<BufferGeometry, MeshBasicMaterial> {
  constructor(geometry: BufferGeometry, material: MeshBasicMaterial, center: readonly [number, number, number],
    radius: number, depth: number) {
    super(geometry, material);
    this.name = 'Engine aperture';
    this.position.set(...center);
    this.scale.set(radius, depth, radius);
    this.rotation.x = Math.PI / 2;
  }
}
