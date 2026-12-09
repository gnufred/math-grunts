import {
  AdditiveBlending, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, NormalBlending,
  OctahedronGeometry, RingGeometry, Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import { GALLERY_POWER_DAMAGE, GALLERY_START_POWER } from '../shared/gallery-math.ts';
import type { GalleryPower } from '../shared/gallery-math.ts';
import { clamp } from '../shared/model.ts';
import type { EnemyKind, WeaponPlatform } from '../shared/model.ts';
import { WEAPON_DETAILS } from '../shared/weapons.ts';
import type { WeaponKind } from '../shared/weapons.ts';

export interface WeaponStyle {
  color: string;
  core: string;
  radius: number;
  length: number;
  linger: number;
  muzzle: number;
  impact: number;
  recoil: number;
}

export const SHIP_BLASTER: WeaponStyle = {
  color: '#baff52', core: '#f4ffd4', radius: 0.115, length: 1.94, linger: 0.23, muzzle: 0.64, impact: 0.96, recoil: 0.35,
};
export const SPACESUIT_LASER: WeaponStyle = {
  color: '#63e5f4', core: '#deffff', radius: 0.043, length: 0.84, linger: 0.16, muzzle: 0.24, impact: 0.43, recoil: 0.075,
};
export const ENEMY_FIRE: WeaponStyle = {
  color: '#ff5b37', core: '#ffe1a0', radius: 0.14, length: 1.40, linger: 0.28, muzzle: 0.73, impact: 1.19, recoil: 0.32,
};
const GALLERY_ENEMY_FIRE: WeaponStyle = { ...ENEMY_FIRE, color: '#82afff', core: '#ddecff' };
export const BOSS_FIRE: WeaponStyle = {
  ...ENEMY_FIRE, color: '#ff4f81', core: '#ffe2c0', radius: 0.23, linger: 0.33, muzzle: 1.06, impact: 1.62, recoil: 0.48,
};
const SHIP_MATH: Readonly<Record<'basic' | 'intermediate' | 'advanced', WeaponStyle>> = {
  basic: { ...SHIP_BLASTER, color: WEAPON_DETAILS.addition.color },
  intermediate: { ...SHIP_BLASTER, color: WEAPON_DETAILS.multiplication.color, radius: 0.142, muzzle: 0.76, impact: 1.11, recoil: 0.45 },
  advanced: { ...SHIP_BLASTER, color: WEAPON_DETAILS.priority.color, core: '#fff2ff', radius: 0.183, muzzle: 0.88, impact: 1.29, recoil: 0.56 },
};

export function mathFireStyle(platform: WeaponPlatform, power = 1, pilotColor?: string, kind?: WeaponKind): WeaponStyle {
  if (platform === 'enemy') return ENEMY_FIRE;
  const style = platform === 'spacesuit' ? SPACESUIT_LASER :
    SHIP_MATH[power >= 3 ? 'advanced' : power === 2 ? 'intermediate' : 'basic'];
  const color = kind ? WEAPON_DETAILS[kind].color : platform === 'spacesuit' ? pilotColor : undefined;
  return color ? { ...style, color } : style;
}

export function blasterStyle(platform: WeaponPlatform, power: GalleryPower = GALLERY_START_POWER): WeaponStyle {
  if (platform === 'enemy') return GALLERY_ENEMY_FIRE;
  const style = platform === 'spacesuit' ? SPACESUIT_LASER : SHIP_BLASTER;
  if (power === GALLERY_START_POWER) return style;
  const factor = GALLERY_POWER_DAMAGE[power] / GALLERY_POWER_DAMAGE[GALLERY_START_POWER];
  return {
    ...style,
    radius: style.radius * factor,
    length: style.length * (0.55 + 0.45 * factor),
    muzzle: style.muzzle * Math.sqrt(factor),
    impact: style.impact * Math.sqrt(factor),
  };
}

export const TOWARD_CREW = new Vector3(0, 0, 1);
export const TOWARD_PATROL = new Vector3(0, 0, -1);

const ROD = new CylinderGeometry(0.73, 1, 1, 6);
const TRAIL = new CylinderGeometry(1, 0.06, 1, 6);
const SPLASH = new ConeGeometry(1, 1, 6);
const CORE = new OctahedronGeometry(1);
const SHOCK = new RingGeometry(0.72, 0.84, 16);
const MAX_FLASHES = 96;

function glow(color: string, opacity: number, halo = false): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    blending: halo ? AdditiveBlending : NormalBlending,
  });
}

function energyPart(geometry: BufferGeometry, material: MeshBasicMaterial, x: number, y: number, z: number,
  depth = 0, along = false): Mesh<BufferGeometry, MeshBasicMaterial> {
  const mesh = new Mesh(geometry, material);
  mesh.scale.set(x, y, z);
  mesh.position.z = depth;
  if (along) mesh.rotation.x = Math.PI / 2;
  return mesh;
}

const BOLT_PAINT = {
  ship: { core: glow(SHIP_BLASTER.core, 0.97), trail: glow(SHIP_BLASTER.color, 0.68, true) },
  spacesuit: { core: glow(SPACESUIT_LASER.core, 0.93), trail: glow(SPACESUIT_LASER.color, 0.55, true) },
  enemy: { core: glow(GALLERY_ENEMY_FIRE.core, 0.96), trail: glow(GALLERY_ENEMY_FIRE.color, 0.78, true) },
};

// The bright tip sits at the collision point. All of the streak trails it.
export function blasterBolt(platform: WeaponPlatform, power?: GalleryPower): Group {
  const { radius, length } = blasterStyle(platform, power);
  const paint = BOLT_PAINT[platform];
  const group = new Group();
  group.add(energyPart(TRAIL, paint.trail, radius * 2.6, length, radius * 2.6, -length * 0.55, true));
  group.add(energyPart(CORE, paint.core, radius, radius, length * 0.25, -length * 0.19));
  if (platform === 'enemy') {
    group.add(energyPart(SHOCK, paint.trail, radius * 2, radius * 2, 1, -length * 0.32));
  } else if (platform === 'ship') {
    for (const wing of [-1, 1]) {
      const fin = energyPart(ROD, paint.trail, radius * 0.58, length * 0.46, radius * 0.58, -length * 0.40, true);
      fin.position.y = wing * radius * 1.33;
      group.add(fin);
    }
  }
  if (platform !== 'enemy') group.rotation.y = Math.PI;
  return group;
}

type Muzzle = readonly [x: number, y: number, z: number];
const ENEMY_MUZZLES: Record<EnemyKind, readonly Muzzle[]> = {
  auditor: [[0, 0.24, 1.15]],
  printer: [[0, -0.33, 1.16]],
  goose: [[0, 1.15, 1.45]],
  cutlet: [[0, -0.06, 0.73]],
  warden: [[-1.61, -0.76, 1.58], [1.61, -0.76, 1.58]],
  compound: [[-0.68, -0.47, 1.56], [0.68, -0.47, 1.56]],
  moon: [[-1.52, -0.61, 2.67], [1.52, -0.61, 2.67]],
  'sun-harvester': [[-0.52, -0.27, 1.19], [0.52, -0.27, 1.19]],
  'scrap-tug': [[0, -0.24, 1.31]],
  'grok-drone': [[0, 0, 0.99]],
  'relay-skimmer': [[0, 0, 1.10]],
  'number-nerd': [[-2.15, -0.22, 0.96], [2.15, -0.22, 0.96]],
  'array-marshal': [[-1.48, -0.57, 1.32], [1.48, -0.57, 1.32]],
  elon: [[-1.87, -0.55, 1.63], [1.87, -0.55, 1.63]],
  'repo-tug': [[0, -1.12, 2.44], [0, 0, 2.44], [0, 1.12, 2.44]],
};

export class EnemyCharge extends Group {
  private readonly core = glow('#ff9c4c', 0, true);

  constructor(kind: EnemyKind, inGallery = false) {
    super();
    const mounts: readonly Muzzle[] = inGallery && kind !== 'repo-tug' ? [[0, 0, 0.8]] : ENEMY_MUZZLES[kind];
    for (const [x, y, z] of mounts) {
      const node = new Group();
      node.position.set(x, y, z);
      node.add(
        energyPart(CORE, this.core, 0.28, 0.28, 0.38, 0.05),
        energyPart(SHOCK, this.core, 0.52, 0.52, 1, 0.08),
      );
      this.add(node);
    }
    this.visible = false;
  }

  origins(): Vector3[] {
    return this.children.map(node => node.getWorldPosition(new Vector3()));
  }

  draw(charge: number): void {
    this.visible = charge > 0;
    this.core.opacity = 0.75 * charge;
    for (const node of this.children) node.scale.setScalar(0.48 + 0.52 * charge);
  }
}

export interface WeaponFrame {
  now: number;
  railAt: number;
  reduced: boolean;
}

interface Flash {
  group: Group;
  layers: { material: MeshBasicMaterial; peak: number }[];
  frame: WeaponFrame;
  life: number;
  travel: number;
  originZ: number;
  kind: 'beam' | 'muzzle' | 'impact';
}

export interface Recoil {
  at: number;
  distance: number;
}

export function recoilOffset(recoil: Recoil | undefined, time: number, reduced: boolean): number {
  if (!recoil || reduced) return 0;
  const age = Math.max(0, time - recoil.at);
  return recoil.distance * clamp(1 - age / 0.24, 0, 1) ** 2;
}

export class WeaponEffects {
  readonly group = new Group();
  private readonly flashes: Flash[] = [];

  laser(from: Vector3, to: Vector3, style: WeaponStyle, frame: WeaponFrame): number {
    const direction = to.clone().sub(from);
    const length = direction.length();
    if (length < 0.01) return 0;
    direction.divideScalar(length);
    const { color, core, radius, linger } = style;
    const travel = frame.reduced ? 0 : Math.min(0.065, length / 420);
    this.add(from, direction, [
      energyPart(ROD, glow(color, 0.58, true), radius * 2.48, length, radius * 2.48, length * 0.5, true),
      energyPart(ROD, glow(core, 0.97), radius, length, radius, length * 0.5, true),
    ], 'beam', linger, frame, travel);
    if (style.muzzle > 0) this.muzzle(from, direction, style, frame);
    return travel;
  }

  muzzle(origin: Vector3, direction: Vector3, { color, core, muzzle }: WeaponStyle, frame: WeaponFrame): void {
    this.add(origin, direction, [
      energyPart(SPLASH, glow(color, 0.58, true), muzzle * 0.57, muzzle * 1.2, muzzle * 0.57, muzzle * 0.48, true),
      energyPart(CORE, glow(core, 0.92), muzzle * 0.41, muzzle * 0.41, muzzle * 0.7, muzzle * 0.21),
      energyPart(SHOCK, glow(color, 0.62, true), muzzle, muzzle, 1, muzzle * 0.1),
    ], 'muzzle', 0.18, frame);
  }

  impact(origin: Vector3, direction: Vector3, { color, core, impact }: WeaponStyle, frame: WeaponFrame): void {
    const size = impact * (frame.reduced ? 0.8 : 1);
    this.add(origin, direction, [
      energyPart(SHOCK, glow(color, 0.81, true), size, size, 1, -0.12),
      energyPart(CORE, glow(core, 0.86), size * 0.52, size * 0.52, size * 0.73, -0.16),
    ], 'impact', 0.27, frame);
  }

  private add(origin: Vector3, direction: Vector3, parts: Mesh<BufferGeometry, MeshBasicMaterial>[],
    kind: Flash['kind'], life: number, frame: WeaponFrame, travel = 0): void {
    const group = new Group().add(...parts);
    group.position.copy(origin);
    group.quaternion.setFromUnitVectors(TOWARD_CREW, direction);
    group.visible = false;
    this.group.add(group);
    const layers = parts.map(({ material }) => ({ material, peak: material.opacity }));
    this.flashes.push({ group, layers, frame, life, originZ: origin.z, travel, kind });
    if (this.flashes.length > MAX_FLASHES) this.release(this.flashes.shift());
  }

  draw(now: number, station: number): void {
    for (let index = this.flashes.length - 1; index >= 0; index--) {
      const flash = this.flashes[index];
      const { group, frame, life, originZ, travel, kind } = flash;
      const elapsed = now - frame.now;
      const fraction = Math.max(0, elapsed / life);
      if (fraction >= 1) {
        this.release(flash);
        this.flashes.splice(index, 1);
        continue;
      }
      group.visible = elapsed >= 0;
      if (elapsed < 0) continue;
      group.position.z = originZ + station - frame.railAt;
      const fade = (1 - fraction) ** 1.48;
      for (const layer of flash.layers) layer.material.opacity = layer.peak * fade;
      if (kind === 'beam') {
        const reach = travel ? clamp(elapsed / travel, 0.04, 1) : 1;
        const width = 1 - fraction * 0.56;
        group.scale.set(width, width, reach);
      } else {
        const scale = frame.reduced ? 0.86 : kind === 'impact' ? 0.57 + fraction * 1.13 : 1.04 - fraction * 0.47;
        group.scale.setScalar(scale);
      }
    }
  }

  clear(): void {
    for (const flash of this.flashes) this.release(flash);
    this.flashes.length = 0;
  }

  private release(flash?: Flash): void {
    if (!flash) return;
    flash.group.removeFromParent();
    for (const layer of flash.layers) layer.material.dispose();
  }
}
