import {
  Box3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicMaterial, Vector2,
} from 'three';
import { clamp } from '../shared/model.ts';
import { MAGNETIC_SPEED } from '../shared/magnetic-track.ts';
import type { MagneticRacerView } from '../shared/magnetic-track.ts';
import { EngineAperture } from './ships/engine-aperture.ts';

type EffectMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

const PLUME = new LatheGeometry([
  new Vector2(0.94, 0), new Vector2(1.05, 0.13), new Vector2(0.83, 0.35),
  new Vector2(0.47, 0.68), new Vector2(0, 1),
], 7).rotateX(Math.PI / 2);
const plumeVertices = PLUME.getAttribute('position');
const plumeTint: number[] = [];
for (let index = 0; index < plumeVertices.count; index++) {
  plumeTint.push(1, 1, 1, Math.pow(clamp(1 - plumeVertices.getZ(index), 0, 1), 0.85));
}
PLUME.setAttribute('color', new Float32BufferAttribute(plumeTint, 4));

function brakeAirflow(): BufferGeometry {
  const positions: number[] = [];
  const tint: number[] = [];
  const vertex = (side: number, [x, y, z, width, opacity]: readonly [number, number, number, number, number],
    edge: number): void => {
    positions.push(side * (x + edge * width), y + edge * width * 0.48, z);
    tint.push(1, 1, 1, opacity);
  };
  for (const side of [-1, 1]) {
    for (let band = 0; band < 3; band++) {
      // Each ribbon starts near the bow, bends outward past the shoulder,
      // then thins as the air travels aft. Both sides use the hull's span.
      const points = [
        [0.12 + band * 0.16, 0.92 - band * 0.28, -0.61 + band * 0.19, 0, 0],
        [0.47 + band * 0.18, 0.95 - band * 0.28, -0.39 + band * 0.18, 0.046, 0.90],
        [0.88 + band * 0.10, 0.77 - band * 0.25, -0.05 + band * 0.18, 0.037, 0.78],
        [1.18 + band * 0.10, 0.39 - band * 0.17, 0.28 + band * 0.15, 0, 0],
      ] as const;
      for (let index = 1; index < points.length; index++) {
        const from = points[index - 1];
        const to = points[index];
        vertex(side, from, -1); vertex(side, from, 1); vertex(side, to, -1);
        vertex(side, from, 1); vertex(side, to, 1); vertex(side, to, -1);
      }
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(tint, 4));
}

const AIRFLOW = brakeAirflow();

function effectMaterial(color: Color | string, composited: boolean): MeshBasicMaterial {
  // Remote hulls are blended using a separate depth texture. Write depth for
  // visible effects in that pass so the plume ends can follow the same hull.
  return new MeshBasicMaterial({ color, vertexColors: true, transparent: true, alphaTest: 0.026,
    depthWrite: composited, side: DoubleSide, forceSinglePass: true, toneMapped: false });
}

function exhaust(aperture: EngineAperture, composited: boolean): { core: EffectMesh; outer: EffectMesh; radius: number } {
  const outer = new Mesh(PLUME, effectMaterial(aperture.material.color.clone().lerp(new Color('#ffab63'), 0.23), composited));
  const core = new Mesh(PLUME, effectMaterial('#fff4d8', composited));
  // Seat the flame slightly inside the lit outlet. Scaling along +Z keeps
  // the base on the lip through boost, brake, roll, and hull shake.
  core.position.copy(aperture.position);
  core.position.z += aperture.scale.y * 0.5 - 0.006;
  outer.position.copy(core.position);
  outer.renderOrder = 2;
  core.renderOrder = 1;
  return { core, outer, radius: aperture.scale.x };
}

export function observedSprintThrottle(racer: MagneticRacerView): number {
  if (racer.penalty > 0) return 0;
  const { cruise, boost, brake } = MAGNETIC_SPEED;
  const difference = racer.speed - cruise;
  return clamp(difference / (difference < 0 ? cruise - brake : boost - cruise), -1, racer.mathBoost > 0 ? MATH_BOOST_THRUST : 1);
}

export const MATH_BOOST_THRUST = 1.25;

export class SprintPropulsion extends Group {
  private readonly jets: ReturnType<typeof exhaust>[];
  private readonly air: EffectMesh[];
  private readonly airflowBounds: Box3;
  private readonly compact: boolean;
  private throttle = 0;
  private previousBoost = 0;
  private surge = 0;

  constructor(hull: Group, compact: boolean, composited: boolean) {
    super();
    this.name = 'Sprint propulsion';
    this.compact = compact;
    this.airflowBounds = new Box3().setFromObject(hull, true);
    this.jets = hull.children.filter(aperture => aperture instanceof EngineAperture)
      .map(aperture => exhaust(aperture, composited));
    for (const { core, outer } of this.jets) this.add(core, outer);
    this.air = ['#dff4ff', '#b7dafa'].map(color => {
      const wave = new Mesh(AIRFLOW, effectMaterial(color, composited));
      wave.renderOrder = 3;
      this.add(wave);
      return wave;
    });
    this.visible = false;
  }

  hide(): void {
    this.visible = false;
    this.throttle = this.previousBoost = this.surge = 0;
  }

  drawCruise(time: number, reduced: boolean, power: number): void {
    this.hide();
    this.visible = true;
    this.drawExhaust(time, reduced, power, 0, 0);
    this.drawAirflow(time, reduced, 0);
  }

  drawSprint(time: number, dt: number, reduced: boolean, throttle: number): void {
    this.visible = true;
    const boost = Math.max(0, throttle);
    const rise = Math.max(0, boost - this.previousBoost);
    this.surge = reduced ? 0 : Math.max(this.surge * Math.exp(-10 * dt), rise * 0.78);
    this.previousBoost = boost;
    this.throttle = reduced ? throttle : this.throttle + (throttle - this.throttle) * -Math.expm1(-17 * dt);
    const thrust = Math.max(0, this.throttle);
    const brake = Math.max(0, -this.throttle);
    this.drawExhaust(time, reduced, 0.65, thrust, brake);
    this.drawAirflow(time, reduced, brake);
  }

  private drawExhaust(time: number, reduced: boolean, cruise: number, boost: number, brake: number): void {
    const grossLength = (this.compact ? 0.50 : 0.91) *
      (0.54 + 0.44 * cruise + (reduced ? 1.15 : 2.45) * boost + this.surge - 0.48 * brake);
    for (const [index, { core, outer, radius }] of this.jets.entries()) {
      const ripple = reduced ? 0 : Math.sin(time * 17 + index * 1.9) * (0.042 + 0.040 * boost);
      const length = grossLength * (1 + ripple);
      const width = radius * (0.69 + 0.27 * boost + 0.10 * this.surge - 0.12 * brake);
      outer.scale.set(width, width, length);
      core.scale.set(width * 0.63, width * 0.63, length * 0.69);
      outer.material.opacity = Math.min(1, 0.52 + 0.44 * boost - 0.14 * brake);
      core.material.opacity = Math.min(1, 0.80 + 0.20 * boost - 0.19 * brake);
    }
  }

  private drawAirflow(time: number, reduced: boolean, brake: number): void {
    const { min, max } = this.airflowBounds;
    const width = Math.max(-min.x, max.x);
    const length = max.z - min.z;
    for (const [index, wave] of this.air.entries()) {
      wave.visible = brake > 0.03 && (!reduced || index === 0);
      if (!wave.visible) continue;
      // Stagger the gusts and let them open out and slip aft as they fade.
      const phase = reduced ? 0.46 : (time * 2.1 + index * 0.5) % 1;
      wave.material.opacity = brake * (reduced ? 0.53 : 0.60 * Math.sin(phase * Math.PI));
      wave.position.set(0, max.y + (this.compact ? 0.045 : 0.11), (min.z + max.z) * 0.5 + length * phase * 0.31);
      wave.scale.set(width * (0.91 + 0.29 * phase), this.compact ? 0.20 : 0.72, length);
    }
  }
}
