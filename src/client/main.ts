import './styles.css';
import './run-debrief.css';
import './fast-math.css';
import './mode-recap.css';
import { CODE_PATTERN } from '../shared/protocol.ts';
import type { GameInput, RoomRequest } from '../shared/protocol.ts';
import { clamp, isPilot, pilotCanFly } from '../shared/model.ts';
import type { Snapshot, Steering, SteeringMode } from '../shared/model.ts';
import { isFastMathTier } from '../shared/fast-math.ts';
import { crewModeInputs } from './crew-mode.ts';
import type { RollDirection } from '../shared/ship-roll.ts';
import { CueAudio } from './audio.ts';
import { soundtrackUrl } from './music/catalog.ts';
import type { MusicCue, Soundtrack } from './music/catalog.ts';
import { MusicPlayer } from './music/player.ts';
import { drawSoundtrack } from './music/rotation.ts';
import { scoreCue } from './music/score-cues.ts';
import { DamageFeedback } from './damage-feedback.ts';
import { FlightClock } from './flight-clock.ts';
import { TunnelScene } from './scene.ts';
import { newShipLosses, shipBreakupSeconds } from './ship-loss.ts';
import { isContractFormat } from '../shared/contract-format.ts';
import { onlineConnection, readSeat, soloConnection } from './transport.ts';
import type { GameConnection } from './transport.ts';
import { CockpitUI } from './ui.ts';
import { PICKUP_CUE_MAX_AGE } from './weapon-feedback.ts';
import { CREW_ROOMS_AVAILABLE } from './site.ts';
import { language, t } from './locale.ts';
import { bindingHeld, bindingKeys, flightKeyboard, flightSteeringMode, keyboardSteering } from './keyboard.ts';
import type { KeyboardKey } from './keyboard.ts';
import { bindKeyboard } from './keyboard-input.ts';
import { VerticalControls } from './vertical-controls.ts';

const root = document.querySelector<HTMLElement>('#game');
if (!root) throw new Error('Missing game screen.');
document.documentElement.lang = language;
document.querySelector('meta[name="description"]')?.setAttribute('content', t('app.description'));

let connection: GameConnection | null = null;
let state: Snapshot | null = null;
let scene: TunnelScene | null = null;
let lastCueEvent = 0;
let breakupUntil = 0;
const audio = new CueAudio();
const music = new MusicPlayer();
let soundtrack = drawSoundtrack();
let currentMusic: { cue: MusicCue; soundtrack: Soundtrack } | undefined;
const damage = new DamageFeedback();
const flightClock = new FlightClock();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const verticalControls = new VerticalControls();
const held = new Set<KeyboardKey>();
const touches = new Map<number, Steering>();
const rollTouches = new Map<number, RollDirection>();
const firingPointers = new Set<number>();
const still: Steering = { x: 0, y: 0 };
let gamepadDirection = still;
let gamepadRoll: RollDirection = 0;
let direction = still;
let roll: RollDirection = 0;
let lastControlMode: SteeringMode | 'idle' = 'idle';
let lastTransmission = 0;
let sentFire = false;
let lastFireTransmission = 0;
let buttonHeld = false;
let bombHeld = false;
let controllerNeedsRelease = false;
let controllersAvailable = true;

const ui = new CockpitUI(root, {
  action,
  answer: (question, values) => send({ type: 'answer', question, values }),
  continueMathReview: question => send({ type: 'continue-math-review', question }),
  selectMathLoadout: loadout => { send({ type: 'math-loadout', ...loadout }); },
  soundVolume: (channel, level) => {
    if (channel === 'music') music.setVolume(level);
    else audio.setVolume(level);
  },
}, verticalControls);
const damageTint = ui.get('damage-tint');
const soundtrackTitle = ui.get('bay-soundtrack');
soundtrackTitle.textContent = t(soundtrack.title);
let lastTint = 0;
reduceMotion.addEventListener('change', () => { damage.clear(); });

function rotateSoundtrack(): void {
  soundtrack = drawSoundtrack(soundtrack.id);
  soundtrackTitle.textContent = t(soundtrack.title);
}

function score(snapshot: Snapshot | null): void {
  const cue = scoreCue(snapshot);
  if (cue !== currentMusic?.cue || soundtrack !== currentMusic.soundtrack) {
    const victory = snapshot?.earthVictory;
    const departureAt = victory?.departureAt;
    const offset = victory && departureAt !== undefined ? victory.age - departureAt : undefined;
    if (cue === 'boss') music.preload(soundtrackUrl(soundtrack, 'victory'));
    if (cue === 'victory') music.preload(soundtrackUrl(soundtrack, 'debrief'));
    // Menu returns can switch tempo. Inside a run, cue changes share its bar grid.
    const onBar = snapshot !== null && snapshot.phase !== 'lobby' && currentMusic?.cue !== 'victory' && cue !== 'victory';
    void music.select(soundtrackUrl(soundtrack, cue), onBar, offset);
    currentMusic = { cue, soundtrack };
  }
  // Lower the bed under the dialogue and leave the departure cue room to land.
  const focus = snapshot?.paused ? .28 : snapshot?.dialogue ? .43 : snapshot?.question || snapshot?.mathReview ? .71 : 1;
  music.setDuck(.48 * focus);
}

function unlockAudio(): void {
  const context = audio.unlock();
  if (context) music.attach(context);
}

score(null);

try {
  scene = new TunnelScene(ui.get('world', HTMLCanvasElement));
} catch (error) {
  console.warn('WebGL 2 could not start', error);
  root.dataset.renderer = 'unavailable';
  ui.status(t('app.webglUnavailable'), true);
}

function update(snapshot: Snapshot): void {
  const received = performance.now();
  flightClock.setPaused(snapshot.paused, received);
  const now = flightClock.time(received);
  const losses = newShipLosses(state, snapshot);
  const localLoss = losses.find(loss => loss.id === snapshot.selfId);
  const self = snapshot.players.find(pilot => pilot.id === snapshot.selfId);
  const focus = snapshot.result?.reason === 'wipe' ? localLoss ?? losses[0] : self?.inSpacesuit ? undefined : localLoss;
  const samePilot = state?.runId === snapshot.runId && state.selfId === snapshot.selfId;
  if (snapshot.earthVictory && !state?.earthVictory && snapshot.earthVictory.age < .35) audio.victoryBlast();
  if (state?.phase !== snapshot.phase && snapshot.phase === 'flying') lastTransmission = 0;
  const enteringGallery = snapshot.flightMode === 'side-shooter' && state?.stage?.id !== snapshot.stage?.id;
  if (state?.flightMode !== snapshot.flightMode || enteringGallery) {
    sentFire = false;
    lastFireTransmission = 0;
    if (snapshot.flightMode !== 'side-shooter') {
      for (const key of bindingKeys('blaster')) held.delete(key);
      firingPointers.clear();
    }
  }
  if (snapshot.paused && !state?.paused) {
    clearFlightInput();
    lastControlMode = 'idle';
  }
  if (!samePilot) {
    lastCueEvent = 0;
    breakupUntil = 0;
    damage.clear();
  }
  if (focus && scene) {
    // Let the breakup finish before exposing the results and restart control.
    breakupUntil = now + shipBreakupSeconds(reduceMotion.matches) * 1000;
    damage.clear();
  }
  const magneticPhase = snapshot.phase === 'flying' ? snapshot.magneticRace?.phase : undefined;
  if (snapshot.bossIntro && (!samePilot || snapshot.bossIntro.enemyId !== state?.bossIntro?.enemyId)) audio.bossReveal();
  if (magneticPhase !== state?.magneticRace?.phase) {
    if (magneticPhase === 'racing' || magneticPhase === 'regroup') audio.sprint(magneticPhase);
  }
  const racer = snapshot.magneticRace?.racers.find(racer => racer.id === snapshot.selfId);
  const previousRacer = state?.magneticRace?.racers.find(racer => racer.id === snapshot.selfId);
  if (samePilot && racer && previousRacer && racer.mathBoosts > previousRacer.mathBoosts) audio.mathBoost();
  // Rematches draw when the crew returns to the lobby, including joined players.
  if (state && state.phase !== 'lobby' && snapshot.phase === 'lobby') rotateSoundtrack();
  state = snapshot;
  score(snapshot);
  scene?.update(snapshot, losses, focus?.id, now);
  ui.render(snapshot, now < breakupUntil);
  for (const event of snapshot.events) {
    if (event.id > lastCueEvent) {
      lastCueEvent = event.id;
      const pickupAt = event.repair?.at ?? event.orbitalSalvage?.at;
      if (pickupAt !== undefined && (snapshot.phase !== 'flying' || snapshot.time - pickupAt > PICKUP_CUE_MAX_AGE)) continue;
      if (event.bombBlast && snapshot.time - event.bombBlast.at > 0.8) continue;
      if (samePilot && !localLoss && !reduceMotion.matches && event.type === 'impact' && event.targetId === snapshot.selfId && (event.amount ?? 0) > 0) {
        damage.hit(now);
      }
      audio.cue(event, snapshot.selfId);
    }
  }
  if (losses.length) audio.shipDestroyed(Boolean(localLoss));
}

const callbacks = {
  state: update,
  status: (text: string) => { ui.status(text); },
  error: (text: string) => { ui.status(text, true); },
  joined: () => { ui.allowAnswerRetry(); },
  seatReplaced: leave,
};

function send(input: GameInput): boolean {
  return connection?.command(input) ?? false;
}

function openOnline(request: RoomRequest): void {
  connection?.close();
  connection = onlineConnection(request, callbacks);
}

function leave(): void {
  connection?.close();
  connection = null;
  if (state) rotateSoundtrack();
  state = null;
  score(null);
  clearFlightInput();
  breakupUntil = 0;
  damage.clear();
  const now = performance.now();
  flightClock.setPaused(false, now);
  const url = new URL(location.href);
  if (url.searchParams.has('crew')) {
    url.searchParams.delete('crew');
    history.replaceState(null, '', url);
  }
  ui.status('');
  ui.render(null);
  scene?.update(null, [], undefined, flightClock.time(now));
}

async function copyInvite(code: string): Promise<void> {
  const invite = new URL(location.pathname, location.href);
  invite.searchParams.set('crew', code);
  try {
    await navigator.clipboard.writeText(invite.href);
    ui.status(t('bay.inviteCopied'));
  } catch {
    ui.status(t('bay.shareCode', { code }));
  }
}

function action(name: string, value?: string): void {
  unlockAudio();
  switch (name) {
    case 'solo':
      leave();
      connection = soloConnection(callbacks);
      if (isContractFormat(value) && value !== 'mixed') send({ type: 'contract-format', format: value });
      break;
    case 'create':
      openOnline({ type: 'create' });
      break;
    case 'join':
      ui.showJoin();
      break;
    case 'cancel-join':
      if (ui.joinVisible) {
        leave();
        ui.hideJoin();
      }
      break;
    case 'submit-join':
      if (value && CODE_PATTERN.test(value)) openOnline({ type: 'join', code: value });
      else ui.status(t('room.codeRequired'), true);
      break;
    case 'copy':
      if (state?.code) void copyInvite(state.code);
      break;
    case 'pilot':
      if (isPilot(value)) send({ type: 'pilot', pilot: value });
      break;
    case 'crew-mode':
      if (state?.phase === 'lobby') for (const input of crewModeInputs(state, value)) send(input);
      break;
    case 'fast-math-tier':
      if (isFastMathTier(value)) send({ type: 'fast-math-tier', tier: value });
      break;
    case 'ready':
      send({ type: 'ready' });
      break;
    case 'start':
      send({ type: 'start' });
      break;
    case 'leave':
      leave();
      break;
    case 'show-controls':
      ui.showControls();
      break;
    case 'show-multiplayer-help':
      ui.showMultiplayerHelp();
      break;
    case 'open-game-menu':
      ui.showGameMenu();
      releaseFlightInput();
      break;
    case 'close-game-menu':
      ui.hideGameMenu();
      break;
    case 'toggle-pause':
      if (state && state.matchMode !== 'fast-math' && ui.canOpenGameMenu && state.selfId === state.leaderId) {
        const paused = !state.paused;
        if (send({ type: 'set-paused', paused }) && !paused) ui.hideGameMenu();
      }
      break;
    case 'advance':
      if (state?.dialogue) send({ type: 'advance', dialogue: state.dialogue.id });
      break;
    case 'deploy-bomb':
      if (state?.canDeployBomb && steeringActive()) send({ type: 'deploy-bomb' });
      break;
    case 'rank-down':
    case 'rank-up':
      if (ui.canChangeWeaponRank) send({ type: 'weapon-rank', step: name === 'rank-down' ? -1 : 1 });
      break;
    case 'repeat':
      if (!ui.resultVisible || state?.hostId !== state?.selfId) return;
      send({ type: 'lobby' });
      break;
    case 'open-sound-settings':
      ui.showSoundSettings();
      releaseFlightInput();
      break;
    case 'close-sound-settings':
      ui.hideSoundSettings();
      break;
  }
}

function controlDirection(mode: SteeringMode): Steering {
  const keyboard = keyboardSteering(mode, held);
  if (keyboard) return keyboard;
  const axes = touches.size ?
    [...touches.values()].reduce((sum, item) => ({ x: sum.x + item.x, y: sum.y + item.y }), still) : gamepadDirection;
  return { x: clamp(axes.x, -1, 1), y: flightKeyboard[mode].vertical ? clamp(axes.y, -1, 1) : 0 };
}

function controlRoll(mode: SteeringMode): RollDirection {
  const rollKeys = flightKeyboard[mode].roll;
  if (!rollKeys) return 0;
  const [leftRoll, rightRoll] = rollKeys;
  const buttons = [...rollTouches.values()];
  const left = bindingHeld(held, leftRoll) || gamepadRoll === -1 || buttons.includes(-1);
  const right = bindingHeld(held, rightRoll) || gamepadRoll === 1 || buttons.includes(1);
  return left === right ? 0 : left ? -1 : 1;
}

function steeringActive(): boolean {
  if (!document.hasFocus() || !state || state.paused || state.earthVictory || !ui.canOpenGameMenu || ui.localModalOpen) return false;
  const { selfId, players } = state;
  return players.some(pilot => pilot.id === selfId && pilot.connected && pilotCanFly(pilot));
}

function clearFlightInput(): void {
  held.clear();
  touches.clear();
  rollTouches.clear();
  firingPointers.clear();
  gamepadDirection = still;
  gamepadRoll = 0;
  controllerNeedsRelease = true;
}

function releaseFlightInput(): void {
  clearFlightInput();
  updateDirection();
  updateBlaster();
}

function updateDirection(now = performance.now()): void {
  const magnetic = state?.phase === 'flying' ? state.magneticRace : null;
  const mode = !steeringActive() || magnetic?.phase === 'regroup' ? 'idle' : flightSteeringMode(state?.flightMode ?? 'math-tunnel');
  const desired = mode === 'idle' ? still : verticalControls.apply(mode, controlDirection(mode));
  const desiredRoll = mode === 'idle' ? 0 : controlRoll(mode);
  // Repeat only a held input. This also repairs a lost first steering message
  // after a tab reconnects, while key release is sent immediately.
  if (mode !== lastControlMode || desired.x !== direction.x || desired.y !== direction.y || desiredRoll !== roll ||
      ((desired.x !== 0 || desired.y !== 0 || desiredRoll !== 0) && now - lastTransmission > 350)) {
    const axisMode = mode === 'idle' ? lastControlMode : mode;
    lastControlMode = mode;
    direction = desired;
    roll = desiredRoll;
    lastTransmission = now;
    // A personal menu closes only its pilot's inputs, so explicitly release
    // the previous axes while the rest of the room is still flying.
    if (ui.canOpenGameMenu && !state?.paused) {
      if (axisMode === 'magnetic-sprint') send({ type: 'race-drive', turn: direction.x, roll });
      else if (axisMode !== 'idle') send({ type: 'drive', ...direction, roll });
    }
  }
}

function updateBlaster(now = performance.now()): void {
  if (state?.phase !== 'flying' || state.flightMode !== 'side-shooter' || state.paused ||
      state.question?.weapon === 'bomb' || ui.mathReviewVisible) {
    sentFire = false;
    return;
  }
  const controllerFire = buttonHeld && !controllerNeedsRelease;
  const firing = steeringActive() && (bindingHeld(held, 'blaster') || firingPointers.size > 0 || controllerFire);
  if (firing === sentFire && (!firing || now - lastFireTransmission < 450)) return;
  sentFire = firing;
  lastFireTransmission = now;
  send({ type: 'blaster', firing });
}

function confirm(): void {
  if (ui.localModalOpen || state?.paused) return;
  if (state?.phase === 'flying' && state.flightMode === 'side-shooter' && state.question?.weapon !== 'bomb' && !ui.mathReviewVisible) return;
  if (ui.bayVisible) ui.activateLaunchCard();
  else if (state?.phase === 'lobby') ui.confirmCrewBay();
  else if (ui.mathReviewVisible) ui.continueMathReview();
  else if (state?.phase === 'dialogue') action('advance');
  else if (state?.phase === 'won' || state?.phase === 'lost') action('repeat');
  else if (state?.question) ui.submitAnswer();
}

bindKeyboard(ui, held, {
  state: () => state,
  action,
  canSteer: steeringActive,
  directionChanged: updateDirection,
  firingChanged: updateBlaster,
  confirm,
  unlockAudio,
});
window.addEventListener('blur', releaseFlightInput);
window.addEventListener('pointerdown', unlockAudio);

function bindFlightPointer(button: HTMLButtonElement, press: (id: number) => void, release: (id: number) => void): void {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !steeringActive()) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press(event.pointerId);
  });
  const end = (event: PointerEvent) => { release(event.pointerId); };
  button.addEventListener('pointerup', end);
  button.addEventListener('pointercancel', end);
  button.addEventListener('lostpointercapture', end);
}

for (const button of root.querySelectorAll<HTMLButtonElement>('[data-steer-x], [data-steer-y]')) {
  const axes = { x: Number(button.dataset.steerX ?? 0), y: Number(button.dataset.steerY ?? 0) };
  bindFlightPointer(button, id => {
    touches.set(id, axes);
    updateDirection();
  }, id => {
    touches.delete(id);
    updateDirection();
  });
}

for (const button of root.querySelectorAll<HTMLButtonElement>('[data-roll]')) {
  const side = button.dataset.roll === 'left' ? -1 : 1;
  bindFlightPointer(button, id => {
    rollTouches.set(id, side);
    updateDirection();
  }, id => {
    rollTouches.delete(id);
    updateDirection();
  });
}

bindFlightPointer(ui.get('touch-fire', HTMLButtonElement), id => {
  firingPointers.add(id);
  updateBlaster();
}, id => {
  firingPointers.delete(id);
  updateBlaster();
});

function sampleController(): void {
  if (!controllersAvailable || !document.hasFocus()) return;
  let pad: Gamepad | null | undefined;
  try {
    pad = navigator.getGamepads().find(candidate => candidate !== null);
  } catch {
    // An embedded preview can deny Gamepad access. That optional input should
    // never stop the keyboard controls or the render loop.
    controllersAvailable = false;
  }
  if (!pad) {
    gamepadDirection = still;
    gamepadRoll = 0;
    buttonHeld = false;
    bombHeld = false;
    controllerNeedsRelease = false;
    return;
  }
  const x = pad.axes.at(0) ?? 0;
  const y = pad.axes.at(1) ?? 0;
  const next = {
    x: pad.buttons.at(14)?.pressed || x < -0.33 ? -1 : pad.buttons.at(15)?.pressed || x > 0.33 ? 1 : 0,
    y: pad.buttons.at(13)?.pressed || y > 0.33 ? -1 : pad.buttons.at(12)?.pressed || y < -0.33 ? 1 : 0,
  };
  if (ui.bayVisible && !ui.localModalOpen) {
    const move = {
      x: next.x === gamepadDirection.x ? 0 : next.x,
      y: next.y === gamepadDirection.y ? 0 : next.y,
    };
    if (move.x || move.y) ui.moveLaunchFocus(move);
  }
  gamepadDirection = next;
  const rollLeft = pad.buttons.at(4)?.pressed ?? false;
  const rollRight = pad.buttons.at(5)?.pressed ?? false;
  gamepadRoll = rollLeft === rollRight ? 0 : rollLeft ? -1 : 1;
  const pressed = pad.buttons.at(0)?.pressed ?? false;
  const bomb = pad.buttons.at(2)?.pressed ?? false;
  // Regaining focus can reveal a press that happened in another tab.
  if (controllerNeedsRelease) controllerNeedsRelease = pressed || bomb;
  else {
    if (pressed && !buttonHeld) confirm();
    if (bomb && !bombHeld) action('deploy-bomb');
  }
  buttonHeld = pressed;
  bombHeld = bomb;
}

if (CREW_ROOMS_AVAILABLE) {
  const invitation = new URLSearchParams(location.search).get('crew')?.toUpperCase();
  const seat = readSeat();
  if (seat && (!invitation || invitation === seat.code)) openOnline({ type: 'resume', code: seat.code, token: seat.token });
  else if (invitation && CODE_PATTERN.test(invitation)) ui.showJoin(invitation);
}

function draw(now: number): void {
  sampleController();
  updateDirection(now);
  updateBlaster(now);
  ui.frame(now);
  const animationTime = flightClock.time(now);
  const { tint, shake } = damage.sample(animationTime);
  if (tint !== lastTint) {
    damageTint.style.opacity = String(tint);
    lastTint = tint;
  }
  scene?.draw(animationTime, shake);
  if (breakupUntil && animationTime >= breakupUntil) {
    breakupUntil = 0;
    ui.render(state);
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
