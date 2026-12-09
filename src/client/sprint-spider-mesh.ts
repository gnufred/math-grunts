import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { MAGNETIC_CENTER_Y, MAGNETIC_RADIUS, MAGNETIC_SHIP_RADIUS, magneticPoint } from '../shared/magnetic-track.ts';
import { SPIDER_LEG_HALF_DEPTH, SPIDER_LEG_INNER_RADIUS, spiderCellTravel, spiderLegAngle } from '../shared/sprint-spider.ts';
import type { SprintSpider } from '../shared/sprint-spider.ts';
import { magneticSector } from './magnetic-sector.ts';
import { shieldOrbMesh } from './meshes.ts';

const FACET = new IcosahedronGeometry(1, 0);
const BEAM = new CylinderGeometry(0.75, 1, 1, 6);
const BOX = new BoxGeometry();
const UP = new Vector3(0, 1, 0);

function link(mesh: Mesh, from: Vector3, to: Vector3, radius: number, span: Vector3): void {
  span.copy(to).sub(from);
  mesh.position.copy(from).addScaledVector(span, 0.5);
  mesh.scale.set(radius, span.length(), radius);
  mesh.quaternion.setFromUnitVectors(UP, span.normalize());
}

export class SprintSpiderMesh extends Group {
  private readonly plan: SprintSpider;
  private readonly body = new Group();
  private readonly cell = shieldOrbMesh();
  private readonly arms: { thigh: Mesh; shin: Mesh; knee: Mesh; toe: Group; shoulder: Vector3 }[];
  private readonly tip = new Vector3();
  private readonly bend = new Vector3();
  private readonly span = new Vector3();

  constructor(plan: SprintSpider) {
    super();
    this.name = 'Lien Spider';
    this.plan = plan;
    const shell = new MeshStandardMaterial({ color: '#624c63', metalness: 0.48, roughness: 0.57, flatShading: true });
    const frame = new MeshStandardMaterial({ color: '#343443', metalness: 0.39, roughness: 0.67, flatShading: true });
    const ivory = new MeshStandardMaterial({ color: '#b9978a', roughness: 0.68, flatShading: true });
    const glow = new MeshBasicMaterial({ color: '#ffac50', toneMapped: false });
    const face = new MeshBasicMaterial({ color: '#ff646f', toneMapped: false });
    const padColor = new MeshStandardMaterial({ color: '#6f5344', emissive: '#a65b26', emissiveIntensity: 0.28,
      roughness: 0.74, flatShading: true });
    const { x, y } = magneticPoint(plan.angle, 4.48);
    this.body.position.set(x, y, 0);
    this.body.rotation.z = plan.angle - Math.PI;
    this.body.scale.setScalar(1.17);
    this.add(this.body, this.cell);
    const abdomen = new Mesh(FACET, shell);
    abdomen.position.z = -2.35;
    abdomen.scale.set(1.86, 1.26, 3.64);
    const carapace = new Mesh(FACET, ivory);
    carapace.position.set(0, 0.33, -2.73);
    carapace.scale.set(1.56, 1.05, 2.92);
    const head = new Mesh(FACET, frame);
    head.position.set(0, -0.22, 1.45);
    head.scale.set(1.27, 0.71, 1.50);
    this.body.add(abdomen, carapace, head);
    for (const sign of [-1, 1]) {
      for (let index = 0; index < 3; index++) {
        const eye = new Mesh(FACET, face);
        eye.position.set(sign * (0.25 + 0.30 * index), -0.15 - 0.16 * index, 2.78 - 0.17 * index);
        eye.scale.set(0.20 - index * 0.028, 0.15, 0.17);
        this.body.add(eye);
      }
      const fang = new Mesh(BOX, ivory);
      fang.position.set(sign * 0.58, -0.55, 2.62);
      fang.scale.set(0.22, 0.25, 0.77);
      fang.rotation.y = -sign * 0.31;
      this.body.add(fang);
    }
    this.body.updateMatrix();
    this.arms = plan.legs.map((leg, index) => {
      const thigh = new Mesh(BEAM, frame);
      const shin = new Mesh(BEAM, shell);
      const knee = new Mesh(FACET, glow);
      knee.scale.setScalar(0.34);
      const pad = magneticSector(0, leg.halfArc, SPIDER_LEG_INNER_RADIUS, MAGNETIC_RADIUS - 0.13, SPIDER_LEG_HALF_DEPTH * 2)
        .translate(0, -MAGNETIC_CENTER_Y, 0);
      pad.userData.ownedByModel = true;
      const toe = new Group().add(new Mesh(pad, padColor));
      for (const side of [-1, 1]) {
        const finger = new Mesh(FACET, ivory);
        finger.position.set(side * 0.63, -MAGNETIC_SHIP_RADIUS + 0.34, 0.15);
        finger.rotation.y = side * 0.27;
        finger.scale.set(0.42, 0.58, 1.20);
        const lamp = new Mesh(BOX, glow);
        lamp.position.set(side * 0.63, -MAGNETIC_SHIP_RADIUS + 0.38, 0.93);
        lamp.scale.set(0.45, 0.15, 0.08);
        toe.add(finger, lamp);
      }
      const shoulder = new Vector3(Math.sign(leg.angle) * 1.06, -0.38, 2.21 - Math.floor(index / 2) * 1.45);
      shoulder.applyMatrix4(this.body.matrix);
      this.add(thigh, shin, knee, toe);
      return { thigh, shin, knee, toe, shoulder };
    });
  }

  draw(distance: number, elapsed: number, reducedMotion: boolean, showCell = true): void {
    this.position.z = distance - this.plan.distance;
    this.visible = this.position.z > -115 && this.position.z < 24;
    if (!this.visible) return;
    for (const [index, leg] of this.plan.legs.entries()) {
      const { thigh, shin, knee, toe, shoulder } = this.arms[index];
      const angle = spiderLegAngle(leg, elapsed);
      const { x, y } = magneticPoint(angle, MAGNETIC_SHIP_RADIUS);
      const z = this.plan.distance - leg.distance;
      toe.rotation.z = angle;
      toe.position.set(0, MAGNETIC_CENTER_Y, z);
      this.tip.set(x, y, z);
      this.bend.copy(shoulder).lerp(this.tip, 0.54);
      this.bend.x += Math.sign(leg.angle) * 0.78;
      this.bend.y -= 0.72;
      this.bend.z += 1.86;
      knee.position.copy(this.bend);
      link(thigh, shoulder, this.bend, 0.28, this.span);
      link(shin, this.bend, this.tip, 0.21, this.span);
    }
    const travel = showCell ? spiderCellTravel(elapsed) : 0;
    this.cell.visible = travel > 0;
    if (!this.cell.visible) return;
    const { x, y } = magneticPoint(this.plan.cell.angle, MAGNETIC_SHIP_RADIUS);
    this.cell.position.copy(this.body.position).lerp(this.tip.set(x, y, this.plan.distance - this.plan.cell.distance), travel);
    this.cell.scale.setScalar(0.55 + travel * 0.52);
    if (!reducedMotion) this.cell.rotation.y = elapsed * 1.4;
  }
}
