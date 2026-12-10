import { CylinderGeometry, Group, MeshBasicMaterial, Vector3 } from 'three';
import { FORWARD_SPEED } from '../../shared/flight-path.ts';
import { RECALL_MISSILE_SPEED, recallMissileAltitude } from '../../shared/recall-relay.ts';
import type { RecallMissilePath } from '../../shared/recall-relay.ts';
import { box, light, matte, piece, tuft } from '../model-geometry.ts';
import { ENEMY_FIRE } from '../weapon-effects.ts';

const FLIGHT_SECONDS = 0.68;
const axial = new Vector3(0, 0, 1);
const CASE = new CylinderGeometry(1, 1, 1, 6);
const WAKE = new CylinderGeometry(0.02, 0.16, 1, 6, 1, true);

export const ORBIT_MISSILE_HIT = {
  ...ENEMY_FIRE, color: '#ff9575', radius: 0.25, muzzle: 0.93, impact: 1.65,
};

function addMissileHull(root: Group, coreColor: string, trailColor: string): void {
  const steel = matte('#b9bac6');
  const core = light(coreColor);
  const tracer = new MeshBasicMaterial({ color: trailColor, transparent: true, opacity: 0.34, depthWrite: false });
  piece(root, CASE, steel, [0, 0, -0.22], [0.092, 0.65, 0.092], [Math.PI / 2, 0, 0]);
  piece(root, tuft, core, [0, 0, 0.18], [0.18, 0.39, 0.18], [Math.PI / 2, 0, 0]);
  for (const z of [-0.24, -0.39]) piece(root, CASE, core, [0, 0, z], [0.103, 0.047, 0.103], [Math.PI / 2, 0, 0]);
  piece(root, box, steel, [0, 0, -0.48], [0.44, 0.026, 0.21]);
  piece(root, box, steel, [0, 0, -0.48], [0.021, 0.38, 0.21]);
  piece(root, WAKE, tracer, [0, 0, -1.67], [1.32, 2.45, 1.32], [-Math.PI / 2, 0, 0]);
}

export class OrbitMissile extends Group {
  private readonly origin = new Vector3();
  private readonly tangent = new Vector3();

  constructor() {
    super();
    addMissileHull(this, '#ffe5a0', '#fa7055');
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

export class RecallMissile extends Group {
  constructor() {
    super();
    addMissileHull(this, '#dcecfe', '#79baff');
    this.scale.setScalar(1.46);
  }

  faceLane(path: RecallMissilePath, age: number): void {
    const sample = 0.04;
    const rise = recallMissileAltitude(path, age + sample) - recallMissileAltitude(path, age);
    this.rotation.x = -Math.atan2(rise, sample * (FORWARD_SPEED - RECALL_MISSILE_SPEED));
  }
}
