import {
  AdditiveBlending, BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Group,
  Mesh, MeshBasicMaterial, OctahedronGeometry, Points, PointsMaterial,
  TorusGeometry, Vector3,
} from 'three';
import { REPAIR_GATE_COLOR } from '../shared/repair-gates.ts';
import { seededRandom } from '../game/random.ts';
import { REPO_CLAMP_KIND } from '../shared/model.ts';
import type { DebrisImpact } from '../shared/model.ts';
import { isLooseDebris } from '../shared/obstacles.ts';
import { DebrisShards } from './debris-shards.ts';
import { ShipBreakups } from './ship-breakups.ts';
import { WeaponEffects } from './weapon-effects.ts';
import type { WeaponFrame, WeaponStyle } from './weapon-effects.ts';

type BurstColor = 'fire' | 'backblast' | 'math';

const PALETTE: Record<BurstColor, string[]> = {
  fire: ['#fff8d8', '#ffca76', '#f68442', '#dd5440'],
  backblast: ['#fff3d4', '#ffb08e', '#f7676b', '#a53850'],
  math: ['#fff0ff', '#edccff', '#bd8dff', '#734ac4'],
};
const MAX_SPARKS = 700;
const RING = new TorusGeometry(1, 0.042, 4, 18);
const FLARE = new OctahedronGeometry(1);
const WRECK_FIRE = ['#ffc482', '#ee874b', '#a94b32', '#b87854'];
const BOMB_WAVE_RING = new TorusGeometry(1, 0.055, 4, 22);

interface Spark {
  origin: Vector3;
  velocity: Vector3;
  color: Color;
  at: number;
  life: number;
  railAt?: number;
}

interface Pulse {
  mesh: Mesh;
  material: MeshBasicMaterial;
  at: number;
  life: number;
  size: number;
  intensity: number;
  mount?: Vector3;
  anchor?: { railAt: number; z: number };
}

interface Shockwave {
  ring: Group;
  material: MeshBasicMaterial;
  origin: Vector3;
  end: Vector3;
  railAt: number;
  at: number;
  life: number;
  size: number;
}

export class FlightEffects {
  readonly group = new Group();
  readonly weapons = new WeaponEffects();
  private readonly sparks: Spark[] = [];
  private readonly pulses: Pulse[] = [];
  private readonly shockwaves: Shockwave[] = [];
  private readonly debrisShards = new DebrisShards();
  private readonly shipBreakups = new ShipBreakups();
  private readonly positions = new Float32BufferAttribute(new Float32Array(MAX_SPARKS * 3), 3).setUsage(DynamicDrawUsage);
  private readonly colors = new Float32BufferAttribute(new Float32Array(MAX_SPARKS * 3), 3).setUsage(DynamicDrawUsage);
  private readonly points = new BufferGeometry();
  private readonly sparkField: Points;

  constructor() {
    this.points.setAttribute('position', this.positions);
    this.points.setAttribute('color', this.colors);
    this.points.setDrawRange(0, 0);
    this.sparkField = new Points(this.points, new PointsMaterial({
      size: 0.22, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false,
    }));
    this.sparkField.frustumCulled = false;
    this.group.add(this.sparkField, this.debrisShards.mesh, this.shipBreakups.group, this.weapons.group);
  }

  weaponImpact(position: Vector3, direction: Vector3, style: WeaponStyle, frame: WeaponFrame, seed: number): void {
    this.weapons.impact(position, direction, style, frame);
    const palette = [style.core, style.color, '#ffb970'];
    const count = Math.round((frame.reduced ? 4 : 18) * style.impact);
    // Hot fragments come back off the struck surface instead of following the bolt through it.
    const rebound = direction.clone().multiplyScalar(-0.65);
    this.scatter(position, style.impact, palette, frame.now, seed, count, frame.railAt, rebound);
  }

  burst(position: Vector3, size: number, color: BurstColor | readonly string[], time: number, seed: number, railAt?: number): void {
    const palette = typeof color === 'string' ? PALETTE[color] : color;
    const count = Math.min(93, Math.round(14 + size * 9));
    this.scatter(position, size, palette, time, seed, count, railAt);
    this.pulse(position, size, palette[1], time, 0.53, 0.77, false, undefined, railAt);
    this.pulse(position, size * 0.66, palette[0], time, 0.28, 0.76, true, undefined, railAt);
  }

  private scatter(position: Vector3, size: number, palette: readonly string[], time: number, seed: number, count: number,
    railAt?: number, rebound?: Vector3): void {
    const random = seededRandom(seed);
    for (let i = 0; i < count; i++) {
      const direction = new Vector3(random() * 2 - 1, random() * 2 - 0.72, random() * 2 - 1);
      if (rebound) direction.add(rebound);
      this.sparks.push({
        origin: position.clone(), velocity: direction.normalize().multiplyScalar((2.1 + random() * 7.8) * (0.62 + size * 0.18)),
        color: new Color(palette[Math.floor(random() * palette.length)]), at: time + random() * 0.07,
        life: 0.33 + random() * 0.66 + size * 0.025, railAt,
      });
    }
    if (this.sparks.length > MAX_SPARKS) this.sparks.splice(0, this.sparks.length - MAX_SPARKS);
  }

  bombShockwave(origin: Vector3, end: Vector3, time: number, railAt: number, backfire: boolean): void {
    const color = backfire ? '#ff8b79' : '#cda3ff';
    const echo = backfire ? '#f65b71' : '#f5b2ff';
    this.addShockwave(origin, end, railAt, time, 0.46, backfire ? 5.2 : 7.6, color);
    this.addShockwave(origin, end, railAt, time + 0.09, 0.59, backfire ? 6.4 : 9.2, echo);
  }

  private addShockwave(origin: Vector3, end: Vector3, railAt: number, at: number, life: number, size: number, color: string): void {
    const material = new MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 });
    const ring = new Group();
    const broadside = new Mesh(BOMB_WAVE_RING, material);
    broadside.rotation.y = Math.PI / 2;
    ring.add(new Mesh(BOMB_WAVE_RING, material), broadside);
    ring.position.copy(origin);
    this.group.add(ring);
    this.shockwaves.push({ ring, material, origin, end, railAt, at, life, size });
  }

  hitDebris(impact: DebrisImpact, centerX: number, contact: Vector3, time: number, seed: number): void {
    if (!impact.shatters && isLooseDebris(impact.obstacle)) return;
    if (impact.obstacle.kind !== REPO_CLAMP_KIND) this.debrisShards.scatter(impact, centerX, time, seed);
    this.burst(contact, 0.8, ['#fff0c8', '#ffbc73', '#b87854', '#855038'], time, seed);
  }

  destroyShip(hull: Group, time: number, seed: number, reducedMotion: boolean): Vector3 {
    const origin = this.shipBreakups.start(hull, time, seed, reducedMotion);
    const core = origin.clone().add(new Vector3(0, 0.48, 0.42));
    this.burst(core, reducedMotion ? 2.5 : 5.4, WRECK_FIRE, time, seed);
    if (!reducedMotion) {
      this.pulse(core, 4.65, '#df673c', time + 0.04, 0.67, 0.64, true);
      const engine = origin.clone().add(new Vector3(0.5, 0.7, -1.1));
      this.burst(engine, 2.7, WRECK_FIRE, time + 0.18, seed + 1);
      this.pulse(core, 7.3, '#cc7549', time + 0.07, 0.92, 0.45, false);
    }
    return origin;
  }

  repairPulse(position: Vector3, size: number, time: number, { mount, railAt }: { mount?: Vector3; railAt?: number }): void {
    this.pulse(position, size, REPAIR_GATE_COLOR, time, 0.58, 0.58, false, mount, railAt);
    this.pulse(position, size * 0.72, '#c6ffff', time + 0.09, 0.42, 0.43, false, mount, railAt);
  }

  draw(time: number, distance: number): void {
    this.weapons.draw(time, distance);
    this.debrisShards.draw(time, distance);
    this.shipBreakups.draw(time);
    this.drawShockwaves(time, distance);
    let active = 0;
    let retained = 0;
    for (const spark of this.sparks) {
      const elapsed = time - spark.at;
      if (elapsed >= spark.life) continue;
      this.sparks[retained++] = spark;
      if (elapsed < 0) continue;
      const a = 1 - elapsed / spark.life;
      const scroll = spark.railAt === undefined ? 0 : distance - spark.railAt;
      this.positions.setXYZ(active,
        spark.origin.x + spark.velocity.x * elapsed,
        spark.origin.y + spark.velocity.y * elapsed - 1.8 * elapsed * elapsed,
        spark.origin.z + spark.velocity.z * elapsed + scroll);
      this.colors.setXYZ(active, spark.color.r * a, spark.color.g * a, spark.color.b * a);
      active++;
    }
    this.sparks.length = retained;
    this.positions.needsUpdate = this.colors.needsUpdate = true;
    this.points.setDrawRange(0, active);
    for (let index = this.pulses.length - 1; index >= 0; index--) {
      const pulse = this.pulses[index];
      const elapsed = (time - pulse.at) / pulse.life;
      if (elapsed >= 1) {
        this.disposePulse(pulse);
        this.pulses.splice(index, 1);
        continue;
      }
      pulse.mesh.visible = elapsed >= 0;
      if (elapsed < 0) continue;
      pulse.material.opacity = (1 - elapsed) ** 1.35 * pulse.intensity;
      if (pulse.mount) {
        pulse.mesh.position.copy(pulse.mount);
        pulse.mesh.position.y += 0.35;
        pulse.mesh.scale.setScalar(pulse.size * (1.25 - elapsed * 0.88));
      } else if (pulse.size) {
        pulse.mesh.scale.setScalar(pulse.size * (0.28 + elapsed * 0.92));
        if (pulse.anchor) pulse.mesh.position.z = pulse.anchor.z + distance - pulse.anchor.railAt;
      }
    }
  }

  clear(): void {
    this.weapons.clear();
    this.debrisShards.clear();
    this.shipBreakups.clear();
    this.sparks.length = 0;
    this.points.setDrawRange(0, 0);
    this.pulses.forEach(pulse => { this.disposePulse(pulse); });
    this.pulses.length = 0;
    this.shockwaves.forEach(wave => {
      wave.ring.removeFromParent();
      wave.material.dispose();
    });
    this.shockwaves.length = 0;
  }

  private drawShockwaves(time: number, distance: number): void {
    for (let index = this.shockwaves.length - 1; index >= 0; index--) {
      const { ring, material, origin, end, railAt, at, life, size } = this.shockwaves[index];
      const progress = (time - at) / life;
      if (progress < 0) continue;
      if (progress >= 1) {
        ring.removeFromParent();
        material.dispose();
        this.shockwaves.splice(index, 1);
        continue;
      }
      ring.position.lerpVectors(origin, end, progress);
      ring.position.z += distance - railAt;
      ring.scale.setScalar(0.9 + size * Math.sin(progress * Math.PI / 2));
      material.opacity = 0.62 * (1 - progress);
    }
  }

  private pulse(position: Vector3, size: number, color: string, time: number, life: number, intensity: number, solid: boolean,
    mount?: Vector3, railAt?: number): void {
    const material = new MeshBasicMaterial({ color, transparent: true, blending: AdditiveBlending, depthWrite: false });
    const mesh = new Mesh(solid ? FLARE : RING, material);
    mesh.position.copy(position);
    mesh.visible = false;
    mesh.rotation.z = 0.3;
    const anchor = railAt === undefined ? undefined : { railAt, z: position.z };
    if (anchor) mesh.rotation.y = Math.PI / 2;
    this.group.add(mesh);
    this.pulses.push({ mesh, material, at: time, life, size, intensity, mount, anchor });
  }

  private disposePulse(pulse: Pulse): void {
    pulse.mesh.removeFromParent();
    pulse.material.dispose();
  }
}
