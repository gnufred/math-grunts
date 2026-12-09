import {
  BoxGeometry, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  Sprite, SpriteMaterial, SRGBColorSpace,
} from 'three';
import { MAGNETIC_CENTER_Y, MAGNETIC_RADIUS, MAGNETIC_SHIP_RADIUS, magneticPoint } from '../shared/magnetic-track.ts';
import { SPRINT_MATH_ACCENT, SPRINT_MATH_LANE_HALF_ARC, sprintMathLane } from '../shared/sprint-math.ts';
import type { SprintMathCue, SprintMathGate, SprintMathLane } from '../shared/sprint-math.ts';

const HALF_WIDTH = MAGNETIC_SHIP_RADIUS * Math.sin(SPRINT_MATH_LANE_HALF_ARC);
const PAD = new BoxGeometry(HALF_WIDTH * 2, 0.11, 5.2);
const EDGE = new BoxGeometry(0.085, 0.15, 5.4);
const CHEVRON = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
  -0.58, 0, 0.28, 0, 0, -0.36, 0, 0, -0.12,
  -0.58, 0, 0.28, 0, 0, -0.12, -0.58, 0, 0.51,
  0, 0, -0.36, 0.58, 0, 0.28, 0.58, 0, 0.51,
  0, 0, -0.36, 0.58, 0, 0.51, 0, 0, -0.12,
], 3));
const PAD_COLOR = new MeshBasicMaterial({ color: '#453526' });
const MARKER_COLOR = new MeshBasicMaterial({ color: SPRINT_MATH_ACCENT, side: DoubleSide });
const ALIGNED_COLOR = new MeshBasicMaterial({ color: '#fff2c9', side: DoubleSide });
const NUMERALS = new Map<number, SpriteMaterial>();

function labelTexture(text: string, width: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  const height = 192;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The sprint signs require a 2D canvas texture.');
  context.beginPath();
  context.roundRect(6, 6, width - 12, height - 12, 16);
  context.fillStyle = '#231e1a';
  context.fill();
  context.lineWidth = 8;
  context.strokeStyle = SPRINT_MATH_ACCENT;
  context.stroke();
  context.fillStyle = '#fff2d6';
  context.font = 'bold 120px monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, width / 2, height / 2 + 1, width - 34);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function numeral(value: number): Sprite {
  let material = NUMERALS.get(value);
  if (!material) {
    material = new SpriteMaterial({ map: labelTexture(String(value), 208), transparent: true,
      alphaTest: 0.1, depthWrite: false, fog: false, toneMapped: false });
    NUMERALS.set(value, material);
  }
  const label = new Sprite(material);
  label.scale.set(1.86, 1.72, 1);
  return label;
}

function drawLane(lane: SprintMathLane) {
  const group = new Group();
  const { x, y } = magneticPoint(lane.angle, MAGNETIC_RADIUS - 0.32);
  group.position.set(x, y, 0);
  group.rotation.z = lane.angle;
  group.add(new Mesh(PAD, PAD_COLOR));
  const light: Mesh<BufferGeometry, MeshBasicMaterial>[] = [-HALF_WIDTH, HALF_WIDTH].map(x => {
    const edge = new Mesh(EDGE, MARKER_COLOR);
    edge.position.x = x;
    return edge;
  });
  for (const z of [-1.25, 0, 1.25]) {
    const arrow = new Mesh(CHEVRON, MARKER_COLOR);
    arrow.position.set(0, 0.08, z);
    light.push(arrow);
  }
  const label = numeral(lane.value);
  label.position.set(0, 2.37, 0);
  group.add(...light, label);
  return { lane, group, light };
}

export class SprintMathScenery {
  readonly group = new Group();
  private readonly sign = new Sprite(new SpriteMaterial({ transparent: true, alphaTest: 0.1,
    depthWrite: false, fog: false, toneMapped: false }));
  private gates: { gate: SprintMathGate; group: Group; lanes: ReturnType<typeof drawLane>[] }[] = [];
  private expression = '';

  sync(layout: readonly SprintMathGate[]): void {
    this.group.clear();
    this.sign.material.map?.dispose();
    this.sign.material.map = null;
    this.sign.visible = false;
    this.expression = '';
    this.gates = layout.map(gate => {
      const lanes = gate.lanes.map(drawLane);
      const group = new Group().add(...lanes.map(lane => lane.group));
      group.visible = false;
      return { gate, group, lanes };
    });
    this.sign.scale.set(6.6, 2.2, 1);
    this.group.add(this.sign, ...this.gates.map(gate => gate.group));
  }

  draw(distance: number, cue: SprintMathCue | null, angle?: number): void {
    const read = cue?.kind === 'remember' ? this.gates.find(({ gate }) => gate.distance === cue.distance) : undefined;
    this.sign.visible = Boolean(read);
    if (read && cue?.kind === 'remember') {
      if (cue.expression !== this.expression) {
        this.expression = cue.expression;
        this.sign.material.map?.dispose();
        this.sign.material.map = labelTexture(cue.expression, 576);
        this.sign.material.needsUpdate = true;
      }
      this.sign.position.set(0, MAGNETIC_CENTER_Y + 0.28, distance - read.gate.previewUntil);
    }
    for (const { gate, group, lanes } of this.gates) {
      const z = distance - gate.distance;
      group.position.z = z;
      group.visible = distance >= gate.previewUntil && z < 9;
      if (!group.visible) continue;
      const aligned = angle !== undefined && z <= 0 ? sprintMathLane(gate, angle) : undefined;
      for (const { lane, light } of lanes) {
        for (const mesh of light) mesh.material = lane === aligned ? ALIGNED_COLOR : MARKER_COLOR;
      }
    }
  }
}
