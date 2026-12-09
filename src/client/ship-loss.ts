import type { Snapshot } from '../shared/model.ts';

export interface ShipLoss {
  id: string;
  seed: number;
}

export function newShipLosses(previous: Snapshot | null, current: Snapshot): ShipLoss[] {
  // Room snapshots repeat recent events. A fresh page joining a completed
  // run should see its results immediately, without replaying an old wreck.
  if (!previous?.runId || previous.runId !== current.runId) return [];
  return current.players.flatMap((player, index) => {
    if (player.shield > 0 || !previous.players.some(before => before.id === player.id && before.shield > 0)) return [];
    const down = current.events.findLast(event => event.type === 'down' && event.targetId === player.id);
    return [{ id: player.id, seed: down?.id ?? current.revision + index }];
  });
}

export function shipBreakupSeconds(reducedMotion: boolean): number {
  return reducedMotion ? 0.9 : 1.65;
}
