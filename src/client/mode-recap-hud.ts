import { magneticProgress } from '../shared/magnetic-track.ts';
import { MODE_RECAP_SECONDS } from '../shared/mode-recap.ts';
import { PILOTS, pilotCanFly } from '../shared/model.ts';
import type { FlightMode, PlayerView, Snapshot } from '../shared/model.ts';
import { escapeHtml } from './dom.ts';
import { numberLabel, percentLabel, t, timecode } from './locale.ts';
import { sectionStatsTable } from './pilot-stats.ts';
import { pointsDeltaLabel, scoreGradeLabel } from './score-hud.ts';

const titles = {
  'math-tunnel': 'mode.mathTunnel',
  'side-shooter': 'mode.sideShooter',
  'magnetic-sprint': 'mode.magneticSprint',
  'fast-math': 'mode.fastMath',
} as const;

interface RecapContent {
  mode: FlightMode;
  seconds: number;
  remaining: number;
  points: number;
  body: string;
}

export const modeRecapMarkup = `
  <aside class="mode-recap heavy-panel" id="mode-recap" aria-label="${t('recap.label')}" hidden>
    <div id="mode-recap-content" role="status" aria-atomic="true"></div>
    <div class="mode-recap-track" aria-hidden="true"><i></i></div>
  </aside>`;

function scoreLine(pilot: Pick<PlayerView, 'id' | 'pilot'>, state: Snapshot, place: number | null, score: string): string {
  const { name, color } = PILOTS[pilot.pilot];
  return `<li data-self="${String(pilot.id === state.selfId)}" style="--pilot:${color}">
    <b>${place === null ? '—' : numberLabel(place)}</b>
    <strong>${escapeHtml(name)}</strong><span>${score}</span>
  </li>`;
}

function contentFor(state: Snapshot): RecapContent | null {
  if (state.phase !== 'flying') return null;
  const recap = state.modeRecap;
  if (recap) {
    const stats = recap.stats;
    const metrics = recap.mode === 'fast-math' ? ['math'] as const :
      recap.mode === 'math-tunnel' ? ['math', 'damageDealt', 'damageTaken'] as const : ['kills', 'damageDealt', 'damageTaken'] as const;
    const body = sectionStatsTable(stats.pilots, state.selfId, metrics);
    return { mode: recap.mode, seconds: stats.seconds, remaining: recap.endedAt + MODE_RECAP_SECONDS - state.time, points: stats.points, body };
  }

  const race = state.magneticRace;
  if (race?.phase !== 'regroup' || race.phaseAge >= MODE_RECAP_SECONDS) return null;
  const total = state.track.magneticSections?.at(-1)?.mathGates.length ?? 0;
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
  const scored = state.score?.current;
  return {
    mode: 'magnetic-sprint', seconds: race.elapsed, remaining: MODE_RECAP_SECONDS - race.phaseAge,
    points: scored?.points ?? 0,
    body: `<ol class="mode-recap-scores" aria-label="${t('sprint.standings')}">${rows.join('')}</ol>
      <small>${scored ? `${scoreGradeLabel(scored.grade)} · ` : ''}${t('sprint.reforming')}</small>`,
  };
}

export class ModeRecapHud {
  private readonly root: HTMLElement;
  private readonly content: HTMLElement;
  private lastMarkup = '';

  constructor(root: HTMLElement, content: HTMLElement, cockpit: HTMLElement) {
    this.root = root;
    this.content = content;
    // Reserve room in the HUD for translated rows without moving the canvas or touch buttons.
    new ResizeObserver(() => {
      const height = root.offsetHeight;
      cockpit.style.setProperty('--mode-recap-space', height ? `${height + 7}px` : '0px');
    }).observe(root, { box: 'border-box' });
  }

  render(state: Snapshot | null): void {
    const recap = state && contentFor(state);
    this.root.hidden = !recap;
    if (!recap) {
      if (this.lastMarkup) this.content.textContent = this.lastMarkup = '';
      return;
    }
    this.root.dataset.mode = recap.mode;
    const markup = `<header class="mode-recap-head"><h2>${t(titles[recap.mode])}</h2>
      <span><b data-negative="${String(recap.points < 0)}">${pointsDeltaLabel(recap.points)}</b> · ${timecode(recap.seconds)}</span>
      </header>${recap.body}`;
    if (markup !== this.lastMarkup) {
      this.lastMarkup = markup;
      this.content.innerHTML = markup;
    }
    this.root.style.setProperty('--mode-recap-remaining', String(recap.remaining / MODE_RECAP_SECONDS));
  }
}
