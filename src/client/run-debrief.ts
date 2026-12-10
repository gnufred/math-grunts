import { ORBIT_ROUTES } from '../game/earth/course.ts';
import { ROUTE_NAME_KEYS } from '../game/navigation-rooms.ts';
import { JOBS } from '../game/story.ts';
import { BOSS_NAME_KEYS } from '../shared/boss-encounters.ts';
import type { CourseScoreReport, ScoredRoom } from '../shared/course-score.ts';
import type { Difficulty, FlightMode, RunResult, Snapshot } from '../shared/model.ts';
import type { RunWaypoint } from '../shared/run-report.ts';
import { includesMathTunnel } from '../shared/contract-format.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { language, wireLabel, numberLabel, t, timecode } from './locale.ts';
import { pilotStatsTable } from './pilot-stats.ts';
import type { PilotMetric } from './pilot-stats.ts';
import { pointsDeltaLabel, pointsLabel, scoreBasisLabel, scoreGradeLabel } from './score-hud.ts';
import { MATH_FAILURE_LABELS } from './weapon-feedback.ts';

const OUTCOMES = {
  complete: 'debrief.jobCleared',
  wipe: 'debrief.crewWiped',
  limit: 'debrief.cutoffReached',
} as const;

const STANDALONE = {
  race: { title: 'mode.magneticSprint', finished: 'debrief.sprintFinished' },
  'side-shooter': { title: 'mode.sideShooter', finished: 'debrief.gallerySurvived' },
} as const;

const MODE_NAMES = {
  'math-tunnel': 'mode.mathTunnel',
  'side-shooter': 'mode.sideShooter',
  'magnetic-sprint': 'mode.magneticSprint',
  'fast-math': 'mode.fastMath',
} as const satisfies Record<FlightMode, string>;

export const runDebriefMarkup = `
  <section id="result" class="result heavy-panel" aria-labelledby="result-heading" tabindex="-1" hidden>
    <div class="result-scroll" id="result-scroll" tabindex="0" aria-label="${t('debrief.details')}">
      <div class="debrief-summary">
        <div id="result-overview" class="debrief-overview"></div>
        <section aria-labelledby="result-totals-title">
          <div class="debrief-totals-head">
            <h3 id="result-totals-title">${t('debrief.crewTotals')}</h3>
            <button type="button" id="debrief-show-route" class="text-button" aria-controls="result-route">
              ${t('debrief.routeMap')} <span aria-hidden="true">↓</span>
            </button>
          </div>
          <dl id="result-stats" class="result-stats"></dl>
        </section>
      </div>
      <section id="result-pilot-section" class="debrief-pilots" aria-labelledby="result-pilots-title">
        <h3 id="result-pilots-title">${t('stats.byPilot')}</h3>
        <div id="result-pilots"></div>
      </section>
      <section class="debrief-route" aria-labelledby="result-route-title">
        <h3 id="result-route-title" tabindex="-1">${t('debrief.routeMap')}</h3>
        <p id="result-room-progress" class="debrief-room-progress" hidden></p>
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
  kind: RunWaypoint['kind'] | 'room' | 'end';
  title: string;
  details?: readonly string[];
  mode?: FlightMode;
  points?: number;
}

type BossWaypoint = Extract<RunWaypoint, { kind: 'boss' }>;

function bossResolution({ resolution }: BossWaypoint): string {
  if (!resolution) return t('debrief.encountered');
  return t(resolution.outcome === 'defeated' ? 'debrief.defeatedAt' : 'debrief.passedAt', { time: timecode(resolution.at) });
}

function routeRow(point: RunWaypoint): RouteRow {
  switch (point.kind) {
    case 'mode':
      return { ...point, title: t(MODE_NAMES[point.mode]) };
    case 'junction':
      return { ...point, title: wireLabel(point.junction), details: [t(ROUTE_NAME_KEYS[point.choice])] };
    case 'boss':
      return { ...point, title: t(BOSS_NAME_KEYS[point.boss]), details: [bossResolution(point)] };
  }
}

function scoredRoomRow(room: ScoredRoom, bosses: readonly BossWaypoint[], orbit: boolean, priorMode?: FlightMode): RouteRow {
  const { mode, grade, points, startedAt, endedAt, cleared } = room;
  const title = wireLabel(room.label);
  const modeName = t(MODE_NAMES[mode]);
  const encounters = bosses.filter(boss => boss.at >= startedAt && (boss.at < endedAt || !cleared && boss.at === endedAt));
  const details = [];
  if (mode !== priorMode && title !== modeName) details.push(modeName);
  if (room.route) details.push(t((orbit ? ORBIT_ROUTES : ROUTE_NAME_KEYS)[room.route]));
  for (const boss of encounters) details.push(`${t(BOSS_NAME_KEYS[boss.boss])} · ${bossResolution(boss)}`);
  details.push([scoreGradeLabel(grade), scoreBasisLabel(room.basis)].filter(Boolean).join(' · '));
  if (!cleared) details.push(t('score.interrupted'));
  const kind = encounters.length ? 'boss' : room.route ? 'junction' : mode !== priorMode ? 'mode' : 'room';
  return { kind, mode, at: endedAt, grade, title: `${room.number}. ${title}`, details, points };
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
        ${row.points === undefined ? `<span class="visually-hidden"> · ${t('debrief.difficultyGrade', { grade: row.grade })}</span>` : ''}
        ${row.details?.map(detail => `<small>${escapeHtml(detail)}</small>`).join('') ?? ''}
      </span>
      <span class="debrief-row-metrics">
        <time datetime="PT${row.at.toFixed(3)}S">${timecode(row.at)}</time>
        ${row.points === undefined ? '' : `<b class="debrief-room-score" data-negative="${String(row.points < 0)}">${pointsDeltaLabel(row.points)}</b>`}
      </span>
    </li>`;
}

function routeMarkup(result: RunResult, finishLabel: string, orbit: boolean): string {
  const points = result.report?.waypoints ?? [];
  const scored = result.report?.score.rooms ?? [];
  const bosses = points.filter(point => point.kind === 'boss');
  const rows = scored.length ? scored.map((room, index) => scoredRoomRow(room, bosses, orbit, scored[index - 1]?.mode)) :
    points.map(routeRow);
  const last = rows.at(-1);
  if (!last) {
    const lastRoute = result.route ? `<p>${t('debrief.lastRoute')} · ${t(ROUTE_NAME_KEYS[result.route])}</p>` : '';
    return `<div class="debrief-legacy">${lastRoute}<p>${t('debrief.legacyRoute')}</p></div>`;
  }
  rows.push({ kind: 'end', at: result.time, grade: last.grade, title: finishLabel });
  return `
    <div class="debrief-route-key" aria-hidden="true">
      <span>${t('debrief.difficulty')}</span><span>${t(scored.length ? 'score.room' : 'debrief.waypoint')}</span>
      <span>${t(scored.length ? 'score.timeAndPoints' : 'debrief.time')}</span>
      <div class="debrief-levels"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></div>
    </div>
    <ol class="debrief-course" role="list">${rows.map(waypointMarkup).join('')}</ol>`;
}

function overviewMarkup(result: RunResult, heading: string, modeLabel?: string): string {
  const { bombFailure, report } = result;
  const contract = language === 'fr' ? JOBS.find(job => job.label === result.job)?.fr.label ?? wireLabel(result.job) : wireLabel(result.job);
  return `
    <h2 id="result-heading">${heading}</h2>
    ${modeLabel ? '' : `<p class="debrief-contract">${escapeHtml(contract)}</p>`}
    ${bombFailure ? `<p id="result-cause" class="result-cause">${t('review.bombBackblast')} · ${MATH_FAILURE_LABELS[bombFailure]}</p>` : ''}
    <dl class="debrief-clock">
      ${report ? `<div><dt>${t('score.squadTotal')}</dt>
        <dd><strong id="result-score" class="result-number result-score" data-negative="${String(report.score.total < 0)}">${pointsLabel(report.score.total)}</strong></dd></div>` : ''}
      <div><dt>${t('debrief.flightTime')}</dt>
      <dd><time id="result-time" class="result-number" datetime="PT${result.time.toFixed(3)}S">${timecode(result.time)}</time></dd></div>
    </dl>`;
}

function statsMarkup(result: RunResult, format: ContractFormat): string {
  const metrics = [];
  if (includesMathTunnel(format)) {
    metrics.push({ label: t('debrief.mathShotsSolved'), value: `${numberLabel(result.correct)} / ${numberLabel(result.attempted)}` });
  }
  if (format !== 'race') metrics.push({ label: t('debrief.enemiesDestroyed'), value: numberLabel(result.kills) });
  if (result.autopilotCount > 0) metrics.push({ label: t('debrief.autopilots'), value: numberLabel(result.autopilotCount) });
  const { report } = result;
  if (report) {
    if (format !== 'race') metrics.push({ label: t('score.dealt'), value: numberLabel(report.damageDealt) });
    metrics.push(
      { label: t('score.taken'), value: numberLabel(report.damageTaken) },
      { label: t('debrief.shieldRestored'), value: numberLabel(report.shieldRestored) },
      { label: t('debrief.shipsLost'), value: numberLabel(report.shipsLost) },
    );
  }
  return metrics.map(({ label, value }) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
}

export function renderRunDebrief(panel: HTMLElement, result: RunResult, state: Snapshot): void {
  const { format } = state.contract;
  const standalone = format === 'race' || format === 'side-shooter' ? STANDALONE[format] : undefined;
  const completed = result.reason === 'complete' ? standalone?.finished : undefined;
  const heading = t(completed ?? OUTCOMES[result.reason]);
  panel.dataset.reason = result.reason;
  requireElement(panel, '#result-overview').innerHTML = overviewMarkup(result, heading, standalone && t(standalone.title));
  requireElement(panel, '#result-route').innerHTML = routeMarkup(result, heading, Boolean(state.track.orbit));
  renderRoomProgress(requireElement(panel, '#result-room-progress'), result.report?.score);
  requireElement(panel, '#result-stats').innerHTML = statsMarkup(result, format);
  const pilots = result.report?.pilots ?? [];
  const metrics: PilotMetric[] = [];
  if (includesMathTunnel(format)) metrics.push('math');
  if (format !== 'race') metrics.push('kills');
  metrics.push(format === 'race' ? 'damageTaken' : 'damage');
  metrics.push('shieldRestored', 'shipsLost');
  if (pilots.some(pilot => pilot.sprint)) metrics.push('sprint');
  requireElement(panel, '#result-pilot-section').hidden = pilots.length === 0;
  requireElement(panel, '#result-pilots').innerHTML = pilotStatsTable(pilots, state, metrics);
  requireElement(panel, '#result-scroll').scrollTop = 0;
}

function renderRoomProgress(element: HTMLElement, score: CourseScoreReport | undefined): void {
  element.hidden = !score;
  element.textContent = score ? t('score.roomsCleared', { count: score.completed, total: score.roomCount }) : '';
}
