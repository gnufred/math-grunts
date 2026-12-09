import { CylinderGeometry, Group, MeshBasicMaterial, Vector3 } from 'three';
import { box, light, matte, piece, tuft } from '../model-geometry.ts';
import { ENEMY_FIRE } from '../weapon-effects.ts';

const FLIGHT_SECONDS = 0.68;
const axial = new Vector3(0, 0, 1);
const CASE = new CylinderGeometry(1, 1, 1, 6);
const WAKE = new CylinderGeometry(0.02, 0.16, 1, 6, 1, true);

export const ORBIT_MISSILE_HIT = {
  ...ENEMY_FIRE, color: '#ff9575', radius: 0.25, muzzle: 0.93, impact: 1.65,
};

export class OrbitMissile extends Group {
  private readonly origin = new Vector3();
  private readonly tangent = new Vector3();

  constructor() {
    super();
    const steel = matte('#b9bac6');
    const heat = light('#ffe5a0');
    const tracer = new MeshBasicMaterial({ color: '#fa7055', transparent: true, opacity: 0.34, depthWrite: false });
    piece(this, CASE, steel, [0, 0, -0.22], [0.092, 0.65, 0.092], [Math.PI / 2, 0, 0]);
    piece(this, tuft, heat, [0, 0, 0.18], [0.18, 0.39, 0.18], [Math.PI / 2, 0, 0]);
    for (const z of [-0.24, -0.39]) piece(this, CASE, heat, [0, 0, z], [0.103, 0.047, 0.103], [Math.PI / 2, 0, 0]);
    piece(this, box, steel, [0, 0, -0.48], [0.44, 0.026, 0.21]);
    piece(this, box, steel, [0, 0, -0.48], [0.021, 0.38, 0.21]);
    piece(this, WAKE, tracer, [0, 0, -1.67], [1.32, 2.45, 1.32], [-Math.PI / 2, 0, 0]);
    this.visible = false;
  }

  draw(from: Vector3 | undefined, target: Vector3 | undefined, untilImpact: number, mirror: number): void {
    this.visible = Boolean(from && target && untilImpact > 0 && untilImpact < FLIGHT_SECONDS);
    if (!this.visible || !from || !target) return;
    const t = 1 - untilImpact / FLIGHT_SECONDS;
    const bend = Math.sin(t * Math.PI);
    this.origin.copy(from);
    this.position.copy(this.origin).lerp(target, t);
    this.position.x += mirror * bend * 1.35;
    this.position.y += bend * 0.95;
    this.tangent.subVectors(target, this.origin);
    this.tangent.x += mirror * 1.35 * Math.PI * Math.cos(t * Math.PI);
    this.tangent.y += 0.95 * Math.PI * Math.cos(t * Math.PI);
    this.quaternion.setFromUnitVectors(axial, this.tangent.normalize());
  }
}
