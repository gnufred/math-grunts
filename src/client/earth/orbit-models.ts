import { CylinderGeometry, Group, IcosahedronGeometry, OctahedronGeometry, TorusGeometry } from 'three';
import { box, facet, light, link, matte, piece, shell, tuft } from '../model-geometry.ts';
import { SALVAGE_GOLD } from '../../shared/orbit-salvage.ts';

export const pipe = new CylinderGeometry(1, 1, 1, 10);
const bevel = new CylinderGeometry(0.71, 1, 1, 8);
const belt = new TorusGeometry(1, 0.075, 5, 24);
const prism = new OctahedronGeometry(1);
const chamfer = new IcosahedronGeometry(1, 0);
const dish = new CylinderGeometry(0.64, 1, 1, 12, 1, true);
const alloy = matte('#a7b5c5');
const plating = matte('#dbe3eb');
const copper = matte('#996a47');
const ink = matte('#2e3549');
const panel = matte('#496790');
const panelTrim = matte('#6f8bb4');
const dark = matte('#1b1b2b');
const gold = light(SALVAGE_GOLD);
const pink = light('#f47ed1');
const ice = light('#afe5ff');
const ember = light('#ff7661');

type Patrol = 'sun-harvester' | 'scrap-tug' | 'grok-drone' | 'relay-skimmer';
type MovePatrol = (age: number, charge: number) => void;

function panelWing(root: Group, width: number, height: number, material = panel): void {
  piece(root, box, ink, [0, 0, 0], [width + 0.1, height + 0.10, 0.095]);
  piece(root, box, material, [0, 0, 0.072], [width, height, 0.065]);
  for (const fraction of [-0.32, 0, 0.32]) piece(root, box, panelTrim, [0, height * fraction, 0.114], [width, 0.021, 0.019]);
  for (const fraction of [-0.25, 0.25]) piece(root, box, panelTrim, [width * fraction, 0, 0.114], [0.024, height, 0.019]);
}

function nozzle(root: Group, x: number, y: number, z: number, radius: number, core = ice): void {
  piece(root, bevel, ink, [x, y, z], [radius, 0.52, radius], [Math.PI / 2, 0, 0]);
  piece(root, pipe, core, [x, y, z - 0.26], [radius * 0.60, 0.026, radius * 0.60], [Math.PI / 2, 0, 0]);
}

function sunHarvester(root: Group): MovePatrol {
  piece(root, facet, copper, [0, 0, 0], [1.73, 1.65, 1.94]);
  piece(root, bevel, plating, [0, 0, 0.42], [0.62, 0.73, 0.62], [Math.PI / 2, 0, 0]);
  piece(root, dish, alloy, [0, 0.51, 0.89], [0.57, 0.19, 0.57], [-Math.PI / 2 + 0.16, 0, 0]);
  piece(root, box, ice, [0, 0.51, 1.03], [0.13, 0.14, 0.15]);
  nozzle(root, 0, -0.22, -0.78, 0.3);
  const wings = [-1, 1].map(side => {
    const wing = new Group();
    wing.position.set(side * 0.8, 0.18, 0.012);
    const panel = new Group();
    panel.position.x = side * 0.76;
    panelWing(panel, 1.42, 0.78);
    wing.add(panel);
    root.add(wing);
    piece(root, box, ink, [side * 0.52, -0.27, 0.68], [0.25, 0.29, 0.97]);
    piece(root, box, ember, [side * 0.52, -0.27, 1.19], [0.14, 0.17, 0.085]);
    return wing;
  });
  return (age, charge) => {
    wings.forEach((wing, index) => {
      const side = index ? 1 : -1;
      wing.rotation.y = side * (0.25 + 0.25 * Math.sin(age * 0.72) + charge * 0.26);
      wing.rotation.z = side * (0.13 + 0.09 * Math.cos(age));
    });
  };
}

function scrapTug(root: Group): MovePatrol {
  const rust = matte('#d88358');
  const jaws = [-1, 1].map(side => {
    const jaw = new Group();
    jaw.position.set(side * 0.98, 0, 0.15);
    piece(jaw, box, rust, [side * 0.12, -0.07, 0.55], [0.36, 0.48, 1.37]);
    piece(jaw, facet, plating, [-side * 0.15, -0.02, 1.16], [0.78, 0.69, 0.72]);
    piece(jaw, box, gold, [side * 0.03, 0.15, 0.98], [0.17, 0.12, 0.21]);
    root.add(jaw);
    nozzle(root, side * 0.59, -0.17, -0.86, 0.34);
    return jaw;
  });
  piece(root, facet, ink, [0, 0, 0], [2.4, 1.07, 2.56]);
  piece(root, box, alloy, [0, 0.42, 0.20], [1.34, 0.51, 1.39]);
  piece(root, facet, panel, [0, 0.61, 0.63], [1.62, 0.55, 1.11]);
  piece(root, box, ice, [0, 0.64, 0.97], [0.75, 0.15, 0.08]);
  piece(root, pipe, copper, [0, -0.24, 0.82], [0.26, 0.93, 0.26], [Math.PI / 2, 0, 0]);
  piece(root, pipe, ember, [0, -0.24, 1.3], [0.17, 0.052, 0.17], [Math.PI / 2, 0, 0]);
  return (age, charge) => {
    jaws.forEach((jaw, index) => { jaw.rotation.y = (index ? 1 : -1) * (0.14 + 0.20 * Math.sin(age * 1.45) + charge * 0.64); });
  };
}

function grokDrone(root: Group): MovePatrol {
  piece(root, prism, ink, [0, 0, 0], [0.75, 0.67, 1.02]);
  const eye = piece(root, prism, pink, [0, 0, 0.78], [0.37, 0.27, 0.47]);
  piece(root, belt, plating, [0, 0, 0.57], [0.47, 0.33, 0.86]);
  const petals = new Group();
  root.add(petals);
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    link(petals, box, alloy, [x * 0.22, y * 0.2, -0.10], [x * 0.96, y * 0.64, -0.40], 0.14, 0.22);
    piece(petals, chamfer, dark, [x * 0.96, y * 0.64, -0.34], [0.24, 0.24, 0.52]);
    piece(petals, box, pink, [x * 0.96, y * 0.64, 0.03], [0.16, 0.16, 0.039]);
    nozzle(petals, x * 0.96, y * 0.64, -0.69, 0.15, pink);
  }
  return (age, charge) => {
    petals.rotation.z = age * 0.47;
    eye.scale.set(0.37 + charge * 0.14, 0.27 + charge * 0.07, 0.47);
  };
}

function relaySkimmer(root: Group): MovePatrol {
  const ceramic = matte('#a3dae9');
  const blue = matte('#2e6c93');
  piece(root, facet, blue, [0, -0.02, 0.08], [1.50, 0.62, 1.84]);
  piece(root, facet, ceramic, [0, 0.14, 0.38], [0.83, 0.50, 1.21]);
  piece(root, box, ink, [0, 0.02, 0.82], [0.40, 0.28, 0.38]);
  const lens = piece(root, prism, ice, [0, 0, 1.03], [0.16, 0.13, 0.15]);
  const vanes = [-1, 1].map(side => {
    const vane = new Group();
    vane.position.set(side * 0.37, 0, 0.03);
    piece(vane, facet, ceramic, [side * 0.38, 0, -0.17], [1.10, 0.18, 1.02], [0, side * 0.46, 0]);
    link(vane, box, ink, [side * 0.55, 0.07, -0.38], [side * 0.82, 0.38, -0.70], 0.09);
    piece(vane, chamfer, ice, [side * 0.82, 0.38, -0.70], [0.15, 0.15, 0.15]);
    root.add(vane);
    nozzle(root, side * 0.37, -0.08, -0.61, 0.19);
    return vane;
  });
  return (age, charge) => {
    vanes.forEach((vane, index) => {
      const side = index ? 1 : -1;
      vane.rotation.z = side * (0.12 + 0.21 * Math.sin(age * 2.8) - 0.38 * charge);
    });
    lens.scale.x = 0.16 + charge * 0.10;
  };
}

const PATROLS: Record<Patrol, (root: Group) => MovePatrol> = {
  'sun-harvester': sunHarvester, 'scrap-tug': scrapTug, 'grok-drone': grokDrone, 'relay-skimmer': relaySkimmer,
};

export class OrbitalPatrol extends Group {
  private readonly animate: MovePatrol;

  constructor(kind: Patrol) {
    super();
    this.name = kind;
    this.animate = PATROLS[kind](this);
  }

  draw(age: number, charge: number, reduced: boolean): void {
    this.animate(reduced ? 0 : age, charge);
  }
}

export function satelliteWreck(): Group {
  const root = new Group();
  const hot = matte('#833e40');
  const core = piece(root, box, alloy, [-0.12, 0, 0], [0.81, 0.74, 0.88], [0.2, -0.16, 0.3]);
  piece(root, facet, hot, [-0.39, 0.29, 0.14], [0.83, 0.72, 0.94]);
  piece(root, box, ember, [-0.11, 0.19, 0.47], [0.42, 0.07, 0.049], [0, 0.15, -0.22]);
  const sail = new Group();
  panelWing(sail, 1.04, 0.48);
  sail.position.set(0.48, -0.24, -0.16);
  sail.rotation.set(0.27, -0.32, -0.54);
  root.add(sail);
  core.rotation.y += 0.28;
  return root;
}

export function salvageTag(): Group {
  const root = new Group();
  piece(root, box, copper, [0, 0, 0], [0.63, 0.42, 0.53], [0.31, 0.31, 0.3]);
  piece(root, facet, plating, [0, 0, 0.12], [0.43, 0.58, 0.63]);
  piece(root, belt, gold, [0, 0, 0], [0.79, 0.79, 0.42]);
  for (const side of [-1, 1]) piece(root, box, gold, [side * 0.93, 0, 0], [0.12, 0.38, 0.09]);
  return root;
}

export function stationModel(): Group {
  const root = new Group();
  const arrayPaint = matte('#af814e');
  const stripedWidth = 0.39;
  piece(root, box, alloy, [0, 0, 0], [15.2, 0.33, 0.34]);
  for (let index = -9; index <= 9; index++) {
    piece(root, box, plating, [index * 0.82, 0, 0.21], [0.72, 0.084, 0.05], [0, 0, index % 2 ? 0.36 : -0.36]);
  }
  for (const side of [-1, 1]) for (const span of [4.1, 6.42]) {
    const mount = side * span;
    piece(root, box, alloy, [mount, 0, 0], [0.25, 1.51, 0.42]);
    for (const direction of [-1, 1]) {
      const wing = new Group();
      wing.position.set(mount, direction * 2.1, 0.15);
      wing.rotation.y = side * -0.11;
      panelWing(wing, 1.61, 3.2, arrayPaint);
      piece(wing, box, ink, [0, 0, 0.124], [0.09, 3.26, 0.02]);
      for (const stripe of [-1, 1]) piece(wing, box, copper, [stripe * stripedWidth, 0, 0.119], [0.019, 3.2, 0.018]);
      root.add(wing);
    }
  }
  for (const [x, z, width, length] of [[0, 0.1, 0.63, 3.3], [1.15, 0.78, 0.57, 2.97], [-1.12, -0.69, 0.50, 2.15],
    [0.24, 2.50, 0.45, 1.1], [-0.46, 1.69, 0.72, 1.2]]) {
    piece(root, pipe, plating, [x, 0.07, z], [width, length, width], [Math.PI / 2, 0, 0]);
    piece(root, bevel, alloy, [x, 0.07, z + length / 2], [width, 0.19, width], [Math.PI / 2, 0, 0]);
    piece(root, pipe, ink, [x, 0.07, z + length / 2 + 0.13], [width * 0.53, 0.09, width * 0.53], [Math.PI / 2, 0, 0]);
  }
  link(root, box, plating, [-0.77, -0.58, 0.79], [-2.57, -1.27, 2.46], 0.12);
  piece(root, dish, plating, [2.3, 0.38, 0.54], [0.39, 0.12, 0.39], [-0.32, 0, 0]);
  piece(root, pipe, gold, [0.34, 0.32, 2.54], [0.085, 0.2, 0.085]);
  return root;
}

const nose = shell([[-1.95, 2, 1.55], [-0.82, 2.69, 1.90], [0.83, 2.09, 1.76], [1.62, 1.45, 1.15], [2.63, 0.40, 0.53]]);

function executive(): Group {
  const figure = new Group();
  const fur = matte('#ad7e5d');
  const cheeks = matte('#d5b29a');
  const hair = matte('#5a4438');
  const suit = matte('#292d3a');
  piece(figure, facet, suit, [0, -0.50, 0], [1.72, 1.10, 0.97]);
  piece(figure, box, plating, [0, -0.37, 0.50], [0.28, 0.64, 0.045], [0, 0, 0.12]);
  piece(figure, facet, fur, [0, 0.22, 0.07], [1.56, 1.57, 1.40]);
  piece(figure, facet, cheeks, [0, -0.08, 0.50], [1.10, 0.75, 1.07]);
  piece(figure, facet, dark, [0, 0.06, 0.92], [0.39, 0.30, 0.34]);
  piece(figure, facet, hair, [-0.14, 0.75, 0.01], [1.60, 0.63, 1.41], [0.18, 0.1, -0.22]);
  piece(figure, tuft, hair, [0.20, 0.86, 0.20], [0.66, 0.48, 0.71], [0.38, 0.22, -0.98]);
  for (const side of [-1, 1]) {
    piece(figure, tuft, fur, [side * 0.63, 0.64, 0.025], [0.49, 0.53, 0.49], [0, 0.16, -side * 0.49]);
    piece(figure, facet, plating, [side * 0.29, 0.36, 0.63], [0.49, 0.25, 0.19], [0, side * 0.28, -side * 0.11]);
    piece(figure, facet, dark, [side * 0.29 - 0.027, 0.36, 0.716], [0.16, 0.19, 0.086]);
    piece(figure, box, hair, [side * 0.30, 0.49, 0.635], [0.34, 0.075, 0.11], [0, side * 0.26, side * 0.16]);
  }
  return figure;
}

export function buildElon(root: Group): (age: number, phase: number, charge: number) => void {
  const warm = matte('#c3a49b');
  const flare = light('#ffad86');
  piece(root, nose, plating, [0, -0.47, 0], [1.49, 1.34, 1.45], [Math.PI / 2, 0, 0]);
  piece(root, facet, alloy, [0, -1.26, -0.67], [2.77, 1.22, 3.78]);
  piece(root, belt, ink, [0, -0.47, 2.49], [0.79, 0.66, 0.83]);
  piece(root, facet, ink, [0, 0.54, 0.76], [2.57, 1.39, 2.74]);
  piece(root, box, plating, [0, 0.79, 1.50], [1.34, 0.17, 0.61]);
  piece(root, pipe, flare, [0, -0.47, 3.52], [0.23, 0.075, 0.23], [Math.PI / 2, 0, 0]);
  nozzle(root, 0, -0.38, -2.63, 0.79, flare);
  const pilot = executive();
  pilot.position.set(0, 1.09, 1.31);
  root.add(pilot);
  const pods = [-1, 1].map(side => {
    const pod = new Group();
    pod.position.set(side * 1.87, -0.55, -0.34);
    piece(pod, box, warm, [0, 0.06, 0], [0.72, 0.60, 2.07]);
    piece(pod, bevel, plating, [0, 0, 0.79], [0.53, 2.40, 0.51], [Math.PI / 2, 0, 0]);
    piece(pod, pipe, ember, [0, 0, 2.02], [0.28, 0.070, 0.28], [Math.PI / 2, 0, 0]);
    piece(pod, facet, alloy, [side * 0.47, -0.12, -0.62], [2.35, 0.29, 2.12], [0, side * 0.46, 0]);
    piece(pod, box, flare, [side * 1.27, -0.03, -0.58], [0.18, 0.11, 0.59]);
    nozzle(pod, 0, 0, -1.29, 0.40, flare);
    root.add(pod);
    return pod;
  });
  return (age, phase, charge) => {
    pilot.rotation.y = Math.sin(age * 1.7) * 0.12;
    pods.forEach((pod, index) => {
      const side = index ? 1 : -1;
      pod.position.x = side * (1.87 + (phase - 1) * 0.23 + charge * 0.22);
      pod.rotation.y = side * (0.13 + (phase - 1) * 0.09 + charge * 0.17);
      pod.rotation.z = side * 0.12 * charge;
    });
  };
}

export function buildArrayMarshal(root: Group): (age: number, phase: number, charge: number) => void {
  const enamel = matte('#ad7043');
  const amber = light('#ffc675');
  const solarGlass = matte('#483a70');
  piece(root, bevel, ink, [0, 0, -0.23], [1.29, 1.52, 1.29], [Math.PI / 2, 0, 0]);
  piece(root, dish, enamel, [0, 0, 0.68], [1.14, 0.52, 1.14], [-Math.PI / 2, 0, 0]);
  piece(root, pipe, panel, [0, 0, 0.52], [0.79, 0.48, 0.79], [Math.PI / 2, 0, 0]);
  piece(root, belt, amber, [0, 0, 0.82], [0.73, 0.73, 0.51]);
  const receiver = piece(root, prism, amber, [0, 0, 0.98], [0.37, 0.37, 0.35]);
  for (const side of [-1, 1]) {
    link(root, box, alloy, [side * 0.87, -0.27, -0.06], [side * 1.48, -0.57, 0.35], 0.31);
    piece(root, bevel, plating, [side * 1.48, -0.57, 0.61], [0.33, 1.31, 0.33], [Math.PI / 2, 0, 0]);
    piece(root, pipe, ember, [side * 1.48, -0.57, 1.28], [0.18, 0.06, 0.18], [Math.PI / 2, 0, 0]);
  }
  const wings = Array.from({ length: 6 }, (_, index) => {
    const angle = index * Math.PI / 3 + Math.PI / 6;
    const socket = new Group();
    socket.rotation.z = angle;
    socket.position.set(1.02 * Math.cos(angle), 1.02 * Math.sin(angle), -0.34);
    root.add(socket);
    piece(socket, pipe, plating, [0, 0, 0], [0.21, 0.69, 0.21]);
    const wing = new Group();
    socket.add(wing);
    piece(wing, box, enamel, [1.38, 0, -0.07], [2.91, 0.20, 0.27]);
    for (const offset of [0.98, 2.15]) {
      const array = new Group();
      array.position.x = offset;
      panelWing(array, 1.04, 0.61 + offset * 0.14, solarGlass);
      wing.add(array);
      piece(wing, box, amber, [offset + 0.36, 0, 0.133], [0.17, 0.050, 0.02]);
    }
    return wing;
  });
  return (age, phase, charge) => {
    receiver.rotation.set(age * 0.77, age * 1.45, 0.40);
    receiver.scale.setScalar(0.35 + charge * 0.26);
    wings.forEach((wing, index) => {
      wing.rotation.y = 0.19 + (phase - 1) * 0.22 + 0.15 * Math.sin(age * 1.36 - index * 0.59) + charge * 0.51;
      wing.rotation.x = Math.sin(age * 0.93 - index) * 0.14;
    });
  };
}

const promptDots = ['01110', '10001', '00001', '00110', '00100', '00000', '00100'];

export function buildNumberNerd(root: Group): (age: number, phase: number, charge: number) => void {
  const cream = matte('#d9c6a9');
  const violet = matte('#675181');
  const cyan = light('#93ffe7');
  const scan = light('#5acbbb');
  const screen = new Group();
  root.add(screen);
  piece(screen, facet, violet, [0, 0.22, 0], [3.71, 2.61, 2.06], [0, Math.PI / 8, 0]);
  piece(screen, box, cream, [0, 0.33, 0.67], [2.34, 1.85, 0.81]);
  piece(screen, box, ink, [0, 0.36, 1.095], [2.04, 1.57, 0.091]);
  piece(screen, box, matte('#245353'), [0, 0.35, 1.145], [1.81, 1.33, 0.050]);
  for (let line = 0; line < 6; line++) piece(screen, box, scan, [0, -0.17 + line * 0.19, 1.182], [1.72, 0.009, 0.011]);
  const pixels = new Group();
  screen.add(pixels);
  for (const [row, line] of promptDots.entries()) {
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '1') piece(pixels, box, cyan, [(col - 2) * 0.18, 1 - row * 0.173, 1.225], [0.15, 0.14, 0.078]);
    }
  }
  const arms = [-1, 1].map(side => {
    const arm = new Group();
    arm.position.x = side * 1.58;
    piece(arm, facet, violet, [side * 0.44, -0.26, -0.08], [1.28, 0.98, 1.48]);
    piece(arm, pipe, ink, [side * 0.57, -0.22, 0.42], [0.34, 0.92, 0.34], [Math.PI / 2, 0, 0]);
    piece(arm, pipe, cyan, [side * 0.57, -0.22, 0.90], [0.24, 0.072, 0.24], [Math.PI / 2, 0, 0]);
    root.add(arm);
    return arm;
  });
  piece(root, facet, alloy, [0, -1.02, -0.28], [2.19, 0.81, 1.51]);
  nozzle(root, 0, -0.99, -0.91, 0.48);
  return (age, phase, charge) => {
    screen.rotation.y = Math.sin(age * 1.17) * 0.17;
    screen.rotation.x = -charge * 0.13;
    pixels.position.y = Math.sin(age * 4.1) * 0.032;
    arms.forEach((arm, index) => {
      const side = index ? 1 : -1;
      arm.position.x = side * (1.58 + (phase - 1) * 0.14 + charge * 0.54);
      arm.rotation.y = side * (-0.08 - charge * 0.31);
    });
  };
}
