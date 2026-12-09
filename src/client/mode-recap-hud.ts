import { magneticProgress } from '../shared/magnetic-track.ts';
import { MODE_RECAP_SECONDS } from '../shared/mode-recap.ts';
import { PILOTS, pilotCanFly } from '../shared/model.ts';
import type { PlayerView, Snapshot, SteeringMode } from '../shared/model.ts';
import { escapeHtml } from './dom.ts';
import { fastMathPoints } from './fast-math-hud.ts';
import { numberLabel, percentLabel, t, timecode } from './locale.ts';
import { pilotLabel, pilotStatsTable } from './pilot-stats.ts';

const titles = {
  'math-tunnel': 'mode.mathTunnel',
  'side-shooter': 'mode.sideShooter',
  'magnetic-sprint': 'mode.magneticSprint',
  'fast-math': 'mode.fastMath',
} as const;

interface RecapContent {
  mode: SteeringMode | 'fast-math';
  seconds: number;
  remaining: number;
  body: string;
}

export const modeRecapMarkup = `
  <aside class="mode-recap heavy-panel" id="mode-recap" aria-label="${t('recap.label')}" hidden>
    <div id="mode-recap-content" role="status" aria-atomic="true"></div>
    <div class="mode-recap-track" aria-hidden="true"><i></i></div>
  </aside>`;

function scoreLine(pilot: Pick<PlayerView, 'id' | 'pilot'>, state: Snapshot, place: number | null, score: string): string {
  return `<li data-self="${String(pilot.id === state.selfId)}" style="--pilot:${PILOTS[pilot.pilot].color}">
    <b>${place === null ? '—' : numberLabel(place)}</b>
    <strong>${escapeHtml(pilotLabel(pilot, state))}</strong><span>${score}</span>
  </li>`;
}

function contentFor(state: Snapshot): RecapContent | null {
  if (state.phase !== 'flying') return null;
  const recap = state.modeRecap;
  if (recap?.mode === 'fast-math' && state.fastMath) {
    const rows = state.fastMath.scores.map(score =>
      scoreLine(score, state, score.place, fastMathPoints(score.points)));
    return { mode: recap.mode, seconds: state.time, remaining: recap.remaining, body: `<ol class="mode-recap-scores">${rows.join('')}</ol>` };
  }
  if (recap && recap.mode !== 'fast-math') {
    const stats = recap.stats;
    const body = pilotStatsTable(stats.pilots, state,
      recap.mode === 'math-tunnel' ? ['math', 'kills', 'shieldRestored'] : ['kills', 'shieldRestored', 'shipsLost']);
    return { mode: recap.mode, seconds: stats.seconds, remaining: recap.remaining, body };
  }

  const race = state.magneticRace;
  if (race?.phase !== 'regroup' || race.phaseAge >= MODE_RECAP_SECONDS) return null;
  const total = state.track.magnetic?.mathGates.length ?? 0;
  const rows = race.standings.flatMap(row => {
    const player = state.players.find(member => member.id === row.id);
    if (!player) return [];
    let score = t('sprint.finished');
    if (row.place === null) {
      score = !pilotCanFly(player) ? t('flight.shipDestroyed') : t('recap.didNotFinish');
    } else if (row.place > 1) score = percentLabel(Math.floor(magneticProgress(row.distance) * 100) / 100);
    const boosts = race.racers.find(racer => racer.id === row.id)?.mathBoosts;
    if (total && boosts !== undefined) score += ` · ${t('stats.boosts', { count: numberLabel(boosts) })}`;
    return scoreLine(player, state, row.place, score);
  });
  return {
    mode: 'magnetic-sprint', seconds: race.elapsed, remaining: MODE_RECAP_SECONDS - race.phaseAge,
    body: `<ol class="mode-recap-scores" aria-label="${t('sprint.standings')}">${rows.join('')}</ol>
      <small>${t('sprint.reforming')}</small>`,
  };
}

export class ModeRecapHud {
  private readonly root: HTMLElement;
  private readonly content: HTMLElement;
  private lastMarkup = '';

  constructor(root: HTMLElement, content: HTMLElement) {
    this.root = root;
    this.content = content;
  }

  render(state: Snapshot | null): void {
    const recap = state && contentFor(state);
    this.root.hidden = !recap;
    if (!recap) {
      if (this.lastMarkup) this.content.textContent = this.lastMarkup = '';
      return;
    }
    this.root.dataset.mode = recap.mode;
    const markup = `<header class="mode-recap-head"><h2>${t(titles[recap.mode])}</h2><span>${timecode(recap.seconds)}</span></header>${recap.body}`;
    if (markup !== this.lastMarkup) {
      this.lastMarkup = markup;
      this.content.innerHTML = markup;
    }
    this.root.style.setProperty('--mode-recap-remaining', String(recap.remaining / MODE_RECAP_SECONDS));
  }
}
