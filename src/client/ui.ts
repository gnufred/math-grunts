import { BOMB, WEAPONS } from '../game/math.ts';
import { PICKUP_DETAILS } from '../game/pickups.ts';
import { ENEMIES } from '../game/encounter.ts';
import { ROUTE_NAMES } from '../game/course.ts';
import { clamp, PILOTS, RUN_LIMIT } from '../shared/model.ts';
import type { GameEvent, PickupResult, PilotId, PlayerView, QuestionView, Snapshot } from '../shared/model.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';
import { APP_VERSION } from '../shared/version.ts';
import { crewSlots } from './crew-roster.ts';
import type { CrewSlot } from './crew-roster.ts';
import { bombBackblastFor, MATH_FAILURE_LABELS, PICKUP_CUE_MAX_AGE } from './weapon-feedback.ts';
import { pickupIconMarkup } from './pickup-icons.ts';
import { MathReviewPanel } from './math-review.ts';
import { FlightGuide } from './flight-guide.ts';
import { MagneticHud, magneticHudMarkup } from './magnetic-hud.ts';
import { CREW_ROOMS_AVAILABLE, portraitUrl, SITE_BASE } from './site.ts';

export interface UiActions {
  action: (name: string, value?: string) => void;
  answer: (question: number, values: string[]) => boolean;
  continueMathReview: (question: number) => void;
  lane: (index: number) => void;
}

const modes = [
  { action: 'solo', name: 'Solo run', detail: 'Fly on your own', icon: '◈' },
  ...(CREW_ROOMS_AVAILABLE ? [
    { action: 'create', name: 'Create crew', detail: 'Host up to four pilots', icon: '▦' },
    { action: 'join', name: 'Join crew', detail: 'Enter a room code', icon: '⌁' },
  ] : []),
];
// Course length changes when a sprint is added, so keep its times comparable.
const COURSE_RECORD_VERSION = 4;

function esc(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

export function timecode(seconds: number, hundredths = true): string {
  const centiseconds = Math.max(0, Math.floor(seconds * 100 + 1e-6));
  const minutes = Math.floor(centiseconds / 6000);
  const remaining = Math.floor(centiseconds / 100) % 60;
  const base = `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
  return hundredths ? `${base}.${String(centiseconds % 100).padStart(2, '0')}` : base;
}

function previousBest(size: number): number | null {
  try {
    const stored = localStorage.getItem(bestTimeKey(size));
    const value = stored === null ? 0 : Number(stored);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch { return null; }
}

function saveBest(size: number, time: number): void {
  try { localStorage.setItem(bestTimeKey(size), String(time)); } catch { /* Private sessions can still race. */ }
}

function bestTimeKey(crewSize: number): string {
  return `math-grunts:best:course-${COURSE_RECORD_VERSION}:${crewSize}`;
}

function uiTemplate(): string {
  const sourceUrl = import.meta.env.VITE_SOURCE_URL;
  const version = sourceUrl ? `<a class="game-version" href="${esc(sourceUrl)}">v${APP_VERSION} source</a>` :
    `<span class="game-version">v${APP_VERSION}</span>`;
  return `
    <canvas id="world" aria-label="3D salvage tunnel"></canvas>
    <div class="screen-tone" aria-hidden="true"></div>
    <div id="damage-tint" aria-hidden="true"></div>
    <header class="masthead">
      <div class="brand"><span class="brand-mark" aria-hidden="true">M<span>G</span></span><span>MATH GRUNTS</span></div>
      <div class="masthead-tools">
        <span id="channel" class="channel"><i></i><span>LAUNCH BAY</span></span>
        <a class="icon-button shipyard-link" href="${SITE_BASE}shipyard/">Shipyard</a>
        <button type="button" class="icon-button" id="game-menu-trigger" data-action="open-game-menu"
          aria-haspopup="dialog" aria-keyshortcuts="Escape" hidden>Menu <kbd>Esc</kbd></button>
        <button data-action="sound" id="sound" class="icon-button" aria-pressed="false" aria-label="Mute audio">Sound <b>on</b></button>
      </div>
    </header>

    <section id="bay" class="bay" aria-label="Launch bay">
      <div class="bay-title">
        <p class="eyebrow"><span class="short-rule"></span> SEWAGE INTAKE / SALVAGE CONTRACT</p>
        <h1>MATH<br><em>GRUNTS</em></h1>
        <p class="tagline">Do the math. Get out alive.</p>
      </div>
      <div class="bay-controls">
        <div class="mode-deck">
          ${modes.map(({ action, name, detail, icon }, index) => `<button type="button" class="mode-card" data-action="${action}" data-mode="${index}">
            <span class="mode-icon" aria-hidden="true">${icon}</span><strong>${name}</strong><small>${detail}</small>
          </button>`).join('')}
        </div>
        <div class="dock-footer">
          <div class="keys">${CREW_ROOMS_AVAILABLE ? '<kbd>←</kbd><kbd>→</kbd> Select <kbd>Enter</kbd> Confirm' : '<kbd>Enter</kbd> Launch'}</div>
          <div class="dock-best">SOLO BEST <strong id="bay-best">—</strong>${version}</div>
        </div>
      </div>
    </section>

    <section id="join-box" class="join-dimmer" role="dialog" aria-modal="true" aria-labelledby="join-heading" hidden>
      <form class="join-box heavy-panel" id="join-form">
        <div class="panel-top"><span>PRIVATE CREW</span><button type="button" class="text-button" data-action="cancel-join">Back <kbd>Esc</kbd></button></div>
        <h2 id="join-heading">Join crew</h2>
        <label for="crew-code" class="eyebrow">Room code</label>
        <input id="crew-code" name="crew-code" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="6 characters">
        <button class="primary" type="submit">Join crew <kbd>Enter</kbd></button>
      </form>
    </section>

    <section id="lobby" class="lobby" aria-labelledby="lobby-heading" hidden>
      <div class="lobby-heading">
        <div><p class="eyebrow"><span class="short-rule"></span> SEWAGE INTAKE / PRIVATE ROOM</p><h2 id="lobby-heading">Crew bay</h2></div>
        <div class="room-identity heavy-panel"><div><span class="eyebrow">ROOM CODE</span><strong id="room-code"></strong></div>
          <button type="button" data-action="copy" class="text-button">Copy invite</button>
        </div>
      </div>
      <div id="pilot-list" class="pilot-list" aria-label="Pick your pilot"></div>
      <div class="lobby-footer">
        <button type="button" class="text-button" data-action="leave">Leave crew</button>
        <p id="lobby-status"></p>
        <button type="button" class="primary" id="lobby-action" data-action="start">Launch crew</button>
      </div>
    </section>

    <div id="flight" class="flight" hidden>
      <div class="race-panel heavy-panel">
        <p id="stage-label" class="eyebrow">Sewage Intake</p>
        <strong id="race-time" class="race-time">00:00.00</strong>
        <span id="race-route" class="race-route">5:00 cutoff</span>
      </div>

      <aside class="left-stack">
        <section id="crew-panel" class="crew-panel heavy-panel" style="--repair:${SHIELD_ORB_COLOR}" aria-label="Crew shields">
          <div class="crew-heading"><span>CREW</span><span>SHIELD</span></div>
          <div id="crew-shields" class="crew-shields"></div>
          <p id="shield-feedback" class="shield-feedback" role="status"></p>
        </section>
        <div id="loadout" class="loadout heavy-panel" aria-label="Your weapon">
          <div id="weapon-label" class="weapon-label"></div>
          <p id="weapon-stats" class="weapon-stats"></p>
          <p id="pickup-feedback" class="pickup-feedback" role="status"></p>
          <button id="bomb-control" class="bomb-control" type="button" data-action="arm" aria-describedby="bomb-risk" hidden>Arm Math Bomb <kbd>B</kbd></button>
          <p id="bomb-risk" class="bomb-risk" hidden>${BOMB.damage} damage to every enemy. A miss can cost each pilot ${BOMB.backblast} shield.</p>
        </div>
        <p id="flight-feedback" class="flight-feedback" aria-live="polite"></p>
        <p id="bomb-backblast" class="flight-feedback" data-bad="true" role="status" hidden></p>
      </aside>

      <aside id="target-card" class="target-card heavy-panel" hidden>
        <span id="target-label" class="eyebrow">AUTO TARGET</span>
        <strong id="target-name"></strong>
        <div class="target-track"><span id="target-fill"></span></div>
        <span id="target-status"></span>
      </aside>
      <div id="incoming" class="incoming" role="status" hidden>Incoming fire</div>
      <div id="stage-guide" class="stage-guide" hidden></div>
      ${magneticHudMarkup}
      <div class="flight-keys"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Steer</div>
      <div class="touch-control" aria-label="Steering">
        <button type="button" data-steer-x="-1" aria-label="Steer left">◀</button>
        <button type="button" id="touch-down" data-steer-y="-1" aria-label="Steer down"><span class="touch-flight">▼</span><span class="touch-race">Brake</span></button>
        <button type="button" id="touch-up" data-steer-y="1" aria-label="Steer up"><span class="touch-flight">▲</span><span class="touch-race">Boost</span></button>
        <button type="button" data-steer-x="1" aria-label="Steer right">▶</button>
      </div>
    </div>

    <section id="math" class="math heavy-panel" aria-label="Weapon console" hidden>
      <div id="math-prompt">
        <div class="math-header"><span id="math-weapon"></span><strong id="math-time" class="math-time"></strong></div>
        <div class="math-timer-track"><div id="math-fill" class="math-timer"></div></div>
        <div class="math-details">
          <div class="math-shot"><strong id="math-skill"></strong><span id="math-damage"></span></div>
          <div id="math-example" class="math-example" hidden><span>Example</span><strong id="example-expression"></strong></div>
        </div>
        <form id="math-form" autocomplete="off">
          <div id="equations" class="equations"></div>
          <button id="math-submit" class="primary" type="submit">Fire <kbd>Enter</kbd></button>
          <div class="math-guidance"><p id="hint"></p><p id="math-next" hidden></p></div>
        </form>
      </div>
    </section>
    <section id="math-review" class="math-review heavy-panel" role="dialog" aria-labelledby="math-review-title" aria-describedby="math-review-outcome" hidden></section>

    <section id="dialogue" class="dialogue heavy-panel" aria-label="Crew dialogue" hidden>
      <img id="talk-portrait" alt="">
      <div class="talk-content">
        <div class="talk-header"><strong id="talk-speaker"></strong><span>CREW COMMS</span></div>
        <p id="talk-line" aria-live="polite"></p>
        <button id="talk-advance" data-action="advance" class="text-button" type="button" aria-keyshortcuts="Space Enter">Continue <kbd>Space</kbd></button>
      </div>
    </section>

    <aside id="pause-indicator" class="pause-indicator heavy-panel" role="status" hidden>
      <strong>Game paused</strong>
      <p id="pause-note"></p>
    </aside>
    <dialog id="game-menu" class="game-menu heavy-panel" aria-labelledby="game-menu-title" aria-describedby="game-menu-status">
      <h2 id="game-menu-title">Game menu</h2>
      <p id="game-menu-status" role="status" hidden></p>
      <button type="button" class="text-button" data-action="close-game-menu"><span id="game-menu-back">Back to game</span> <kbd>Esc</kbd></button>
      <button type="button" class="primary" id="game-menu-pause" data-action="toggle-pause" hidden>Pause game</button>
      <button type="button" class="text-button" data-action="leave">Return to main menu</button>
    </dialog>

    <p id="breakup-status" class="visually-hidden" role="status"></p>
    <section id="result" class="result heavy-panel" aria-live="polite" hidden>
      <p id="result-kicker" class="eyebrow"></p>
      <h2 id="result-heading"></h2>
      <p id="result-cause" class="result-cause" hidden></p>
      <strong id="result-time" class="result-time"></strong>
      <div id="result-stats" class="result-stats"></div>
      <button type="button" class="text-button result-review" id="result-review" hidden>Review last answer</button>
      <div class="result-actions">
        <button type="button" data-action="leave" class="text-button" id="result-leave">Exit to launch bay</button>
        <button type="button" id="result-action" data-action="repeat" class="primary">Run again <kbd>Enter</kbd></button>
      </div>
    </section>

    <div id="notice" class="notice" role="status" hidden></div>`;
}

export class CockpitUI {
  private readonly root: HTMLElement;
  private readonly actions: UiActions;
  private readonly elements = new Map<string, HTMLElement>();
  private readonly mathReview: MathReviewPanel;
  private readonly flightGuide: FlightGuide;
  private readonly magneticHud: MagneticHud;
  private state: Snapshot | null = null;
  private updatedAt = 0;
  private selected = 0;
  private questionId: number | null = null;
  private lastAnswer: HTMLInputElement | null = null;
  private dialogueId: number | null = null;
  private lobbyKey = '';
  private resultId: string | null = null;
  private resultReviewOpen = false;
  private previousRun: string | null = null;
  private lastEvent = 0;
  private feedbackUntil = 0;
  private pickupUntil = 0;
  private backblastUntil = 0;
  private noticeTimer = 0;

  constructor(root: HTMLElement, actions: UiActions) {
    this.root = root;
    this.actions = actions;
    root.className = 'cockpit';
    root.innerHTML = uiTemplate();
    root.querySelectorAll<HTMLElement>('[id]').forEach(element => this.elements.set(element.id, element));
    this.mathReview = new MathReviewPanel(this.get('math-review'), actions.continueMathReview);
    this.flightGuide = new FlightGuide(this.get('stage-guide'));
    this.magneticHud = new MagneticHud(this.get('magnetic-hud'));
    this.get<HTMLDialogElement>('game-menu').addEventListener('cancel', event => {
      event.preventDefault();
      this.actions.action('close-game-menu');
    });
    this.get('result-review').addEventListener('click', () => {
      if (!this.state?.mathReview || !this.resultVisible) return;
      this.resultReviewOpen = true;
      this.render(this.state);
    });
    root.addEventListener('pointerdown', event => {
      if (this.questionId !== null && event.target instanceof Element && !event.target.closest('input, button, label')) {
        event.preventDefault();
      }
    });
    root.addEventListener('click', event => {
      const target = (event.target as Element).closest<HTMLElement>('[data-action]');
      if (target?.dataset.action) this.actions.action(target.dataset.action, target.dataset.value);
      this.keepAnswerFocus();
    });
    root.querySelectorAll<HTMLElement>('[data-mode]').forEach(element => {
      element.addEventListener('pointerenter', () => this.setLane(Number(element.dataset.mode)));
    });
    const code = this.get<HTMLInputElement>('crew-code');
    code.addEventListener('input', () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    this.get<HTMLFormElement>('join-form').addEventListener('submit', event => {
      event.preventDefault();
      this.actions.action('submit-join', code.value);
    });
    this.get<HTMLFormElement>('math-form').addEventListener('submit', event => {
      event.preventDefault();
      if (this.gameMenuVisible || this.state?.paused) return;
      const question = this.questionId;
      const fire = this.get<HTMLButtonElement>('math-submit');
      if (question === null || fire.disabled) return;
      const values = [...this.get('equations').querySelectorAll('input')].map(input => input.value);
      // Solo can already have rendered the next state before sending returns.
      if (this.actions.answer(question, values) && this.questionId === question) fire.disabled = true;
    });
    this.get('equations').addEventListener('focusin', event => {
      if (event.target instanceof HTMLInputElement) this.lastAnswer = event.target;
    });
    root.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || this.questionId === null || this.gameMenuVisible || this.state?.paused) return;
      const inputs = [...this.get('equations').querySelectorAll('input')];
      if (!inputs.length) return;
      event.preventDefault();
      const index = inputs.indexOf(this.lastAnswer ?? inputs[0]);
      inputs[(index + (event.shiftKey ? -1 : 1) + inputs.length) % inputs.length].focus({ preventScroll: true });
    });
    // Clicks on the scene can blur an input without focusing another element.
    // Restore after the click, and recover focus from other controls or a tab
    // switch. Bomb fields keep their selection until the player tabs or clicks one.
    document.addEventListener('focusin', () => queueMicrotask(() => this.keepAnswerFocus()));
    window.addEventListener('focus', () => this.keepAnswerFocus());
    this.setLane(0);
    this.render(null);
  }

  get<T extends HTMLElement = HTMLElement>(id: string): T {
    const element = this.elements.get(id);
    if (!element) throw new Error(`Missing cockpit element ${id}`);
    return element as T;
  }

  get bayVisible(): boolean { return !this.get('bay').hidden && this.get('join-box').hidden; }
  get joinVisible(): boolean { return !this.get('join-box').hidden; }
  get canOpenGameMenu(): boolean { return this.state?.phase === 'flying' || this.state?.phase === 'dialogue'; }
  get gameMenuVisible(): boolean { return this.get<HTMLDialogElement>('game-menu').open; }
  get mathReviewVisible(): boolean { return this.mathReview.visible; }
  get resultVisible(): boolean { return !this.get('result').hidden; }

  continueMathReview(): void { this.mathReview.continue(); }

  showGameMenu(): void {
    if (!this.canOpenGameMenu || this.gameMenuVisible) return;
    this.get<HTMLDialogElement>('game-menu').showModal();
    this.get('pause-indicator').hidden = true;
    const pause = this.get('game-menu-pause');
    if (this.state?.paused && !pause.hidden) pause.focus();
  }

  hideGameMenu(): void {
    if (!this.gameMenuVisible) return;
    this.get<HTMLDialogElement>('game-menu').close();
    this.get('pause-indicator').hidden = !this.state?.paused;
    this.restoreFlightFocus();
  }

  allowAnswerRetry(): void {
    // A resumed socket can bring back the same question with the same input.
    if (this.questionId !== null) this.get<HTMLButtonElement>('math-submit').disabled = false;
  }

  private setText(id: string, value: string): void {
    const element = this.get(id);
    if (element.textContent !== value) element.textContent = value;
  }

  setLane(index: number): void {
    this.selected = clamp(index, 0, modes.length - 1);
    for (const element of this.root.querySelectorAll<HTMLElement>('[data-mode]')) {
      element.dataset.selected = String(Number(element.dataset.mode) === this.selected);
    }
    this.actions.lane(this.selected);
  }

  shiftLane(direction: number): void { this.setLane(this.selected + direction); }
  chooseLane(): void { this.actions.action(modes[this.selected].action); }

  showJoin(code = ''): void {
    this.get('join-box').hidden = false;
    this.get('bay').inert = true;
    if (code) this.get<HTMLInputElement>('crew-code').value = code;
    this.get('crew-code').focus();
  }

  hideJoin(): void {
    this.get('join-box').hidden = true;
    this.get('bay').inert = false;
    this.root.querySelector<HTMLElement>('[data-mode="2"]')?.focus({ preventScroll: true });
  }

  status(message: string, error = false): void {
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
    button.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
    button.innerHTML = muted ? 'Sound <b>off</b>' : 'Sound <b>on</b>';
  }

  render(state: Snapshot | null, showingBreakup = false): void {
    const wasPaused = this.state?.paused;
    if (this.state?.runId !== state?.runId || !state?.mathReview) this.resultReviewOpen = false;
    this.state = state;
    this.updatedAt = performance.now();
    const phase = state?.phase ?? 'bay';
    let view = phase === 'lobby' && state?.online ? 'lobby' : 'bay';
    if (phase === 'flying' || phase === 'dialogue') view = 'flight';
    if (phase === 'won' || phase === 'lost') view = 'result';
    if (showingBreakup) view = 'wreck';
    this.root.dataset.view = view;
    this.root.dataset.phase = phase;
    this.root.dataset.stage = state?.stage?.id ?? '';
    this.root.dataset.stageKind = state?.stage?.kind ?? '';
    this.root.dataset.run = state?.runId ?? '';
    this.root.dataset.time = String(state?.time ?? 0);
    this.renderGameMenu(state);
    const magnetic = phase === 'flying' ? state?.magneticRace?.phase ?? '' : '';
    if (this.root.dataset.magnetic !== magnetic) {
      this.root.dataset.magnetic = magnetic;
      this.get('touch-down').setAttribute('aria-label', magnetic ? 'Brake' : 'Steer down');
      this.get('touch-up').setAttribute('aria-label', magnetic ? 'Boost' : 'Steer up');
    }
    this.get('bay').hidden = view !== 'bay';
    this.get('lobby').hidden = view !== 'lobby';
    this.get('flight').hidden = view !== 'flight';
    if (view !== 'bay') {
      this.get('join-box').hidden = true;
      this.get('bay').inert = false;
    }
    const channel = this.get('channel').lastElementChild;
    const soloRun = view === 'flight' || view === 'wreck';
    if (channel) channel.textContent = state?.online ? `CREW ${state.code}` : (soloRun ? 'SOLO RUN' : 'LAUNCH BAY');

    if (view === 'bay') {
      const best = previousBest(1);
      this.get('bay-best').textContent = best === null ? '—' : timecode(best);
    }
    if (state && view === 'lobby') this.renderLobby(state);
    if (state && view === 'flight') this.renderFlight(state);
    else this.flightGuide.hide();
    this.setText('breakup-status', showingBreakup ? 'Ship destroyed' : '');
    this.magneticHud.render(view === 'flight' ? state : null);
    this.renderEvents(state);
    this.renderMath(view === 'flight' && phase === 'flying' ? state?.question ?? null : null);
    this.renderDialogue(view === 'flight' ? state : null);
    this.renderMathReview(showingBreakup ? null : state);
    this.get('result').hidden = view !== 'result' || this.mathReviewVisible;
    if (state && view === 'result') this.renderResult(state);
    if (wasPaused && !state?.paused && view === 'flight') this.restoreFlightFocus();
  }

  private renderGameMenu(state: Snapshot | null): void {
    const active = this.canOpenGameMenu;
    const paused = active && Boolean(state?.paused);
    this.get('game-menu-trigger').hidden = !active;
    if (!active && this.gameMenuVisible) this.get<HTMLDialogElement>('game-menu').close();
    for (const id of ['flight', 'math', 'math-review', 'dialogue']) this.get(id).inert = paused;

    const leader = state?.players.find(player => player.id === state.leaderId && player.shield > 0 && player.connected);
    const canPause = active && Boolean(leader && leader.id === state?.selfId);
    this.get('game-menu-pause').hidden = !canPause;
    this.setText('game-menu-pause', paused ? 'Resume game' : 'Pause game');
    this.setText('game-menu-back', paused ? 'Close menu' : 'Back to game');
    const note = leader ? `${PILOTS[leader.pilot].name} can resume the crew.` : 'Waiting for the squad leader.';
    this.get('pause-indicator').hidden = !paused || this.gameMenuVisible;
    this.setText('pause-note', paused ? (canPause ? 'Open the game menu to resume.' : note) : '');
    const status = paused ? (canPause ? 'The run is paused.' : note) :
      active ? (state?.online ? 'The crew keeps flying while this menu is open.' : 'The run keeps going while this menu is open.') : '';
    this.get('game-menu-status').hidden = !status;
    this.setText('game-menu-status', status);
  }

  frame(now: number): void {
    const state = this.state;
    if (!state || state.phase === 'lobby') return;
    const time = state.time + (state.phase === 'flying' && !state.paused ? Math.min((now - this.updatedAt) / 1000, 0.1) : 0);
    if (!this.get('flight').hidden) this.setText('race-time', timecode(Math.min(time, RUN_LIMIT)));
    const question = state.question;
    if (question && !this.get('math').hidden) {
      const left = Math.max(0, question.deadline - time);
      this.get('math-fill').style.setProperty('--time-left', String(clamp(left / (question.deadline - question.openedAt), 0, 1)));
      this.setText('math-time', `${left.toFixed(1)}s`);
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
  }

  private renderLobby(state: Snapshot): void {
    const key = JSON.stringify([state.selfId, state.hostId, state.players.map(player => [player.pilot, player.id, player.connected, player.ready])]);
    this.setText('room-code', state.code ?? '');
    if (this.lobbyKey === key) return;
    this.lobbyKey = key;
    const self = state.players.find(player => player.id === state.selfId);
    const host = state.hostId === state.selfId;
    this.get('pilot-list').innerHTML = (Object.keys(PILOTS) as PilotId[]).map(id => {
      const pilot = PILOTS[id];
      const player = state.players.find(member => member.pilot === id);
      const yours = player?.id === self?.id;
      const status = yours ? 'YOUR PILOT' : player ? (player.connected ? 'CREWED' : 'RECONNECTING') : 'AVAILABLE';
      return `<button class="pilot-card" style="--pilot:${pilot.color}" type="button" data-action="pilot" data-value="${id}" data-selected="${yours}" ${player && !yours ? 'disabled' : ''}>
        <img src="${portraitUrl(id)}" alt="">
        <div class="pilot-info"><span class="pilot-state">${status}</span><strong>${pilot.name}</strong>
          <span>${pilot.role} / ${id === 'vesper' ? 'Route lead' : pilot.species}</span><p>${esc(pilot.description)}</p></div>
      </button>`;
    }).join('');
    const waiting = state.players.some(player => player.connected && player.id !== state.hostId && !player.ready);
    const active = state.players.filter(player => player.connected);
    const needsLeader = active.length > 1 && !active.some(player => player.pilot === 'vesper');
    const button = this.get<HTMLButtonElement>('lobby-action');
    button.dataset.action = host ? 'start' : 'ready';
    button.textContent = host ? 'Launch crew' : self?.ready ? 'Ready ✓' : 'Ready up';
    button.disabled = host && (waiting || needsLeader);
    this.get('lobby-status').textContent = needsLeader ? 'Choose Vesper to lead the route.' :
      waiting ? 'Waiting for pilots to ready up.' : `${active.length}/4 pilots connected`;
  }

  private renderFlight(state: Snapshot): void {
    const self = state.players.find(player => player.id === state.selfId);
    if (!self) return;
    const stage = state.stage?.label ?? 'Sewage Intake';
    const route = state.route ? ROUTE_NAMES[state.route] : '';
    this.setText('stage-label', stage);
    this.setText('race-route', state.phase === 'dialogue' ? 'Clock held · Crew comms' :
      route && route !== stage ? `${route} · 5:00 cutoff` : '5:00 cutoff');
    this.root.dataset.shield = String(self.shield);
    const weapon = WEAPONS[self.weapon];
    const weaponLabel = this.get('weapon-label');
    const weaponText = `LV ${self.weapon} · ${weapon.name}`;
    if (weaponLabel.textContent !== weaponText) {
      weaponLabel.innerHTML = `${pickupIconMarkup(self.weapon)}<span>${weaponText}</span>`;
      weaponLabel.style.setProperty('--rank', weapon.color);
      this.get('weapon-stats').textContent = `${weapon.damage} damage per hit · ${weapon.skill}`;
    }
    const bomb = this.get<HTMLButtonElement>('bomb-control');
    bomb.hidden = !self.bomb;
    bomb.disabled = self.shield <= 0 || state.phase !== 'flying' || Boolean(state.mathReview);
    this.get('bomb-risk').hidden = !self.bomb;
    const bombText = self.armed ? 'Math Bomb armed' : 'Arm Math Bomb';
    if (bomb.dataset.label !== bombText) {
      bomb.dataset.label = bombText;
      bomb.innerHTML = `${pickupIconMarkup('bomb')}<span>${bombText}</span><kbd>B</kbd>`;
    }
    const crew = this.get('crew-shields');
    const slots = crewSlots(state);
    const crewKey = JSON.stringify(slots);
    if (crew.dataset.key !== crewKey) {
      crew.dataset.key = crewKey;
      crew.innerHTML = slots.map(slot => this.crewShield(slot)).join('');
    }
    this.renderTarget(state, self);
    if (state.magneticRace) this.flightGuide.hide();
    else this.flightGuide.render(state, self);
  }

  private crewShield(slot: CrewSlot): string {
    const profile = PILOTS[slot.pilot];
    const status = { active: '', down: 'Down', offline: 'Offline', wingmate: 'NPC', empty: 'Empty' }[slot.status];
    const role = slot.own ? (slot.lead ? 'You · Lead' : 'You') : slot.lead ? 'Route lead' : '';
    const value = slot.status === 'active' ? slot.shield : status;
    const meter = slot.shield === null ? 'aria-hidden="true"' :
      `role="meter" aria-label="${profile.name} shield" aria-valuenow="${slot.shield}" aria-valuemin="0" aria-valuemax="100"`;
    return `<div class="crew-shield" data-pilot="${slot.pilot}" data-status="${slot.status}" data-self="${slot.own}"
        style="--pilot:${profile.color};--shield:${(slot.shield ?? 0) / 100}">
      <img src="${portraitUrl(slot.pilot)}" alt="">
      <div class="crew-name"><strong>${profile.name}</strong>${role ? `<small>${role}</small>` : ''}</div>
      <b class="crew-value"${slot.own ? ' id="self-shield"' : ''}>${value}</b>
      <div class="crew-track" ${meter}><i></i></div>
    </div>`;
  }

  private renderTarget(state: Snapshot, self: PlayerView): void {
    const enemy = state.enemies.find(target => target.id === state.question?.targetId) ??
      state.enemies.find(target => target.targetIds.includes(self.id)) ?? state.enemies[0];
    const root = this.get('target-card');
    root.hidden = !enemy || state.phase !== 'flying';
    if (enemy) {
      this.setText('target-label', enemy.kind === 'moon' ? 'SECTOR BOSS' : 'AUTO TARGET');
      this.setText('target-name', ENEMIES[enemy.kind].name);
      this.get('target-fill').style.setProperty('--shield', String(enemy.shield / enemy.maxShield));
      const shields = `${enemy.shield} / ${enemy.maxShield} shield`;
      const detail = enemy.phase === 2 ? 'Linked shields' : state.enemies.length > 1 ? `${state.enemies.length} contacts` : '';
      this.setText('target-status', detail ? `${shields} · ${detail}` : shields);
    }
    const warning = state.enemies.some(target => target.targetIds.includes(self.id) && target.attackingIn <= 1.4);
    const obstacle = state.debris.find(object => {
      const size = obstacleHalfSize(object);
      return object.at - state.time <= 1.7 && object.at >= state.time &&
        Math.abs(object.x - self.x) <= size.x + 1.36 && Math.abs(object.y - self.y) <= size.y + 0.43;
    });
    const incoming = this.get('incoming');
    let cue = '';
    if (warning) cue = 'Incoming fire';
    else if (obstacle?.kind === 'beam') cue = obstacle.y > 1.5 ? 'Duck under the barrier' : 'Climb over the barrier';
    else if (obstacle?.kind === 'pillar') cue = 'Steer around the pillar';
    else if (obstacle) cue = 'Debris ahead';
    incoming.hidden = state.phase !== 'flying' || !cue;
    if (incoming.textContent !== cue) incoming.textContent = cue;
  }

  private renderMath(question: QuestionView | null): void {
    const box = this.get('math');
    box.hidden = !question;
    this.get('math-prompt').hidden = !question;
    if (!question) {
      this.questionId = null;
      this.lastAnswer = null;
      return;
    }
    // The room sends many snapshots per second. Rebuilding the form with every
    // packet would erase answers mid-keystroke, so refresh it only on a new shot.
    if (this.questionId === question.id) return;
    this.questionId = question.id;
    const isBomb = question.weapon === 'bomb';
    const weapon = question.weapon === 'bomb' ? BOMB : WEAPONS[question.weapon];
    box.style.setProperty('--rank', weapon.color);
    box.dataset.bomb = String(isBomb);
    const title = isBomb ? 'Math Bomb · armed' : `LV ${question.weapon} · ${weapon.name}`;
    this.get('math-weapon').innerHTML = `${pickupIconMarkup(question.weapon)}<span>${title}</span>`;
    this.get('math-skill').textContent = question.lesson?.label ?? 'Three review answers';
    this.get('math-damage').textContent = isBomb ? `${weapon.damage} damage to every enemy` : `${weapon.damage} damage per hit`;
    const example = question.lesson?.example;
    this.get('math-example').hidden = !example;
    this.get('example-expression').textContent = example ?? '';
    this.get('hint').textContent = question.hint;
    const next = question.lesson?.next;
    this.get('math-next').hidden = !next;
    this.get('math-next').textContent = next ?
      `Next in ${next.correctNeeded} correct ${next.correctNeeded === 1 ? 'shot' : 'shots'} · ${next.label}` : '';
    const submit = this.get<HTMLButtonElement>('math-submit');
    submit.innerHTML = `${isBomb ? 'Detonate' : 'Fire'} <kbd>Enter</kbd>`;
    submit.disabled = false;
    this.get('equations').innerHTML = question.expressions.map((expression, index) => {
      const label = isBomb ? `Answer ${index + 1}` : 'Answer';
      return `<label class="equation"><span id="expression-${index}" class="expression">${esc(expression)}</span>
        <input aria-label="${label}" aria-describedby="expression-${index} hint" type="text" inputmode="numeric" maxlength="10" autocomplete="off" spellcheck="false" required placeholder="?"></label>`;
    }).join('');
    this.lastAnswer = this.get('equations').querySelector('input');
    this.keepAnswerFocus();
  }

  private keepAnswerFocus(): void {
    if (this.gameMenuVisible || this.state?.paused) return;
    if (this.questionId !== null && this.lastAnswer?.isConnected && document.activeElement !== this.lastAnswer) {
      this.lastAnswer.focus({ preventScroll: true });
    }
  }

  private restoreFlightFocus(): void {
    if (this.gameMenuVisible || this.state?.paused) return;
    if (this.mathReviewVisible) this.get('math-review-title').focus({ preventScroll: true });
    else this.keepAnswerFocus();
  }

  private renderMathReview(state: Snapshot | null): void {
    const review = state?.mathReview ?? null;
    if (state?.phase === 'won' || state?.phase === 'lost') {
      const context = state.result?.reason === 'wipe' && !this.resultReviewOpen ? 'hidden' : 'results';
      this.mathReview.render(review, context);
    } else if (state?.phase === 'flying' && !state.magneticRace && review) {
      const alive = state.players.some(player => player.id === state.selfId && player.shield > 0);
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
    if (!dialogue) {
      this.dialogueId = null;
      return;
    }
    if (this.dialogueId !== dialogue.id) {
      this.dialogueId = dialogue.id;
      const pilot = PILOTS[dialogue.speaker];
      box.style.setProperty('--speaker', pilot.color);
      this.get<HTMLImageElement>('talk-portrait').src = portraitUrl(dialogue.speaker);
      this.get('talk-speaker').textContent = pilot.name;
      this.get('talk-line').textContent = dialogue.text;
    }
    const button = this.get<HTMLButtonElement>('talk-advance');
    const alive = state?.players.some(player => player.id === state.selfId && player.shield > 0);
    button.disabled = dialogue.advanced || !alive;
    const text = dialogue.advanced || !alive ? `Ready ${dialogue.ready}/${dialogue.total}` : 'Continue <kbd>Space</kbd>';
    if (button.innerHTML !== text) button.innerHTML = text;
  }

  private renderResult(state: Snapshot): void {
    const result = state.result;
    if (!result) return;
    const won = result.reason === 'complete';
    if (state.runId !== this.resultId) {
      this.resultId = state.runId;
      this.get('result').dataset.reason = result.reason;
      const previous = previousBest(result.crewSize);
      const record = won && (previous === null || previous > result.time);
      if (record) saveBest(result.crewSize, result.time);
      const best = record ? result.time : previous;
      this.get('result-kicker').textContent = record ? 'PERSONAL BEST' : won ? 'SALVAGE SECURED' : 'SALVAGE CONTRACT FAILED';
      this.get('result-heading').textContent = won ? 'Job cleared' : result.reason === 'limit' ? 'Cutoff reached' : 'Crew wiped';
      const cause = this.get('result-cause');
      cause.hidden = !result.bombFailure;
      cause.textContent = result.bombFailure ? `Math Bomb backblast · ${MATH_FAILURE_LABELS[result.bombFailure]}` : '';
      this.get('result-time').textContent = timecode(result.time);
      this.get('result-stats').innerHTML = `<span>Contract <b>${esc(result.job)}</b></span>
        <span>Last route <b>${result.route ? ROUTE_NAMES[result.route] : 'Intake'}</b></span>
        <span>Local best · ${result.crewSize} pilot${result.crewSize === 1 ? '' : 's'} <b>${best === null ? '—' : timecode(best)}</b></span>
        <span>Correct shots <b>${result.correct} / ${result.attempted}</b></span><span>Contacts cleared <b>${result.kills}</b></span>`;
    }
    const primary = this.get<HTMLButtonElement>('result-action');
    this.get('result-review').hidden = result.reason !== 'wipe' || !state.mathReview;
    primary.disabled = state.online && state.hostId !== state.selfId;
    const text = primary.disabled ? 'Waiting for the host' : state.online ? 'Return crew to bay <kbd>Enter</kbd>' : 'Run again <kbd>Enter</kbd>';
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
    }
    if (this.backblastUntil && state?.phase !== 'flying') this.clearBackblast();
    if (!state) return;
    for (const [index, event] of state.events.entries()) {
      if (event.id > this.lastEvent) {
        this.lastEvent = event.id;
        if (state.phase === 'flying') {
          this.renderCrewBackblast(state, index);
          if (event.actorId === state.selfId && event.pickup && state.time - event.pickup.at <= PICKUP_CUE_MAX_AGE) {
            this.renderPickup(event.pickup);
          }
          if (event.actorId === state.selfId && event.shieldPickup && state.time - event.shieldPickup.at <= PICKUP_CUE_MAX_AGE) {
            this.renderShieldPickup(event.shieldPickup.restored);
          }
        }
        this.feedback(event, state.selfId);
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
      (pickup.equipped ? 'Math Bomb stowed' : 'Math Bomb already carried') :
      `<span class="visually-hidden">${gear.name} </span>${pickup.equipped ? 'Equipped' : 'Already equipped'}`;
  }

  private renderShieldPickup(restored: number): void {
    this.clearPickup();
    this.pickupUntil = this.updatedAt + 2200;
    if (restored > 0) this.get('crew-panel').dataset.repair = 'true';
    this.get('shield-feedback').textContent = restored ? `+${restored} shield` : 'Shield full';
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
    const damage = report.shieldLoss === null ? '' : ` · −${report.shieldLoss} shield`;
    notice.textContent = `${report.title} · ${report.detail}${damage}`;
    notice.hidden = false;
  }

  private clearBackblast(): void {
    this.backblastUntil = 0;
    this.get('bomb-backblast').hidden = true;
    this.get('bomb-backblast').textContent = '';
  }

  private feedback(event: GameEvent, self: string): void {
    let text = '';
    let bad = false;
    if (event.type === 'shot' && event.actorId === self) {
      text = `HIT ${event.amount}`;
    } else if (event.type === 'destroy' && event.actorId === self) {
      text = event.text ?? '';
    } else if (event.type === 'impact' && event.targetId === self) {
      const cause = event.source === 'wall' ? 'Wall scrape · ' : event.source === 'debris' ? 'Debris impact · ' :
        event.source === 'bomb' ? 'Bomb backblast · ' : 'Enemy hit · ';
      text = `${cause}−${event.amount} shield`;
      bad = true;
    } else if ((event.type === 'bomb' && !event.failure) || event.type === 'down' || event.type === 'route') {
      text = event.text ?? '';
      bad = event.type === 'down';
    }
    if (!text) return;
    const feedback = this.get('flight-feedback');
    feedback.dataset.bad = String(bad);
    feedback.textContent = text;
    this.feedbackUntil = performance.now() + 2100;
  }
}
