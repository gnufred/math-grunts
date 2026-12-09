import { magneticProgress } from '../shared/magnetic-track.ts';
import { MODE_RECAP_SECONDS } from '../shared/mode-recap.ts';
import { PILOTS, pilotCanFly } from '../shared/model.ts';
import type { PilotId, Snapshot, SteeringMode } from '../shared/model.ts';
import { fastMathPoints } from './fast-math-hud.ts';
import { numberLabel, percentLabel, t, timecode } from './locale.ts';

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

function scoreLine(pilotId: PilotId, own: boolean, place: number | null, score: string, autopilot?: true): string {
  const { name, color } = PILOTS[pilotId];
  return `<li data-self="${String(own)}" style="--pilot:${color}">
    <b>${place === null ? '—' : numberLabel(place)}</b>
    <strong>${name}${own ? t('roster.youSuffix') : autopilot ? ` · ${t('roster.autopilot')}` : ''}</strong><span>${score}</span>
  </li>`;
}

function contentFor(state: Snapshot): RecapContent | null {
  if (state.phase !== 'flying') return null;
  const recap = state.modeRecap;
  if (recap?.mode === 'fast-math' && state.fastMath) {
    const rows = state.fastMath.scores.map(score =>
      scoreLine(score.pilot, score.id === state.selfId, score.place, fastMathPoints(score.points),
        state.players.find(player => player.id === score.id)?.autopilot));
    return { mode: recap.mode, seconds: state.time, remaining: recap.remaining, body: `<ol class="mode-recap-scores">${rows.join('')}</ol>` };
  }
  if (recap && recap.mode !== 'fast-math') {
    const stats = recap.stats;
    const items = [
      { label: t('debrief.enemiesDestroyed'), value: numberLabel(stats.kills) },
      { label: t('debrief.shieldRestored'), value: numberLabel(stats.shieldRestored) },
    ];
    if (recap.mode === 'math-tunnel') {
      items.unshift({ label: t('debrief.mathShotsSolved'), value: `${numberLabel(stats.correct)} / ${numberLabel(stats.attempted)}` });
    } else items.push({ label: t('debrief.shipsLost'), value: numberLabel(stats.shipsLost) });
    const body = `<dl class="mode-recap-stats">${items.map(({ label, value }) =>
      `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
    return { mode: recap.mode, seconds: stats.seconds, remaining: recap.remaining, body };
  }

  const race = state.magneticRace;
  if (race?.phase !== 'regroup' || race.phaseAge >= MODE_RECAP_SECONDS) return null;
  const rows = race.standings.flatMap(row => {
    const player = state.players.find(member => member.id === row.id);
    if (!player) return [];
    let score = t('sprint.finished');
    if (row.place === null) {
      score = !player.connected ? t('roster.offline') : !pilotCanFly(player) ? t('flight.shipDestroyed') : t('recap.didNotFinish');
    } else if (row.place > 1) score = percentLabel(Math.floor(magneticProgress(row.distance) * 100) / 100);
    return scoreLine(player.pilot, row.id === state.selfId, row.place, score, player.autopilot);
  });
  const self = race.racers.find(racer => racer.id === state.selfId);
  const total = state.track.magnetic?.mathGates.length ?? 0;
  const boosts = self && total > 0 ? `<small>${t('sprintMath.count', { count: numberLabel(self.mathBoosts), total: numberLabel(total) })}</small>` : '';
  return {
    mode: 'magnetic-sprint', seconds: race.elapsed, remaining: MODE_RECAP_SECONDS - race.phaseAge,
    body: `<ol class="mode-recap-scores" aria-label="${t('sprint.standings')}">${rows.join('')}</ol>
      <div class="mode-recap-notes"><small>${t('sprint.reforming')}</small>${boosts}</div>`,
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
