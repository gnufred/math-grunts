import { ENEMIES } from '../game/encounter.ts';
import { COURSE_RECORD_VERSION } from '../game/course.ts';
import { ORBIT_ROUTES } from '../game/earth/course.ts';
import { ROUTE_NAME_KEYS } from '../game/navigation-rooms.ts';
import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { CAMPAIGN_FAST_MATH_POINTS, FAST_MATH_TIERS } from '../shared/fast-math.ts';
import { includesMathTunnel } from '../shared/contract-format.ts';
import { CODE_PATTERN } from '../shared/protocol.ts';
import { SPACESUIT_DAMAGE_SCALE, clamp, PILOTS, pilotCanFly, pilotDamageScale, REPO_CLAMP_KIND, RUN_LIMIT } from '../shared/model.ts';
import type { FlightMode, GameEvent, PlayerView, Snapshot, Steering } from '../shared/model.ts';
import { equippedWeapons, STARTING_LOADOUT, WEAPON_DETAILS, weaponDamage } from '../shared/weapons.ts';
import type { EquippedWeapon } from '../shared/weapons.ts';
import type { UpgradeChoice } from '../shared/upgrades.ts';
import { BOMB, supportsMathBomb } from '../shared/math-bomb.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';
import { BOSS_NAME_KEYS, bossIntroHoldsRail, isMathBoss } from '../shared/boss-encounters.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';
import { pilotHull } from '../shared/ship-roll.ts';
import { APP_VERSION, REPOSITORY_URL } from '../shared/version.ts';
import { LANGUAGES } from '../shared/language.ts';
import { catalogs, createTranslator } from '../shared/i18n/translate.ts';
import { CrewShields } from './crew-shields.ts';
import { CrewReactions, crewReactionMarkup } from './crew-reactions.ts';
import { bombBackblastFor, PICKUP_CUE_MAX_AGE } from './weapon-feedback.ts';
import { pickupIconMarkup, weaponLabel } from './pickup-icons.ts';
import { MathReviewPanel } from './math-review.ts';
import { MathConsole, mathConsoleMarkup } from './math-console.ts';
import { FlightGuide } from './flight-guide.ts';
import { FastMathHud, fastMathLiveMarkup, fastMathResultMarkup } from './fast-math-hud.ts';
import { ModeRecapHud, modeRecapMarkup } from './mode-recap-hud.ts';
import { ScoreHud, scoreHudMarkup } from './score-hud.ts';
import { CrewBay, crewBayMarkup } from './crew-bay.ts';
import { MagneticHud, magneticHudMarkup } from './magnetic-hud.ts';
import { SideShooterHud, sideShooterHudMarkup } from './side-shooter-hud.ts';
import { ControlGuide, controlsMarkup, flightKeyHints, keycaps, keyShortcuts, primaryKey } from './control-guide.ts';
import { bindSoundSettings, soundSettingsMarkup } from './sound-settings.ts';
import type { SoundChannel } from './sound-preferences.ts';
import { flightKeyboard, flightSteeringMode, gameMenuNavigation } from './keyboard.ts';
import type { VerticalControls } from './vertical-controls.ts';
import { CREW_ROOMS_AVAILABLE, portraitUrl, SITE_BASE } from './site.ts';
import {
  chooseLanguage, language, languageQuery, numberLabel, percentLabel, secondsLabel, storyText, t, timecode, wireLabel,
} from './locale.ts';
import { cycleButtonFocus, escapeHtml } from './dom.ts';
import { renderRunDebrief, runDebriefMarkup } from './run-debrief.ts';
import { campaignMarkup } from './campaign.ts';
import { UpgradeMenu, upgradeMenuMarkup } from './upgrade-menu.ts';

export interface UiActions {
  action: (name: string, value?: string) => void;
  answer: (question: number, values: string[]) => boolean;
  continueMathReview: (question: number) => void;
  chooseUpgrade: (gate: number, choice: UpgradeChoice) => void;
  lane: (index: number) => void;
  soundVolume: (channel: SoundChannel, level: number) => void;
}

const onlineModes = [
  { action: 'create', name: t('launch.createCrew') },
  { action: 'join', name: t('launch.joinCrew') },
];
const BEST_TIME_KEY = `math-grunts:best:course-${COURSE_RECORD_VERSION}`;
const BACKFIRE_BEFORE_REVIEW_MS = 700;

function previousBest(): number | null {
  try {
    const stored = localStorage.getItem(BEST_TIME_KEY);
    const value = stored === null ? 0 : Number(stored);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch { return null; }
}

function saveBest(time: number): void {
  try { localStorage.setItem(BEST_TIME_KEY, String(time)); } catch { /* Private sessions can still race. */ }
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
    <canvas id="world" tabindex="-1" aria-label="${t('app.tunnelLabel')}"></canvas>
    <div class="screen-tone" aria-hidden="true"></div>
    <div id="damage-tint" aria-hidden="true"></div>
    <header class="masthead">
      <div class="brand"><span class="brand-mark" aria-hidden="true">M<span>G</span></span><span>MATH GRUNTS</span></div>
      <div class="masthead-tools">
        <button type="button" class="icon-button" id="game-menu-trigger" data-action="open-game-menu"
          aria-haspopup="dialog" aria-keyshortcuts="${keyShortcuts('back')}" hidden>${t('app.menu')} ${primaryKey('back')}</button>
        <button type="button" class="icon-button" id="sound" data-action="open-sound-settings"
          aria-haspopup="dialog" aria-controls="sound-settings">${t('audio.label')}</button>
      </div>
    </header>

    <section id="bay" class="bay" aria-label="${t('launch.title')}">
      <div class="bay-main">
        <div class="bay-title">
          <h1>MATH<br><em>GRUNTS</em></h1>
          <p class="tagline">${t('launch.tagline')}</p>
        </div>
        <div class="launch-deck">
          ${campaignMarkup}
          ${CREW_ROOMS_AVAILABLE ? `<div class="mode-deck" role="group" aria-label="${t('launch.online')}">
            ${onlineModes.map(({ action, name }) => `<button type="button" class="mode-card" data-action="${action}">
              <span>${name}</span>${primaryKey('confirm')}
            </button>`).join('')}
          </div>` : ''}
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
          <a class="text-button junk-yard-link" href="${SITE_BASE}junk-yard/${languageQuery}">${t('app.junkYard')}</a>
          <a class="text-button music-garage-link" href="${SITE_BASE}music-garage/${languageQuery}">${t('music.garage')}</a>
          <label class="language-picker" for="game-language"><span class="visually-hidden">${t('language.label')}</span>
            <select id="game-language">
              ${LANGUAGES.map(locale => `<option value="${locale}" lang="${locale}"${locale === language ? ' selected' : ''}>${createTranslator(catalogs[locale])('language.name')}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="dock-best"><span id="bay-record" hidden><span>${t('launch.bestTime')}</span>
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
          ${scoreHudMarkup}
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
            <div id="loadout" class="loadout heavy-panel" aria-label="${t('weapon.yourWeapons')}">
              <ul id="weapon-list" class="weapon-list" aria-label="${t('weapon.yourWeapons')}"></ul>
              <p id="weapon-stats" class="weapon-stats"></p>
              <p id="upgrade-feedback" class="upgrade-feedback" role="status"></p>
              <button id="bomb-control" class="bomb-control" type="button" data-action="deploy-bomb" aria-describedby="bomb-risk"
                aria-keyshortcuts="${keyShortcuts('bomb')}" hidden>${pickupIconMarkup('bomb')}<span>${t('weapon.deployBomb')}</span> ${primaryKey('bomb')}</button>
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
          ▼
        </button>
        <button type="button" id="touch-up" data-steer-y="1" aria-label="${t('controls.steerUp')}">
          ▲
        </button>
        <button type="button" data-steer-x="1" aria-label="${t('controls.steerRight')}" aria-keyshortcuts="${keyShortcuts('steerRight')}">▶</button>
        <button type="button" data-roll="right" aria-label="${t('controls.rollRight')}" aria-keyshortcuts="${keyShortcuts('rollRight')}">${t('controls.roll')} ↷</button>
        <button type="button" id="touch-fire" class="touch-fire" aria-label="${t('controls.holdFire')}"
          aria-keyshortcuts="${keyShortcuts('blaster')}" hidden>${t('controls.fire')}</button>
      </div>
    </div>

    ${mathConsoleMarkup()}
    <aside id="bomb-hold" class="bomb-hold heavy-panel" hidden>
      ${pickupIconMarkup('bomb')}<span id="bomb-hold-speaker" role="status"></span><strong id="bomb-hold-time" aria-hidden="true"></strong>
    </aside>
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
    <dialog id="game-menu" class="game-menu heavy-panel"
      aria-labelledby="game-menu-title" aria-describedby="game-menu-status game-menu-keys">
      <h2 id="game-menu-title">${t('pause.menu')}</h2>
      <p id="game-menu-status" role="status" hidden></p>
      <button type="button" class="primary" id="game-menu-resume" data-action="close-game-menu" autofocus
        aria-keyshortcuts="${keyShortcuts('back')}"><span id="game-menu-back">${t('pause.backToGame')}</span> ${primaryKey('back')}</button>
      <button type="button" class="text-button" id="game-menu-pause" data-action="toggle-pause" hidden>${t('pause.pauseGame')}</button>
      <button type="button" class="text-button" id="game-controls-help" data-action="show-controls"
        aria-haspopup="dialog" aria-controls="controls-dialog">${t('controls.title')}</button>
      <button type="button" class="text-button menu-exit" data-action="leave">${t('pause.returnToMenu')}</button>
      <div id="game-menu-keys" class="game-menu-keys">
        <span>${keycaps(gameMenuNavigation)} ${t('controls.navigate')}</span>
        <span>${keycaps(['activate'])} ${t('common.select')}</span>
      </div>
    </dialog>
    ${controlsMarkup}
    ${soundSettingsMarkup}
    ${upgradeMenuMarkup}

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
  private readonly launchLevelCount: number;
  private readonly mathReview: MathReviewPanel;
  private readonly flightGuide: FlightGuide;
  private readonly fastMathHud: FastMathHud;
  private readonly modeRecapHud: ModeRecapHud;
  private readonly scoreHud: ScoreHud;
  private readonly crewBay: CrewBay;
  private readonly crewShields: CrewShields;
  private readonly crewReactions: CrewReactions;
  private readonly magneticHud: MagneticHud;
  private readonly sideHud: SideShooterHud;
  private readonly controls: ControlGuide;
  private readonly upgrades: UpgradeMenu;
  private state: Snapshot | null = null;
  private updatedAt = 0;
  private shownTime = 0;
  private selected = 0;
  private readonly math: MathConsole;
  private dialogueId: number | null = null;
  private resultId: string | null = null;
  private resultReviewOpen = false;
  private previousRun: string | null = null;
  private lastEvent = 0;
  private feedbackUntil = 0;
  private upgradeUntil = 0;
  private shieldPickupUntil = 0;
  private weaponListKey = '';
  private backblastUntil = 0;
  private backfireReviewAt = 0;
  private noticeTimer = 0;

  constructor(root: HTMLElement, actions: UiActions, verticalControls: VerticalControls) {
    this.root = root;
    this.actions = actions;
    this.verticalControls = verticalControls;
    root.className = 'cockpit';
    root.innerHTML = uiTemplate();
    root.querySelectorAll<HTMLElement>('[id]').forEach(element => this.elements.set(element.id, element));
    this.launchCards = [...this.get('bay').querySelectorAll<HTMLButtonElement>('.mode-card')];
    this.launchLevelCount = this.launchCards.filter(card => card.dataset.action === 'solo').length;
    const languagePicker = this.get('game-language', HTMLSelectElement);
    languagePicker.addEventListener('change', () => {
      if (this.bayVisible) chooseLanguage(languagePicker.value);
    });
    this.math = new MathConsole(this.get('math'), actions.answer, () => this.flightFocusBlocked());
    this.mathReview = new MathReviewPanel(this.get('math-review'), actions.continueMathReview);
    this.flightGuide = new FlightGuide(this.get('stage-guide'));
    this.fastMathHud = new FastMathHud(this.get('fast-math-live'), this.get('fast-math-result'));
    this.modeRecapHud = new ModeRecapHud(this.get('mode-recap'), this.get('mode-recap-content'), this.root);
    this.scoreHud = new ScoreHud(this.get('flight-score'));
    this.crewBay = new CrewBay(this.get('lobby'), actions.action);
    this.crewShields = new CrewShields(this.get('crew-shields'));
    this.crewReactions = new CrewReactions(this.get('crew-reaction'));
    this.magneticHud = new MagneticHud(this.get('magnetic-hud'));
    this.sideHud = new SideShooterHud(this.get('side-hud'));
    this.controls = new ControlGuide(this.get('controls-dialog', HTMLDialogElement), verticalControls,
      () => { this.renderVerticalTouchControls(this.state?.flightMode ?? 'math-tunnel'); });
    this.upgrades = new UpgradeMenu(this.get('upgrade-menu', HTMLDialogElement), actions.chooseUpgrade);
    const soundSettings = this.get('sound-settings', HTMLDialogElement);
    bindSoundSettings(soundSettings, actions.soundVolume);
    soundSettings.addEventListener('cancel', event => {
      event.preventDefault();
      this.hideSoundSettings();
    });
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
    root.addEventListener('pointerdown', event => { this.math.preserveFocus(event); });
    root.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (target instanceof HTMLElement && target.dataset.action) {
        this.actions.action(target.dataset.action, target.dataset.value);
      }
      this.math.restoreFocus();
    });
    this.launchCards.forEach((card, index) => {
      // Scrolling a keyboard-focused card into view can move another card under a stationary pointer.
      card.addEventListener('pointermove', () => {
        if (index !== this.selected) this.setLane(index);
      });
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
    this.get('debrief-show-route').addEventListener('click', () => {
      const heading = this.get('result-route-title');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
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
  get upgradeVisible(): boolean { return this.upgrades.open; }
  get controlsVisible(): boolean { return this.controls.open; }
  get soundSettingsVisible(): boolean { return this.get('sound-settings', HTMLDialogElement).open; }
  get crewDossierVisible(): boolean { return this.crewBay.dossierOpen; }
  get localModalOpen(): boolean {
    return this.upgradeVisible || this.gameMenuVisible || this.controlsVisible || this.soundSettingsVisible || this.crewDossierVisible || this.joinVisible;
  }
  get mathReviewVisible(): boolean { return this.mathReview.visible; }
  get resultVisible(): boolean { return !this.get('result').hidden || this.fastMathHud.resultVisible; }

  continueMathReview(): void { this.mathReview.continue(); }
  closeCrewDossier(): void { this.crewBay.closeDossier(); }
  moveCrewPilot(step: -1 | 1): void { this.crewBay.movePilot(step); }
  confirmCrewBay(): void { this.crewBay.confirm(); }

  showControls(): void {
    if (this.bayVisible || this.gameMenuVisible) this.controls.show(this.state?.flightMode ?? 'math-tunnel');
  }

  hideControls(): void { this.controls.close(); }

  showSoundSettings(): void {
    if (!this.soundSettingsVisible) this.get('sound-settings', HTMLDialogElement).showModal();
  }

  hideSoundSettings(): void {
    if (!this.soundSettingsVisible) return;
    this.get('sound-settings', HTMLDialogElement).close();
    this.restoreFlightFocus();
  }

  cycleAnswerFocus(step: -1 | 1): boolean { return this.math.cycleFocus(step); }

  moveGameMenuFocus(step: -1 | 1): void { cycleButtonFocus(this.get('game-menu'), step); }
  moveUpgradeFocus(step: -1 | 1): void { this.upgrades.moveFocus(step); }
  selectUpgrade(choice: UpgradeChoice): void { this.upgrades.select(choice); }

  showGameMenu(): void {
    if (!this.canOpenGameMenu || this.gameMenuVisible || this.upgradeVisible) return;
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

  allowAnswerRetry(): void { this.math.allowRetry(); }
  chooseNumberTile(tile: number): void { this.math.toggleTile(tile); }
  submitAnswer(): void { this.math.requestSubmit(); }

  private setText(id: string, value: string): void {
    const element = this.get(id);
    if (element.textContent !== value) element.textContent = value;
  }

  setLane(index: number): void {
    this.selected = clamp(index, 0, this.launchCards.length - 1);
    this.launchCards.forEach((card, index) => { card.dataset.selected = String(index === this.selected); });
    this.actions.lane(this.selected);
  }

  moveLaunchFocus({ x, y }: Steering): void {
    const focused = this.launchCards.findIndex(card => card === document.activeElement);
    const current = focused < 0 ? this.selected : focused;
    const inRoomRow = current >= this.launchLevelCount;
    let next = current;
    if (y > 0) next = Math.min(current - 1, this.launchLevelCount - 1);
    else if (y < 0 && !inRoomRow) next = current + 1;
    else if (y === 0 && inRoomRow) next = Math.max(this.launchLevelCount, current + x);
    this.setLane(next);
    this.launchCards[this.selected].focus();
  }
  chooseLane(): void { this.launchCards[this.selected].click(); }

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

  render(state: Snapshot | null, showingBreakup = false): void {
    const previous = this.state;
    const wasPaused = previous?.paused;
    const enteringCrewBay = state?.phase === 'lobby' && (previous?.phase !== 'lobby' || previous.code !== state.code);
    const clockChanged = previous?.runId !== state?.runId || previous?.phase !== state?.phase ||
      wasPaused !== state?.paused || Boolean(previous?.upgrade) !== Boolean(state?.upgrade);
    if (clockChanged || previous?.time !== state?.time) this.updatedAt = performance.now();
    if (clockChanged) this.shownTime = state?.time ?? 0;
    if (previous?.runId !== state?.runId || !state?.mathReview) this.resultReviewOpen = false;
    const self = state?.players.find(player => player.id === state.selfId);
    if (self?.inSpacesuit && !previous?.players.some(player => player.id === self.id && player.inSpacesuit)) this.clearPickup();
    const bomb = state?.bombChallenge;
    if (state && bomb?.pilotId === state.selfId && !previous?.bombChallenge) this.clearPickup();
    this.state = state;
    const upgrade = state?.upgrade ?? null;
    this.upgrades.render(upgrade, self?.weapons ?? STARTING_LOADOUT, Boolean(self?.bomb));
    const phase = state?.phase ?? 'bay';
    const victory = Boolean(state?.earthVictory);
    let view = phase === 'lobby' ? 'lobby' : 'bay';
    if (phase === 'flying' || phase === 'dialogue') view = victory ? 'victory' : 'flight';
    if (phase === 'won' || phase === 'lost') view = 'result';
    if (showingBreakup && !victory) view = 'wreck';
    this.root.dataset.view = view;
    this.root.dataset.phase = phase;
    this.root.dataset.stage = state?.stage?.id ?? '';
    this.root.dataset.stageKind = state?.stage?.kind ?? '';
    this.root.dataset.flightMode = state?.flightMode ?? '';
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
    if (view !== 'bay' && this.joinVisible) this.hideJoin();

    if (view === 'bay') {
      const best = previousBest();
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
    this.sideHud.render(view === 'flight' && !bomb && state?.mathReview?.weapon !== 'bomb' ? state : null);
    this.renderEvents(state);
    const bomber = view === 'flight' && bomb && bomb.pilotId !== state.selfId ?
      state.players.find(player => player.id === bomb.pilotId) : undefined;
    const question = view === 'flight' && phase === 'flying' ? state?.question ?? null : null;
    const fastMath = state?.fastMath ? {
      tier: state.fastMathTier,
      pointsPerTarget: state.matchMode === 'fast-math' ? FAST_MATH_TIERS[state.fastMathTier].points : CAMPAIGN_FAST_MATH_POINTS,
    } : undefined;
    this.math.render(question, self?.inSpacesuit ?? false, self?.weapons, fastMath, Boolean(bomber));
    this.get('bomb-hold').hidden = !bomber;
    if (bomber) this.setText('bomb-hold-speaker', t('bomb.heldBy', { name: PILOTS[bomber.pilot].name }));
    this.renderDialogue(view === 'flight' || victory ? state : null);
    this.renderMathReview(showingBreakup || state?.bossIntro || bomb ? null : state);
    this.renderBossIntro(view === 'flight' ? state : null);
    const resultPanel = this.get('result');
    const showResults = view === 'result' && !this.mathReviewVisible;
    const showSalvageResult = showResults && !state?.fastMath;
    const revealResult = resultPanel.hidden && showSalvageResult;
    resultPanel.hidden = !showSalvageResult;
    this.placeCrewReaction(view === 'flight' && !state?.fastMath, showSalvageResult && state?.result?.reason === 'wipe');
    if (state && showSalvageResult) this.renderResult(state);
    this.fastMathHud.render(state, view === 'flight', showResults);
    this.modeRecapHud.render(view === 'flight' ? state : null);
    if (revealResult) resultPanel.focus({ preventScroll: true });
    if (view === 'flight' && (wasPaused && !state?.paused || previous?.upgrade && !upgrade)) this.restoreFlightFocus();
  }

  private placeCrewReaction(inFlight: boolean, inWipeDebrief: boolean): void {
    const comms = this.get('crew-reaction');
    const inBombReview = inFlight && this.mathReviewVisible && this.state?.mathReview?.weapon === 'bomb';
    const container = inBombReview ? this.mathReview.reactionDock :
      inWipeDebrief ? this.get('result-scroll') : inFlight ? this.get('flight-reports') : this.root;
    if (comms.parentElement === container) return;
    if (inWipeDebrief || inBombReview) container.prepend(comms);
    else if (inFlight) container.append(comms);
    else this.get('pause-indicator').before(comms);
  }

  private renderVerticalTouchControls(flightMode: FlightMode): void {
    const mode = flightSteeringMode(flightMode);
    const axis = flightKeyboard[mode].vertical;
    const lower = this.get('touch-down');
    const upper = this.get('touch-up');
    lower.hidden = upper.hidden = axis === undefined;
    if (!axis) return;
    const [down, up] = axis;
    const inverted = this.verticalControls.isInverted(mode);
    lower.setAttribute('aria-label', t(inverted ? 'controls.steerUp' : 'controls.steerDown'));
    lower.setAttribute('aria-keyshortcuts', keyShortcuts(down));
    upper.setAttribute('aria-label', t(inverted ? 'controls.steerDown' : 'controls.steerUp'));
    upper.setAttribute('aria-keyshortcuts', keyShortcuts(up));
    this.setText('touch-down', inverted ? '▲' : '▼');
    this.setText('touch-up', inverted ? '▼' : '▲');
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

    const leader = state?.players.find(player => player.id === state.leaderId && player.connected);
    const canPause = active && state?.matchMode !== 'fast-math' && Boolean(leader && leader.id === state?.selfId);
    const pause = this.get('game-menu-pause');
    const resume = this.get('game-menu-resume');
    if (!canPause && document.activeElement === pause) resume.focus();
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
      (state?.matchMode === 'fast-math' ? t('fastMath.menuLive') : t('pause.crewInFlight')) : '';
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
    const advancing = state.phase === 'flying' && !state.paused && !state.upgrade && !state.bombChallenge && !bossIntroHoldsRail(state.bossIntro?.kind);
    const estimate = state.time + clamp((now - this.updatedAt) / 1000, 0, 0.1);
    // Steering and answer acknowledgements can repeat a simulation timestamp.
    // Interpolate between ticks without stepping the visible clock backward.
    this.shownTime = advancing ? Math.max(this.shownTime, estimate) : state.time;
    const time = this.shownTime;
    if (state.fastMath) this.fastMathHud.frame(time);
    else if (!this.get('flight').hidden) this.setText('race-time', timecode(Math.min(time, RUN_LIMIT)));
    const bomb = state.bombChallenge;
    if (bomb) this.setText('bomb-hold-time', secondsLabel(bomb.remaining, 1));
    this.math.frame(bomb?.pilotId === state.selfId ? time + BOMB.time - bomb.remaining : time);
    if (this.feedbackUntil && now > this.feedbackUntil) {
      this.get('flight-feedback').textContent = '';
      this.feedbackUntil = 0;
    }
    if (this.upgradeUntil && now >= this.upgradeUntil) this.clearUpgradeNotice();
    if (this.shieldPickupUntil && now >= this.shieldPickupUntil) this.clearShieldPickup();
    if (this.backblastUntil && now >= this.backblastUntil) this.clearBackblast();
    if (this.backfireReviewAt && now >= this.backfireReviewAt) {
      this.backfireReviewAt = 0;
      if (this.root.dataset.view === 'flight' && !state.bossIntro && !state.bombChallenge) {
        this.renderMathReview(state);
        this.placeCrewReaction(true, false);
      }
    }
    const radio = this.root.dataset.view === 'flight' && !this.mathReviewVisible ? state.radio : undefined;
    this.crewReactions.frame(now, state.result?.reason === 'wipe', radio);
  }

  private renderFlight(state: Snapshot): void {
    const self = state.players.find(player => player.id === state.selfId);
    if (!self) return;
    const stage = state.stage ? wireLabel(state.stage.label) : t('stage.intake');
    const canFly = pilotCanFly(self);
    const side = state.flightMode === 'side-shooter';
    this.setText('stage-label', stage);
    this.scoreHud.render(state.score, state.phase === 'dialogue' || state.paused || Boolean(state.upgrade ?? state.bombChallenge));
    const contractTimer = includesMathTunnel(state.contract.format);
    this.get('race-clock').hidden = !contractTimer && state.flightMode !== 'math-tunnel';
    let routeInfo = contractTimer && state.time >= RUN_LIMIT - 15 ?
      t('flight.cutoffSoon', { seconds: Math.max(0, Math.ceil(RUN_LIMIT - state.time)) }) : '';
    if (!canFly) routeInfo = t('flight.spectating');
    else if (state.phase === 'dialogue') routeInfo = t('flight.commsClockHeld');
    else if (self.inSpacesuit) {
      const percent = percentLabel(SPACESUIT_DAMAGE_SCALE);
      routeInfo = state.flightMode === 'math-tunnel' ? t('roster.mathSuit', { percent }) :
        side ? t('roster.gallerySuit', { percent }) : t('roster.sprintSuit');
    } else if (state.stage?.id === 'earth-arrival') routeInfo = t('orbit.salvage.hint');
    else if (state.stage?.id === 'intake') routeInfo = t('flight.firstObjective');
    this.setText('race-route', routeInfo);
    this.get('race-route').hidden = !routeInfo;
    this.get('race-route').dataset.spacesuit = String(self.inSpacesuit);
    this.root.dataset.shield = String(self.shield);
    const fire = this.get('touch-fire', HTMLButtonElement);
    fire.hidden = !side;
    this.get('touch-control').hidden = !canFly || !self.connected;
    fire.disabled = state.paused || Boolean(state.bombChallenge) || state.mathReview?.weapon === 'bomb';
    const scale = pilotDamageScale(self.inSpacesuit);
    this.renderWeaponList(state, self, scale);
    const bomb = this.get('bomb-control', HTMLButtonElement);
    bomb.hidden = !self.bomb || !supportsMathBomb(state.flightMode);
    bomb.disabled = !canFly || state.phase !== 'flying' || state.paused || Boolean(state.upgrade ?? state.bossIntro ?? state.bombChallenge);
    this.get('bomb-risk').hidden = bomb.hidden;
    if (!bomb.hidden) this.setText('bomb-risk', t('weapon.bombStats', {
      damage: numberLabel(BOMB.damage * scale), backblast: numberLabel(BOMB.backblast * scale),
    }));
    this.crewShields.render(state);
    this.renderTarget(state, self);
    if (state.flightMode !== 'math-tunnel' || !canFly || state.upgrade || state.bombChallenge) this.flightGuide.hide();
    else this.flightGuide.render(state, self);
  }

  private mineAhead(state: Snapshot, pilotTime: number): boolean {
    const race = state.magneticRace;
    if (race) {
      const racer = race.racers.find(entry => entry.id === state.selfId);
      return Boolean(racer && race.phase !== 'regroup' && state.track.magneticSections?.at(-1)?.obstacles.some(obstacle =>
        obstacle.kind === 'mine' && obstacle.distance >= racer.distance - 2 && obstacle.distance <= racer.distance + 90));
    }
    return state.debris.some(obstacle => obstacle.kind === 'mine' && obstacle.at >= pilotTime - 0.14 && obstacle.at <= pilotTime + 1.9);
  }

  private renderWeaponList(state: Snapshot, self: PlayerView, scale: number): void {
    const displayed = state.question?.weapon ?? state.mathReview?.weapon;
    const active = typeof displayed === 'object' ? displayed.kind : self.nextWeapon;
    const key = JSON.stringify([self.weapons, active, scale]);
    if (key === this.weaponListKey) return;
    this.weaponListKey = key;
    const installed = equippedWeapons(self.weapons);
    this.get('weapon-list').innerHTML = installed.map(weapon => {
      const current = weapon.kind === active;
      return `<li data-current="${String(current)}" data-weapon="${weapon.kind}" style="--rank:${WEAPON_DETAILS[weapon.kind].color}">
        ${pickupIconMarkup(weapon.kind)}<span>${weaponLabel(weapon)}</span></li>`;
    }).join('');
    const current = installed.find(weapon => weapon.kind === active) ?? installed[0];
    this.setText('weapon-stats', t('weapon.hitDamage', { damage: numberLabel(weaponDamage(current, self.weapons) * scale) }));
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
      if (object.kind === 'roll-gate' || object.kind === REPO_CLAMP_KIND || object.kind === 'saw') {
        return secondsAhead >= -0.15 && secondsAhead <= 2.1;
      }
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
    else if (obstacle?.kind === REPO_CLAMP_KIND) cue = t('hazard.dodgeRepoClamp');
    else if (obstacle?.kind === 'saw') cue = t('hazard.dodgeSaw');
    else if (obstacle?.kind === 'canister') cue = obstacle.y > 1 ? t('hazard.duckCanister') : t('hazard.climbCanister');
    else if (obstacle) cue = t('hazard.debris');
    incoming.hidden = state.phase !== 'flying' || Boolean(state.bossIntro) || !pilotCanFly(self) || !cue;
    incoming.dataset.mine = mine ? 'true' : '';
    if (incoming.textContent !== cue) incoming.textContent = cue;
  }

  private flightFocusBlocked(): boolean {
    const bomb = this.state?.bombChallenge;
    return this.localModalOpen || Boolean(this.state?.paused) || Boolean(bomb && bomb.pilotId !== this.state?.selfId);
  }

  private restoreFlightFocus(): void {
    if (this.flightFocusBlocked()) return;
    if (this.mathReviewVisible) {
      this.get('math-review-title').focus({ preventScroll: true });
      return;
    }
    if (this.math.restoreFocus()) return;
    if (this.resultVisible) {
      this.get(this.fastMathHud.resultVisible ? 'fast-math-result' : 'result').focus({ preventScroll: true });
    } else if (this.canOpenGameMenu) {
      // Native dialogs restore their trigger. Give Space back to Continue or the blaster.
      const advance = this.get('talk-advance', HTMLButtonElement);
      const target = this.state?.dialogue && !advance.disabled ? advance : this.get('world');
      target.focus({ preventScroll: true });
    }
  }

  private renderMathReview(state: Snapshot | null): void {
    const review = state?.mathReview ?? null;
    if (state?.phase === 'won' || state?.phase === 'lost') {
      const context = this.resultReviewOpen ? 'results' : 'hidden';
      this.mathReview.render(review, context);
    } else if (state?.phase === 'flying' && review &&
      (state.flightMode === 'math-tunnel' || state.flightMode === 'side-shooter' && review.weapon === 'bomb')) {
      if (review.weapon === 'bomb' && this.backfireReviewAt) {
        this.mathReview.render(null, 'hidden');
        return;
      }
      const alive = state.players.some(player => player.id === state.selfId && pilotCanFly(player));
      const context = state.enemies.length || state.sideShooter?.enemies.length ? 'combat' : 'flight';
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
    const victory = Boolean(state.earthVictory);
    const newCard = this.dialogueId !== dialogue.id;
    if (newCard) {
      this.dialogueId = dialogue.id;
      const pilot = PILOTS[dialogue.speaker];
      box.dataset.victory = String(victory);
      box.style.setProperty('--speaker', dialogue.voice ? '#ff9988' : pilot.color);
      const portrait = this.get('talk-portrait', HTMLImageElement);
      portrait.hidden = victory || Boolean(dialogue.voice);
      if (!portrait.hidden) portrait.src = portraitUrl(dialogue.speaker);
      this.get('talk-speaker').textContent = dialogue.voice ? t(BOSS_NAME_KEYS[dialogue.voice]) : pilot.name;
      this.get('talk-line').textContent = storyText(dialogue);
    }
    const button = this.get('talk-advance', HTMLButtonElement);
    button.disabled = dialogue.advanced;
    const text = dialogue.advanced ? t('comms.readyCount', { ready: dialogue.ready, total: dialogue.total }) :
      `${t('common.continue')} ${primaryKey('continue')}`;
    if (button.innerHTML !== text) button.innerHTML = text;
    if (newCard && state.track.orbit && !dialogue.advanced && !this.flightFocusBlocked()) {
      button.focus({ preventScroll: true });
    }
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
    const portrait = this.get('boss-portrait', HTMLImageElement);
    portrait.hidden = Boolean(intro.line.voice);
    card.dataset.hostileVoice = String(portrait.hidden);
    if (!intro.line.voice) portrait.src = portraitUrl(intro.line.speaker);
    this.setText('boss-name', t(BOSS_NAME_KEYS[intro.kind]));
    this.setText('boss-speaker', intro.line.voice ? '' : pilot.name);
    this.setText('boss-line', storyText(intro.line));
  }

  private renderResult(state: Snapshot): void {
    const result = state.result;
    if (!result) return;
    if (state.runId !== this.resultId) {
      this.resultId = state.runId;
      if (result.reason === 'complete' && state.contract.format === 'mixed') {
        const previous = previousBest();
        if (previous === null || previous > result.time) saveBest(result.time);
      }
      renderRunDebrief(this.get('result'), result, state);
    }
    const primary = this.get('result-action', HTMLButtonElement);
    this.get('result-review').hidden = !state.mathReview;
    primary.disabled = state.hostId !== state.selfId;
    const text = primary.disabled ? t('debrief.waitForHost') : `${t('debrief.returnCrewToBay')} ${primaryKey('confirm')}`;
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
      this.backfireReviewAt = 0;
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
          if (event.type === 'bomb') {
            const bomber = state.players.find(member => member.id === event.actorId);
            if (bomber) this.crewReactions.interject(event.reaction.line, t(event.failure ? 'bomb.backfire' : 'bomb.praise',
              { name: PILOTS[bomber.pilot].name }));
            if (event.actorId === state.selfId && event.failure && state.phase === 'flying' && state.time - event.failure.at < 0.4) {
              this.backfireReviewAt = performance.now() + BACKFIRE_BEFORE_REVIEW_MS;
            }
          } else if (event.boss) this.crewReactions.enqueue(event.reaction.line,
            event.type === 'boss-phase' ? t('boss.armorBreached') : t(BOSS_NAME_KEYS[event.boss]));
          else if (pilot) this.crewReactions.enqueue(event.reaction.line, t(event.source === 'mine' ? 'feedback.pilotHitMine' :
            'feedback.pilotDown', { name: PILOTS[pilot.pilot].name }));
        }
        if (state.phase === 'flying') {
          this.renderCrewBackblast(state, index);
          if (event.actorId === state.selfId && event.upgrade && state.time - event.upgrade.at <= PICKUP_CUE_MAX_AGE) {
            this.renderUpgradeNotice(event.upgrade.item);
          }
          if (hasShip && event.actorId === state.selfId && event.shieldPickup && state.time - event.shieldPickup.at <= PICKUP_CUE_MAX_AGE) {
            this.renderShieldPickup(event.shieldPickup.restored);
          }
        }
        this.feedback(event, state);
      }
    }
  }

  private renderUpgradeNotice(item: EquippedWeapon | 'bomb'): void {
    this.upgradeUntil = this.updatedAt + 2200;
    const gear = item === 'bomb' ? BOMB : WEAPON_DETAILS[item.kind];
    const panel = this.get('loadout');
    panel.toggleAttribute('data-upgrade', true);
    panel.style.setProperty('--upgrade-color', gear.color);
    // Keep this receipt with the loadout. An impact in the same snapshot
    // still gets its own warning below the shield gauges.
    this.setText('upgrade-feedback', item === 'bomb' ? t('upgrade.bombStowed') : t('upgrade.equipped', { gear: weaponLabel(item) }));
  }

  private renderShieldPickup(restored: number): void {
    this.shieldPickupUntil = this.updatedAt + 2200;
    this.get('crew-panel').toggleAttribute('data-repair', restored > 0);
    this.get('shield-feedback').textContent = restored ? t('shield.gained', { points: numberLabel(restored) }) : t('shield.full');
  }

  private clearPickup(): void {
    this.clearUpgradeNotice();
    this.clearShieldPickup();
  }

  private clearUpgradeNotice(): void {
    this.upgradeUntil = 0;
    this.get('loadout').removeAttribute('data-upgrade');
    this.get('upgrade-feedback').textContent = '';
  }

  private clearShieldPickup(): void {
    this.shieldPickupUntil = 0;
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

  private feedback(event: GameEvent, { selfId, players, track, time }: Snapshot): void {
    let text = '';
    let bad = false;
    if (event.type === 'shot' && event.actorId === selfId) {
      text = event.amount === undefined ? t('feedback.hit') : t('feedback.hitAmount', { amount: numberLabel(event.amount) });
    } else if (event.type === 'destroy' && event.actorId === selfId) {
      text = event.enemyKind ? t('feedback.enemyCleared', { enemy: t(ENEMIES[event.enemyKind].nameKey) }) : t('feedback.contactCleared');
    } else if (event.type === 'impact' && event.targetId === selfId) {
      const obstacle = event.debrisImpact?.obstacle.kind;
      const contact = obstacle === REPO_CLAMP_KIND ? 'feedback.repoClampHit' : obstacle === 'saw' ? 'feedback.sawStrike' : 'feedback.debrisImpact';
      const cause = t(event.source === 'mine' ? 'feedback.mineStrike' : event.source === 'wall' ? 'feedback.wallScrape' :
        event.source === 'debris' ? contact : event.source === 'bomb' ? 'feedback.bombBackblast' : event.fire?.missile ? 'orbit.missileHit' : 'feedback.enemyHit');
      const amount = event.amount === undefined ? t('feedback.shieldHit') : t('shield.lost', { points: numberLabel(event.amount) });
      text = `${cause} · ${amount}`;
      bad = true;
    } else if (event.type === 'down' && event.targetId === selfId && players.some(pilot => pilot.id === selfId && pilot.inSpacesuit)) {
      text = t('roster.ejected');
    } else if (event.type === 'spacesuit-down' && event.targetId === selfId) {
      text = t('roster.suitLost');
      bad = true;
    } else if (event.orbitalSalvage && event.actorId === selfId && time - event.orbitalSalvage.at < PICKUP_CUE_MAX_AGE) {
      text = t('orbit.salvage.caught', { points: event.amount ?? 0 });
    } else if (event.type === 'route') {
      const names = track.orbit ? ORBIT_ROUTES : ROUTE_NAME_KEYS;
      text = event.route ? t('passage.lockedChoice', { route: t(names[event.route]) }) : t('passage.locked');
    } else if (event.type === 'bomb' && !event.failure) {
      text = t(event.bombBlast?.hits.length ? 'weapon.bombDetonated' : 'bomb.emptyBlast');
    }
    if (!text) return;
    const feedback = this.get('flight-feedback');
    feedback.dataset.bad = String(bad);
    feedback.textContent = text;
    this.feedbackUntil = performance.now() + 2100;
  }
}
