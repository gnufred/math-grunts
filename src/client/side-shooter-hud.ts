import { MAX_SHIELD, pilotCanFly, pilotDamageScale } from '../shared/model.ts';
import type { Snapshot } from '../shared/model.ts';
import { trackDistance } from '../shared/flight-path.ts';
import { galleryMathStation, GALLERY_MATH_COLOR, GALLERY_MAX_POWER, GALLERY_POWER_DAMAGE, GALLERY_POWER_DOWN_COLOR, GALLERY_POWER_UP_COLOR } from '../shared/gallery-math.ts';
import { SIDE_SECONDS, SIDE_TURN_SECONDS } from '../shared/side-shooter.ts';
import { requireElement } from './dom.ts';
import { numberLabel, secondsLabel, t } from './locale.ts';
import { flightKeyHints } from './control-guide.ts';
import { BOSS_NAME_KEYS } from '../shared/boss-encounters.ts';

export const sideShooterHudMarkup = `
  <section id="side-hud" class="side-hud heavy-panel" aria-label="${t('gallery.blaster')}"
    style="--equation:${GALLERY_MATH_COLOR};--power-up:${GALLERY_POWER_UP_COLOR};--power-down:${GALLERY_POWER_DOWN_COLOR}" hidden>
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
      <strong id="side-power"></strong>
    </div>
    <div id="side-math" class="side-math" hidden>
      <p>${t('gallery.mathChoose')}</p>
      <div class="side-math-choices" role="group" aria-label="${t('gallery.mathChoices')}">
        <span><i aria-hidden="true">▲</i> <b id="side-math-upper"></b></span>
        <span><i aria-hidden="true">▼</i> <b id="side-math-lower"></b></span>
      </div>
    </div>
    <p id="side-math-result" class="side-math-result" role="status" hidden></p>
  </section>`;

const MATH_LOOK_AHEAD = 29;
const MATH_FEEDBACK_SECONDS = 1.65;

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
  private readonly power: HTMLElement;
  private readonly math: HTMLElement;
  private readonly upper: HTMLElement;
  private readonly lower: HTMLElement;
  private readonly mathResult: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.status = requireElement(root, '#side-status');
    this.kills = requireElement(root, '#side-kills');
    this.time = requireElement(root, '#side-time');
    this.progress = requireElement(root, '#side-progress', HTMLProgressElement);
    this.repair = requireElement(root, '#side-repair');
    this.boss = requireElement(root, '#side-boss');
    this.bossShield = requireElement(root, '#side-boss-shield', HTMLProgressElement);
    this.power = requireElement(root, '#side-power');
    this.math = requireElement(root, '#side-math');
    this.upper = requireElement(root, '#side-math-upper');
    this.lower = requireElement(root, '#side-math-lower');
    this.mathResult = requireElement(root, '#side-math-result');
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
    const pilot = side.pilots.find(pilot => pilot.id === state.selfId);
    this.power.hidden = !alive || !pilot;
    if (pilot && self && alive) {
      setText(this.power, t('gallery.mathPower', { level: pilot.power, max: GALLERY_MAX_POWER,
        damage: numberLabel(GALLERY_POWER_DAMAGE[pilot.power] * pilotDamageScale(self.inSpacesuit)) }));
    }
    const rail = trackDistance(state.time, state.track);
    const station = rail + (pilot?.lead ?? 0);
    const row = alive && !closing ? side.mathRows.find(row => galleryMathStation(row.station, rail) - station < MATH_LOOK_AHEAD) : undefined;
    this.math.hidden = !row;
    if (row) {
      setText(this.upper, row.cells[0].text);
      setText(this.lower, row.cells[1].text);
    }
    const result = state.events.findLast(event => event.galleryPickup && event.actorId === state.selfId)?.galleryPickup;
    this.mathResult.hidden = !alive || !result || state.time - result.at >= MATH_FEEDBACK_SECONDS;
    if (result && !this.mathResult.hidden) {
      this.mathResult.dataset.upgrade = String(result.upgrade);
      setText(this.mathResult, t(result.upgrade ? 'gallery.mathUp' : 'gallery.mathDown', { equality: result.equality }));
    }
  }
}
