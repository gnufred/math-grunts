import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, SphereGeometry, Sprite,
  SpriteMaterial, TorusGeometry,
} from 'three';
import { REPO_CLAMP_KIND } from '../shared/model.ts';
import type { DebrisView, EnemyKind } from '../shared/model.ts';
import { isMathBoss } from '../shared/boss-encounters.ts';
import { OrbitalPatrol, satelliteWreck } from './earth/orbit-models.ts';
import { BossHull } from './boss-meshes.ts';
import { PICKUP_DETAILS, WEAPON_GATE_REACH } from '../game/pickups.ts';
import type { PickupItem } from '../shared/model.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';
import { BOMB } from '../shared/math-bomb.ts';
import { rollGatePanels } from '../shared/obstacles.ts';
import { pickupIconTexture } from './pickup-icons.ts';
import { MINE_RED, MineMesh } from './mine-mesh.ts';
import { RepoClampMesh, SawMesh } from './navigation-hazard-meshes.ts';

const box = new BoxGeometry(1, 1, 1);
const sphere = new SphereGeometry(1, 8, 5);
const cone = new ConeGeometry(1, 1, 5);
const pipe = new CylinderGeometry(1, 1, 1, 8);
const ring = new TorusGeometry(1, 0.12, 4, 18);
const orbRing = new TorusGeometry(1, 0.04, 4, 16);
const jewel = new OctahedronGeometry(1);
const stone = new DodecahedronGeometry(1, 0);
const bombRing = new TorusGeometry(1, 0.037, 4, 14);

function matte(color: string | Color): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.95, flatShading: true });
}

function glow(color: string): MeshBasicMaterial {
  return new MeshBasicMaterial({ color });
}

function part(geometry: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial,
  x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  return mesh;
}

export function enemyMesh(kind: EnemyKind): Group {
  if (isMathBoss(kind) || kind === 'repo-tug') return new BossHull(kind);
  if (kind === 'sun-harvester' || kind === 'scrap-tug' || kind === 'grok-drone' || kind === 'relay-skimmer') return new OrbitalPatrol(kind);
  const model = new Group();
  const dark = matte('#36313d');
  const hot = glow('#ff9f75');
  const ceramic = matte('#b9c9b0');
  if (kind === 'auditor') {
    model.add(part(box, ceramic, 0, -0.25, 0.35, 1.1, 0.62, 1.36));
    model.add(part(box, ceramic, 0, 0.48, -0.32, 1.24, 0.8, 0.68));
    const seat = part(ring, ceramic, 0, 0.13, 0.6, 0.47, 0.54, 0.4);
    seat.rotation.x = Math.PI / 2;
    model.add(seat, part(box, dark, 0, 0.99, -0.34, 1.34, 0.21, 0.76));
    model.add(part(box, hot, 0, 0.65, 0.071, 0.4, 0.12, 0.03));
    for (const sign of [-1, 1]) {
      const outrigger = part(box, dark, sign * 0.93, -0.31, 0, 0.75, 0.16, 1.05);
      outrigger.rotation.z = sign * 0.19;
      model.add(outrigger, part(box, hot, sign * 0.95, -0.3, 0.55, 0.35, 0.08, 0.1));
    }
    return model;
  }
  if (kind === 'printer' || kind === 'cutlet') {
    const pink = matte(kind === 'printer' ? '#b67581' : '#d78f9a');
    if (kind === 'cutlet') {
      model.add(part(stone, pink, 0, 0, 0, 0.58, 0.46, 0.87));
      model.add(part(cone, ceramic, 0, 0.58, 0, 0.34, 0.46, 0.34));
      model.add(part(box, hot, 0, -0.06, 0.66, 0.55, 0.16, 0.09));
      return model;
    }
    model.add(part(box, pink, 0, 0.1, 0, 2.62, 1.42, 1.9));
    model.add(part(box, dark, 0, -0.34, 0.98, 1.97, 0.49, 0.21));
    model.add(part(box, dark, 0, -0.55, 0.98, 1.82, 0.12, 1.4));
    model.add(part(box, hot, -0.79, 0.49, 0.963, 0.48, 0.22, 0.04));
    for (let i = 0; i < 5; i++) model.add(part(box, ceramic, i * 0.31 - 0.42, 0.7, 0.99, 0.17, 0.07, 0.05));
    return model;
  }
  const feather = matte('#d7d3bd');
  const beak = matte('#d98252');
  model.add(part(stone, feather, 0, 0, 0, 0.89, 0.45, 1.07));
  model.add(part(pipe, feather, 0, 0.68, 0.54, 0.24, 0.96, 0.23));
  model.add(part(stone, feather, 0, 1.22, 0.66, 0.37, 0.23, 0.42));
  const bill = part(cone, beak, 0, 1.15, 1.15, 0.24, 0.58, 0.15);
  bill.rotation.x = Math.PI / 2;
  model.add(bill);
  for (const sign of [-1, 1]) {
    const wing = part(stone, feather, sign * 1.08, -0.02, -0.2, 1.13, 0.19, 0.6);
    wing.rotation.z = sign * 0.28;
    model.add(wing, part(box, dark, sign * 0.63, -0.15, -0.1, 0.31, 0.29, 0.83));
  }
  return model;
}

export function pickupMesh(item: PickupItem, showMarkerThroughWingmates = false): Group {
  const wire = glow(PICKUP_DETAILS[item].color);
  const frame = new Group();
  if (item === 'bomb') frame.add(part(bombRing, wire, 0, 0, 0, 1.43, 1.47, 0.31));
  else addUpgradeFrame(frame, wire, item === 'skip');
  const icon = new Sprite(new SpriteMaterial({
    map: pickupIconTexture(item), transparent: true, depthWrite: false, toneMapped: false, depthTest: !showMarkerThroughWingmates,
  }));
  icon.scale.set(2.18, 2.18, 1);
  if (showMarkerThroughWingmates) icon.renderOrder = 2;
  frame.add(icon);
  return frame;
}

function addUpgradeFrame(frame: Group, material: MeshBasicMaterial, skip: boolean): void {
  const halfWidth = WEAPON_GATE_REACH - 0.09;
  const height = 2.12;
  const thickness = skip ? 0.047 : 0.082;
  for (const x of [-halfWidth, halfWidth]) {
    frame.add(part(box, material, x, 0.65, 0, thickness, height * 2, thickness));
  }
  if (!skip) {
    for (const y of [0.65 - height, 0.65 + height]) {
      frame.add(part(box, material, 0, y, 0, halfWidth * 2, thickness, thickness));
    }
  }
}

export function bombPodMesh(): Group {
  const pod = new Group();
  const casing = part(pipe, matte('#523137'), 0, 0, 0, 0.57, 0.98, 0.57);
  const collar = part(pipe, glow(BOMB.color), 0, 0, 0, 0.61, 0.14, 0.61);
  const beacon = part(jewel, glow('#ffcf95'), 0, 0.57, 0, 0.27, 0.26, 0.27);
  const markerStem = part(pipe, glow('#ffaf91'), 0, 0.96, 0, 0.055, 0.56, 0.055);
  const marker = pickupMesh('bomb', true);
  marker.position.y = 1.44;
  marker.scale.setScalar(0.82);
  pod.add(casing, collar, beacon, markerStem, marker);
  return pod;
}

export function shieldOrbMesh(): Group {
  const orb = new Group();
  const core = part(jewel, glow('#bdfcff'), 0, 0, 0, 0.37, 0.37, 0.37);
  const shell = part(sphere, new MeshBasicMaterial({ color: SHIELD_ORB_COLOR, wireframe: true, transparent: true,
    opacity: 0.46, depthWrite: false }), 0, 0, 0, 0.66, 0.66, 0.66);
  const orbit = part(orbRing, glow(SHIELD_ORB_COLOR), 0, 0, 0, 0.82, 0.82, 0.82);
  orbit.rotation.set(0.7, 0.3, 0.21);
  orb.add(core, shell, orbit);
  return orb;
}

export const DEBRIS_STRIPE = '#eab453';
export const DEBRIS_PAINT: Record<DebrisView['kind'], string> = {
  'satellite-wreck': '#c97462',
  scrap: '#986450', canister: '#7e696b', pillar: '#625540', beam: '#625540', 'roll-gate': '#465668',
  mine: MINE_RED, saw: '#b6ccd7', [REPO_CLAMP_KIND]: '#f4b543',
};

export function debrisMesh(obstacle: DebrisView): Group {
  if (obstacle.kind === 'satellite-wreck') {
    const wreck = satelliteWreck();
    wreck.scale.setScalar(obstacle.radius);
    return wreck;
  }
  if (obstacle.kind === 'mine') return new MineMesh(obstacle.radius, obstacle.id * 0.83);
  if (obstacle.kind === 'saw') return new SawMesh(obstacle.radius);
  if (obstacle.kind === REPO_CLAMP_KIND) return new RepoClampMesh(obstacle.coat);
  const root = new Group();
  const warning = matte(DEBRIS_STRIPE);
  const paint = matte(DEBRIS_PAINT[obstacle.kind]);
  if (obstacle.kind === 'roll-gate') {
    const light = glow('#8fffd9');
    for (const { offset, halfSize: { x, y, z } } of rollGatePanels(obstacle)) {
      root.add(part(box, paint, offset, 0, 0, x * 2, y * 2, z * 2));
      const side = Math.sign(offset);
      const edge = side * obstacle.halfGap;
      root.add(part(box, light, edge + side * 0.09, 0, z + 0.025, 0.17, y * 1.94, 0.05));
      for (const height of [-y * 0.62, 0, y * 0.62]) {
        root.add(part(box, light, edge + side * 0.49, height, z + 0.025, 0.79, 0.11, 0.05));
      }
    }
    return root;
  }
  if ('halfSize' in obstacle) {
    const { x, y, z } = obstacle.halfSize;
    root.add(part(box, paint, 0, 0, 0, x * 2, y * 2, z * 2));
    if (obstacle.kind === 'pillar') {
      for (const height of [-y * 0.78, -y * 0.52, y * 0.51, y * 0.77]) {
        root.add(part(box, warning, 0, height, z + 0.023, x * 1.72, 0.32, 0.06));
      }
    } else {
      const edge = obstacle.y > 1.5 ? -y : y;
      root.add(part(box, warning, 0, edge * 0.95, z + 0.02, x * 2, 0.19, 0.065));
      for (let index = -3; index <= 3; index++) {
        const stripe = part(box, warning, index * x * 0.25, edge * 0.57, z + 0.04, 0.25, y * 0.62, 0.06);
        stripe.rotation.z = -0.5;
        root.add(stripe);
      }
    }
    return root;
  }
  if (obstacle.kind === 'canister') {
    root.add(part(pipe, paint, 0, 0, 0, 0.61, 1.55, 0.61));
    for (const y of [-0.54, 0.54]) {
      root.add(part(pipe, warning, 0, y, 0, 0.627, 0.17, 0.627));
    }
    root.add(part(box, matte('#382c35'), 0, 0.11, 0.61, 0.51, 0.4, 0.052));
  } else {
    root.add(part(stone, paint, 0, 0, 0, 0.96, 0.72, 0.82));
    const sheet = part(box, warning, 0.01, 0.18, 0.55, 1.1, 0.19, 0.3);
    sheet.rotation.z = 0.36;
    root.add(sheet);
  }
  root.scale.setScalar(obstacle.radius);
  return root;
}
