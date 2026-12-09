import { Group, Vector3 } from 'three';
import type { Mesh } from 'three';
import { seededRandom } from '../game/random.ts';
import { isMesh, releaseModel } from './release-model.ts';
import { shipBreakupSeconds } from './ship-loss.ts';

interface Fragment {
  pivot: Group;
  start: Vector3;
  velocity: Vector3;
  spin: Vector3;
}

interface Breakup {
  group: Group;
  at: number;
  duration: number;
  fragments: Fragment[];
}

export class ShipBreakups {
  readonly group = new Group();
  private readonly wrecks: Breakup[] = [];

  start(hull: Group, time: number, seed: number, reducedMotion: boolean): Vector3 {
    const random = seededRandom(seed);
    hull.updateWorldMatrix(true, true);
    const origin = hull.getWorldPosition(new Vector3());
    const group = new Group();
    group.name = 'Ship breakup';
    group.position.copy(origin);
    this.group.add(group);
    const pieces: Mesh[] = [];
    const fragments: Fragment[] = [];
    hull.traverse(piece => { if (isMesh(piece)) pieces.push(piece); });
    const strength = reducedMotion ? 0.46 : 1;
    for (const piece of pieces) {
      if (!piece.geometry.boundingBox) piece.geometry.computeBoundingBox();
      const start = new Vector3();
      piece.geometry.boundingBox?.getCenter(start);
      start.applyMatrix4(piece.matrixWorld).sub(origin);
      const pivot = new Group();
      pivot.position.copy(start);
      group.add(pivot);
      // Transfer the actual hull parts while preserving their pose. The
      // flight scene can discard the empty ship as soon as its shield is zero.
      pivot.attach(piece);
      const side = Math.abs(start.x) > 0.3 ? Math.sign(start.x) : (random() < 0.5 ? -1 : 1);
      const velocity = new Vector3(
        side * (1.7 + random() * 2.8), 0.9 + random() * 3.2, -1.6 - random() * 3.4,
      ).multiplyScalar(strength);
      const spin = new Vector3(1.7 + random() * 3, side * (2 + random() * 3), -side * (2.8 + random() * 3))
        .multiplyScalar(strength);
      fragments.push({ pivot, start, velocity, spin });
    }
    hull.removeFromParent();
    this.wrecks.push({ group, at: time, duration: shipBreakupSeconds(reducedMotion), fragments });
    return origin;
  }

  draw(time: number): void {
    for (let index = this.wrecks.length - 1; index >= 0; index--) {
      const { group, at, duration, fragments } = this.wrecks[index];
      const age = Math.max(0, time - at);
      if (age >= duration) {
        releaseModel(group);
        this.wrecks.splice(index, 1);
        continue;
      }
      const progress = age / duration;
      const travel = age * (1 - 0.30 * progress);
      const scale = Math.min(1, (1 - progress) / 0.36);
      for (const { pivot, start, velocity, spin } of fragments) {
        pivot.position.copy(start).addScaledVector(velocity, travel);
        pivot.position.y -= 2.6 * age * age;
        pivot.rotation.set(spin.x * age, spin.y * age, spin.z * age);
        pivot.scale.setScalar(scale);
      }
    }
  }

  clear(): void {
    for (const wreck of this.wrecks) releaseModel(wreck.group);
    this.wrecks.length = 0;
  }
}
