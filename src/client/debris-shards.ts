import {
  Color, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial, Object3D, TetrahedronGeometry, Vector3,
} from 'three';
import { seededRandom } from '../game/random.ts';
import type { DebrisImpact } from '../shared/model.ts';
import { isLooseDebris } from '../shared/obstacles.ts';
import { FLIGHT_CENTER_Y } from '../shared/track-layout.ts';
import { DEBRIS_PAINT, DEBRIS_STRIPE } from './meshes.ts';

const MAX_SHARDS = 48;
const STRIPE = new Color(DEBRIS_STRIPE);

interface Shard {
  origin: Vector3;
  station: number;
  velocity: Vector3;
  spin: Vector3;
  size: Vector3;
  color: Color;
  at: number;
  life: number;
}

export class DebrisShards {
  // Four triangles per piece and one instanced draw for every active impact.
  readonly mesh = new InstancedMesh(new TetrahedronGeometry(1, 0), new MeshStandardMaterial({ roughness: 0.88 }), MAX_SHARDS);
  private readonly shards: Shard[] = [];
  private readonly pose = new Object3D();

  constructor() {
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.clear();
  }

  scatter({ obstacle, point }: DebrisImpact, centerX: number, time: number, seed: number): void {
    const loose = isLooseDebris(obstacle);
    const random = seededRandom(seed);
    const color = new Color(DEBRIS_PAINT[obstacle.kind]);
    const count = loose ? 7 : 3;
    const radius = loose ? obstacle.radius : 0.56;
    const originX = loose ? centerX : point.x;
    const originY = FLIGHT_CENTER_Y + (loose ? obstacle.y : point.y);
    const phase = random() * Math.PI * 2;
    // Kick the larger pieces up over the hull so the pilot sees them separate.
    const spread = loose ? 1.65 : 1;
    const lift = loose ? 3.4 : 1.05;
    this.shards.splice(0, Math.max(0, this.shards.length + count - MAX_SHARDS));
    for (let index = 0; index < count; index++) {
      const angle = phase + (index + random() * 0.45) * Math.PI * 2 / count;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      const speed = (3.2 + random() * 3.4) * spread;
      const size = radius * ((loose ? 0.43 : 0.32) + random() * 0.29);
      this.shards.push({
        origin: new Vector3(originX + x * radius * 0.24, originY + y * radius * 0.22, (random() - 0.5) * 0.35),
        station: loose ? obstacle.station : point.station,
        velocity: new Vector3(x * speed, y * speed * 0.94 + lift, loose ? -2.0 - random() * 4.3 : 1 + random() * 3),
        spin: new Vector3(3.5 + random() * 8, x * 12, y * 10),
        size: new Vector3(size * 1.22, size * (0.57 + random() * 0.35), size),
        color: index % 3 === 0 ? STRIPE : color.clone().lerp(STRIPE, 0.14 + random() * 0.41),
        at: time,
        life: (loose ? 0.50 : 0.34) + random() * 0.18,
      });
    }
  }

  draw(time: number, distance: number): void {
    let active = 0;
    const pose = this.pose;
    for (const shard of this.shards) {
      const age = Math.max(0, time - shard.at);
      if (age >= shard.life) continue;
      const progress = age / shard.life;
      const travel = age * (1 - 0.30 * progress);
      const shrink = Math.min(1, (1 - progress) / 0.46);
      pose.position.copy(shard.origin).addScaledVector(shard.velocity, travel);
      pose.position.y -= 2.4 * age * age;
      pose.position.z += distance - shard.station;
      pose.rotation.set(shard.spin.x * (age + 0.27), shard.spin.y * age, shard.spin.z * (age + 0.32));
      pose.scale.copy(shard.size).multiplyScalar(shrink);
      pose.updateMatrix();
      this.mesh.setMatrixAt(active, pose.matrix);
      this.mesh.setColorAt(active, shard.color);
      this.shards[active++] = shard;
    }
    this.shards.length = this.mesh.count = active;
    this.mesh.visible = active > 0;
    if (active) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
  }

  clear(): void {
    this.shards.length = this.mesh.count = 0;
    this.mesh.visible = false;
  }
}
