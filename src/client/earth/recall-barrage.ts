import { DoubleSide, Group, MeshBasicMaterial, RingGeometry } from 'three';
import { RECALL_LANES } from '../../shared/recall-relay.ts';
import { FLIGHT_CENTER_Y } from '../../shared/track-layout.ts';
import { piece } from '../model-geometry.ts';

const MARK = new RingGeometry(0.13, 0.30, 4);
const SIDE_ON = [0, Math.PI / 2, 0] as const;

export class RecallBarrageGuide extends Group {
  private readonly signal = new MeshBasicMaterial({
    color: '#ffd294', transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, fog: false,
  });

  constructor() {
    super();
    for (const lane of RECALL_LANES) {
      const marker = new Group();
      marker.position.y = lane + FLIGHT_CENTER_Y;
      piece(marker, MARK, this.signal, [0, 0, 0], [1, 0.76, 1], SIDE_ON);
      piece(marker, MARK, this.signal, [0, 0, 0.60], [0.72, 0.57, 1], SIDE_ON);
      this.add(marker);
    }
    this.visible = false;
  }

  draw(blocked: readonly number[], center: number, depth: number, charge: number): void {
    this.visible = true;
    this.position.set(center + 0.34, 0, depth);
    this.signal.opacity = 0.38 + charge * 0.45;
    for (const [index, marker] of this.children.entries()) marker.visible = blocked.includes(RECALL_LANES[index]);
  }
}
