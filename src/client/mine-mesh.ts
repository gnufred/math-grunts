import { ConeGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three';

export const MINE_RED = '#ff314c';

const CORE = new IcosahedronGeometry(0.58);
const SPIKE_LENGTH = 0.53;
const SPIKE = new ConeGeometry(0.20, SPIKE_LENGTH, 4);
const UP = new Vector3(0, 1, 0);
const SPIKE_DIRECTIONS = [
  [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1],
  [-1, 1, -1], [-1, -1, 1], [1, 1, 1], [1, -1, -1],
] as const;

export class MineMesh extends Group {
  private readonly core = new MeshStandardMaterial({ color: '#fc465d', emissive: MINE_RED, roughness: 0.62 });
  private readonly phase: number;

  constructor(radius: number, phase: number) {
    super();
    this.phase = phase;
    const spikePaint = new MeshStandardMaterial({ color: '#852637', emissive: '#ad162e', emissiveIntensity: 0.68, roughness: 0.8 });
    this.add(new Mesh(CORE, this.core));
    for (const coordinates of SPIKE_DIRECTIONS) {
      const direction = new Vector3(...coordinates).normalize();
      const spike = new Mesh(SPIKE, spikePaint);
      spike.quaternion.setFromUnitVectors(UP, direction);
      spike.position.copy(direction).multiplyScalar(1 - SPIKE_LENGTH / 2);
      this.add(spike);
    }
    this.rotation.set(0.28, 0.38, 0.12);
    this.scale.setScalar(radius);
  }

  pulse(time: number, reducedMotion: boolean): void {
    // Keep the spike tips on the collision radius. Only the core light
    // changes, at one pulse per second with no blackout or screen flash.
    this.core.emissiveIntensity = reducedMotion ? 0.85 : 0.85 + 0.39 * Math.sin(time * 2 * Math.PI + this.phase);
  }
}
