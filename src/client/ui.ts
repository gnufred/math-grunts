import { BOMB, WEAPONS } from '../game/math.ts';
import { PICKUP_DETAILS } from '../game/pickups.ts';
import { ENEMIES } from '../game/encounter.ts';
import { COURSE_RECORD_VERSION, ROUTE_NAME_KEYS } from '../game/course.ts';
import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { includesMathTunnel } from '../shared/contract-format.ts';
import { CODE_PATTERN } from '../shared/protocol.ts';
import { FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathTier } from '../shared/fast-math.ts';
import { SPACESUIT_DAMAGE_SCALE, clamp, MAX_PILOTS, PILOTS, pilotCanFly, pilotDamageScale, RUN_LIMIT } from '../shared/model.ts';
import type { FlightMode, GameEvent, PickupResult, PlayerView, QuestionView, Snapshot } from '../shared/model.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';
import { BOSS_NAME_KEYS, isMathBoss } from '../shared/boss-encounters.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';
import { pilotHull } from '../shared/ship-roll.ts';
import { APP_VERSION, REPOSITORY_URL } from '../shared/version.ts';
import { LANGUAGES } from '../shared/language.ts';
import { catalogs, createTranslator } from '../shared/i18n/translate.ts';
import { CrewShields } from './crew-shields.ts';
import { CrewReactions, crewReactionMarkup } from './crew-reactions.ts';
import { bombBackblastFor, PICKUP_CUE_MAX_AGE } from './weapon-feedback.ts';
import { pickupIconMarkup } from './pickup-icons.ts';
import { MathReviewPanel } from './math-review.ts';
import { NumberTargetInput } from './number-target.ts';
import { FlightGuide } from './flight-guide.ts';
import { FastMathHud, fastMathLiveMarkup, fastMathPoints, fastMathResultMarkup, fastMathTierName } from './fast-math-hud.ts';
import { ModeRecapHud, modeRecapMarkup } from './mode-recap-hud.ts';
import { CrewBay, crewBayMarkup } from './crew-bay.ts';
import { MagneticHud, magneticHudMarkup } from './magnetic-hud.ts';
import { SideShooterHud, sideShooterHudMarkup } from './side-shooter-hud.ts';
import { ControlGuide, controlsMarkup, flightKeyHints, keyShortcuts, primaryKey } from './control-guide.ts';
import { flightKeyboard } from './keyboard.ts';
import type { VerticalControls } from './vertical-controls.ts';
import { CREW_ROOMS_AVAILABLE, portraitUrl, SITE_BASE } from './site.ts';
import {
  chooseLanguage, language, languageQuery, numberLabel, percentLabel, secondsLabel, singular, storyText, t, timecode, wireLabel,
} from './locale.ts';
import { escapeHtml } from './dom.ts';
import { renderRunDebrief, runDebriefMarkup } from './run-debrief.ts';

export interface UiActions {
  action: (name: string, value?: string) => void;
  answer: (question: number, values: string[]) => boolean;
  continueMathReview: (question: number) => void;
  lane: (index: number) => void;
}

const modes = [
  { action: 'solo', name: t('launch.solo') },
  ...(CREW_ROOMS_AVAILABLE ? [
    { action: 'create', name: t('launch.createCrew') },
    { action: 'join', name: t('launch.joinCrew') },
  ] : []),
];
function previousBest(size: number, autopilots = 0): number | null {
  try {
    const stored = localStorage.getItem(bestTimeKey(size, autopilots));
    const value = stored === null ? 0 : Number(stored);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch { return null; }
}

function saveBest(size: number, autopilots: number, time: number): void {
  try { localStorage.setItem(bestTimeKey(size, autopilots), String(time)); } catch { /* Private sessions can still race. */ }
}

function bestTimeKey(crewSize: number, autopilots: number): string {
  const version = crewSize - autopilots === 1 ? COURSE_RECORD_VERSION.solo : COURSE_RECORD_VERSION.crew;
  const key = `math-grunts:best:course-${version}:${crewSize}`;
  return autopilots > 0 ? `${key}:autopilots-${autopilots}` : key;
}

const contentWarning = `
  <div class="content-warning" role="note">
    <strong>18+</strong>
    <div>
      ${LANGUAGES.map(locale => `<p lang="${locale}">${createTranslator(catalogs[locale])('app.matureWarning')}</p>`).join('')}
    </div>
  </div>`;

function uiTemplate(): string {
  const sourceUrl = import.meta.env.VITE_SOURCE_URL;
  const version = sourceUrl ? `<a class="game-version" href="${escapeHtml(sourceUrl)}">${t('app.source', { version: APP_VERSION })}</a>` :
    `<span class="game-version" aria-label="${t('app.sourceLabel', { version: APP_VERSION })}">v${APP_VERSION}</span>`;
  return `
    <canvas id="world" aria-label="${t('app.tunnelLabel')}"></canvas>
    <div class="screen-tone" aria-hidden="true"></div>
    <div id="damage-tint" aria-hidden="true"></div>
    <header class="masthead">
      <div class="brand"><span class="brand-mark" aria-hidden="true">M<span>G</span></span><span>MATH GRUNTS</span></div>
      <div class="masthead-tools">
        <button type="button" class="icon-button" id="game-menu-trigger" data-action="open-game-menu"
          aria-haspopup="dialog" aria-keyshortcuts="${keyShortcuts('back')}" hidden>${t('app.menu')} ${primaryKey('back')}</button>
        <button data-action="sound" id="sound" class="icon-button" aria-pressed="false" aria-label="${t('audio.mute')}">${t('audio.label')} <b>${t('audio.on')}</b></button>
      </div>
    </header>

    <section id="bay" class="bay" aria-label="${t('launch.title')}">
      <div class="bay-main">
        <div class="bay-title">
          <h1>MATH<br><em>GRUNTS</em></h1>
          <p class="tagline">${t('launch.tagline')}</p>
        </div>
        <div class="mode-deck" role="group" aria-label="${t('launch.title')}">
          ${modes.map(({ action, name }) => `<button type="button" class="mode-card" data-action="${action}">
            <span>${name}</span>${primaryKey('confirm')}
          </button>`).join('')}
        </div>
        ${contentWarning}
      </div>
      <footer class="bay-footer">
        <div class="bay-options">
          <a class="text-button github-star" href="${REPOSITORY_URL}" target="_blank" rel="noopener noreferrer">
            <span class="github-star-mark" aria-hidden="true">★</span> ${t('launch.githubStar')}
            <span class="visually-hidden">(${t('common.opensInNewTab')})</span>
          </a>
          <button type="button" class="text-button" id="bay-controls-help" data-action="show-controls"
            aria-haspopup="dialog" aria-controls="controls-dialog">${t('controls.title')}</button>
          <a class="text-button shipyard-link" href="${SITE_BASE}shipyard/${languageQuery}">${t('app.shipyard')}</a>
          <a class="text-button music-garage-link" href="${SITE_BASE}music-garage/${languageQuery}">${t('music.garage')}</a>
          <label class="language-picker" for="game-language"><span class="visually-hidden">${t('language.label')}</span>
            <select id="game-language">
              ${LANGUAGES.map(locale => `<option value="${locale}" lang="${locale}"${locale === language ? ' selected' : ''}>${createTranslator(catalogs[locale])('language.name')}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="dock-best"><span id="bay-record" hidden><span id="bay-best-label">${t('launch.soloBest')}</span>
          <strong id="bay-best"></strong></span>${version}</div>
      </footer>
    </section>

    <dialog id="join-box" class="join-box heavy-panel" aria-labelledby="join-heading">
      <form id="join-form" novalidate>
        <h2 id="join-heading">${t('launch.joinCrew')}</h2>
        <div id="join-warning" hidden>${contentWarning}</div>
        <label for="crew-code">${t('room.code')}</label>
        <input id="crew-code" name="crew-code" type="text" maxlength="6" autofocus autocomplete="off"
          autocapitalize="characters" spellcheck="false" required placeholder="ABC123" aria-describedby="join-status">
        <p id="join-status" class="join-status" role="status"></p>
        <div class="menu-actions">
          <button type="button" class="text-button" data-action="cancel-join" aria-keyshortcuts="${keyShortcuts('back')}">${t('common.cancel')}</button>
          <button id="join-submit" class="primary" type="submit">${t('launch.joinCrew')}</button>
        </div>
      </form>
    </dialog>

    ${crewBayMarkup}

    <div id="flight" class="flight" hidden>
      ${fastMathLiveMarkup}
      ${modeRecapMarkup}
      <div class="flight-instruments">
        <div class="race-panel heavy-panel">
          <strong id="stage-label">${t('stage.intake')}</strong>
          <span class="race-clock" id="race-clock"><span class="visually-hidden">${t('debrief.flightTime')}</span>
            <time id="race-time" class="race-time">00:00.00</time></span>
          <span id="race-route" class="race-route" hidden></span>
        </div>
        <section id="crew-panel" class="crew-panel heavy-panel" style="--repair:${SHIELD_ORB_COLOR}" aria-label="${t('roster.title')}">
          <div id="crew-shields" class="crew-shields"></div>
          <p id="shield-feedback" class="shield-feedback" role="status"></p>
        </section>
        <aside id="target-card" class="target-card heavy-panel" aria-label="${t('flight.autoTarget')}" hidden>
          <div class="target-head"><strong id="target-name"></strong><span id="target-status"></span></div>
          <div class="target-track"><span id="target-fill"></span></div>
        </aside>
        <p id="incoming" class="incoming" role="status" hidden></p>
        <div class="flight-reports" id="flight-reports">
          <aside class="left-stack">
            <div id="loadout" class="loadout heavy-panel" aria-label="${t('weapon.yourWeapon')}">
              <div id="weapon-label" class="weapon-label"></div>
              <p id="weapon-stats" class="weapon-stats"></p>
              <p id="pickup-feedback" class="pickup-feedback" role="status"></p>
              <button id="bomb-control" class="bomb-control" type="button" data-action="arm" aria-describedby="bomb-risk"
                aria-keyshortcuts="${keyShortcuts('bomb')}" hidden>${t('weapon.armBomb')} ${primaryKey('bomb')}</button>
              <p id="bomb-risk" class="bomb-risk" hidden></p>
            </div>
            <p id="flight-feedback" class="flight-feedback" aria-live="polite"></p>
            <p id="bomb-backblast" class="flight-feedback" data-bad="true" role="status" hidden></p>
          </aside>
        </div>
      </div>

      <div id="stage-guide" class="stage-guide" hidden></div>
      ${magneticHudMarkup}
      ${sideShooterHudMarkup}
      <div class="flight-keys">${flightKeyHints('math-tunnel')}</div>
      <div id="touch-control" class="touch-control" role="group" aria-label="${t('controls.flight')}">
        <button type="button" data-roll="left" aria-label="${t('controls.rollLeft')}" aria-keyshortcuts="${keyShortcuts('rollLeft')}">↶ ${t('controls.roll')}</button>
        <button type="button" data-steer-x="-1" aria-label="${t('controls.steerLeft')}" aria-keyshortcuts="${keyShortcuts('steerLeft')}">◀</button>
        <button type="button" id="touch-down" data-steer-y="-1" aria-label="${t('controls.steerDown')}">
          <span id="touch-down-arrow" class="touch-flight">▼</span><span class="touch-race">${t('controls.brake')}</span>
        </button>
        <button type="button" id="touch-up" data-steer-y="1" aria-label="${t('controls.steerUp')}">
          <span id="touch-up-arrow" class="touch-flight">▲</span><span class="touch-race">${t('controls.boost')}</span>
        </button>
        <button type="button" data-steer-x="1" aria-label="${t('controls.steerRight')}" aria-keyshortcuts="${keyShortcuts('steerRight')}">▶</button>
        <button type="button" data-roll="right" aria-label="${t('controls.rollRight')}" aria-keyshortcuts="${keyShortcuts('rollRight')}">${t('controls.roll')} ↷</button>
        <button type="button" id="touch-fire" class="touch-fire" aria-label="${t('controls.holdFire')}"
          aria-keyshortcuts="${keyShortcuts('blaster')}" hidden>${t('controls.fire')}</button>
      </div>
    </div>

    <section id="math" class="math heavy-panel" aria-label="${t('math.console')}" hidden>
      <div id="math-prompt">
        <div class="math-header">
          <span id="math-weapon"></span>
          <div class="math-readout"><span id="math-damage"></span><strong id="math-time" class="math-time"></strong></div>
        </div>
        <div class="math-timer-track"><div id="math-fill" class="math-timer"></div></div>
        <form id="math-form" autocomplete="off">
          <div id="equations" class="equations"></div>
          <button id="math-submit" class="primary" type="submit" aria-keyshortcuts="${keyShortcuts('submitMath')}">
            <span id="math-submit-label">${t('controls.fire')}</span> ${primaryKey('submitMath')}
          </button>
        </form>
        <div class="math-details">
          <strong id="math-skill"></strong>
          <div id="math-example" class="math-example" hidden><span>${t('math.example')}</span><strong id="example-expression"></strong></div>
        </div>
        <div class="math-guidance"><p id="hint"></p><p id="math-next" hidden></p></div>
      </div>
    </section>
    <section id="math-review" class="math-review heavy-panel" role="dialog" aria-labelledby="math-review-title" aria-describedby="math-review-outcome" hidden></section>

    <section id="dialogue" class="dialogue heavy-panel" aria-label="${t('comms.ariaLabel')}" hidden>
      <img id="talk-portrait" alt="">
      <div class="talk-content">
        <div class="talk-header"><strong id="talk-speaker"></strong></div>
        <p id="talk-line" aria-live="polite"></p>
        <button id="talk-advance" data-action="advance" class="text-button" type="button"
          aria-keyshortcuts="${keyShortcuts('continue')}">${t('common.continue')} ${primaryKey('continue')}</button>
      </div>
    </section>

    <aside id="boss-intro" class="dialogue boss-intro heavy-panel" aria-live="polite" hidden>
      <img id="boss-portrait" alt="">
      <div class="talk-content">
        <div class="talk-header"><strong id="boss-name"></strong><span id="boss-speaker"></span></div>
        <p id="boss-line"></p>
      </div>
    </aside>
    ${crewReactionMarkup}
    <aside id="pause-indicator" class="pause-indicator heavy-panel" role="status" hidden>
      <strong>${t('pause.paused')}</strong>
      <p id="pause-note"></p>
    </aside>
    <dialog id="game-menu" class="game-menu heavy-panel" aria-labelledby="game-menu-title" aria-describedby="game-menu-status">
      <h2 id="game-menu-title">${t('pause.menu')}</h2>
      <p id="game-menu-status" role="status" hidden></p>
      <button type="button" class="primary" id="game-menu-resume" data-action="close-game-menu" autofocus
        aria-keyshortcuts="${keyShortcuts('back')}"><span id="game-menu-back">${t('pause.backToGame')}</span> ${primaryKey('back')}</button>
      <button type="button" class="text-button" id="game-menu-pause" data-action="toggle-pause" hidden>${t('pause.pauseGame')}</button>
      <button type="button" class="text-button" id="game-controls-help" data-action="show-controls"
        aria-haspopup="dialog" aria-controls="controls-dialog">${t('controls.title')}</button>
      <button type="button" class="text-button menu-exit" data-action="leave">${t('pause.returnToMenu')}</button>
    </dialog>
    ${controlsMarkup}

    <p id="breakup-status" class="visually-hidden" role="status"></p>
    ${runDebriefMarkup}
    ${fastMathResultMarkup}

    <div id="notice" class="notice" role="status" hidden></div>`;
}

export class CockpitUI {
  private readonly root: HTMLElement;
  private readonly actions: UiActions;
  private readonly verticalControls: VerticalControls;
  private readonly elements = new Map<string, HTMLElement>();
  private readonly launchCards: HTMLButtonElement[];
  private readonly mathReview: MathReviewPanel;
  private readonly flightGuide: FlightGuide;
  private readonly fastMathHud: FastMathHud;
  private readonly modeRecapHud: ModeRecapHud;
  private readonly crewBay: CrewBay;
  private readonly crewShields: CrewShields;
  private readonly crewReactions: CrewReactions;
  private readonly magneticHud: MagneticHud;
  private readonly sideHud: SideShooterHud;
  private readonly controls: ControlGuide;
  private state: Snapshot | null = null;
  private updatedAt = 0;
  private shownTime = 0;
  private selected = 0;
  private questionId: number | null = null;
  private answerPending = false;
  private numberTarget: NumberTargetInput | null = null;
  private lastAnswer: HTMLInputElement | null = null;
  private dialogueId: number | null = null;
  private resultId: string | null = null;
  private resultReviewOpen = false;
  private previousRun: string | null = null;
  private lastEvent = 0;
  private feedbackUntil = 0;
  private pickupUntil = 0;
  private backblastUntil = 0;
  private noticeTimer = 0;

  constructor(root: HTMLElement, actions: UiActions, verticalControls: VerticalControls) {
    this.root = root;
    this.actions = actions;
    this.verticalControls = verticalControls;
    root.className = 'cockpit';
    root.innerHTML = uiTemplate();
    root.querySelectorAll<HTMLElement>('[id]').forEach(element => this.elements.set(element.id, element));
    this.launchCards = [...this.get('bay').querySelectorAll<HTMLButtonElement>('.mode-card')];
    const languagePicker = this.get('game-language', HTMLSelectElement);
    languagePicker.addEventListener('change', () => {
      if (this.bayVisible) chooseLanguage(languagePicker.value);
    });
    this.mathReview = new MathReviewPanel(this.get('math-review'), actions.continueMathReview);
    this.flightGuide = new FlightGuide(this.get('stage-guide'));
    this.fastMathHud = new FastMathHud(this.get('fast-math-live'), this.get('fast-math-result'));
    this.modeRecapHud = new ModeRecapHud(this.get('mode-recap'), this.get('mode-recap-content'));
    this.crewBay = new CrewBay(this.get('lobby'), actions.action);
    this.crewShields = new CrewShields(this.get('crew-shields'));
    this.crewReactions = new CrewReactions(this.get('crew-reaction'));
    this.magneticHud = new MagneticHud(this.get('magnetic-hud'));
    this.sideHud = new SideShooterHud(this.get('side-hud'));
    this.controls = new ControlGuide(this.get('controls-dialog', HTMLDialogElement), verticalControls,
      () => { this.renderVerticalTouchControls(this.state?.flightMode ?? 'math-tunnel'); });
    this.get('game-menu', HTMLDialogElement).addEventListener('cancel', event => {
      event.preventDefault();
      this.actions.action('close-game-menu');
    });
    for (const id of ['result-review', 'fast-math-review']) {
      this.get(id).addEventListener('click', () => {
        if (!this.state?.mathReview || !this.resultVisible) return;
        this.resultReviewOpen = true;
        this.render(this.state);
      });
    }
    root.addEventListener('pointerdown', event => {
      if (this.questionId !== null && !this.gameMenuVisible && !this.controlsVisible &&
          event.target instanceof Element && !event.target.closest('input, button, label')) {
        event.preventDefault();
      }
    });
    root.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (target instanceof HTMLElement && target.dataset.action) {
        this.actions.action(target.dataset.action, target.dataset.value);
      }
      this.keepAnswerFocus();
    });
    this.launchCards.forEach((card, index) => {
      card.addEventListener('pointerenter', () => { this.setLane(index); });
      card.addEventListener('focus', () => { this.setLane(index); });
    });
    const code = this.get('crew-code', HTMLInputElement);
    const join = this.get('join-box', HTMLDialogElement);
    join.addEventListener('cancel', event => {
      event.preventDefault();
      this.actions.action('cancel-join');
    });
    code.addEventListener('input', () => {
      code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      code.removeAttribute('aria-invalid');
      if (this.get('join-status').dataset.error === 'true') this.status('');
    });
    this.get('join-form', HTMLFormElement).addEventListener('submit', event => {
      event.preventDefault();
      const submit = this.get('join-submit', HTMLButtonElement);
      if (submit.disabled) return;
      if (!CODE_PATTERN.test(code.value)) {
        code.setAttribute('aria-invalid', 'true');
        this.status(t('room.codeRequired'), true);
        code.focus();
        return;
      }
      submit.disabled = true;
      this.actions.action('submit-join', code.value);
    });
    this.get('math-form', HTMLFormElement).addEventListener('submit', event => {
      event.preventDefault();
      if (this.gameMenuVisible || this.state?.paused) return;
      const question = this.questionId;
      const fire = this.get('math-submit', HTMLButtonElement);
      if (question === null || fire.disabled) return;
      const values = this.numberTarget ? this.numberTarget.values :
        [...this.get('equations').querySelectorAll('input')].map(input => input.value);
      if (!values) return;
      // Solo can already have rendered the next state before sending returns.
      if (this.actions.answer(question, values) && this.questionId === question) {
        this.answerPending = true;
        this.updateMathSubmit();
      }
    });
    this.get('equations').addEventListener('focusin', event => {
      if (event.target instanceof HTMLInputElement) this.lastAnswer = event.target;
    });
    this.get('debrief-show-route').addEventListener('click', () => {
      const heading = this.get('result-route-title');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
    // Clicks on the scene can blur an input without focusing another element.
    // Restore after the click, and recover focus from other controls or a tab
    // switch. Bomb fields keep their selection until the player tabs or clicks one.
    document.addEventListener('focusin', () => {
      queueMicrotask(() => { this.keepAnswerFocus(); });
    });
    window.addEventListener('focus', () => { this.keepAnswerFocus(); });
    this.setLane(0);
    this.render(null);
  }

  get(id: string): HTMLElement;
  get<T extends HTMLElement>(id: string, type: new () => T): T;
  get(id: string, type: new () => HTMLElement = HTMLElement): HTMLElement {
    const element = this.elements.get(id);
    if (!(element instanceof type)) throw new Error(`Expected ${type.name} at cockpit element #${id}`);
    return element;
  }

  get bayVisible(): boolean { return !this.get('bay').hidden && !this.joinVisible; }
  get joinVisible(): boolean { return this.get('join-box', HTMLDialogElement).open; }
  get canOpenGameMenu(): boolean { return this.state?.phase === 'flying' || this.state?.phase === 'dialogue'; }
  get gameMenuVisible(): boolean { return this.get('game-menu', HTMLDialogElement).open; }
  get controlsVisible(): boolean { return this.controls.open; }
  get crewDossierVisible(): boolean { return this.crewBay.dossierOpen; }
  get mathReviewVisible(): boolean { return this.mathReview.visible; }
  get resultVisible(): boolean { return !this.get('result').hidden || this.fastMathHud.resultVisible; }

  continueMathReview(): void { this.mathReview.continue(); }
  closeCrewDossier(): void { this.crewBay.closeDossier(); }

  showControls(): void {
    if (this.bayVisible || this.gameMenuVisible) this.controls.show(this.state?.flightMode ?? 'math-tunnel');
  }

  hideControls(): void { this.controls.close(); }

  cycleAnswerFocus(step: -1 | 1): boolean {
    if (this.questionId === null) return false;
    const inputs = [...this.get('equations').querySelectorAll('input')];
    if (!inputs.length) return false;
    const index = inputs.indexOf(this.lastAnswer ?? inputs[0]);
    inputs[(index + step + inputs.length) % inputs.length].focus({ preventScroll: true });
    return true;
  }

  showGameMenu(): void {
    if (!this.canOpenGameMenu || this.gameMenuVisible) return;
    this.get('game-menu', HTMLDialogElement).showModal();
    this.get('pause-indicator').hidden = true;
    const pause = this.get('game-menu-pause');
    if (this.state?.paused && !pause.hidden) pause.focus();
  }

  hideGameMenu(): void {
    if (!this.gameMenuVisible) return;
    this.hideControls();
    this.get('game-menu', HTMLDialogElement).close();
    this.get('pause-indicator').hidden = !this.state?.paused;
    this.restoreFlightFocus();
  }

  allowAnswerRetry(): void {
    // A resumed socket can bring back the same question with the same input.
    this.answerPending = false;
    this.updateMathSubmit();
  }

  chooseNumberTile(tile: number): void {
    if (!this.numberTarget || this.answerPending || this.gameMenuVisible || this.controlsVisible || this.state?.paused) return;
    this.numberTarget.toggle(tile);
    this.updateMathSubmit();
  }

  private updateMathSubmit(): void {
    this.get('math-submit', HTMLButtonElement).disabled = this.answerPending || Boolean(this.numberTarget && !this.numberTarget.values);
  }

  private setText(id: string, value: string): void {
    const element = this.get(id);
    if (element.textContent !== value) element.textContent = value;
  }

  setLane(index: number): void {
    this.selected = clamp(index, 0, modes.length - 1);
    this.launchCards.forEach((card, index) => { card.dataset.selected = String(index === this.selected); });
    this.actions.lane(this.selected);
  }

  shiftLane(direction: number): void {
    this.setLane(this.selected + direction);
    this.launchCards[this.selected].focus({ preventScroll: true });
  }
  chooseLane(): void { this.actions.action(modes[this.selected].action); }

  showJoin(code = ''): void {
    if (this.joinVisible) return;
    this.get('join-warning').hidden = !code;
    const field = this.get('crew-code', HTMLInputElement);
    if (code) field.value = code;
    field.removeAttribute('aria-invalid');
    this.get('join-submit', HTMLButtonElement).disabled = false;
    this.get('join-box', HTMLDialogElement).showModal();
    this.status('');
    field.focus();
  }

  hideJoin(): void {
    this.get('join-box', HTMLDialogElement).close();
    if (this.bayVisible) this.launchCards.find(card => card.dataset.action === 'join')?.focus({ preventScroll: true });
  }

  status(message: string, error = false): void {
    if (this.joinVisible) {
      this.setText('join-status', message);
      this.get('join-status').dataset.error = String(error);
      if (error || !message) this.get('join-submit', HTMLButtonElement).disabled = false;
      return;
    }
    const notice = this.get('notice');
    window.clearTimeout(this.noticeTimer);
    notice.hidden = !message;
    notice.textContent = message;
    notice.dataset.error = String(error);
    if (error) this.noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 5000);
  }

  setMuted(muted: boolean): void {
    const button = this.get('sound');
    button.setAttribute('aria-pressed', String(muted));
    button.setAttribute('aria-label', muted ? t('audio.unmute') : t('audio.mute'));
    button.innerHTML = `${t('audio.label')} <b>${t(muted ? 'audio.off' : 'audio.on')}</b>`;
  }

  render(state: Snapshot | null, showingBreakup = false): void {
    const previous = this.state;
    const wasPaused = previous?.paused;
    const enteringCrewBay = state?.phase === 'lobby' && (previous?.phase !== 'lobby' || previous.code !== state.code);
    const coasting = Boolean(state?.modeRecap);
    const clockChanged = previous?.runId !== state?.runId || previous?.phase !== state?.phase ||
      wasPaused !== state?.paused || Boolean(previous?.modeRecap) !== coasting;
    if (clockChanged || previous?.time !== state?.time) this.updatedAt = performance.now();
    if (clockChanged) this.shownTime = state?.time ?? 0;
    if (previous?.runId !== state?.runId || !state?.mathReview) this.resultReviewOpen = false;
    const self = state?.players.find(player => player.id === state.selfId);
    if (self?.inSpacesuit && !previous?.players.some(player => player.id === self.id && player.inSpacesuit)) this.clearPickup();
    this.state = state;
    const phase = state?.phase ?? 'bay';
    let view = phase === 'lobby' ? 'lobby' : 'bay';
    if (phase === 'flying' || phase === 'dialogue') view = 'flight';
    if (phase === 'won' || phase === 'lost') view = 'result';
    if (showingBreakup) view = 'wreck';
    this.root.dataset.view = view;
    this.root.dataset.phase = phase;
    this.root.dataset.stage = state?.stage?.id ?? '';
    this.root.dataset.stageKind = state?.stage?.kind ?? '';
    this.root.dataset.flightMode = state?.flightMode ?? '';
    this.root.dataset.modeRecap = String(coasting);
    this.root.dataset.run = state?.runId ?? '';
    this.root.dataset.time = String(state?.time ?? 0);
    this.renderGameMenu(state);
    const magnetic = phase === 'flying' ? state?.magneticRace?.phase ?? '' : '';
    if (this.root.dataset.magnetic !== magnetic) this.root.dataset.magnetic = magnetic;
    if (previous?.flightMode !== state?.flightMode) this.renderVerticalTouchControls(state?.flightMode ?? 'math-tunnel');
    this.get('bay').hidden = view !== 'bay';
    if (view !== 'bay' && !this.gameMenuVisible) this.hideControls();
    if (view !== 'lobby') this.crewBay.closeDossier();
    this.get('lobby').hidden = view !== 'lobby';
    this.get('flight').hidden = view !== 'flight';
    const comms = this.get('crew-reaction');
    const reports = this.get('flight-reports');
    if (view === 'flight' && !state?.fastMath) {
      if (comms.parentElement !== reports) reports.append(comms);
    } else if (comms.parentElement !== this.root) this.get('pause-indicator').before(comms);
    if (view !== 'bay' && this.joinVisible) this.hideJoin();

    if (view === 'bay') {
      const crewBest = previousBest(MAX_PILOTS, MAX_PILOTS - 1);
      const best = crewBest ?? previousBest(1);
      this.setText('bay-best-label', t(crewBest === null ? 'launch.soloBest' : 'launch.autopilotBest'));
      this.get('bay-record').hidden = best === null;
      this.setText('bay-best', best === null ? '' : timecode(best));
    }
    if (state && view === 'lobby') {
      this.crewBay.render(state);
      if (enteringCrewBay) this.crewBay.enter();
    }
    if (state && !state.fastMath && view === 'flight') this.renderFlight(state);
    else this.flightGuide.hide();
    this.setText('breakup-status', showingBreakup ? t('flight.shipDestroyed') : '');
    this.magneticHud.render(view === 'flight' ? state : null);
    this.sideHud.render(view === 'flight' ? state : null);
    this.renderEvents(state);
    const question = view === 'flight' && phase === 'flying' && !coasting &&
      (state?.flightMode === 'math-tunnel' || state?.fastMath) ? state.question : null;
    this.renderMath(question, self?.inSpacesuit ?? false, state?.fastMath ? state.fastMathTier : undefined);
    this.renderDialogue(view === 'flight' ? state : null);
    this.renderMathReview(showingBreakup || state?.bossIntro || coasting ? null : state);
    this.renderBossIntro(view === 'flight' ? state : null);
    const resultPanel = this.get('result');
    const showResults = view === 'result' && !this.mathReviewVisible;
    const showSalvageResult = showResults && !state?.fastMath;
    const revealResult = resultPanel.hidden && showSalvageResult;
    resultPanel.hidden = !showSalvageResult;
    if (state && showSalvageResult) this.renderResult(state);
    this.fastMathHud.render(state, view === 'flight' && !coasting, showResults);
    this.modeRecapHud.render(view === 'flight' ? state : null);
    if (revealResult) resultPanel.focus({ preventScroll: true });
    if (wasPaused && !state?.paused && view === 'flight') this.restoreFlightFocus();
  }

  private renderVerticalTouchControls(mode: FlightMode): void {
    if (mode === 'fast-math') return;
    const magnetic = mode === 'magnetic-sprint';
    const inverted = this.verticalControls.isInverted(mode);
    const [down, up] = flightKeyboard[mode].vertical;
    const lower = this.get('touch-down');
    lower.setAttribute('aria-label', t(magnetic ? 'controls.brake' : inverted ? 'controls.steerUp' : 'controls.steerDown'));
    lower.setAttribute('aria-keyshortcuts', keyShortcuts(down));
    const upper = this.get('touch-up');
    upper.setAttribute('aria-label', t(magnetic ? 'controls.boost' : inverted ? 'controls.steerDown' : 'controls.steerUp'));
    upper.setAttribute('aria-keyshortcuts', keyShortcuts(up));
    this.setText('touch-down-arrow', inverted ? '▲' : '▼');
    this.setText('touch-up-arrow', inverted ? '▼' : '▲');
  }

  private renderGameMenu(state: Snapshot | null): void {
    const active = this.canOpenGameMenu;
    const paused = active && Boolean(state?.paused);
    this.get('game-menu-trigger').hidden = !active;
    if (!active && this.gameMenuVisible) {
      this.hideControls();
      this.get('game-menu', HTMLDialogElement).close();
    }
    for (const id of ['flight', 'math', 'math-review', 'dialogue']) this.get(id).inert = paused;

    const leader = state?.players.find(player => player.id === state.leaderId && player.connected && pilotCanFly(player));
    const canPause = active && !state?.fastMath && Boolean(leader && leader.id === state?.selfId);
    const pause = this.get('game-menu-pause');
    const resume = this.get('game-menu-resume');
    pause.hidden = !canPause;
    const pauseIsPrimary = paused && canPause;
    pause.classList.toggle('primary', pauseIsPrimary);
    pause.classList.toggle('text-button', !pauseIsPrimary);
    resume.classList.toggle('primary', !pauseIsPrimary);
    resume.classList.toggle('text-button', pauseIsPrimary);
    this.setText('game-menu-pause', paused ? t('pause.resumeGame') : t('pause.pauseGame'));
    this.setText('game-menu-back', paused ? t('pause.closeMenu') : t('pause.backToGame'));
    const note = leader ? t('pause.leaderCanResume', { name: PILOTS[leader.pilot].name }) : t('pause.waitingForLeader');
    this.get('pause-indicator').hidden = !paused || this.gameMenuVisible;
    this.setText('pause-note', paused ? (canPause ? t('pause.openToResume') : note) : '');
    const status = paused ? (canPause ? t('pause.runPaused') : note) : active ?
      (state?.fastMath ? t('fastMath.menuLive') : state?.online ? t('pause.crewInFlight') : t('pause.soloInFlight')) : '';
    this.get('game-menu-status').hidden = !status;
    this.setText('game-menu-status', status);
  }

  frame(now: number): void {
    const state = this.state;
    if (!state) return;
    if (state.phase === 'lobby') {
      this.crewBay.draw(now);
      return;
    }
    const advancing = state.phase === 'flying' && !state.paused && !state.bossIntro && !state.modeRecap;
    const estimate = state.time + clamp((now - this.updatedAt) / 1000, 0, 0.1);
    // Steering and answer acknowledgements can repeat a simulation timestamp.
    // Interpolate between ticks without stepping the visible clock backward.
    this.shownTime = advancing ? Math.max(this.shownTime, estimate) : state.time;
    const time = this.shownTime;
    if (state.fastMath) this.fastMathHud.frame(time);
    else if (!this.get('flight').hidden) this.setText('race-time', timecode(Math.min(time, RUN_LIMIT)));
    const question = state.question;
    if (question && !this.get('math').hidden) {
      const left = Math.max(0, question.deadline - time);
      this.get('math-fill').style.setProperty('--time-left', String(clamp(left / (question.deadline - question.openedAt), 0, 1)));
      this.setText('math-time', secondsLabel(left, 1));
      const math = this.get('math');
      const urgent = String(left < 2);
      if (math.dataset.urgent !== urgent) math.dataset.urgent = urgent;
    }
    if (this.feedbackUntil && now > this.feedbackUntil) {
      this.get('flight-feedback').textContent = '';
      this.feedbackUntil = 0;
    }
    if (this.pickupUntil && now >= this.pickupUntil) this.clearPickup();
    if (this.backblastUntil && now >= this.backblastUntil) this.clearBackblast();
    this.crewReactions.frame(now, state.result?.reason === 'wipe');
  }

  private renderFlight(state: Snapshot): void {
    const self = state.players.find(player => player.id === state.selfId);
    if (!self) return;
    const stage = state.stage ? wireLabel(state.stage.label) : t('stage.intake');
    const canFly = pilotCanFly(self);
    const side = state.flightMode === 'side-shooter';
    this.setText('stage-label', stage);
    const contractTimer = includesMathTunnel(state.contract.format);
    this.get('race-clock').hidden = !contractTimer && state.flightMode !== 'math-tunnel';
    let routeInfo = contractTimer && state.time >= RUN_LIMIT - 15 && !state.modeRecap ?
      t('flight.cutoffSoon', { seconds: Math.max(0, Math.ceil(RUN_LIMIT - state.time)) }) : '';
    if (!canFly) routeInfo = t('flight.spectating');
    else if (state.phase === 'dialogue') routeInfo = t('flight.commsClockHeld');
    else if (self.inSpacesuit) {
      const percent = percentLabel(SPACESUIT_DAMAGE_SCALE);
      routeInfo = state.flightMode === 'math-tunnel' ? t('roster.mathSuit', { percent }) :
        side ? t('roster.gallerySuit', { percent }) : t('roster.sprintSuit');
    } else if (state.stage?.id === 'intake') routeInfo = t('flight.firstObjective');
    this.setText('race-route', routeInfo);
    this.get('race-route').hidden = !routeInfo;
    this.get('race-route').dataset.spacesuit = String(self.inSpacesuit);
    this.root.dataset.shield = String(self.shield);
    const fire = this.get('touch-fire', HTMLButtonElement);
    fire.hidden = !side || Boolean(state.modeRecap);
    this.get('touch-control').hidden = !canFly || !self.connected;
    fire.disabled = state.paused;
    const weapon = WEAPONS[self.weapon];
    const weaponLabel = this.get('weapon-label');
    const weaponText = t('weapon.rankName', { rank: self.weapon, name: t(weapon.nameKey) });
    if (weaponLabel.textContent !== weaponText) {
      weaponLabel.innerHTML = `${pickupIconMarkup(self.weapon)}<span>${weaponText}</span>`;
      weaponLabel.style.setProperty('--rank', weapon.color);
    }
    const scale = pilotDamageScale(self.inSpacesuit);
    const damage = t('weapon.hitDamage', { damage: numberLabel(weapon.damage * scale) });
    this.setText('weapon-stats', damage);
    const bomb = this.get('bomb-control', HTMLButtonElement);
    bomb.hidden = !self.bomb;
    bomb.disabled = !canFly || state.phase !== 'flying' || Boolean(state.mathReview);
    this.get('bomb-risk').hidden = !self.bomb;
    if (self.bomb) this.setText('bomb-risk', t('weapon.bombStats', {
      damage: numberLabel(BOMB.damage * scale), backblast: numberLabel(BOMB.backblast * scale),
    }));
    const bombText = self.armed ? t('weapon.bombArmed') : t('weapon.armBomb');
    if (bomb.dataset.label !== bombText) {
      bomb.dataset.label = bombText;
      bomb.innerHTML = `${pickupIconMarkup('bomb')}<span>${bombText}</span>${primaryKey('bomb')}`;
    }
    this.crewShields.render(state);
    this.renderTarget(state, self);
    if (state.flightMode !== 'math-tunnel' || !canFly || state.modeRecap) this.flightGuide.hide();
    else this.flightGuide.render(state, self);
  }

  private mineAhead(state: Snapshot, pilotTime: number): boolean {
    const race = state.magneticRace;
    if (race) {
      const racer = race.racers.find(entry => entry.id === state.selfId);
      return Boolean(racer && race.phase !== 'regroup' && state.track.magnetic?.obstacles.some(obstacle =>
        obstacle.kind === 'mine' && obstacle.distance >= racer.distance - 2 && obstacle.distance <= racer.distance + 90));
    }
    return state.debris.some(obstacle => obstacle.kind === 'mine' && obstacle.at >= pilotTime - 0.14 && obstacle.at <= pilotTime + 1.9);
  }

  private renderTarget(state: Snapshot, self: PlayerView): void {
    const enemy = state.enemies.find(target => target.id === state.question?.targetId) ??
      state.enemies.find(target => target.targetIds.includes(self.id)) ?? state.enemies.at(0);
    const root = this.get('target-card');
    root.hidden = !enemy || state.phase !== 'flying' || Boolean(state.bossIntro);
    if (enemy) {
      const boss = isMathBoss(enemy.kind);
      this.setText('target-name', t(ENEMIES[enemy.kind].nameKey));
      this.get('target-fill').style.setProperty('--shield', String(enemy.shield / enemy.maxShield));
      const shields = t('flight.shieldAmount', { shield: numberLabel(enemy.shield), max: numberLabel(enemy.maxShield) });
      this.setText('target-status', boss ? t('boss.armorPhase', { phase: enemy.phase }) : shields);
    }
    const warning = state.enemies.some(target => target.targetIds.includes(self.id) && target.attackingIn <= 1.4);
    // The gallery's arrows move a pilot along the rail. Use that pilot's
    // lead when estimating which fixed obstacle is still ahead.
    const lead = state.sideShooter?.pilots.find(pose => pose.id === self.id)?.lead ?? 0;
    const pilotTime = state.time + lead / FORWARD_SPEED;
    const protectedSuit = self.inSpacesuit && state.flightMode === 'math-tunnel';
    const hull = pilotHull(self.inSpacesuit);
    const obstacle = protectedSuit ? undefined : state.debris.find(object => {
      if (object.kind === 'mine') return false;
      const secondsAhead = object.at - pilotTime;
      if (object.kind === 'roll-gate') return secondsAhead >= -0.15 && secondsAhead <= 2.1;
      if (secondsAhead < 0 || secondsAhead > 1.7) return false;
      const size = obstacleHalfSize(object);
      return Math.abs(object.x - self.x) <= size.x + hull.x && Math.abs(object.y - self.y) <= size.y + hull.y;
    });
    const incoming = this.get('incoming');
    const mine = !protectedSuit && this.mineAhead(state, pilotTime);
    let cue = '';
    if (mine) cue = t(self.inSpacesuit ? 'hazard.suitMines' : 'hazard.lethalMines');
    else if (warning) cue = t('flight.incomingFire');
    else if (obstacle?.kind === 'roll-gate') cue = t('hazard.rollGap');
    else if (obstacle?.kind === 'beam') cue = obstacle.y > 1.5 ? t('hazard.duckBarrier') : t('hazard.climbBarrier');
    else if (obstacle?.kind === 'pillar') cue = t('hazard.avoidPillar');
    else if (obstacle?.kind === 'canister') cue = obstacle.y > 1 ? t('hazard.duckCanister') : t('hazard.climbCanister');
    else if (obstacle) cue = t('hazard.debris');
    incoming.hidden = state.phase !== 'flying' || Boolean(state.bossIntro) || !pilotCanFly(self) || !cue;
    incoming.dataset.mine = mine ? 'true' : '';
    if (incoming.textContent !== cue) incoming.textContent = cue;
  }

  private renderMath(question: QuestionView | null, inSpacesuit: boolean, tier?: FastMathTier): void {
    const box = this.get('math');
    box.hidden = !question;
    this.get('math-prompt').hidden = !question;
    if (!question) {
      this.questionId = null;
      this.answerPending = false;
      this.numberTarget = null;
      this.lastAnswer = null;
      return;
    }
    const isBomb = question.weapon === 'bomb';
    const weapon = question.weapon === 'bomb' ? BOMB : WEAPONS[question.weapon];
    const scale = pilotDamageScale(inSpacesuit);
    this.setText('math-damage', tier ? fastMathPoints(FAST_MATH_TIERS[tier].points) :
      t(isBomb ? 'weapon.bombDamage' : 'weapon.hitDamage', { damage: numberLabel(weapon.damage * scale) }));
    this.setText('hint', question.numberTarget ? t('fastMath.targetHint') :
      isBomb ? t('math.bombHint', { points: numberLabel(BOMB.backblast * scale) }) :
        question.lesson?.example && question.lesson.skill !== 'two-numbers' ? wireLabel(question.hint) : '');
    // Keep an open answer and its focus through mid-question ejection.
    if (this.questionId === question.id) return;
    this.questionId = question.id;
    this.answerPending = false;
    box.style.setProperty('--rank', weapon.color);
    box.dataset.bomb = String(isBomb);
    const title = tier ? fastMathTierName(tier) :
      isBomb ? t('math.bombArmed') : t('weapon.rankName', { rank: question.weapon, name: t(weapon.nameKey) });
    this.get('math-weapon').innerHTML = `${tier ? '' : pickupIconMarkup(question.weapon)}<span>${title}</span>`;
    this.get('math-skill').textContent = question.numberTarget ? t('fastMath.makeTarget') :
      question.lesson ? wireLabel(question.lesson.label) : '';
    this.get('math-skill').hidden = !question.lesson && !question.numberTarget;
    const example = question.lesson?.example;
    this.get('math-example').hidden = !example;
    this.get('example-expression').textContent = example ?? '';
    const next = question.lesson?.next;
    this.get('math-next').hidden = !next;
    this.get('math-next').textContent = next ? t(singular(next.correctNeeded) ? 'math.nextLesson.one' :
      'math.nextLesson.other', { count: next.correctNeeded, lesson: wireLabel(next.label) }) : '';
    this.setText('math-submit-label', isBomb ? t('math.detonate') : t('controls.fire'));
    const equations = this.get('equations');
    this.numberTarget = question.numberTarget ?
      new NumberTargetInput(question.numberTarget, tile => { this.chooseNumberTile(tile); }) : null;
    if (this.numberTarget) equations.replaceChildren(this.numberTarget.element);
    else equations.innerHTML = question.expressions.map((expression, index) => {
      const label = isBomb ? t('math.numberedAnswer', { number: index + 1 }) : t('math.answer');
      return `<label class="equation"><span id="expression-${index}" class="expression">${escapeHtml(expression)}</span>
        <span class="equals" aria-hidden="true">=</span><input aria-label="${label}" aria-describedby="expression-${index} hint" type="text" inputmode="numeric" maxlength="10" autocomplete="off" spellcheck="false" required placeholder="?"></label>`;
    }).join('');
    this.lastAnswer = equations.querySelector('input');
    this.updateMathSubmit();
    this.keepAnswerFocus();
  }

  private keepAnswerFocus(): void {
    if (this.gameMenuVisible || this.controlsVisible || this.state?.paused) return;
    if (this.numberTarget && !this.get('math-form').contains(document.activeElement)) this.numberTarget.focus();
    if (this.questionId !== null && this.lastAnswer?.isConnected && document.activeElement !== this.lastAnswer) {
      this.lastAnswer.focus({ preventScroll: true });
    }
  }

  private restoreFlightFocus(): void {
    if (this.gameMenuVisible || this.controlsVisible || this.state?.paused) return;
    if (this.mathReviewVisible) this.get('math-review-title').focus({ preventScroll: true });
    else this.keepAnswerFocus();
  }

  private renderMathReview(state: Snapshot | null): void {
    const review = state?.mathReview ?? null;
    if (state?.phase === 'won' || state?.phase === 'lost') {
      const context = this.resultReviewOpen ? 'results' : 'hidden';
      this.mathReview.render(review, context);
    } else if (state?.phase === 'flying' && state.flightMode === 'math-tunnel' && review) {
      const alive = state.players.some(player => player.id === state.selfId && pilotCanFly(player));
      const context = state.enemies.length ? 'combat' : 'flight';
      this.mathReview.render(review, alive ? context : 'spectating');
    } else {
      this.mathReview.render(review, 'hidden');
    }
  }

  private renderDialogue(state: Snapshot | null): void {
    const dialogue = state?.dialogue;
    const box = this.get('dialogue');
    box.hidden = !dialogue;
    if (!state || !dialogue) {
      this.dialogueId = null;
      return;
    }
    if (this.dialogueId !== dialogue.id) {
      this.dialogueId = dialogue.id;
      const pilot = PILOTS[dialogue.speaker];
      box.style.setProperty('--speaker', pilot.color);
      this.get('talk-portrait', HTMLImageElement).src = portraitUrl(dialogue.speaker);
      this.get('talk-speaker').textContent = pilot.name;
      this.get('talk-line').textContent = storyText(dialogue);
    }
    const button = this.get('talk-advance', HTMLButtonElement);
    const alive = state.players.some(player => player.id === state.selfId && pilotCanFly(player));
    button.disabled = dialogue.advanced || !alive;
    const text = dialogue.advanced || !alive ? t('comms.readyCount', { ready: dialogue.ready, total: dialogue.total }) :
      `${t('common.continue')} ${primaryKey('continue')}`;
    if (button.innerHTML !== text) button.innerHTML = text;
  }

  private renderBossIntro(state: Snapshot | null): void {
    const intro = state?.bossIntro;
    const card = this.get('boss-intro');
    card.hidden = !intro;
    if (!intro || card.dataset.boss === intro.kind) {
      if (!intro) delete card.dataset.boss;
      return;
    }
    const pilot = PILOTS[intro.line.speaker];
    card.dataset.boss = intro.kind;
    card.style.setProperty('--speaker', pilot.color);
    this.get('boss-portrait', HTMLImageElement).src = portraitUrl(intro.line.speaker);
    this.setText('boss-name', t(BOSS_NAME_KEYS[intro.kind]));
    this.setText('boss-speaker', pilot.name);
    this.setText('boss-line', storyText(intro.line));
  }

  private renderResult(state: Snapshot): void {
    const result = state.result;
    if (!result) return;
    if (state.runId !== this.resultId) {
      this.resultId = state.runId;
      if (result.reason === 'complete' && state.contract.format === 'mixed') {
        const { crewSize, autopilotCount, time } = result;
        const previous = previousBest(crewSize, autopilotCount);
        if (previous === null || previous > time) saveBest(crewSize, autopilotCount, time);
      }
      renderRunDebrief(this.get('result'), result, state.contract.format);
    }
    const primary = this.get('result-action', HTMLButtonElement);
    this.get('result-review').hidden = !state.mathReview;
    primary.disabled = state.online && state.hostId !== state.selfId;
    const text = primary.disabled ? t('debrief.waitForHost') : `${t(state.online ? 'debrief.returnCrewToBay' : 'debrief.runAgain')} ${primaryKey('confirm')}`;
    if (primary.innerHTML !== text) primary.innerHTML = text;
  }

  private renderEvents(state: Snapshot | null): void {
    if (this.previousRun !== (state?.runId ?? null)) {
      this.previousRun = state?.runId ?? null;
      this.lastEvent = 0;
      this.get('flight-feedback').textContent = '';
      this.feedbackUntil = 0;
      this.clearPickup();
      this.clearBackblast();
      this.crewReactions.clear();
    }
    if (this.backblastUntil && state?.phase !== 'flying') this.clearBackblast();
    if (!state) return;
    const hasShip = state.players.some(player => player.id === state.selfId && player.shield > 0);
    for (const [index, event] of state.events.entries()) {
      if (event.id > this.lastEvent) {
        this.lastEvent = event.id;
        if (event.reaction && state.time - event.reaction.at <= 3.5) {
          const pilot = state.players.find(member => member.id === event.targetId);
          if (event.boss) this.crewReactions.enqueue(event.reaction.line,
            event.type === 'boss-phase' ? t('boss.armorBreached') : t(BOSS_NAME_KEYS[event.boss]));
          else if (pilot) this.crewReactions.enqueue(event.reaction.line, t(event.source === 'mine' ? 'feedback.pilotHitMine' :
            'feedback.pilotDown', { name: PILOTS[pilot.pilot].name }));
        }
        if (state.phase === 'flying') {
          this.renderCrewBackblast(state, index);
          if (event.actorId === state.selfId && event.pickup && state.time - event.pickup.at <= PICKUP_CUE_MAX_AGE) {
            this.renderPickup(event.pickup);
          }
          if (hasShip && event.actorId === state.selfId && event.shieldPickup && state.time - event.shieldPickup.at <= PICKUP_CUE_MAX_AGE) {
            this.renderShieldPickup(event.shieldPickup.restored);
          }
        }
        this.feedback(event, state);
      }
    }
  }

  private renderPickup(pickup: PickupResult): void {
    this.clearPickup();
    this.pickupUntil = this.updatedAt + 2200;
    const { item } = pickup.gate;
    const gear = PICKUP_DETAILS[item];
    const panel = this.get('loadout');
    panel.dataset.pickup = pickup.equipped ? 'equipped' : 'unchanged';
    panel.style.setProperty('--pickup-color', gear.color);
    // Keep this receipt with the loadout. An impact in the same snapshot
    // still gets its own warning below the shield gauges.
    this.get('pickup-feedback').innerHTML = item === 'bomb' ?
      (pickup.equipped ? t('pickup.bombStowed') : t('pickup.bombAlreadyCarried')) :
      `<span class="visually-hidden">${t(gear.nameKey)} </span>${pickup.equipped ? t('pickup.equipped') : t('pickup.alreadyEquipped')}`;
  }

  private renderShieldPickup(restored: number): void {
    this.clearPickup();
    this.pickupUntil = this.updatedAt + 2200;
    if (restored > 0) this.get('crew-panel').dataset.repair = 'true';
    this.get('shield-feedback').textContent = restored ? t('shield.gained', { points: numberLabel(restored) }) : t('shield.full');
  }

  private clearPickup(): void {
    this.pickupUntil = 0;
    delete this.get('loadout').dataset.pickup;
    this.get('pickup-feedback').textContent = '';
    delete this.get('crew-panel').dataset.repair;
    this.get('shield-feedback').textContent = '';
  }

  private renderCrewBackblast(state: Snapshot, index: number): void {
    const event = state.events[index];
    if (event.type !== 'bomb' || !event.failure || event.actorId === state.selfId) return;
    const remaining = 3.6 - (state.time - event.failure.at);
    if (remaining <= 0) return;
    const report = bombBackblastFor(state, index);
    if (!report) return;
    this.backblastUntil = this.updatedAt + remaining * 1000;
    const notice = this.get('bomb-backblast');
    const damage = report.shieldLoss === null ? '' : ` · ${t('shield.lost', { points: numberLabel(report.shieldLoss) })}`;
    notice.textContent = `${report.title} · ${report.detail}${damage}`;
    notice.hidden = false;
  }

  private clearBackblast(): void {
    this.backblastUntil = 0;
    this.get('bomb-backblast').hidden = true;
    this.get('bomb-backblast').textContent = '';
  }

  private feedback(event: GameEvent, { selfId, players }: Snapshot): void {
    let text = '';
    let bad = false;
    if (event.type === 'shot' && event.actorId === selfId) {
      text = event.amount === undefined ? t('feedback.hit') : t('feedback.hitAmount', { amount: numberLabel(event.amount) });
    } else if (event.type === 'destroy' && event.actorId === selfId) {
      text = event.enemyKind ? t('feedback.enemyCleared', { enemy: t(ENEMIES[event.enemyKind].nameKey) }) : t('feedback.contactCleared');
    } else if (event.type === 'impact' && event.targetId === selfId) {
      const cause = t(event.source === 'mine' ? 'feedback.mineStrike' : event.source === 'wall' ? 'feedback.wallScrape' : event.source === 'debris' ? 'feedback.debrisImpact' :
        event.source === 'bomb' ? 'feedback.bombBackblast' : 'feedback.enemyHit');
      const amount = event.amount === undefined ? t('feedback.shieldHit') : t('shield.lost', { points: numberLabel(event.amount) });
      text = `${cause} · ${amount}`;
      bad = true;
    } else if (event.type === 'down' && event.targetId === selfId && players.some(pilot => pilot.id === selfId && pilot.inSpacesuit)) {
      text = t('roster.ejected');
    } else if (event.type === 'spacesuit-down' && event.targetId === selfId) {
      text = t('roster.suitLost');
      bad = true;
    } else if (event.type === 'route') {
      text = event.route ? t('passage.lockedChoice', { route: t(ROUTE_NAME_KEYS[event.route]) }) : t('passage.locked');
    } else if (event.type === 'bomb' && !event.failure) {
      text = t('weapon.bombDetonated');
    }
    if (!text) return;
    const feedback = this.get('flight-feedback');
    feedback.dataset.bad = String(bad);
    feedback.textContent = text;
    this.feedbackUntil = performance.now() + 2100;
  }
}
