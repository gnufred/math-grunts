import type { FastMathScore, FastMathStatus, FastMathTier, FastMathView } from '../shared/fast-math.ts';
import { MAX_SHIELD, PILOTS } from '../shared/model.ts';
import type { Snapshot } from '../shared/model.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { language, numberLabel, secondsLabel, singular, t, timecode } from './locale.ts';
import { pilotLabel } from './pilot-stats.ts';
import { scoreGradeLabel } from './score-hud.ts';
import { MATH_FAILURE_LABELS } from './weapon-feedback.ts';

const TIER_LABELS = {
  basic: 'fastMath.tierBasic', standard: 'fastMath.tierStandard', expert: 'fastMath.tierExpert',
} as const satisfies Record<FastMathTier, string>;
const STATUS_LABELS = {
  solving: 'fastMath.solving', cleared: 'fastMath.cleared', 'shield-lost': 'fastMath.shieldLost',
  'time-up': 'fastMath.timeUp',
} as const satisfies Record<FastMathStatus, string>;
const winnerList = new Intl.ListFormat(language);

export function fastMathTierName(tier: FastMathTier): string {
  return t(TIER_LABELS[tier]);
}

export function fastMathPoints(points: number): string {
  return t(singular(points) ? 'fastMath.point' : 'fastMath.points', { points: numberLabel(points) });
}

export const fastMathLiveMarkup = `
  <div id="fast-math-live" class="fast-math-live" hidden>
    <section class="fast-math-clock heavy-panel" aria-label="${t('mode.fastMath')}">
      <div class="fast-math-countdown">
        <h2 class="eyebrow">${t('mode.fastMath')}</h2>
        <div><span>${t('fastMath.timeLeft')}</span><strong id="fast-math-time"></strong></div>
      </div>
      <p id="fast-math-course" hidden></p>
      <p id="fast-math-progress"></p>
      <label id="fast-math-shield-label" for="fast-math-shield"></label>
      <progress id="fast-math-shield" max="${MAX_SHIELD}" value="${MAX_SHIELD}"></progress>
      <p id="fast-math-status" role="status" hidden></p>
    </section>
    <section class="fast-math-board heavy-panel" aria-labelledby="fast-math-board-title">
      <h2 id="fast-math-board-title" class="eyebrow">${t('fastMath.scoreboard')}</h2>
      <ol id="fast-math-live-scores" class="fast-math-scores"></ol>
    </section>
    <p id="fast-math-miss" class="fast-math-miss heavy-panel" role="status" hidden></p>
  </div>`;

export const fastMathResultMarkup = `
  <section id="fast-math-result" class="result heavy-panel fast-math-result" aria-labelledby="fast-math-title" tabindex="-1" hidden>
    <div class="result-scroll" tabindex="0">
      <header>
        <p id="fast-math-result-kicker" class="eyebrow"></p>
        <h2 id="fast-math-title"></h2>
        <p class="fast-math-round-time">${t('fastMath.roundTime')} <strong id="fast-math-result-time"></strong></p>
      </header>
      <ol id="fast-math-final-scores" class="fast-math-scores" aria-label="${t('fastMath.scoreboard')}"></ol>
    </div>
    <div class="result-actions">
      <button id="fast-math-review" type="button" class="text-button result-review" hidden>${t('debrief.reviewAnswer')}</button>
      <div class="debrief-navigation">
        <button type="button" data-action="leave" class="text-button">${t('debrief.exitToBay')}</button>
        <button id="fast-math-again" type="button" data-action="repeat" class="primary" aria-keyshortcuts="${keyShortcuts('confirm')}"></button>
      </div>
    </div>
  </section>`;

function scoreRows(scores: readonly FastMathScore[], state: Snapshot, final: boolean): string {
  return scores.map(score => {
    const own = score.id === state.selfId;
    const status = final || score.status !== 'solving' ? t(STATUS_LABELS[score.status]) : fastMathTierName(score.tier);
    const solved = t('stats.mathResult', { correct: numberLabel(score.cleared), attempted: numberLabel(score.attempted) });
    const detail = final ? `${fastMathTierName(score.tier)} · ${status} · ${solved}` : status;
    const place = score.place === null ? '' : `#${score.place}`;
    return `<li data-self="${String(own)}">
      ${final ? `<b class="fast-math-place">${place}</b>` : ''}
      <span><strong>${escapeHtml(pilotLabel(score, state))}</strong><small>${detail}</small></span>
      <b class="fast-math-points">${fastMathPoints(score.points)}</b>
    </li>`;
  }).join('');
}

export class FastMathHud {
  private readonly live: HTMLElement;
  private readonly result: HTMLElement;
  private readonly clock: HTMLElement;
  private readonly shield: HTMLProgressElement;
  private readonly liveScores: HTMLElement;
  private readonly finalScores: HTMLElement;
  private readonly again: HTMLButtonElement;
  private liveRows = '';
  private endsAt = 0;

  constructor(live: HTMLElement, result: HTMLElement) {
    this.live = live;
    this.result = result;
    this.clock = requireElement(live, '#fast-math-time');
    this.shield = requireElement(live, '#fast-math-shield', HTMLProgressElement);
    this.liveScores = requireElement(live, '#fast-math-live-scores');
    this.finalScores = requireElement(result, '#fast-math-final-scores');
    this.again = requireElement(result, '#fast-math-again', HTMLButtonElement);
  }

  get resultVisible(): boolean { return !this.result.hidden; }

  render(state: Snapshot | null, flying: boolean, results: boolean): void {
    const match = state?.fastMath;
    const reveal = this.result.hidden && Boolean(match?.finished && results);
    this.live.hidden = !match || !flying;
    this.result.hidden = !match?.finished || !results;
    if (!state || !match) return;
    if (flying) this.renderLive(state, match);
    if (results && match.finished) this.renderResult(state, match);
    if (reveal) this.result.focus({ preventScroll: true });
  }

  frame(time: number): void {
    if (this.live.hidden) return;
    const label = secondsLabel(Math.max(0, Math.ceil(this.endsAt - time)));
    if (this.clock.textContent !== label) this.clock.textContent = label;
  }

  private renderLive(state: Snapshot, match: FastMathView): void {
    this.endsAt = match.endsAt;
    const room = state.score?.current;
    const course = requireElement(this.live, '#fast-math-course');
    course.hidden = !room || !state.score;
    if (room && state.score) {
      const label = t('score.roomProgress', { room: room.number, total: state.score.roomCount }) + ' · ' + scoreGradeLabel(room.grade);
      if (course.textContent !== label) course.textContent = label;
    }
    this.frame(state.time);
    const self = match.scores.find(score => score.id === state.selfId);
    const progress = requireElement(this.live, '#fast-math-progress');
    const shieldLabel = requireElement(this.live, '#fast-math-shield-label');
    progress.hidden = shieldLabel.hidden = this.shield.hidden = !self;
    if (self) {
      progress.textContent = t('fastMath.progress', { cleared: self.cleared, total: match.targetCount });
      shieldLabel.textContent = t(room ? 'fastMath.boardShield' : 'fastMath.shield', { shield: self.shield });
      this.shield.value = self.shield;
    }
    const status = requireElement(this.live, '#fast-math-status');
    status.hidden = !self || self.status === 'solving';
    const statusText = self && !status.hidden ? `${t(STATUS_LABELS[self.status])} · ${t('fastMath.waiting')}` : '';
    if (status.textContent !== statusText) status.textContent = statusText;
    const rows = scoreRows(match.scores, state, false);
    if (this.liveRows !== rows) {
      this.liveScores.innerHTML = rows;
      this.liveRows = rows;
    }
    const miss = requireElement(this.live, '#fast-math-miss');
    miss.hidden = !match.miss;
    const missTotal = match.miss?.tileTotal === undefined ? '' : ` · ${t('fastMath.tileTotal', { answer: match.miss.tileTotal })}`;
    const feedback = match.miss ? `${t('fastMath.miss', {
      reason: MATH_FAILURE_LABELS[match.miss.reason], shield: match.miss.shieldLost,
    })}${missTotal} · ${match.miss.expression} = ${match.miss.answer}` : '';
    if (miss.textContent !== feedback) miss.textContent = feedback;
  }

  private renderResult(state: Snapshot, match: FastMathView): void {
    const winners = match.scores.filter(score => score.place === 1).map(score => PILOTS[score.pilot].name);
    const title = winners.length > 1 ? t('fastMath.sharedWin', { names: winnerList.format(winners) }) :
      winners[0] ? t('fastMath.winner', { name: winners[0] }) : t('fastMath.noWinner');
    requireElement(this.result, '#fast-math-result-kicker').textContent = t('fastMath.rankedResult');
    requireElement(this.result, '#fast-math-title').textContent = title;
    requireElement(this.result, '#fast-math-result-time').textContent = timecode(state.time);
    this.finalScores.innerHTML = scoreRows(match.scores, state, true);
    requireElement(this.result, '#fast-math-review').hidden = !state.mathReview;
    this.again.disabled = state.hostId !== state.selfId;
    const label = this.again.disabled ? t('debrief.waitForHost') : t('debrief.returnCrewToBay');
    this.again.innerHTML = `${escapeHtml(label)} ${this.again.disabled ? '' : primaryKey('confirm')}`;
  }
}
