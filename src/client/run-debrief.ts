import { ROUTE_NAME_KEYS } from '../game/navigation-rooms.ts';
import { JOBS } from '../game/story.ts';
import { BOSS_NAME_KEYS } from '../shared/boss-encounters.ts';
import type { Difficulty, RunResult, Snapshot, SteeringMode } from '../shared/model.ts';
import type { RunWaypoint } from '../shared/run-report.ts';
import { includesMathTunnel } from '../shared/contract-format.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { language, wireLabel, numberLabel, t, timecode } from './locale.ts';
import { pilotStatsTable } from './pilot-stats.ts';
import type { PilotMetric } from './pilot-stats.ts';
import { MATH_FAILURE_LABELS } from './weapon-feedback.ts';

const OUTCOMES = {
  complete: { heading: 'debrief.jobCleared', waypoint: 'stage.exit' },
  wipe: { heading: 'debrief.crewWiped', waypoint: 'debrief.crewWiped' },
  limit: { heading: 'debrief.cutoffReached', waypoint: 'debrief.cutoffReached' },
} as const;

const STANDALONE = {
  race: { title: 'mode.magneticSprint', finished: 'debrief.sprintFinished' },
  'side-shooter': { title: 'mode.sideShooter', finished: 'debrief.gallerySurvived' },
} as const;

const MODE_NAMES = {
  'math-tunnel': 'mode.mathTunnel',
  'side-shooter': 'mode.sideShooter',
  'magnetic-sprint': 'mode.magneticSprint',
} as const satisfies Record<SteeringMode, string>;

export const runDebriefMarkup = `
  <section id="result" class="result heavy-panel" aria-labelledby="result-heading" tabindex="-1" hidden>
    <div class="result-scroll" id="result-scroll" tabindex="0" aria-label="${t('debrief.details')}">
      <div id="result-overview" class="debrief-overview"></div>
      <section class="debrief-totals" aria-labelledby="result-totals-title">
        <div class="debrief-totals-head">
          <h3 id="result-totals-title">${t('debrief.crewTotals')}</h3>
          <button type="button" id="debrief-show-route" class="text-button" aria-controls="result-route">
            ${t('debrief.routeMap')} <span aria-hidden="true">↓</span>
          </button>
        </div>
        <dl id="result-stats" class="result-stats"></dl>
      </section>
      <section id="result-pilot-section" class="debrief-pilots" aria-labelledby="result-pilots-title">
        <h3 id="result-pilots-title">${t('stats.byPilot')}</h3>
        <div id="result-pilots"></div>
      </section>
      <section class="debrief-route" aria-labelledby="result-route-title">
        <h3 id="result-route-title" tabindex="-1">${t('debrief.routeMap')}</h3>
        <div id="result-route"></div>
      </section>
    </div>
    <div class="result-actions">
      <button type="button" class="text-button result-review" id="result-review" hidden>${t('debrief.reviewAnswer')}</button>
      <div class="debrief-navigation">
        <button type="button" data-action="leave" class="text-button" id="result-leave">${t('debrief.exitToBay')}</button>
        <button type="button" id="result-action" data-action="repeat" class="primary" aria-keyshortcuts="${keyShortcuts('confirm')}">
          ${t('debrief.returnCrewToBay')} ${primaryKey('confirm')}
        </button>
      </div>
    </div>
  </section>`;

interface RouteRow {
  at: number;
  grade: Difficulty;
  kind: RunWaypoint['kind'] | 'end';
  title: string;
  detail?: string;
  mode?: SteeringMode;
}

function routeRow(point: RunWaypoint): RouteRow {
  switch (point.kind) {
    case 'mode':
      return { ...point, title: t(MODE_NAMES[point.mode]) };
    case 'junction':
      return { ...point, title: wireLabel(point.junction), detail: t(ROUTE_NAME_KEYS[point.choice]) };
    case 'boss': {
      const { resolution } = point;
      const detail = resolution ? t(resolution.outcome === 'defeated' ? 'debrief.defeatedAt' : 'debrief.passedAt',
        { time: timecode(resolution.at) }) : t('debrief.encountered');
      return { ...point, title: t(BOSS_NAME_KEYS[point.boss]), detail };
    }
  }
}

function waypointMarkup(row: RouteRow, index: number, rows: readonly RouteRow[]): string {
  const from = rows[index - 1]?.grade ?? row.grade;
  const last = index === rows.length - 1;
  return `
    <li class="debrief-waypoint" data-kind="${row.kind}"${row.mode ? ` data-mode="${row.mode}"` : ''}
        style="--grade:${row.grade};--from-grade:${from};--line-top:${index === 0 ? 50 : 0}%;--line-bottom:${last ? 50 : 100}%">
      <span class="debrief-trace" aria-hidden="true"><i></i></span>
      <span class="debrief-label">
        <strong>${escapeHtml(row.title)}</strong>
        <span class="visually-hidden"> · ${t('debrief.difficultyGrade', { grade: row.grade })}</span>
        ${row.detail ? `<small>${escapeHtml(row.detail)}</small>` : ''}
      </span>
      <time datetime="PT${row.at.toFixed(3)}S">${timecode(row.at)}</time>
    </li>`;
}

function routeMarkup(result: RunResult, finishLabel: string): string {
  const points = result.report?.waypoints;
  const last = points?.at(-1);
  if (!points || !last) {
    const lastRoute = result.route ? `<p>${t('debrief.lastRoute')} · ${t(ROUTE_NAME_KEYS[result.route])}</p>` : '';
    return `<div class="debrief-legacy">${lastRoute}<p>${t('debrief.legacyRoute')}</p></div>`;
  }
  const rows: RouteRow[] = [...points.map(routeRow), {
    kind: 'end', at: result.time, grade: last.grade, title: finishLabel,
  }];
  return `
    <div class="debrief-route-key" aria-hidden="true">
      <span>${t('debrief.difficulty')}</span><span>${t('debrief.waypoint')}</span><span>${t('debrief.time')}</span>
      <div class="debrief-levels"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></div>
    </div>
    <ol class="debrief-course" role="list">${rows.map(waypointMarkup).join('')}</ol>`;
}

function overviewMarkup(result: RunResult, heading: string, modeLabel?: string): string {
  const { bombFailure } = result;
  const contract = language === 'fr' ? JOBS.find(job => job.label === result.job)?.fr.label ?? result.job : result.job;
  return `
    <h2 id="result-heading">${heading}</h2>
    ${modeLabel ? '' : `<p class="debrief-contract">${escapeHtml(contract)}</p>`}
    ${bombFailure ? `<p id="result-cause" class="result-cause">${t('review.bombBackblast')} · ${MATH_FAILURE_LABELS[bombFailure]}</p>` : ''}
    <p class="debrief-clock"><span>${t('debrief.flightTime')}</span>
      <time id="result-time" class="result-time" datetime="PT${result.time.toFixed(3)}S">${timecode(result.time)}</time></p>`;
}

function statsMarkup(result: RunResult, format: ContractFormat): string {
  const metrics = [];
  if (includesMathTunnel(format)) {
    metrics.push({ label: t('debrief.mathShotsSolved'), value: `${numberLabel(result.correct)} / ${numberLabel(result.attempted)}` });
  }
  if (format !== 'race') metrics.push({ label: t('debrief.enemiesDestroyed'), value: numberLabel(result.kills) });
  if (result.autopilotCount > 0) metrics.push({ label: t('debrief.autopilots'), value: numberLabel(result.autopilotCount) });
  const { report } = result;
  if (report) metrics.push(
    { label: t('debrief.shieldRestored'), value: numberLabel(report.shieldRestored) },
    { label: t('debrief.shipsLost'), value: numberLabel(report.shipsLost) },
  );
  return metrics.map(({ label, value }) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
}

export function renderRunDebrief(panel: HTMLElement, result: RunResult, state: Snapshot): void {
  const { format } = state.contract;
  const standalone = format === 'race' || format === 'side-shooter' ? STANDALONE[format] : undefined;
  const completed = result.reason === 'complete' ? standalone?.finished : undefined;
  const outcome = OUTCOMES[result.reason];
  panel.dataset.reason = result.reason;
  requireElement(panel, '#result-overview').innerHTML = overviewMarkup(result, t(completed ?? outcome.heading),
    standalone && t(standalone.title));
  requireElement(panel, '#result-route').innerHTML = routeMarkup(result, t(completed ?? outcome.waypoint));
  requireElement(panel, '#result-stats').innerHTML = statsMarkup(result, format);
  const pilots = result.report?.pilots ?? [];
  const metrics: PilotMetric[] = [];
  if (includesMathTunnel(format)) metrics.push('math');
  if (format !== 'race') metrics.push('kills');
  metrics.push('shieldRestored', 'shipsLost');
  if (pilots.some(pilot => pilot.sprint)) metrics.push('sprint');
  requireElement(panel, '#result-pilot-section').hidden = pilots.length === 0;
  requireElement(panel, '#result-pilots').innerHTML = pilotStatsTable(pilots, state, metrics);
  requireElement(panel, '#result-scroll').scrollTop = 0;
}
