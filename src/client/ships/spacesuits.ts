import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, SphereGeometry, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { PILOTS } from '../../shared/model.ts';
import type { PilotId } from '../../shared/model.ts';

const BOX = new BoxGeometry(1, 1, 1);
const SHELL = new SphereGeometry(1, 10, 6);
const CYLINDER = new CylinderGeometry(1, 1, 1, 7);
const FLAME = new ConeGeometry(1, 1, 5);
const UP = new Vector3(0, 1, 0);
export const SPACESUIT_MUZZLE = new Vector3(0.445, -0.074, -0.962);

type Point = readonly [number, number, number];

export class Spacesuit extends Group {
  readonly muzzle = new Object3D();
  private readonly jets: Group[] = [];

  constructor(pilot: PilotId) {
    super();
    const color = PILOTS[pilot].color;
    const armor = new MeshStandardMaterial({ color: '#deded2', roughness: 0.79, flatShading: true });
    const trim = new MeshStandardMaterial({ color, roughness: 0.66, flatShading: true });
    const joints = new MeshStandardMaterial({ color: '#30333d', roughness: 0.9, flatShading: true });
    const visor = new MeshStandardMaterial({
      color: '#24445c', emissive: '#1d3d50', emissiveIntensity: 0.37, roughness: 0.26, flatShading: true,
    });
    const core = new MeshBasicMaterial({ color: '#fff3bc' });
    const exhaust = new MeshBasicMaterial({ color: new Color(color).lerp(new Color('#ffb95d'), 0.55) });

    const part = (geometry: BufferGeometry, paint: Material, center: Point, size: Point): Mesh => {
      const mesh = new Mesh(geometry, paint);
      mesh.position.set(...center);
      mesh.scale.set(...size);
      this.add(mesh);
      return mesh;
    };
    const limb = (paint: Material, start: Point, end: Point, radius: number): void => {
      const axis = new Vector3(...end).sub(new Vector3(...start));
      const piece = new Mesh(CYLINDER, paint);
      piece.position.set(...start).addScaledVector(axis, 0.5);
      piece.scale.set(radius, axis.length(), radius);
      piece.quaternion.setFromUnitVectors(UP, axis.normalize());
      this.add(piece);
    };

    // The helmet leads in -Z. The knees and exhaust trail so the same pose
    // reads as a person from the chase camera and the Gallery cutaway.
    part(SHELL, armor, [0, -0.04, 0.08], [0.27, 0.20, 0.43]);
    part(SHELL, joints, [0, -0.07, 0.34], [0.228, 0.17, 0.21]);
    part(SHELL, armor, [0, 0.10, -0.56], [0.284, 0.273, 0.302]);
    part(SHELL, visor, [0, 0.105, -0.69], [0.258, 0.185, 0.231]);
    part(BOX, trim, [0, 0.362, -0.51], [0.105, 0.042, 0.24]);
    part(BOX, trim, [0, 0.249, 0.14], [0.45, 0.23, 0.48]);
    part(BOX, joints, [0, 0.377, 0.19], [0.275, 0.036, 0.32]);
    part(BOX, core, [0, 0.408, 0.24], [0.105, 0.019, 0.065]);

    for (const side of [-1, 1]) {
      const shoulder: Point = [side * 0.233, -0.015, -0.20];
      const elbow: Point = [side * 0.39, -0.15, -0.135];
      const hand: Point = [side * 0.43, -0.12, -0.48];
      limb(armor, shoulder, elbow, 0.093);
      limb(armor, elbow, hand, 0.07);
      part(SHELL, trim, shoulder, [0.125, 0.12, 0.133]);
      part(SHELL, joints, hand, [0.085, 0.075, 0.092]);
      part(SHELL, trim, [side * 0.247, 0.098, -0.57], [0.063, 0.117, 0.113]);

      const hip: Point = [side * 0.139, -0.12, 0.28];
      const knee: Point = [side * 0.19, -0.33, 0.56];
      const boot: Point = [side * 0.21, -0.23, 0.91];
      limb(armor, hip, knee, 0.104);
      limb(trim, knee, boot, 0.079);
      part(SHELL, joints, boot, [0.096, 0.109, 0.115]);
      part(SHELL, trim, knee, [0.105, 0.094, 0.094]);

      const jetX = side * 0.255;
      part(CYLINDER, joints, [jetX, 0.23, 0.24], [0.106, 0.49, 0.106]).rotation.x = Math.PI / 2;
      part(CYLINDER, armor, [jetX, 0.23, 0.414], [0.122, 0.142, 0.122]).rotation.x = Math.PI / 2;
      part(CYLINDER, core, [jetX, 0.23, 0.486], [0.063, 0.015, 0.063]).rotation.x = Math.PI / 2;

      const jet = new Group();
      jet.position.set(jetX, 0.23, 0.49);
      for (const [material, radius, length] of [[exhaust, 0.067, 0.51], [core, 0.04, 0.31]] as const) {
        const flame = new Mesh(FLAME, material);
        flame.rotation.x = Math.PI / 2;
        flame.scale.set(radius, length, radius);
        flame.position.z = length / 2;
        jet.add(flame);
      }
      this.jets.push(jet);
      this.add(jet);
    }

    // The muzzle is also the origin of the rendered math laser and blaster flash.
    part(BOX, joints, [0.445, -0.078, -0.593], [0.141, 0.13, 0.318]);
    part(BOX, trim, [0.445, -0.018, -0.638], [0.125, 0.047, 0.232]);
    part(CYLINDER, joints, [0.445, -0.074, -0.845], [0.049, 0.2, 0.049]).rotation.x = Math.PI / 2;
    part(CYLINDER, core, [0.445, -0.074, -0.949], [0.041, 0.025, 0.041]).rotation.x = Math.PI / 2;
    this.muzzle.position.copy(SPACESUIT_MUZZLE);
    this.add(this.muzzle);
  }

  drawJets(time: number, thrust: number, reducedMotion: boolean): void {
    for (const [index, jet] of this.jets.entries()) {
      const flicker = reducedMotion ? 0 : 0.075 * Math.sin(time * 21 + index);
      jet.scale.z = 0.72 + 0.55 * thrust + flicker;
    }
  }
}
