import { CylinderGeometry, Group, OctahedronGeometry, TorusGeometry } from 'three';
import type { BossPhase } from '../../shared/boss-encounters.ts';
import { RECALL_MUZZLE_DEPTH, RECALL_PORTS } from '../../shared/recall-relay.ts';
import { box, light, link, matte, piece, shell } from '../model-geometry.ts';

const BUS = shell([
  [-2.64, 1.24, 1.08], [-2.22, 2.05, 1.55], [-0.93, 2.56, 1.82],
  [0.86, 2.46, 2.26], [1.71, 2.03, 1.92], [2.26, 1.30, 1.27],
]);
const PIPE = new CylinderGeometry(1, 1, 1, 8);
const COLLAR = new CylinderGeometry(0.82, 1, 1, 8);
const ROTOR = new TorusGeometry(1, 0.096, 5, 12);
const HUB = new OctahedronGeometry(1);
const ALONG_RAIL = [Math.PI / 2, 0, 0] as const;

export function buildRecallRelay(root: Group) {
  const frame = matte('#303a42');
  const ceramic = matte('#efe1bd');
  const amber = matte('#db8b43');
  const shadow = matte('#171f2d');
  const teal = matte('#406f82');
  const rail = matte('#918673');
  const power = light('#91f4ef');
  const warning = light('#ffc477');
  piece(root, BUS, ceramic, [0, 0, 0], [1, 1, 1], ALONG_RAIL);
  piece(root, box, frame, [0, -0.62, -0.17], [1.82, 0.51, 4.42]);
  piece(root, box, amber, [0, 0.87, 0.42], [1.62, 0.28, 1.27]);
  piece(root, HUB, teal, [0, 0.88, 1.24], [0.67, 0.35, 0.71]);
  piece(root, box, power, [0, 1.01, 1.58], [0.55, 0.10, 0.24]);

  const wheels = [-1, 1].map(side => {
    link(root, box, frame, [side * 0.63, -0.42, 0.20], [side * 1.48, 0, -0.70], 0.29, 0.46);
    link(root, box, rail, [side * 0.63, 0.48, -1.58], [side * 1.48, 0, -0.70], 0.18, 0.31);
    const axle = new Group();
    axle.position.set(side * 1.44, 0.10, -0.70);
    axle.rotation.y = side * Math.PI / 2;
    root.add(axle);
    piece(axle, PIPE, frame, [0, 0, -0.07], [0.39, 0.57, 0.39], ALONG_RAIL);
    const wheel = new Group();
    axle.add(wheel);
    piece(wheel, ROTOR, frame, [0, 0, 0.16], [1.41, 1.41, 1.55]);
    piece(wheel, ROTOR, amber, [0, 0, 0.32], [1.33, 1.33, 0.84]);
    piece(wheel, PIPE, rail, [0, 0, 0.28], [0.42, 0.27, 0.42], ALONG_RAIL);
    piece(wheel, HUB, power, [0, 0, 0.46], [0.24, 0.24, 0.24]);
    for (let index = 0; index < 6; index++) {
      const angle = index * Math.PI / 3;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      link(wheel, box, teal, [x * 0.32, y * 0.32, 0.23], [x * 1.28, y * 1.28, 0.23], 0.12, 0.15);
      piece(wheel, box, ceramic, [x * 1.37, y * 1.37, 0.29], [0.33, 0.37, 0.23], [0, 0, angle]);
      piece(wheel, box, power, [x * 1.39, y * 1.39, 0.43], [0.12, 0.22, 0.038], [0, 0, angle]);
    }

    piece(root, box, frame, [side * 0.97, 0.04, 1.47], [0.79, 3.13, 1.14]);
    piece(root, box, ceramic, [side * 1.39, 0.04, 1.70], [0.11, 2.75, 0.48]);
    for (let index = 0; index < 5; index++) {
      piece(root, box, index % 2 ? amber : shadow, [side * 1.46, (index - 2) * 0.35, 1.77],
        [0.032, 0.22, 0.54], [0.16, 0, 0]);
    }
    piece(root, COLLAR, frame, [side * 0.68, -0.32, -2.40], [0.38, 0.82, 0.38], ALONG_RAIL);
    piece(root, PIPE, power, [side * 0.68, -0.32, -2.84], [0.25, 0.046, 0.25], ALONG_RAIL);
    return wheel;
  });

  const indicators = RECALL_PORTS.map(({ x, y }) => {
    piece(root, COLLAR, rail, [x, y, 2.13], [0.233, 1.21, 0.233], ALONG_RAIL);
    piece(root, PIPE, amber, [x, y, RECALL_MUZZLE_DEPTH - 0.08], [0.215, 0.16, 0.215], ALONG_RAIL);
    piece(root, PIPE, shadow, [x, y, RECALL_MUZZLE_DEPTH + 0.012], [0.154, 0.033, 0.154], ALONG_RAIL);
    return piece(root, PIPE, warning, [x, y, RECALL_MUZZLE_DEPTH + 0.033], [0.046, 0.022, 0.046], ALONG_RAIL);
  });

  return (time: number, phase: BossPhase, charge: number): void => {
    const damaged = phase > 1;
    root.rotation.z = damaged ? -0.10 : 0;
    for (const [index, wheel] of wheels.entries()) {
      wheel.rotation.z = (index ? 1 : -1) * (time * (damaged ? 1.22 : 0.66) + charge * 0.23);
    }
    for (const indicator of indicators) {
      const radius = 0.046 + charge * 0.092;
      indicator.scale.set(radius, 0.022, radius);
    }
  };
}
