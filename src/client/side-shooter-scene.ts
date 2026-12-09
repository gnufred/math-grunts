import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { clamp } from '../shared/model.ts';
import {
  BLASTER_COLOR, BLASTER_SPEED, HOSTILE_BOLT_COLOR, HOSTILE_BOLT_SPEED, SIDE_PATROL_SPEED,
} from '../shared/side-shooter.ts';
import type { SideShooterView } from '../shared/side-shooter.ts';
import { FLIGHT_CENTER_Y } from '../shared/track-layout.ts';
import { enemyMesh } from './meshes.ts';
import { releaseModel } from './release-model.ts';

const LOOK_AHEAD = 6.3;
const CELL = new BoxGeometry(1, 1, 1);
const BOLT_TINT = {
  friendly: new MeshBasicMaterial({ color: BLASTER_COLOR }),
  hostile: new MeshBasicMaterial({ color: HOSTILE_BOLT_COLOR }),
};

interface PatrolModel {
  model: Group;
  hull: Group;
  meter: Mesh<BoxGeometry, MeshBasicMaterial>;
}

function patrolModel(kind: SideShooterView['enemies'][number]['kind']): PatrolModel {
  const hull = enemyMesh(kind);
  hull.scale.setScalar(kind === 'cutlet' ? 1.45 : 1.02);
  hull.rotation.y = -0.22;
  const meter = new Mesh(CELL, new MeshBasicMaterial({ color: '#f08469' }));
  const plate = new Mesh(CELL, new MeshBasicMaterial({ color: '#31262c' }));
  plate.position.set(0.06, kind === 'goose' ? 1.72 : 1.32, 0);
  plate.scale.set(0.075, 0.115, 1.35);
  meter.position.set(0.12, plate.position.y, 0);
  meter.scale.set(0.04, 0.065, 1.26);
  return { model: new Group().add(hull, plate, meter), hull, meter };
}

export function turnSideCamera(camera: PerspectiveCamera, target: Vector3, center: number, mix: number, fov: number): void {
  const halfWidth = 15.4;
  const viewDepth = halfWidth / (Math.tan(fov * Math.PI / 360) * camera.aspect);
  camera.position.lerp(new Vector3(center + Math.max(12, viewDepth), 2.55, -LOOK_AHEAD), mix);
  target.lerp(new Vector3(center, 1.42, -LOOK_AHEAD), mix);
}

export class SideShooterScene {
  readonly group = new Group();
  private readonly patrols = new Map<number, PatrolModel>();
  private readonly bolts = new Map<number, Mesh>();

  sync(side: SideShooterView | null): void {
    const enemyIds = new Set(side?.enemies.map(enemy => enemy.id));
    for (const [id, enemy] of this.patrols) {
      if (enemyIds.has(id)) continue;
      releaseModel(enemy.model);
      this.patrols.delete(id);
    }
    const boltIds = new Set(side?.bolts.map(bolt => bolt.id));
    for (const [id, bolt] of this.bolts) {
      if (boltIds.has(id)) continue;
      bolt.removeFromParent();
      this.bolts.delete(id);
    }
    if (!side) return;
    for (const enemy of side.enemies) {
      if (this.patrols.has(enemy.id)) continue;
      const model = patrolModel(enemy.kind);
      this.patrols.set(enemy.id, model);
      this.group.add(model.model);
    }
    for (const bolt of side.bolts) {
      if (this.bolts.has(bolt.id)) continue;
      const model = new Mesh(CELL, bolt.hostile ? BOLT_TINT.hostile : BOLT_TINT.friendly);
      const thickness = bolt.hostile ? 0.19 : 0.15;
      model.scale.set(thickness, thickness, bolt.hostile ? 0.92 : 1.26);
      this.bolts.set(bolt.id, model);
      this.group.add(model);
    }
  }

  draw(side: SideShooterView, distance: number, center: number, frameTime: number, snapshotTime: number): void {
    // Positions arrive in rail coordinates. Sample fast bolts on the same
    // delayed clock as the camera so snapshots don't drag them backward.
    const offset = clamp(frameTime - snapshotTime, -0.075, 0.07);
    for (const enemy of side.enemies) {
      const patrol = this.patrols.get(enemy.id);
      if (!patrol) continue;
      patrol.model.position.set(center, enemy.y + FLIGHT_CENTER_Y, distance - enemy.station - offset * SIDE_PATROL_SPEED);
      patrol.hull.rotation.x = 0.16 * Math.sin(frameTime * 2.6 + enemy.id);
      const full = enemy.shield / enemy.maxShield;
      patrol.meter.scale.z = 1.26 * full;
      patrol.meter.position.z = 0.63 * (1 - full);
      patrol.meter.material.color.set(enemy.windup ? '#ffdd91' : '#f08469');
    }
    for (const bolt of side.bolts) {
      const speed = bolt.hostile ? HOSTILE_BOLT_SPEED : BLASTER_SPEED;
      const model = this.bolts.get(bolt.id);
      if (!model) continue;
      model.position.set(center, bolt.y + FLIGHT_CENTER_Y, distance - bolt.station - Math.max(offset, -bolt.age) * speed);
    }
  }
}
