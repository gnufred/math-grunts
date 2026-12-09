import { Group } from 'three';
import type { Material } from 'three';
import { PILOTS } from '../../shared/model.ts';
import type { PilotId } from '../../shared/model.ts';
import { crewHead } from './crew-heads.ts';
import { box, facet, link, matte, piece, shell, tuft } from '../model-geometry.ts';
import { runningPose, SHIN, THIGH } from './run-cycle.ts';

const jacket = shell([[-0.50, 0.74, 0.80], [-0.28, 0.78, 0.93], [0.26, 1, 1], [0.44, 0.93, 0.80], [0.50, 0.57, 0.60]]);
const trousers = shell([[-0.5, 0.83, 0.89], [-0.1, 1, 1], [0.35, 1, 0.93], [0.5, 0.78, 0.8]]);
const limb = shell([[-0.50, 0.70, 0.82], [0.15, 1, 1], [0.45, 0.91, 0.88], [0.50, 0.71, 0.79]]);
const boot = shell([[-0.50, 0.95, 1], [-0.18, 1, 1], [0.47, 0.65, 0.78], [0.50, 0.59, 0.71]]);
const tailSegment = shell([[-0.57, 0.72, 0.72], [-0.28, 1, 1], [0.26, 0.95, 0.95], [0.57, 0.68, 0.68]]);
const stitching = matte('#322c32');
const buckle = matte('#a39374');
const rim = matte('#d1c5b0');
const leather = matte('#2c2630');
const SIDES = [-1, 1] as const;

const OUTFITS = {
  vesper: { jacket: '#42485c', panel: '#545a69', trim: '#c67c3c', shirt: '#c9b89d', trousers: '#453d43',
    leather: '#3a3038', hand: '#453840', neck: '#b39881', width: 0.67, scale: 1.02, bounce: 0.025 },
  tali: { jacket: '#963e43', panel: '#b6534a', trim: '#e9b784', shirt: '#392939', trousers: '#4b333d',
    leather: '#633f41', hand: '#cf884d', neck: '#c7814b', width: 0.645, scale: 1.01, bounce: 0.028 },
  molt: { jacket: '#686750', panel: '#77765a', trim: '#b18f5d', shirt: '#b0a081', trousers: '#575747',
    leather: '#514138', hand: '#a66f4c', neck: '#785038', width: 0.755, scale: 0.98, bounce: 0.035 },
  general: { jacket: '#49445a', panel: '#625b72', trim: '#9b8cb6', shirt: '#3b3546', trousers: '#484356',
    leather: '#423949', hand: '#885844', neck: '#915f4d', width: 0.685, scale: 1.055, bounce: 0.019 },
} as const;

interface Clothes {
  jacket: Material;
  panel: Material;
  trim: Material;
  trousers: Material;
  boots: Material;
  hand: Material;
  accent: Material;
  width: number;
}

interface Leg {
  thigh: Group;
  knee: Group;
  ankle: Group;
}

interface Arm {
  shoulder: Group;
  elbow: Group;
}

function tail(pilot: PilotId): Group {
  const group = new Group();
  group.position.set(0, 0.089, -0.142);
  switch (pilot) {
    case 'vesper': {
      const fur = matte('#302935');
      const stripe = matte('#d9cbb2');
      const root = [0, 0, 0] as const;
      const bend = [-0.19, 0.19, -0.37] as const;
      const plume = [-0.34, 0.61, -0.62] as const;
      const tip = [-0.24, 1.04, -0.83] as const;
      link(group, tailSegment, fur, root, bend, 0.30);
      link(group, tailSegment, fur, bend, plume, 0.61, 0.48);
      link(group, tailSegment, fur, plume, tip, 0.64, 0.47);
      link(group, tailSegment, stripe, [-0.32, 0.21, -0.25], [-0.51, 0.63, -0.47], 0.21, 0.237);
      link(group, tailSegment, stripe, [-0.51, 0.58, -0.50], [-0.38, 1.0, -0.69], 0.226, 0.26);
      piece(group, tuft, stripe, [-0.23, 1.033, -0.81], [0.38, 0.419, 0.334], [-0.49, 0.14, -0.39]);
      break;
    }
    case 'tali': {
      const fur = matte('#ae673d');
      link(group, tailSegment, fur, [0, 0, 0], [0.11, -0.13, -0.32], 0.19);
      link(group, tailSegment, matte('#5f3d35'), [0.11, -0.13, -0.29], [0.22, -0.28, -0.48], 0.18);
      break;
    }
    case 'molt': {
      const fur = matte('#8e5037');
      const joints = [[0, 0, 0], [0.13, -0.18, -0.28], [0.29, -0.29, -0.49], [0.45, -0.25, -0.68],
        [0.49, -0.06, -0.81], [0.40, 0.13, -0.87]] as const;
      for (let joint = 1; joint < joints.length; joint++) {
        link(group, tailSegment, fur, joints[joint - 1], joints[joint], 0.112 - 0.013 * joint);
      }
      break;
    }
    case 'general': break;
  }
  return group;
}

function coat(torso: Group, pilot: PilotId, clothes: Clothes): void {
  const { width, jacket: fabric, panel, trim, accent } = clothes;
  piece(torso, jacket, fabric, [0, 0.356, -0.012], [width, 0.70, 0.429]);
  piece(torso, box, matte(OUTFITS[pilot].shirt), [0, 0.367, 0.188], [0.179, 0.505, 0.035]);
  piece(torso, facet, matte(OUTFITS[pilot].neck), [0, 0.699, 0.01], [0.25, 0.265, 0.245]);
  for (const side of SIDES) {
    const x = side * width * 0.235;
    piece(torso, limb, panel, [x, 0.383, 0.186], [0.20, 0.157, 0.059], [0, side * 0.08, side * 0.037]);
    piece(torso, box, fabric, [x, 0.432, 0.217], [0.206, 0.031, 0.032], [0, 0, side * 0.05]);
    piece(torso, tuft, trim, [side * 0.149, 0.582, 0.187], [0.191, 0.277, 0.112], [-0.23, side * 0.32, side * 2.68]);
    piece(torso, box, stitching, [side * 0.225, 0.149, 0.174], [0.096, 0.15, 0.067], [0, 0, -side * 0.17]);
  }
  piece(torso, trousers, stitching, [0, 0.03, -0.002], [width * 0.85, 0.105, 0.408]);
  piece(torso, box, buckle, [0, 0.028, 0.207], [0.147, 0.083, 0.041]);
  piece(torso, box, leather, [0.007, 0.029, 0.233], [0.079, 0.040, 0.013]);
  piece(torso, box, accent, [-0.150, 0.472, 0.232], [0.09, 0.033, 0.013], [0, 0, -0.014]);

  if (pilot === 'molt') {
    link(torso, box, stitching, [-0.24, 0.623, 0.186], [-0.177, 0.039, 0.226], 0.073, 0.031);
    piece(torso, box, buckle, [-0.195, 0.365, 0.240], [0.105, 0.066, 0.028]);
    piece(torso, box, stitching, [-0.195, 0.365, 0.256], [0.064, 0.037, 0.010]);
    link(torso, box, rim, [0.152, 0.351, 0.221], [0.202, 0.526, 0.229], 0.028);
    link(torso, box, rim, [0.197, 0.499, 0.231], [0.241, 0.551, 0.231], 0.034);
  }
  if (pilot === 'general') {
    link(torso, box, trim, [-0.163, 0.528, 0.22], [-0.042, 0.356, 0.238], 0.037, 0.017);
    piece(torso, limb, panel, [0.259, 0.555, 0.014], [0.279, 0.212, 0.428], [0, 0, -0.30]);
    for (const y of [0.551, 0.575, 0.599]) piece(torso, box, accent, [0.235, y, 0.220], [0.104, 0.010, 0.017]);
  }
}

function arm(torso: Group, pilot: PilotId, side: number, clothes: Clothes): Arm {
  const shoulder = new Group();
  shoulder.position.set(side * (clothes.width * 0.5 - 0.009), 0.545, -0.012);
  const elbow = new Group();
  elbow.position.y = -0.303;
  torso.add(shoulder);
  shoulder.add(elbow);
  piece(shoulder, limb, clothes.jacket, [0, -0.131, 0], [0.253, 0.392, 0.280]);
  piece(shoulder, facet, clothes.panel, [side * 0.012, -0.047, -0.013], [0.273, 0.227, 0.281]);
  piece(elbow, limb, pilot === 'molt' ? clothes.hand : clothes.jacket, [0, -0.092, 0], [0.198, 0.266, 0.218]);
  piece(elbow, limb, clothes.panel, [0, -0.188, 0], [0.199, 0.100, 0.205]);
  piece(elbow, facet, clothes.hand, [0, -0.241, 0.010], [0.147, 0.165, 0.155]);
  for (const x of [-0.045, -0.016, 0.014, 0.043]) {
    piece(elbow, facet, clothes.hand, [x, -0.275, 0.055], [0.041, 0.061, 0.078]);
  }
  piece(elbow, facet, clothes.hand, [-side * 0.063, -0.23, 0.034], [0.058, 0.101, 0.086], [0.04, 0, side * 0.26]);
  if (pilot === 'tali') {
    for (const x of [0.034, 0.08]) piece(shoulder, box, clothes.trim, [side * x, -0.133, 0.135], [0.026, 0.263, 0.023]);
  } else {
    piece(shoulder, box, clothes.accent, [0.027 * side, -0.098, 0.137], [0.105, 0.077, 0.019]);
  }
  return { shoulder, elbow };
}

function leg(hips: Group, side: number, clothes: Clothes): Leg {
  const thigh = new Group();
  const knee = new Group();
  const ankle = new Group();
  thigh.position.set(side * clothes.width * 0.24, 0, -0.01);
  knee.position.y = -THIGH;
  ankle.position.y = -SHIN;
  hips.add(thigh);
  thigh.add(knee);
  knee.add(ankle);
  piece(thigh, trousers, clothes.trousers, [0, -0.211, 0.004], [0.28, 0.527, 0.33]);
  piece(thigh, box, clothes.panel, [side * 0.087, -0.204, 0.116], [0.148, 0.166, 0.11], [0.02, side * 0.22, 0]);
  piece(knee, limb, clothes.trousers, [0, -0.188, 0], [0.215, 0.44, 0.25]);
  piece(knee, facet, clothes.panel, [0, -0.036, 0.12], [0.209, 0.198, 0.124]);
  piece(knee, limb, clothes.boots, [0, -0.411, -0.006], [0.21, 0.25, 0.23]);
  piece(ankle, boot, clothes.boots, [0, -0.017, 0.057], [0.242, 0.179, 0.403]);
  piece(ankle, box, leather, [0, -0.091, 0.057], [0.247, 0.057, 0.407]);
  piece(ankle, box, buckle, [0, 0.006, 0.196], [0.143, 0.028, 0.041]);
  return { thigh, knee, ankle };
}

export class CrewRunner extends Group {
  private readonly hips = new Group();
  private readonly torso = new Group();
  private readonly head: Group;
  private readonly tail: Group;
  private readonly arms: readonly Arm[];
  private readonly legs: readonly Leg[];
  private readonly bounce: number;

  constructor(pilot: PilotId) {
    super();
    this.name = `crew-runner:${pilot}`;
    const outfit = OUTFITS[pilot];
    this.scale.setScalar(outfit.scale);
    this.bounce = outfit.bounce;
    const clothes = {
      jacket: matte(outfit.jacket), panel: matte(outfit.panel), trim: matte(outfit.trim),
      trousers: matte(outfit.trousers), boots: matte(outfit.leather), hand: matte(outfit.hand),
      accent: matte(PILOTS[pilot].color), width: outfit.width,
    };
    coat(this.torso, pilot, clothes);
    this.head = crewHead(pilot);
    this.head.position.set(0, 0.972, 0.018);
    this.tail = tail(pilot);
    this.arms = SIDES.map(side => arm(this.torso, pilot, side, clothes));
    this.legs = SIDES.map(side => leg(this.hips, side, clothes));
    this.torso.add(this.head);
    this.hips.add(this.torso, this.tail);
    this.add(this.hips);
  }

  run(age: number, offset: number): void {
    const pose = runningPose(age, offset, this.bounce, this.scale.x);
    this.hips.position.y = pose.hips;
    this.torso.rotation.set(0.20, pose.sway * 0.10, -pose.stride * 0.046);
    this.head.rotation.set(-0.15 + pose.head, -pose.sway * 0.085, pose.stride * 0.028);
    this.tail.rotation.set(pose.stride * 0.10, pose.sway * 0.19, pose.sway * 0.082);
    for (const [index, side] of SIDES.entries()) {
      const { shoulder, elbow } = this.arms[index];
      shoulder.rotation.set(side * pose.stride * 0.69 + 0.23, 0, side * 0.17);
      elbow.rotation.x = -1.32 + side * pose.stride * 0.27;
      const { thigh, knee, ankle } = this.legs[index];
      const step = pose.legs[index];
      thigh.rotation.x = step.thigh;
      knee.rotation.x = step.knee;
      ankle.rotation.x = step.ankle;
    }
  }
}
