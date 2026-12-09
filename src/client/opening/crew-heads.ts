import { Group, TorusGeometry } from 'three';
import type { PilotId } from '../../shared/model.ts';
import { box, facet, light, link, matte, piece, shell, tuft } from '../model-geometry.ts';

const skull = shell([[-0.50, 0.58, 0.65], [-0.23, 0.96, 0.94], [0.18, 1, 1], [0.45, 0.72, 0.79], [0.53, 0.39, 0.46]]);
const muzzle = shell([[-0.50, 0.62, 0.75], [-0.14, 1, 1], [0.25, 0.9, 0.95], [0.50, 0.55, 0.69]]);
const headphones = new TorusGeometry(0.356, 0.023, 4, 12, Math.PI);
const dark = matte('#231b23');
const ivory = matte('#fff0d4');
const teeth = matte('#fff4dd');
const irons = matte('#686377');
const violet = light('#d7a1ff');
const SIDES = [-1, 1] as const;

function eye(head: Group, side: number, iris: string, angle: number, z = 0.254): void {
  piece(head, facet, dark, [side * 0.135, 0.062, z], [0.205, 0.108, 0.072], [0, 0, side * angle]);
  piece(head, facet, ivory, [side * 0.134, 0.063, z + 0.028], [0.163, 0.066, 0.041], [0, 0, side * angle]);
  piece(head, facet, matte(iris), [side * 0.131, 0.062, z + 0.047], [0.073, 0.065, 0.030]);
  piece(head, facet, dark, [side * 0.127, 0.063, z + 0.058], [0.028, 0.051, 0.014]);
  piece(head, facet, ivory, [side * 0.131 - 0.013, 0.077, z + 0.064], [0.017, 0.017, 0.009]);
}

function vesper(head: Group): void {
  const fur = matte('#332e3b');
  const underside = matte('#bfa98d');
  const hair = matte('#efe1c9');
  piece(head, skull, fur, [0, 0, 0], [0.66, 0.63, 0.52]);
  piece(head, muzzle, underside, [0, -0.142, 0.198], [0.42, 0.222, 0.30]);
  for (const side of SIDES) {
    piece(head, facet, fur, [side * 0.262, 0.272, -0.086], [0.227, 0.295, 0.141], [0, 0, -side * 0.37]);
    piece(head, facet, matte('#974d4e'), [side * 0.265, 0.283, -0.024], [0.132, 0.193, 0.053], [0, 0, -side * 0.37]);
    piece(head, tuft, underside, [side * 0.265, -0.059, 0.158], [0.139, 0.252, 0.138], [0.08, 0, -side * 2.19]);
    piece(head, tuft, fur, [side * 0.292, -0.116, 0.082], [0.178, 0.225, 0.180], [0, 0, -side * 2.47]);
    eye(head, side, '#55ba9f', 0.25);
  }
  piece(head, facet, dark, [0, -0.063, 0.344], [0.153, 0.098, 0.120]);
  piece(head, box, dark, [0.045, -0.189, 0.334], [0.118, 0.019, 0.018], [0, 0.12, 0.18]);
  piece(head, facet, hair, [0.030, 0.253, 0.027], [0.610, 0.303, 0.48], [-0.12, 0, -0.15]);
  // The asymmetrical white forelock and cheek tips carry Vesper's markings
  // even when the running camera shows the side of her head.
  piece(head, tuft, hair, [-0.078, 0.355, -0.063], [0.294, 0.345, 0.286], [-0.61, 0, -0.69]);
  piece(head, tuft, hair, [0.177, 0.210, 0.213], [0.201, 0.403, 0.139], [0.29, -0.13, -2.57]);
  piece(head, tuft, ivory, [0.267, 0.165, 0.168], [0.196, 0.332, 0.127], [0.47, 0, -2.56]);
  piece(head, tuft, underside, [-0.111, 0.154, 0.239], [0.184, 0.202, 0.114], [-0.18, 0.15, 2.45]);
}

function tali(head: Group): void {
  const tawny = matte('#bd753e');
  const cheek = matte('#efac61');
  const freckles = matte('#6b3b32');
  const crest = matte('#aa422b');
  piece(head, skull, tawny, [0, 0, 0], [0.68, 0.67, 0.54]);
  for (const side of SIDES) {
    piece(head, facet, cheek, [side * 0.285, 0.262, -0.014], [0.234, 0.309, 0.166], [0, 0, -side * 0.41]);
    piece(head, facet, freckles, [side * 0.289, 0.272, 0.064], [0.161, 0.218, 0.050], [0, 0, -side * 0.42]);
    piece(head, tuft, cheek, [side * 0.278, -0.072, 0.131], [0.191, 0.272, 0.201], [0.2, 0, -side * 2.28]);
    eye(head, side, '#a35a24', 0.17, 0.264);
    for (const [x, y, z, size] of [[0.238, 0.043, 0.226, 0.041], [0.263, -0.026, 0.201, 0.047],
      [0.218, -0.052, 0.258, 0.037], [0.226, -0.124, 0.222, 0.033], [0.074, 0.209, 0.240, 0.036]]) {
      piece(head, facet, freckles, [side * x, y, z], [size, size * 0.85, size]);
    }
  }
  piece(head, muzzle, cheek, [0, -0.15, 0.221], [0.392, 0.247, 0.308]);
  piece(head, facet, dark, [0, -0.060, 0.366], [0.184, 0.104, 0.115]);
  piece(head, facet, dark, [0, -0.214, 0.359], [0.246, 0.108, 0.068]);
  for (const side of SIDES) {
    piece(head, tuft, teeth, [side * 0.077, -0.205, 0.396], [0.044, 0.072, 0.032], [0, 0, Math.PI]);
  }
  piece(head, facet, crest, [-0.045, 0.28, 0.01], [0.481, 0.245, 0.451]);
  for (const [x, y, z, tilt] of [[-0.18, 0.32, 0.12, 0.84], [-0.07, 0.411, 0.065, 0.87],
    [0.052, 0.398, -0.06, 0.62], [0.116, 0.321, -0.151, 0.41]]) {
    piece(head, tuft, crest, [x, y, z], [0.197, 0.326, 0.185], [-0.42, 0, tilt]);
  }
}

function wrench(head: Group): void {
  const fur = matte('#51312b');
  const skin = matte('#bc8158');
  const flank = matte('#9b6b51');
  const brass = matte('#b38750');
  piece(head, skull, fur, [0, 0, 0], [0.67, 0.63, 0.55]);
  piece(head, facet, skin, [0, -0.102, 0.214], [0.432, 0.396, 0.268]);
  for (const side of SIDES) {
    piece(head, facet, skin, [0.315 * side, 0.175, 0.009], [0.198, 0.194, 0.158]);
    piece(head, facet, flank, [0.328 * side, 0.177, 0.077], [0.096, 0.114, 0.048]);
    piece(head, tuft, flank, [side * 0.238, -0.052, 0.171], [0.169, 0.251, 0.139], [0.14, 0, -side * 2.34]);
    piece(head, tuft, fur, [side * 0.237, -0.119, 0.081], [0.193, 0.271, 0.170], [0, 0, -side * 2.69]);
    piece(head, facet, brass, [side * 0.350, -0.044, 0.020], [0.147, 0.239, 0.219]);
    piece(head, box, dark, [side * 0.410, -0.043, 0.024], [0.043, 0.171, 0.156], [0.16, 0, 0]);
    eye(head, side, '#8e5426', -0.17, 0.278);
    piece(head, facet, flank, [side * 0.138, 0.135, 0.267], [0.206, 0.064, 0.127], [0, 0, -side * 0.18]);
  }
  piece(head, facet, fur, [0, 0.286, -0.02], [0.572, 0.216, 0.484]);
  piece(head, tuft, flank, [-0.082, 0.292, 0.167], [0.206, 0.198, 0.129], [-0.16, 0, -0.82]);
  piece(head, headphones, brass, [0, -0.006, -0.05], [1, 1, 1.5]);
  piece(head, muzzle, skin, [0, -0.149, 0.259], [0.334, 0.255, 0.232]);
  piece(head, facet, flank, [0, -0.054, 0.381], [0.126, 0.108, 0.094]);
  piece(head, box, dark, [0, -0.176, 0.364], [0.153, 0.016, 0.022], [0, 0, -0.06]);
  link(head, box, brass, [0.371, -0.113, 0.08], [0.316, -0.187, 0.266], 0.029);
  link(head, box, brass, [0.316, -0.187, 0.266], [0.233, -0.184, 0.331], 0.029);
  piece(head, facet, dark, [0.213, -0.183, 0.346], [0.084, 0.049, 0.052]);
}

function general(head: Group): void {
  const skin = matte('#99634e');
  const copper = matte('#b37b5f');
  const jaw = matte('#7c4f47');
  const hair = matte('#2a232e');
  piece(head, skull, skin, [0, 0, 0], [0.523, 0.656, 0.494]);
  for (const side of SIDES) piece(head, facet, jaw, [side * 0.25, -0.044, -0.009], [0.092, 0.196, 0.141]);
  piece(head, facet, hair, [0, 0.253, -0.016], [0.515, 0.265, 0.472]);
  for (const [x, y, z] of [[-0.175, 0.25, 0.119], [-0.079, 0.268, 0.175], [0.026, 0.286, 0.158], [0.141, 0.257, 0.126]]) {
    piece(head, facet, hair, [x, y, z], [0.145, 0.129, 0.144]);
  }
  eye(head, -1, '#835438', -0.08, 0.243);
  piece(head, box, jaw, [-0.12, 0.117, 0.258], [0.155, 0.026, 0.027], [0, 0, 0.10]);
  piece(head, muzzle, copper, [0, -0.015, 0.251], [0.112, 0.177, 0.104], [0.29, 0, 0]);
  piece(head, facet, jaw, [0, -0.156, 0.225], [0.181, 0.063, 0.079]);
  piece(head, box, dark, [0, -0.154, 0.261], [0.121, 0.015, 0.012]);
  piece(head, facet, irons, [0.169, 0.103, 0.217], [0.191, 0.379, 0.114], [0.09, 0.31, 0.26]);
  piece(head, facet, dark, [0.128, 0.062, 0.273], [0.159, 0.089, 0.044], [0, 0.17, 0.12]);
  piece(head, facet, violet, [0.126, 0.063, 0.301], [0.113, 0.049, 0.026], [0, 0, 0.11]);
  link(head, box, irons, [0.217, -0.010, 0.243], [0.203, -0.143, 0.218], 0.036);
  link(head, box, irons, [0.203, -0.143, 0.218], [0.146, -0.213, 0.219], 0.029);
  piece(head, box, violet, [0.219, 0.166, 0.266], [0.033, 0.075, 0.015], [0, 0.2, 0.3]);
}

const heads = { vesper, tali, molt: wrench, general } satisfies Record<PilotId, (head: Group) => void>;

export function crewHead(pilot: PilotId): Group {
  const head = new Group();
  heads[pilot](head);
  return head;
}
