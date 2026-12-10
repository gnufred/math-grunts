import { MAX_SHIELD, pilotCanFly } from '../shared/model.ts';
import type { Snapshot } from '../shared/model.ts';
import { SIDE_SECONDS, SIDE_TURN_SECONDS } from '../shared/side-shooter.ts';
import { requireElement } from './dom.ts';
import { secondsLabel, t } from './locale.ts';
import { flightKeyHints } from './control-guide.ts';
import { BOSS_NAME_KEYS } from '../shared/boss-encounters.ts';

export const sideShooterHudMarkup = `
  <section id="side-hud" class="side-hud heavy-panel" aria-label="${t('gallery.blaster')}" hidden>
    <div class="side-head">
      <strong id="side-status" role="status"></strong>
      <span id="side-kills"></span>
      <span id="side-time"></span>
    </div>
    <progress id="side-progress" aria-label="${t('gallery.progress')}" max="${SIDE_SECONDS}" value="0"></progress>
    <div id="side-boss" class="side-boss" hidden>
      <strong>${t(BOSS_NAME_KEYS['repo-tug'])}</strong>
      <progress id="side-boss-shield" aria-label="${t('boss.shield')}" max="1" value="1"></progress>
    </div>
    <div class="side-controls">
      ${flightKeyHints('side-shooter')}
      <span id="side-repair">${t('gallery.shieldOrbs')}</span>
    </div>
  </section>`;

function setText(element: HTMLElement, value: string): void {
  if (element.textContent !== value) element.textContent = value;
}

export class SideShooterHud {
  private readonly root: HTMLElement;
  private readonly status: HTMLElement;
  private readonly kills: HTMLElement;
  private readonly time: HTMLElement;
  private readonly progress: HTMLProgressElement;
  private readonly repair: HTMLElement;
  private readonly boss: HTMLElement;
  private readonly bossShield: HTMLProgressElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.status = requireElement(root, '#side-status');
    this.kills = requireElement(root, '#side-kills');
    this.time = requireElement(root, '#side-time');
    this.progress = requireElement(root, '#side-progress', HTMLProgressElement);
    this.repair = requireElement(root, '#side-repair');
    this.boss = requireElement(root, '#side-boss');
    this.bossShield = requireElement(root, '#side-boss-shield', HTMLProgressElement);
  }

  render(state: Snapshot | null): void {
    const side = state?.phase === 'flying' && state.sideShooter;
    this.root.hidden = !side;
    if (!side || !state.stage) return;
    const { age } = state.stage;
    const self = state.players.find(pilot => pilot.id === state.selfId);
    const alive = Boolean(self && pilotCanFly(self));
    this.repair.hidden = !self || self.shield <= 0 || self.shield >= MAX_SHIELD || !state.shieldOrbs.length;
    const closing = age >= SIDE_SECONDS - SIDE_TURN_SECONDS;
    const moreRooms = state.score && state.score.completed + 1 < state.score.roomCount;
    const exitCue = state.contract.format === 'side-shooter' ?
      (moreRooms ? 'gallery.nextRoom' : 'gallery.finalApproach') : 'gallery.returning';
    const status = !alive ? t('gallery.spectating') : closing ? t(exitCue) :
      age < SIDE_TURN_SECONDS ? t('gallery.entering') : t('gallery.live');
    const kills = t('gallery.clearedCount', { count: side.kills });
    const time = secondsLabel(Math.ceil(SIDE_SECONDS - age));
    setText(this.status, status);
    setText(this.kills, kills);
    setText(this.time, time);
    this.progress.value = age;
    const tug = side.enemies.find(enemy => enemy.kind === 'repo-tug');
    this.boss.hidden = !tug;
    if (tug) this.bossShield.value = tug.shield / tug.maxShield;
  }
}
