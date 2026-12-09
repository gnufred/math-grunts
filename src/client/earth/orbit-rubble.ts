import { Color, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { seededRandom } from '../../game/random.ts';
import { clamp } from '../../shared/model.ts';
import { facet } from '../model-geometry.ts';

const LENGTH = 171;
const RUBBLE_COUNT = 40;

interface Shard {
  x: number;
  y: number;
  depth: number;
  tilt: number;
  size: number;
}

// Small distant fragments fill the sky outside the radar limits. The collidable
// wreckage and gold pickups are the higher-contrast models inside the flight lane.
export class OrbitRubble extends InstancedMesh {
  private readonly shards: readonly Shard[];
  private readonly pose = new Object3D();

  constructor() {
    super(facet, new MeshStandardMaterial({ roughness: 0.96, flatShading: true }), RUBBLE_COUNT);
    const random = seededRandom(6812);
    this.shards = Array.from({ length: RUBBLE_COUNT }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      this.setColorAt(index, new Color(index % 5 ? '#566279' : '#9d6c5a'));
      return { x: side * (13 + random() * 36), y: -3 + random() * 21, depth: random() * LENGTH,
        tilt: random() * 7.1, size: 0.62 + random() * 1.7 };
    });
    this.frustumCulled = false;
  }

  draw(center: number, distance: number, time: number): void {
    this.shards.forEach(({ x, y, depth, tilt, size }, index) => {
      const lead = (depth + LENGTH - distance % LENGTH) % LENGTH;
      const fade = clamp(Math.min(lead, LENGTH - lead) / 30, 0, 1);
      const scale = size * fade;
      this.pose.position.set(center + x, y, 2 - lead);
      this.pose.rotation.set(tilt + time * 0.14, tilt * 1.64 + time * 0.07, tilt * 0.62);
      this.pose.scale.set(scale * 1.51, scale * 0.54, scale);
      this.pose.updateMatrix();
      this.setMatrixAt(index, this.pose.matrix);
    });
    this.instanceMatrix.needsUpdate = true;
  }
}
