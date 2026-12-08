import { Mesh, Sprite } from 'three';
import type { BufferGeometry, Group, Material } from 'three';

export function releaseModel(group: Group): void {
  // The models share primitive buffers and cached textures. Only dispose
  // model-owned geometry and per-instance materials when switching a hull.
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  group.traverse(object => {
    if (object instanceof Sprite) {
      materials.add(object.material);
      return;
    }
    if (!(object instanceof Mesh)) return;
    if (object.geometry.userData.ownedByModel) geometries.add(object.geometry);
    if (!Array.isArray(object.material)) materials.add(object.material);
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => material.dispose());
  group.removeFromParent();
}
