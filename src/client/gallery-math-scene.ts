import { DoubleSide, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, RingGeometry, Sprite, SpriteMaterial } from 'three';
import { GALLERY_MATH_COLOR } from '../shared/gallery-math.ts';
import type { GalleryEquation, GalleryMathRow } from '../shared/gallery-math.ts';
import { FLIGHT_CENTER_Y } from '../shared/track-layout.ts';
import { trackLabelTexture } from './track-label.ts';

const CELL = new OctahedronGeometry(0.52);
const BEZEL = new RingGeometry(0.62, 0.73, 8).rotateY(Math.PI / 2);
const CRYSTAL = new MeshBasicMaterial({ color: '#b983ed' });
const FRAME = new MeshBasicMaterial({ color: GALLERY_MATH_COLOR, side: DoubleSide });

function equationCell(cell: GalleryEquation, station: number) {
  const core = new Mesh(CELL, CRYSTAL);
  const bezel = new Mesh(BEZEL, FRAME);
  bezel.position.x = 0.12;
  const label = new Sprite(new SpriteMaterial({ map: trackLabelTexture(cell.text, 720, GALLERY_MATH_COLOR),
    transparent: true, depthWrite: false, alphaTest: 0.1, fog: false, toneMapped: false }));
  label.position.set(0.28, 0, -3.72);
  label.scale.set(5.85, 1.56, 1);
  const group = new Group().add(core, bezel, label);
  group.visible = false;
  return { cell, station, core, label, group };
}

export class GalleryMathScene {
  readonly group = new Group();
  private readonly models = new Map<number, ReturnType<typeof equationCell>>();

  sync(rows: readonly GalleryMathRow[]): void {
    const active = new Set(rows.flatMap(row => row.cells.map(cell => cell.id)));
    for (const [id, model] of this.models) {
      if (active.has(id)) continue;
      model.label.material.map?.dispose();
      model.label.material.dispose();
      model.group.removeFromParent();
      this.models.delete(id);
    }
    for (const row of rows) {
      for (const cell of row.cells) {
        if (this.models.has(cell.id)) continue;
        const model = equationCell(cell, row.station);
        this.models.set(cell.id, model);
        this.group.add(model.group);
      }
    }
  }

  draw(distance: number, center: number, time: number, reduced: boolean): void {
    for (const { cell, station, core, group } of this.models.values()) {
      const z = distance - station;
      group.visible = z > -26 && z < 12;
      if (!group.visible) continue;
      group.position.set(center, FLIGHT_CENTER_Y + cell.y, z);
      // The crystal rotates in place so the pickup's swept center stays put.
      core.rotation.set(0.26, reduced ? 0.35 : time * 2.8 + cell.id, 0.4);
    }
  }
}
