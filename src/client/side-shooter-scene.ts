import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { clamp } from '../shared/model.ts';
import { BLASTER_SPEED, HOSTILE_BOLT_SPEED, SIDE_PATROL_SPEED } from '../shared/side-shooter.ts';
import type { SideShooterView } from '../shared/side-shooter.ts';
import { FLIGHT_CENTER_Y } from '../shared/track-layout.ts';
import { enemyMesh } from './meshes.ts';
import { releaseModel } from './release-model.ts';
import { blasterBolt, EnemyCharge, ENEMY_FIRE, recoilOffset } from './weapon-effects.ts';
import { OrbitalPatrol } from './earth/orbit-models.ts';
import { BossHull } from './boss-meshes.ts';
import type { Recoil } from './weapon-effects.ts';
import { GalleryMathScene } from './gallery-math-scene.ts';

const LOOK_AHEAD = 6.3;
const CELL = new BoxGeometry(1, 1, 1);
interface PatrolModel {
  model: Group;
  hull: Group;
  meter: Mesh<BoxGeometry, MeshBasicMaterial>;
  charge: EnemyCharge;
  recoil?: Recoil;
}

function patrolModel(kind: SideShooterView['enemies'][number]['kind']): PatrolModel {
  const hull = enemyMesh(kind);
  hull.scale.setScalar(kind === 'cutlet' ? 1.45 : 1.02);
  hull.rotation.y = -0.22;
  const meter = new Mesh(CELL, new MeshBasicMaterial({ color: '#f08469' }));
  const plate = new Mesh(CELL, new MeshBasicMaterial({ color: '#31262c' }));
  plate.position.set(0.06, kind === 'goose' ? 1.72 : kind === 'repo-tug' ? 1.86 : 1.32, 0);
  plate.scale.set(0.075, 0.115, 1.35);
  meter.position.set(0.12, plate.position.y, 0);
  meter.scale.set(0.04, 0.065, 1.26);
  const charge = new EnemyCharge(kind, true);
  hull.add(charge);
  return { model: new Group().add(hull, plate, meter), hull, meter, charge };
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
  private readonly bolts = new Map<number, Group>();
  private readonly math = new GalleryMathScene();

  constructor() { this.group.add(this.math.group); }

  sync(side: SideShooterView | null): void {
    this.math.sync(side?.mathRows ?? []);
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
      const model = blasterBolt(bolt.platform, bolt.power);
      this.bolts.set(bolt.id, model);
      this.group.add(model);
    }
  }

  patrolFired(id: number, now: number): void {
    const patrol = this.patrols.get(id);
    if (patrol) patrol.recoil = { at: now, distance: ENEMY_FIRE.recoil };
  }

  draw(side: SideShooterView, distance: number, center: number, frameTime: number, snapshotTime: number, now: number,
    reduced: boolean): void {
    this.math.draw(distance, center, frameTime, reduced);
    // Positions arrive in rail coordinates. Sample fast bolts on the same
    // delayed clock as the camera so snapshots don't drag them backward.
    const offset = clamp(frameTime - snapshotTime, -0.075, 0.07);
    for (const enemy of side.enemies) {
      const patrol = this.patrols.get(enemy.id);
      if (!patrol) continue;
      patrol.model.position.set(center, enemy.y + FLIGHT_CENTER_Y, distance - enemy.station - offset * SIDE_PATROL_SPEED);
      patrol.hull.rotation.x = 0.16 * Math.sin(frameTime * 2.6 + enemy.id);
      patrol.hull.position.z = -recoilOffset(patrol.recoil, now, reduced);
      patrol.charge.draw(enemy.charge);
      const full = enemy.shield / enemy.maxShield;
      if (patrol.hull instanceof BossHull) patrol.hull.draw(frameTime, full <= 0.5 ? 2 : 1, enemy.charge, reduced);
      else if (patrol.hull instanceof OrbitalPatrol) patrol.hull.draw(frameTime, enemy.charge, reduced);
      patrol.meter.scale.z = 1.26 * full;
      patrol.meter.position.z = 0.63 * (1 - full);
      patrol.meter.material.color.set(enemy.charge > 0 ? '#ffdd91' : '#f08469');
    }
    for (const bolt of side.bolts) {
      const speed = bolt.platform === 'enemy' ? HOSTILE_BOLT_SPEED : BLASTER_SPEED;
      const model = this.bolts.get(bolt.id);
      if (!model) continue;
      model.position.set(center, bolt.y + FLIGHT_CENTER_Y, distance - bolt.station - Math.max(offset, -bolt.age) * speed);
    }
  }
}
