import { PILOTS } from '../shared/model.ts';
import type { GameEvent, MathFailureReason, Snapshot } from '../shared/model.ts';

export const MATH_FAILURE_LABELS: Record<MathFailureReason, string> = {
  'wrong-answer': 'Wrong answer',
  timeout: 'Time expired',
};

// Rejoining a room restores the loadout from the snapshot. Old gates should
// stay quiet instead of playing their feedback from the retained event list.
export const PICKUP_CUE_MAX_AGE = 0.65;

export interface WeaponFailureView {
  kind: 'miss' | 'backblast';
  title: string;
  detail: string;
  shieldLoss: number | null;
}

function shieldLostInBlast(events: GameEvent[], index: number, selfId: string): number | null {
  // The impacts for this blast follow it in order, sometimes with a down
  // notice between them. The next unrelated event ends this blast's batch.
  for (let nextIndex = index + 1; nextIndex < events.length; nextIndex++) {
    const next = events[nextIndex];
    if (next.type === 'down') continue;
    if (next.type !== 'impact' || next.source !== 'bomb') break;
    if (next.targetId === selfId) return next.amount ?? null;
  }
  return null;
}

export function weaponFailureFor(
  { events, selfId, players }: Pick<Snapshot, 'events' | 'selfId' | 'players'>, index: number,
): WeaponFailureView | null {
  const event = events[index];
  if ((event.type === 'misfire' || event.type === 'timeout') && event.actorId === selfId) {
    return {
      kind: 'miss',
      title: MATH_FAILURE_LABELS[event.type === 'timeout' ? 'timeout' : 'wrong-answer'],
      detail: 'No shot fired. No shield recharge.',
      shieldLoss: null,
    };
  }
  if (event.type !== 'bomb' || event.recovered !== undefined) return null;

  const actor = players.find(pilot => pilot.id === event.actorId);
  const owner = event.actorId === selfId ? 'Your bomb' : actor ? `${PILOTS[actor.pilot].name}’s bomb` : 'Crew bomb';
  const cause = event.failure ? ` · ${MATH_FAILURE_LABELS[event.failure.reason]}` : '';
  return {
    kind: 'backblast', title: 'Math Bomb backblast', detail: `${owner}${cause}. Bomb spent. Crew shields hit.`,
    shieldLoss: shieldLostInBlast(events, index, selfId),
  };
}
