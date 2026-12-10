import { DoubleSide, Group, Mesh, TorusGeometry } from 'three';
import type { Material } from 'three';
import { GATE_SNAKE_HALF_DEPTH, GATE_SNAKE_NOTICE_DISTANCE, gateSnakeAngle } from '../../shared/gate-snake.ts';
import type { GateSnake } from '../../shared/gate-snake.ts';
import { MAGNETIC_CENTER_Y, MAGNETIC_RADIUS, MAGNETIC_SHIP_RADIUS, magneticPoint } from '../../shared/magnetic-track.ts';
import { sprintBossCellDistance } from '../../shared/sprint-boss.ts';
import { magneticSector } from '../magnetic-sector.ts';
import { shieldOrbMesh } from '../meshes.ts';
import { box, light, matte, piece, shell, tuft } from '../model-geometry.ts';

const OUTER = MAGNETIC_RADIUS - 0.21;
const COIL_INNER = 4.52;
const ARCH_INNER = 2.00;
const ARCH_OUTER = 3.40;
const BODY_DEPTH = GATE_SNAKE_HALF_DEPTH * 2;
const RACE_FACE = GATE_SNAKE_HALF_DEPTH + 0.05;
const JADE = '#a4ffcf';
const COLLAR = new TorusGeometry(MAGNETIC_RADIUS - 0.095, 0.079, 5, 48);
const HEAD = shell([
  [-1.52, 1.12, 1.42], [-0.88, 2.14, 1.96], [-0.26, 2.65, 2.18],
  [0.42, 2.28, 1.94], [1.02, 1.50, 1.58], [1.45, 1.05, 1.10],
]);

function sector(root: Group, material: Material, arc: readonly [angle: number, halfArc: number],
  radii: readonly [inner: number, outer: number], depth: number, forward = 0): void {
  const geometry = magneticSector(...arc, ...radii, depth).translate(0, -MAGNETIC_CENTER_Y, forward);
  geometry.userData.ownedByModel = true;
  root.add(new Mesh(geometry, material));
}

function armor(color: string) {
  const material = matte(color);
  material.side = DoubleSide;
  return material;
}

function addCoil(root: Group, halfGap: number, gapLight: Material): void {
  const frame = armor('#293c3d');
  const plates = ['#6b8c5a', '#59765c', '#75916b', '#4f756b'].map(armor);
  const bronze = armor('#bd945a');
  const range = Math.PI - halfGap;
  sector(root, frame, [Math.PI, range], [COIL_INNER, OUTER], BODY_DEPTH - 0.40);
  const segments = 22;
  const step = (2 * range) / segments;
  // The shoulder castings occupy the two edge segments of the outer coil.
  for (let index = 1; index < segments - 1; index++) {
    const angle = halfGap + (index + 0.5) * step;
    const belly = COIL_INNER - (index % 2 ? 0.17 : 0.06);
    sector(root, plates[index % plates.length], [angle, step * 0.441], [belly, OUTER - 0.11], BODY_DEPTH);
    sector(root, bronze, [angle, step * 0.404], [OUTER - 0.48, OUTER - 0.25], BODY_DEPTH + 0.04);
  }

  // The snake bends inward over the single opening in its coil. The inner
  // bridge stays clear of the ship hull even when a pilot rolls onto a wing.
  sector(root, frame, [0, halfGap + 0.20], [ARCH_INNER, ARCH_OUTER], BODY_DEPTH - 0.30);
  for (const side of [-1, 1]) {
    sector(root, plates[2], [side * (halfGap + 0.113), 0.111], [ARCH_INNER + 0.13, OUTER], BODY_DEPTH);
    sector(root, gapLight, [side * (halfGap + 0.029), 0.024], [ARCH_OUTER - 0.14, OUTER], 0.12, RACE_FACE);
  }
  for (let index = -2; index <= 2; index++) {
    sector(root, plates[index < 1 ? 2 : 1], [index * halfGap * 0.4, halfGap * 0.185],
      [ARCH_INNER + 0.16, ARCH_OUTER - 0.10], BODY_DEPTH);
  }
  sector(root, gapLight, [0, halfGap], [ARCH_OUTER - 0.15, ARCH_OUTER], 0.12, RACE_FACE);
  sector(root, gapLight, [0, halfGap], [OUTER - 0.04, OUTER + 0.065], 0.14, RACE_FACE);
}

function addHead(root: Group, halfGap: number): void {
  const angle = halfGap + 0.50;
  const { x, y } = magneticPoint(angle, 4.57);
  const head = new Group();
  head.position.set(x, y - MAGNETIC_CENTER_Y, 0.76);
  head.rotation.z = angle + Math.PI / 2;
  root.add(head);
  piece(head, HEAD, matte('#779968'), [0, 0, 0], [1, 1, 1]);
  const mask = matte('#314447');
  const gold = light('#ffe292');
  const ivory = matte('#dacaa1');
  piece(head, box, mask, [0, 0.16, 1.03], [1.70, 0.57, 0.27]);
  piece(head, box, ivory, [0, 0.84, 0.78], [1.45, 0.45, 0.46], [0.14, 0, 0]);
  piece(head, box, mask, [0, 1.05, 1.01], [1.08, 0.10, 0.055]);
  for (const side of [-1, 1]) {
    piece(head, box, gold, [side * 0.47, 0.24, 1.183], [0.51, 0.16, 0.085], [0, 0, side * 0.30]);
    piece(head, box, mask, [side * 0.40, 0.24, 1.239], [0.065, 0.11, 0.033]);
    piece(head, tuft, ivory, [side * 0.45, 1.11, 0.97], [0.34, 0.54, 0.37], [0.12, 0, -side * 0.24]);
  }
}

function addCollar(root: Group): void {
  const track = armor('#acbac6');
  const mount = armor('#4e616f');
  piece(root, COLLAR, track, [0, 0, -0.40], [1, 1, 1]);
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3;
    sector(root, mount, [angle, 0.087], [MAGNETIC_RADIUS - 0.18, MAGNETIC_RADIUS + 0.025], 3.10, -0.37);
    sector(root, track, [angle, 0.044], [MAGNETIC_RADIUS - 0.20, MAGNETIC_RADIUS - 0.062], 0.09, 1.24);
  }
}

export class GateSnakeMesh extends Group {
  readonly body = new Group();
  private readonly coil = new Group();
  private readonly guidance = new Group();
  private readonly cell = shieldOrbMesh();
  private readonly plan: GateSnake;

  constructor(plan: GateSnake) {
    super();
    this.name = 'Customs Serpent';
    this.plan = plan;
    this.position.y = MAGNETIC_CENTER_Y;
    this.add(this.body, this.guidance, this.cell);
    this.body.add(this.coil);
    const gapLight = light(JADE);
    gapLight.side = DoubleSide;
    gapLight.fog = false;
    addCollar(this.body);
    addCoil(this.coil, plan.gapHalfArc, gapLight);
    addHead(this.coil, plan.gapHalfArc);
    const guide = light('#76e6b6');
    guide.side = DoubleSide;
    for (const station of [9, 17, 26]) {
      for (const side of [-1, 1]) {
        sector(this.guidance, guide, [side * plan.gapHalfArc * 0.74, 0.088], [OUTER, OUTER + 0.14], 0.65, station);
      }
    }
  }

  draw(distance: number, elapsed: number, reducedMotion: boolean,
    { guidance = true, showCell = true }: { guidance?: boolean; showCell?: boolean } = {}): void {
    this.position.z = distance - this.plan.distance;
    this.visible = this.position.z > -GATE_SNAKE_NOTICE_DISTANCE - 22 && this.position.z < 24;
    if (!this.visible) return;
    const angle = gateSnakeAngle(this.plan, elapsed);
    // Rotation is part of the race rules and stays in step with collision
    // under reduced motion. The decorative shield spin may be disabled.
    this.coil.rotation.z = this.guidance.rotation.z = angle;
    this.guidance.visible = guidance;
    this.cell.visible = showCell;
    if (showCell) {
      const { x, y } = magneticPoint(angle, MAGNETIC_SHIP_RADIUS);
      this.cell.position.set(x, y - MAGNETIC_CENTER_Y, this.plan.distance - sprintBossCellDistance(this.plan));
      this.cell.rotation.y = reducedMotion ? 0 : elapsed * 1.4;
    }
  }
}
