import { pilotCanFly } from '../shared/model.ts';
import type { Snapshot } from '../shared/model.ts';

export interface ShipLoss {
  id: string;
  seed: number;
  inSpacesuit: boolean;
}

export function newShipLosses(previous: Snapshot | null, current: Snapshot): ShipLoss[] {
  // Room snapshots repeat recent events. A fresh page joining a completed
  // run should see its results immediately, without replaying an old wreck.
  if (!previous?.runId || previous.runId !== current.runId) return [];
  return current.players.flatMap((player, index) => {
    const before = previous.players.find(member => member.id === player.id);
    if (!before || !pilotCanFly(before)) return [];
    const ejected = !before.inSpacesuit && player.inSpacesuit;
    if (pilotCanFly(player) && !ejected) return [];
    const type = before.inSpacesuit ? 'spacesuit-down' : 'down';
    const down = current.events.findLast(event => event.type === type && event.targetId === player.id);
    return [{ id: player.id, seed: down?.id ?? current.revision + index, inSpacesuit: before.inSpacesuit }];
  });
}

export function shipBreakupSeconds(reducedMotion: boolean): number {
  return reducedMotion ? 0.9 : 1.65;
}
