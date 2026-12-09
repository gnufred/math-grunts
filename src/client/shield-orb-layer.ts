import { Group, Vector3 } from 'three';
import { clamp } from '../shared/model.ts';
import type { ShieldOrb, ShieldOrbPosition, Snapshot } from '../shared/model.ts';
import { shieldOrbPosition } from '../shared/shield-orbs.ts';
import { FLIGHT_CENTER_Y, railX } from '../shared/track-layout.ts';
import type { Landmarks } from '../shared/track-layout.ts';
import { shieldOrbMesh } from './meshes.ts';
import { releaseModel } from './release-model.ts';

export function placeShieldOrb(out: Vector3, position: ShieldOrbPosition, distance: number, marks: Landmarks): Vector3 {
  const { x, y, station } = position;
  return out.set(railX(station, marks) + x, FLIGHT_CENTER_Y + y, distance - station);
}

export class ShieldOrbLayer {
  readonly group = new Group();
  private readonly models = new Map<number, Group>();

  sync(orbs: readonly ShieldOrb[]): void {
    const active = new Set(orbs.map(orb => orb.id));
    for (const [id, model] of this.models) {
      if (!active.has(id)) {
        releaseModel(model);
        this.models.delete(id);
      }
    }
    for (const orb of orbs) {
      if (!this.models.has(orb.id)) {
        const model = shieldOrbMesh();
        model.visible = false;
        this.models.set(orb.id, model);
        this.group.add(model);
      }
    }
  }

  draw(state: Snapshot, time: number, distance: number, marks: Landmarks): void {
    if (!state.shieldOrbs.length) return;
    const recoveryAt = state.stage?.kind === 'recovery' ? state.time - state.stage.age : null;
    for (const orb of state.shieldOrbs) {
      const model = this.models.get(orb.id);
      if (!model) continue;
      const age = time - orb.releasedAt;
      const position = shieldOrbPosition(orb, time, state.track, recoveryAt);
      const behind = distance - position.station;
      const fadeAt = orb.anchor === undefined ? 1.4 : 7.2;
      model.visible = age >= 0 && behind < fadeAt + 1.8;
      if (!model.visible) continue;
      placeShieldOrb(model.position, position, distance, marks);
      const emerge = clamp(age / 0.23, 0.2, 1);
      const fade = 1 - clamp((behind - fadeAt) / 1.8, 0, 1);
      model.scale.setScalar(emerge * fade * (0.95 + 0.07 * Math.sin(age * 5 + orb.id)));
      model.rotation.set(age * 0.84, age * 1.42, 0);
    }
  }
}
