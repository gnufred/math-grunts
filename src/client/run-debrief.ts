import { ROUTE_NAMES } from '../game/course.ts';
import { JOBS } from '../game/story.ts';
import { BOSS_NAMES } from '../shared/boss-encounters.ts';
import type { Difficulty, FlightMode, RunResult } from '../shared/model.ts';
import type { RunWaypoint } from '../shared/run-report.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { language, localize, numberLabel, t, timecode } from './locale.ts';
import { MATH_FAILURE_LABELS } from './weapon-feedback.ts';

const OUTCOMES = {
  complete: { heading: 'Job cleared', waypoint: 'Salvage Exit' },
  wipe: { heading: 'Crew wiped', waypoint: 'Crew wiped' },
  limit: { heading: 'Cutoff reached', waypoint: 'Cutoff reached' },
} as const;

const MODE_NAMES = {
  'math-tunnel': 'Math Tunnel',
  'side-shooter': 'Seizure Gallery',
  'magnetic-sprint': 'Magnetic Sprint',
} as const satisfies Record<FlightMode, string>;

export const runDebriefMarkup = `
  <section id="result" class="result heavy-panel" aria-labelledby="result-heading" tabindex="-1" hidden>
    <div id="result-overview" class="debrief-overview"></div>
    <section class="debrief-route" aria-labelledby="result-route-title">
      <h3 id="result-route-title">${t('Route map')}</h3>
      <div id="result-route"></div>
    </section>
    <section class="debrief-totals" aria-labelledby="result-totals-title">
      <h3 id="result-totals-title">${t('Crew totals')}</h3>
      <dl id="result-stats" class="result-stats"></dl>
    </section>
    <div class="result-actions">
      <button type="button" class="text-button result-review" id="result-review" hidden>${t('Review last answer')}</button>
      <div class="debrief-navigation">
        <button type="button" data-action="leave" class="text-button" id="result-leave">${t('Exit to launch bay')}</button>
        <button type="button" id="result-action" data-action="repeat" class="primary" aria-keyshortcuts="${keyShortcuts('confirm')}">
          ${t('Run again')} ${primaryKey('confirm')}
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
  mode?: FlightMode;
}

function routeRow(point: RunWaypoint): RouteRow {
  switch (point.kind) {
    case 'mode':
      return { ...point, title: t(MODE_NAMES[point.mode]) };
    case 'junction':
      return { ...point, title: localize(point.junction), detail: t(ROUTE_NAMES[point.choice]) };
    case 'boss': {
      const { resolution } = point;
      const detail = resolution ? t(resolution.outcome === 'defeated' ? 'Defeated at {time}' : 'Passed at {time}',
        { time: timecode(resolution.at) }) : t('Encountered');
      return { ...point, title: t(BOSS_NAMES[point.boss]), detail };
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
        <span class="visually-hidden"> · ${t('Difficulty {grade} of 5', { grade: row.grade })}</span>
        ${row.detail ? `<small>${escapeHtml(row.detail)}</small>` : ''}
      </span>
      <time datetime="PT${row.at.toFixed(3)}S">${timecode(row.at)}</time>
    </li>`;
}

function routeMarkup(result: RunResult): string {
  const points = result.report?.waypoints;
  const last = points?.at(-1);
  if (!points || !last) {
    const lastRoute = result.route ? `<p>${t('Last route')} · ${t(ROUTE_NAMES[result.route])}</p>` : '';
    return `<div class="debrief-legacy">${lastRoute}<p>${t('Route details are available on updated room servers.')}</p></div>`;
  }
  const rows: RouteRow[] = [...points.map(routeRow), {
    kind: 'end', at: result.time, grade: last.grade, title: t(OUTCOMES[result.reason].waypoint),
  }];
  return `
    <div class="debrief-route-key" aria-hidden="true">
      <span>${t('Difficulty')}</span><span>${t('Waypoint')}</span><span>${t('Time')}</span>
      <div class="debrief-levels"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></div>
    </div>
    <ol class="debrief-course" role="list">${rows.map(waypointMarkup).join('')}</ol>`;
}

function overviewMarkup(result: RunResult): string {
  const { bombFailure } = result;
  const contract = language === 'fr' ? JOBS.find(job => job.label === result.job)?.fr.label ?? result.job : result.job;
  return `
    <p id="result-kicker" class="eyebrow">${t(result.reason === 'complete' ? 'SALVAGE SECURED' : 'SALVAGE CONTRACT FAILED')}</p>
    <h2 id="result-heading">${t(OUTCOMES[result.reason].heading)}</h2>
    <p class="debrief-contract">${t('Contract')} · ${escapeHtml(contract)}</p>
    ${bombFailure ? `<p id="result-cause" class="result-cause">${t('Math Bomb backblast')} · ${MATH_FAILURE_LABELS[bombFailure]}</p>` : ''}
    <p class="debrief-clock"><span>${t('Flight time')}</span>
      <time id="result-time" class="result-time" datetime="PT${result.time.toFixed(3)}S">${timecode(result.time)}</time></p>`;
}

function statsMarkup(result: RunResult): string {
  const metrics = [
    { label: t('Math shots solved'), value: `${numberLabel(result.correct)} / ${numberLabel(result.attempted)}` },
    { label: t('Enemies destroyed'), value: numberLabel(result.kills) },
  ];
  const { report } = result;
  if (report) metrics.push(
    { label: t('Shield restored'), value: numberLabel(report.shieldRestored) },
    { label: t('Ships lost'), value: numberLabel(report.shipsLost) },
  );
  return metrics.map(({ label, value }) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
}

export function renderRunDebrief(panel: HTMLElement, result: RunResult): void {
  panel.dataset.reason = result.reason;
  requireElement(panel, '#result-overview').innerHTML = overviewMarkup(result);
  requireElement(panel, '#result-route').innerHTML = routeMarkup(result);
  requireElement(panel, '#result-stats').innerHTML = statsMarkup(result);
  panel.scrollTop = 0;
}
