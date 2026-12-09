import { PILOTS } from '../shared/model.ts';
import type { GameEvent, MathFailureReason, Snapshot } from '../shared/model.ts';
import { t } from './locale.ts';

export const MATH_FAILURE_LABELS: Record<MathFailureReason, string> = {
  'wrong-answer': t('review.wrongAnswer'),
  timeout: t('review.timeout'),
};

// Rejoining a room restores the loadout from the snapshot. Old gates should
// stay quiet instead of playing their feedback from the retained event list.
export const PICKUP_CUE_MAX_AGE = 0.65;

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

export function bombBackblastFor(
  { events, selfId, players }: Pick<Snapshot, 'events' | 'selfId' | 'players'>, index: number,
) {
  const event = events[index];
  if (event.type !== 'bomb' || !event.failure) return null;

  const actor = players.find(pilot => pilot.id === event.actorId);
  const owner = event.actorId === selfId ? t('review.yourBomb') : actor ? t('review.pilotBomb', { name: PILOTS[actor.pilot].name }) : t('review.crewBomb');
  const cause = MATH_FAILURE_LABELS[event.failure.reason];
  return {
    title: t('review.bombBackblast'), detail: `${owner} · ${cause}`,
    shieldLoss: shieldLostInBlast(events, index, selfId),
  };
}
