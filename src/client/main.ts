import './styles.css';
import { CODE_PATTERN } from '../shared/protocol.ts';
import type { GameInput, RoomRequest } from '../shared/protocol.ts';
import { clamp, isPilot, pilotCanFly } from '../shared/model.ts';
import type { FlightMode, Snapshot, Steering } from '../shared/model.ts';
import type { RollDirection } from '../shared/ship-roll.ts';
import { CueAudio } from './audio.ts';
import { DamageFeedback } from './damage-feedback.ts';
import { FlightClock } from './flight-clock.ts';
import { TunnelScene } from './scene.ts';
import { newShipLosses, shipBreakupSeconds } from './ship-loss.ts';
import { onlineConnection, readSeat, soloConnection } from './transport.ts';
import type { GameConnection } from './transport.ts';
import { CockpitUI } from './ui.ts';
import { PICKUP_CUE_MAX_AGE } from './weapon-feedback.ts';
import { CREW_ROOMS_AVAILABLE } from './site.ts';
import { language, t } from './locale.ts';

const root = document.querySelector<HTMLElement>('#game');
if (!root) throw new Error('Missing game screen.');
document.documentElement.lang = language;

let connection: GameConnection | null = null;
let state: Snapshot | null = null;
let scene: TunnelScene | null = null;
let lastCueEvent = 0;
let breakupUntil = 0;
const audio = new CueAudio();
const damage = new DamageFeedback();
const flightClock = new FlightClock();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const held = new Set<string>();
const touches = new Map<number, Steering>();
const rollTouches = new Map<number, RollDirection>();
const firingPointers = new Set<number>();
const still: Steering = { x: 0, y: 0 };
let gamepadDirection = still;
let gamepadRoll: RollDirection = 0;
let direction = still;
let roll: RollDirection = 0;
let lastControlMode: FlightMode | 'idle' = 'idle';
let lastTransmission = 0;
let sentFire = false;
let lastFireTransmission = 0;
let buttonHeld = false;
let armHeld = false;
let controllersAvailable = true;

const ui = new CockpitUI(root, {
  action,
  answer: (question, values) => send({ type: 'answer', question, values }),
  continueMathReview: question => send({ type: 'continue-math-review', question }),
  lane: index => scene?.setLane(index),
});
const damageTint = ui.get('damage-tint');
let lastTint = 0;
reduceMotion.addEventListener('change', () => { damage.clear(); });

try {
  scene = new TunnelScene(ui.get('world', HTMLCanvasElement));
} catch (error) {
  console.warn('WebGL 2 could not start', error);
  root.dataset.renderer = 'unavailable';
  ui.status(t('WebGL 2 is unavailable. The cockpit controls still work.'), true);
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
  if (state?.phase !== snapshot.phase && snapshot.phase === 'flying') lastTransmission = 0;
  if (state?.flightMode !== snapshot.flightMode) {
    sentFire = false;
    lastFireTransmission = 0;
    if (snapshot.flightMode !== 'side-shooter') {
      held.delete(' ');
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
  if (magneticPhase !== state?.magneticRace?.phase) {
    if (magneticPhase === 'racing' || magneticPhase === 'regroup') audio.sprint(magneticPhase);
  }
  state = snapshot;
  scene?.update(snapshot, losses, focus?.id, now);
  ui.render(snapshot, now < breakupUntil);
  for (const event of snapshot.events) {
    if (event.id > lastCueEvent) {
      lastCueEvent = event.id;
      const pickupAt = event.pickup?.at ?? event.shieldPickup?.at;
      if (pickupAt !== undefined && (snapshot.phase !== 'flying' || snapshot.time - pickupAt > PICKUP_CUE_MAX_AGE)) continue;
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
  state = null;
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
    ui.status(t('Invite link copied.'));
  } catch {
    ui.status(t('Share room code {code}.', { code }));
  }
}

function action(name: string, value?: string): void {
  audio.unlock();
  switch (name) {
    case 'solo':
      leave();
      connection = soloConnection(callbacks);
      break;
    case 'create':
      openOnline({ type: 'create' });
      break;
    case 'join':
      ui.showJoin();
      break;
    case 'cancel-join':
      ui.hideJoin();
      break;
    case 'submit-join':
      if (value && CODE_PATTERN.test(value)) openOnline({ type: 'join', code: value });
      else ui.status(t('Enter the six-character room code.'), true);
      break;
    case 'copy':
      if (state?.code) void copyInvite(state.code);
      break;
    case 'pilot':
      if (isPilot(value)) send({ type: 'pilot', pilot: value });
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
    case 'open-game-menu':
      ui.showGameMenu();
      clearFlightInput();
      updateDirection();
      updateBlaster();
      break;
    case 'close-game-menu':
      ui.hideGameMenu();
      break;
    case 'toggle-pause':
      if (state && ui.canOpenGameMenu && state.selfId === state.leaderId) {
        const paused = !state.paused;
        if (send({ type: 'set-paused', paused }) && !paused) ui.hideGameMenu();
      }
      break;
    case 'advance':
      if (state?.dialogue) send({ type: 'advance', dialogue: state.dialogue.id });
      break;
    case 'arm':
      if (steeringActive() && state?.flightMode === 'math-tunnel') send({ type: 'arm' });
      break;
    case 'repeat':
      if (!ui.resultVisible || state?.hostId !== state?.selfId) return;
      send({ type: 'lobby' });
      break;
    case 'sound':
      audio.muted = !audio.muted;
      ui.setMuted(audio.muted);
      audio.unlock();
      break;
  }
}

function controlDirection(magnetic: boolean): Steering {
  const up = magnetic ? 'w' : 'ArrowUp';
  const down = magnetic ? 's' : 'ArrowDown';
  if (held.has('ArrowLeft') || held.has('ArrowRight') || held.has(up) || held.has(down)) {
    return {
      x: Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')),
      y: Number(held.has(up)) - Number(held.has(down)),
    };
  }
  if (touches.size) {
    const total = [...touches.values()].reduce((sum, item) => ({ x: sum.x + item.x, y: sum.y + item.y }), still);
    return { x: clamp(total.x, -1, 1), y: clamp(total.y, -1, 1) };
  }
  return gamepadDirection;
}

function controlRoll(): RollDirection {
  const buttons = [...rollTouches.values()];
  const left = held.has('a') || gamepadRoll === -1 || buttons.includes(-1);
  const right = held.has('d') || gamepadRoll === 1 || buttons.includes(1);
  return left === right ? 0 : left ? -1 : 1;
}

function steeringActive(): boolean {
  if (!state || state.paused || !ui.canOpenGameMenu || ui.gameMenuVisible) return false;
  const { selfId, players } = state;
  return players.some(pilot => pilot.id === selfId && pilot.connected && pilotCanFly(pilot));
}

function clearFlightInput(): void {
  held.clear();
  touches.clear();
  rollTouches.clear();
  firingPointers.clear();
}

function updateDirection(now = performance.now()): void {
  const magnetic = state?.phase === 'flying' ? state.magneticRace : null;
  const mode = !steeringActive() || magnetic?.phase === 'regroup' ? 'idle' : state?.flightMode ?? 'math-tunnel';
  const desired = mode === 'idle' ? still : controlDirection(mode === 'magnetic-sprint');
  const desiredRoll = mode === 'math-tunnel' || mode === 'magnetic-sprint' ? controlRoll() : 0;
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
      if (axisMode === 'magnetic-sprint') send({ type: 'race-drive', turn: direction.x, throttle: direction.y, roll });
      else if (axisMode !== 'idle') send({ type: 'drive', ...direction, roll });
    }
  }
}

function updateBlaster(now = performance.now()): void {
  if (state?.phase !== 'flying' || state.flightMode !== 'side-shooter' || state.paused) {
    sentFire = false;
    return;
  }
  const firing = steeringActive() && document.hasFocus() && (held.has(' ') || firingPointers.size > 0 || buttonHeld);
  if (firing === sentFire && (!firing || now - lastFireTransmission < 450)) return;
  sentFire = firing;
  lastFireTransmission = now;
  send({ type: 'blaster', firing });
}

function confirm(): void {
  if (ui.gameMenuVisible || ui.crewDossierVisible || state?.paused) return;
  if (state?.phase === 'flying' && state.flightMode === 'side-shooter') return;
  if (ui.bayVisible) ui.chooseLane();
  else if (state?.phase === 'lobby') ui.get('lobby-action', HTMLButtonElement).click();
  else if (ui.mathReviewVisible) ui.continueMathReview();
  else if (state?.phase === 'dialogue') action('advance');
  else if (state?.phase === 'won' || state?.phase === 'lost') action('repeat');
  else if (state?.question) ui.get('math-form', HTMLFormElement).requestSubmit();
}

const steeringKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
  audio.unlock();
  if (ui.crewDossierVisible) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === 'Escape') {
    if (ui.joinVisible) {
      event.preventDefault();
      ui.hideJoin();
    } else if (ui.gameMenuVisible || ui.canOpenGameMenu) {
      event.preventDefault();
      if (!event.repeat) action(ui.gameMenuVisible ? 'close-game-menu' : 'open-game-menu');
    } else if (state?.phase === 'lobby' && !state.online && !event.repeat) {
      event.preventDefault();
      action('leave');
    }
    return;
  }
  if (ui.gameMenuVisible || state?.paused) return;
  const input = event.target instanceof HTMLInputElement ? event.target : null;
  const form = input?.form;
  if (key === ' ' && form?.id === 'math-form' && !event.isComposing) {
    // Validate the full form and consume this press before a miss can open the review.
    event.preventDefault();
    if (!event.repeat) form.requestSubmit();
    return;
  }
  const button = event.target instanceof HTMLButtonElement && event.target.offsetParent ? event.target : null;
  const link = event.target instanceof HTMLAnchorElement && event.target.href;
  if (ui.bayVisible && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    event.preventDefault();
    if (!event.repeat) ui.shiftLane(key === 'ArrowLeft' ? -1 : 1);
    return;
  }
  // Steering belongs to the active ship, including when a portrait or answer
  // field has focus. Consume the keys here to keep them from moving the caret.
  const magnetic = state?.phase === 'flying' && state.magneticRace;
  const rollKey = state?.flightMode !== 'side-shooter' && (key === 'a' || key === 'd');
  if (steeringActive() && (steeringKeys.includes(key) || rollKey || (magnetic && (key === 'w' || key === 's')))) {
    held.add(key);
    event.preventDefault();
    updateDirection();
    return;
  }
  const sideFire = !button || button.id === 'touch-fire' || held.has(' ');
  if (key === ' ' && state?.phase === 'flying' && state.flightMode === 'side-shooter' && sideFire) {
    event.preventDefault();
    held.add(key);
    updateBlaster();
    return;
  }
  if (key === 'b' && state?.phase === 'flying' && state.flightMode === 'math-tunnel' && !event.repeat) {
    event.preventDefault();
    action('arm');
    return;
  }
  if (key === ' ' && ui.mathReviewVisible && (!button || button.id === 'math-review-continue')) {
    event.preventDefault();
    if (!event.repeat) ui.continueMathReview();
    return;
  }
  if (key === ' ' && state?.phase === 'dialogue' && !input && (!button || button.dataset.action === 'advance')) {
    // Handle Space once here, including on Continue itself. Prevent the native
    // key-up click from also readying the next portrait after the card changes.
    event.preventDefault();
    if (!event.repeat) confirm();
    return;
  }
  if (key === 'Enter' && !input && !button && !link && !event.repeat) {
    event.preventDefault();
    confirm();
  }
});
window.addEventListener('keyup', event => {
  held.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  updateDirection();
  updateBlaster();
});
window.addEventListener('blur', () => {
  clearFlightInput();
  updateDirection();
  updateBlaster();
});
window.addEventListener('pointerdown', () => { audio.unlock(); });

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
  if (!controllersAvailable) return;
  let pad: Gamepad | null | undefined;
  try {
    pad = navigator.getGamepads().find(candidate => candidate !== null);
  } catch {
    // An embedded preview can deny Gamepad access. That optional input should
    // never stop the keyboard controls or the render loop.
    controllersAvailable = false;
    gamepadDirection = still;
    gamepadRoll = 0;
    buttonHeld = false;
    return;
  }
  if (!pad) {
    gamepadDirection = still;
    gamepadRoll = 0;
    buttonHeld = false;
    armHeld = false;
    return;
  }
  const x = pad.axes.at(0) ?? 0;
  const y = pad.axes.at(1) ?? 0;
  const next = {
    x: pad.buttons.at(14)?.pressed || x < -0.33 ? -1 : pad.buttons.at(15)?.pressed || x > 0.33 ? 1 : 0,
    y: pad.buttons.at(13)?.pressed || y > 0.33 ? -1 : pad.buttons.at(12)?.pressed || y < -0.33 ? 1 : 0,
  };
  if (ui.bayVisible && next.x && next.x !== gamepadDirection.x) ui.shiftLane(next.x);
  gamepadDirection = next;
  const rollLeft = pad.buttons.at(4)?.pressed ?? false;
  const rollRight = pad.buttons.at(5)?.pressed ?? false;
  gamepadRoll = rollLeft === rollRight ? 0 : rollLeft ? -1 : 1;
  const pressed = pad.buttons.at(0)?.pressed ?? false;
  const armed = pad.buttons.at(2)?.pressed ?? false;
  if (pressed && !buttonHeld) confirm();
  if (armed && !armHeld) action('arm');
  buttonHeld = pressed;
  armHeld = armed;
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
  scene?.draw(animationTime, shake, lastControlMode === 'magnetic-sprint' ? direction.y : 0);
  if (breakupUntil && animationTime >= breakupUntil) {
    breakupUntil = 0;
    ui.render(state);
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
