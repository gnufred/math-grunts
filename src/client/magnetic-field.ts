import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh,
  PlaneGeometry, ShaderMaterial, Sphere, Vector3,
} from 'three';
import { clamp } from '../shared/model.ts';
import { MAGNETIC_RADIUS, MAGNETIC_SHIP_RADIUS } from '../shared/magnetic-track.ts';

const PULSE_SECONDS = 1.4;
const FOOTPRINT = new PlaneGeometry(2, 2, 16, 1);
const FIELD_BOUNDS = new Sphere(new Vector3(0, -0.5, 0.3), 4.7);

function strandGeometry(): BufferGeometry {
  const positions: number[] = [];
  const landings: number[] = [];
  const triangles: number[] = [];
  const steps = 18;
  for (const side of [-1, 1]) {
    for (const [span, length] of [[0.54, -0.58], [0.84, 0.07], [0.65, 0.55]]) {
      const start = positions.length / 3;
      for (let step = 0; step <= steps; step++) {
        positions.push(step / steps, -1, 0, step / steps, 1, 0);
        landings.push(side * span, length, side * span, length);
      }
      for (let step = 0; step < steps; step++) {
        const left = start + step * 2;
        triangles.push(left, left + 1, left + 2, left + 1, left + 3, left + 2);
      }
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('landing', new Float32BufferAttribute(landings, 2))
    .setIndex(triangles);
}

const STRANDS = strandGeometry();
// The shaders deform the templates in place, so cull against their drawn extent.
FOOTPRINT.boundingSphere = FIELD_BOUNDS;
STRANDS.boundingSphere = FIELD_BOUNDS;

const WALL_PROJECTION = `
  uniform float compact;
  uniform float hullScale;

  vec3 wallPoint(vec2 at) {
    // Sit just inside the deepest chord of the faceted tunnel skin.
    const float radius = ${MAGNETIC_RADIUS - 0.14};
    vec2 spread = hullScale * mix(vec2(2.70, 2.86), vec2(1.38, 1.92), compact);
    float angle = at.x * spread.x / radius;
    return vec3(sin(angle) * radius, ${MAGNETIC_SHIP_RADIUS} - cos(angle) * radius, at.y * spread.y + 0.25 * hullScale);
  }
`;

const FOOTPRINT_VERTEX = `
  ${WALL_PROJECTION}
  varying vec2 wallUV;
  void main() {
    wallUV = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(wallPoint(wallUV), 1.0);
  }
`;

const FOOTPRINT_FRAGMENT = `
  uniform float strength;
  uniform float pulse;
  uniform vec3 tint;
  varying vec2 wallUV;

  float band(float radius, float center, float width) {
    return 1.0 - smoothstep(0.0, width, abs(radius - center));
  }

  void main() {
    float radius = length(wallUV);
    float fade = 1.0 - smoothstep(0.77, 1.0, radius);
    float light = 0.28 * (1.0 - smoothstep(0.08, 0.96, radius));
    light += 0.13 * band(radius, 0.73, 0.09);
    // Once the pulse reaches the wall, it spreads from the landing area.
    float spread = smoothstep(0.54, 1.0, pulse);
    float wave = band(radius, mix(0.39, 0.97, spread), 0.10);
    light += 0.44 * wave * sin(3.14159 * spread);
    gl_FragColor = vec4(tint, light * fade * strength);
    #include <colorspace_fragment>
  }
`;

const STRAND_VERTEX = `
  ${WALL_PROJECTION}
  uniform mat4 hullMount;
  attribute vec2 landing;
  varying vec2 strandUV;

  void main() {
    float along = position.x;
    strandUV = position.xy;
    float mountScale = mix(1.0, 0.49, compact);
    vec3 belly = vec3(landing.x * 0.28 * mountScale, -0.08, landing.y * 0.87 * mountScale);
    vec3 from = (hullMount * vec4(belly, 1.0)).xyz;
    vec3 to = wallPoint(landing);
    // Fan out from the hull and curve down into the surface.
    float fan = along * along * (3.0 - 2.0 * along);
    vec3 center = mix(from, to, vec3(fan, along, fan));
    center.y -= 0.21 * sin(3.14159 * along);
    vec3 tangent = (to - from) * vec3(6.0 * along * (1.0 - along), 1.0, 6.0 * along * (1.0 - along));
    tangent.y -= 0.66 * cos(3.14159 * along);

    // Turn the thin ribbon toward the camera so the arc still reads on the ceiling.
    vec4 view = modelViewMatrix * vec4(center, 1.0);
    vec3 axis = mat3(modelViewMatrix) * tangent;
    vec2 normal = vec2(-axis.y, axis.x);
    float width = mix(0.086, 0.070, compact) * mix(1.0, 0.76, along);
    view.xy += width * position.y * normal / max(0.08, length(normal));
    gl_Position = projectionMatrix * view;
  }
`;

const STRAND_FRAGMENT = `
  uniform float strength;
  uniform float pulse;
  uniform vec3 tint;
  uniform vec3 coreTint;
  varying vec2 strandUV;

  void main() {
    float edge = abs(strandUV.y);
    float core = exp(-12.0 * edge * edge);
    float halo = (1.0 - smoothstep(0.65, 1.0, edge)) * exp(-2.2 * edge * edge);
    float waveAt = pulse * 1.63 - 0.18;
    float wave = 1.0 - smoothstep(0.01, 0.22, abs(strandUV.x - waveAt));
    float fade = 1.0 - 0.70 * smoothstep(0.90, 1.0, strandUV.x);
    float light = (0.66 * core + 0.27 * halo) * (0.43 + 0.54 * wave) * fade;
    vec3 color = mix(tint, coreTint, core * (0.27 + 0.55 * wave));
    gl_FragColor = vec4(color, light * strength);
    #include <colorspace_fragment>
  }
`;

export class MagneticField extends Group {
  private readonly brightness: number;
  private readonly fieldUniforms = {
    pulse: { value: 0 },
    strength: { value: 0 },
    compact: { value: 0 },
    hullScale: { value: 1 },
    tint: { value: new Color('#31def1') },
  };
  private readonly hullMount = { value: new Matrix4() };

  constructor(brightness: number) {
    super();
    this.brightness = brightness;
    this.name = 'Magnetic field';
    const surface = {
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true,
    };
    const footprint = new Mesh(FOOTPRINT, new ShaderMaterial({
      ...surface, uniforms: this.fieldUniforms, vertexShader: FOOTPRINT_VERTEX, fragmentShader: FOOTPRINT_FRAGMENT,
    }));
    const strands = new Mesh(STRANDS, new ShaderMaterial({
      ...surface,
      uniforms: { ...this.fieldUniforms, hullMount: this.hullMount, coreTint: { value: new Color('#d1fff5') } },
      vertexShader: STRAND_VERTEX, fragmentShader: STRAND_FRAGMENT,
    }));
    footprint.name = 'Magnetic wall glow';
    strands.name = 'Magnetic strands';
    this.add(footprint, strands);
  }

  draw(craft: Group, hull: Group, roundness: number, time: number, reduced: boolean, inSpacesuit: boolean): void {
    // Let the wall form before lighting it. Both endpoints blend out before the turnout goes flat.
    const lock = clamp((roundness - 0.74) / 0.26, 0, 1);
    this.visible = lock > 0;
    if (!this.visible) return;
    this.position.copy(craft.position);
    this.quaternion.copy(craft.quaternion);
    hull.updateMatrix();
    this.hullMount.value.copy(hull.matrix);
    this.fieldUniforms.compact.value = Number(inSpacesuit);
    this.fieldUniforms.hullScale.value = hull.scale.x;
    this.fieldUniforms.strength.value = this.brightness * lock * lock * (3 - 2 * lock);
    this.fieldUniforms.pulse.value = reduced ? 0.58 : (time % PULSE_SECONDS) / PULSE_SECONDS;
  }
}
