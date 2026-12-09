import { magneticProgress } from '../shared/magnetic-track.ts';
import { PILOTS } from '../shared/model.ts';
import type { PlayerView, Snapshot } from '../shared/model.ts';
import type { PilotStats } from '../shared/run-report.ts';
import { escapeHtml } from './dom.ts';
import { numberLabel, percentLabel, t } from './locale.ts';

type PilotIdentity = Pick<PlayerView, 'id' | 'pilot'>;
type CrewState = Pick<Snapshot, 'players' | 'selfId'>;
export type PilotMetric = 'math' | 'kills' | 'damageDealt' | 'damageTaken' | 'damage' | 'shieldRestored' | 'shipsLost' | 'sprint';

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
  damageDealt: { label: 'score.dealt', value: ({ damageDealt }: PilotStats) => numberLabel(damageDealt) },
  damageTaken: { label: 'score.taken', value: ({ damageTaken }: PilotStats) => numberLabel(damageTaken) },
  damage: { label: 'score.damageBoth', value: ({ damageDealt, damageTaken }: PilotStats) =>
    `${numberLabel(damageDealt)} / ${numberLabel(damageTaken)}` },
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

export function sectionStatsTable(pilots: readonly PilotStats[], selfId: string, metrics: readonly PilotMetric[]): string {
  const headings = pilots.map(pilot => {
    const { name, color } = PILOTS[pilot.pilot];
    const own = pilot.id === selfId;
    return `<th scope="col" data-self="${String(own)}" style="--pilot:${color}">${escapeHtml(name)}${own ?
      `<span class="visually-hidden">${t('roster.youSuffix')}</span>` : ''}</th>`;
  }).join('');
  const rows = metrics.map(metric => {
    const column = METRICS[metric];
    return `<tr><th scope="row">${t(column.label)}</th>${pilots.map(pilot =>
      `<td data-self="${String(pilot.id === selfId)}">${column.value(pilot)}</td>`).join('')}</tr>`;
  }).join('');
  return `<table class="recap-stats">
    <thead><tr><td></td>${headings}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}
