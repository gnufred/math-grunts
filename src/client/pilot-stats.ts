import { magneticProgress } from '../shared/magnetic-track.ts';
import { PILOTS } from '../shared/model.ts';
import type { PlayerView, Snapshot } from '../shared/model.ts';
import type { PilotStats } from '../shared/run-report.ts';
import { escapeHtml } from './dom.ts';
import { numberLabel, percentLabel, t } from './locale.ts';

type PilotIdentity = Pick<PlayerView, 'id' | 'pilot'>;
type CrewState = Pick<Snapshot, 'players' | 'selfId'>;
export type PilotMetric = 'math' | 'kills' | 'shieldRestored' | 'shipsLost' | 'sprint';

export function pilotLabel(pilot: PilotIdentity, state: CrewState): string {
  const { name } = PILOTS[pilot.pilot];
  if (pilot.id === state.selfId) return name + t('roster.youSuffix');
  const rating = state.players.find(player => player.id === pilot.id)?.autopilot;
  return rating ? `${name} · ${t('roster.autopilotRating', { rating })}` : name;
}

function sprintSummary(sprint: PilotStats['sprint']): string {
  if (!sprint) return '—';
  const result = sprint.place === null ? percentLabel(Math.floor(magneticProgress(sprint.distance) * 100) / 100) :
    t('stats.sprintPlace', { place: numberLabel(sprint.place) });
  return `${result} · ${t('stats.boosts', { count: numberLabel(sprint.boosts) })}`;
}

const METRICS = {
  math: { label: 'stats.solved', value: ({ correct, attempted }: PilotStats) => `${numberLabel(correct)}/${numberLabel(attempted)}` },
  kills: { label: 'stats.kills', value: ({ kills }: PilotStats) => numberLabel(kills) },
  shieldRestored: { label: 'stats.repairs', value: ({ shieldRestored }: PilotStats) => numberLabel(shieldRestored) },
  shipsLost: { label: 'debrief.shipsLost', value: ({ shipsLost }: PilotStats) => numberLabel(shipsLost) },
  sprint: { label: 'mode.magneticSprint', value: ({ sprint }: PilotStats) => sprintSummary(sprint) },
} as const satisfies Record<PilotMetric, { label: string; value: (pilot: PilotStats) => string }>;

export function pilotStatsTable(pilots: readonly PilotStats[], state: CrewState, metrics: readonly PilotMetric[]): string {
  const columns = metrics.map(metric => METRICS[metric]);
  return `<table class="pilot-stats">
    <thead><tr><th scope="col">${t('stats.pilot')}</th>${columns.map(column => `<th scope="col">${t(column.label)}</th>`).join('')}</tr></thead>
    <tbody>${pilots.map(pilot => `
      <tr data-self="${String(pilot.id === state.selfId)}" style="--pilot:${PILOTS[pilot.pilot].color}">
        <th scope="row">${escapeHtml(pilotLabel(pilot, state))}</th>${columns.map(column => `<td>${column.value(pilot)}</td>`).join('')}
      </tr>`).join('')}</tbody>
  </table>`;
}
