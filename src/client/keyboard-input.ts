import type { Snapshot } from '../shared/model.ts';
import { supportsMathBomb } from '../shared/math-bomb.ts';
import { crewPilotNavigation, isSteeringKey, KEYBOARD_KEYS, launchMenuDirection, matchesBinding, menuFocusStep, readKeyboardKey } from './keyboard.ts';
import type { KeyboardKey } from './keyboard.ts';
import type { CockpitUI } from './ui.ts';

interface KeyboardInput {
  state: () => Snapshot | null;
  action: (name: string) => void;
  canSteer: () => boolean;
  directionChanged: () => void;
  firingChanged: () => void;
  confirm: () => void;
  unlockAudio: () => void;
}

function consume(event: KeyboardEvent, press: () => void): void {
  event.preventDefault();
  if (!event.repeat) press();
}

export function bindKeyboard(ui: CockpitUI, held: Set<KeyboardKey>, input: KeyboardInput): void {
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
    input.unlockAudio();
    const key = readKeyboardKey(event);
    if (!key) return;
    const state = input.state();
    if (matchesBinding(key, 'back')) {
      if (ui.soundSettingsVisible) consume(event, () => { ui.hideSoundSettings(); });
      else if (ui.controlsVisible) consume(event, () => { ui.hideControls(); });
      else if (ui.crewDossierVisible) consume(event, () => { ui.closeCrewDossier(); });
      else if (ui.joinVisible) consume(event, () => { input.action('cancel-join'); });
      else if (ui.gameMenuVisible || ui.canOpenGameMenu) {
        consume(event, () => { input.action(ui.gameMenuVisible ? 'close-game-menu' : 'open-game-menu'); });
      } else if (state?.phase === 'lobby') consume(event, () => { input.action('leave'); });
      return;
    }
    if (ui.gameMenuVisible && !ui.controlsVisible) {
      const step = menuFocusStep(key);
      if (step) consume(event, () => { ui.moveGameMenuFocus(step); });
      else if (event.repeat && matchesBinding(key, 'activate')) event.preventDefault();
      return;
    }
    if (ui.localModalOpen || state?.paused) return;

    if (state?.question?.numberTarget && matchesBinding(key, 'numberTile') && !event.isComposing) {
      consume(event, () => { ui.chooseNumberTile(Number(KEYBOARD_KEYS[key].key)); });
      return;
    }
    if (state?.question?.quiz && matchesBinding(key, 'quizChoice') && !event.isComposing) {
      consume(event, () => { ui.chooseQuizAnswer(Number(KEYBOARD_KEYS[key].key)); });
      return;
    }

    if (matchesBinding(key, 'focusNext') || matchesBinding(key, 'focusPrevious')) {
      if (ui.cycleAnswerFocus(matchesBinding(key, 'focusPrevious') ? -1 : 1)) event.preventDefault();
      return;
    }
    const field = event.target instanceof HTMLInputElement ? event.target : null;
    const rankControl = matchesBinding(key, 'rankDown') ? 'rank-down' :
      matchesBinding(key, 'rankUp') ? 'rank-up' : undefined;
    if (rankControl && !event.isComposing && (!field || field.form?.id === 'math-form')) {
      const button = ui.get(rankControl, HTMLButtonElement);
      // Route the shortcut through the visible button, including its disabled state at the rank limit.
      if (button.getClientRects().length) {
        consume(event, () => { button.click(); });
        return;
      }
    }
    if (matchesBinding(key, 'submitMath') && field?.form?.id === 'math-form' && !event.isComposing) {
      consume(event, () => { ui.submitAnswer(); });
      return;
    }
    const control = event.target instanceof Element ?
      event.target.closest('button, input, textarea, a[href], summary, [contenteditable="true"]') : null;
    if (state?.phase === 'lobby') {
      const [previous, next] = crewPilotNavigation;
      if ((!control || control.matches('.pilot-card')) && (matchesBinding(key, previous) || matchesBinding(key, next))) {
        consume(event, () => { ui.moveCrewPilot(matchesBinding(key, previous) ? -1 : 1); });
      } else if (matchesBinding(key, 'confirm') && (!control || control.matches('.pilot-card, #lobby-action'))) {
        consume(event, input.confirm);
      }
      return;
    }
    const launchDirection = ui.bayVisible ? launchMenuDirection(key) : undefined;
    if (launchDirection) {
      consume(event, () => { ui.moveLaunchFocus(launchDirection); });
      return;
    }
    const mode = state?.flightMode ?? 'math-tunnel';
    // Steering still owns its keys while comms, an answer, or a worked
    // solution has focus. Prevent the arrows from moving the answer caret.
    if (input.canSteer() && isSteeringKey(mode, key)) {
      event.preventDefault();
      held.add(key);
      input.directionChanged();
      return;
    }
    const blasterFocus = !control || control.id === 'touch-fire' || held.has(key);
    if (matchesBinding(key, 'blaster') && state?.phase === 'flying' && mode === 'side-shooter' &&
      state.question?.weapon !== 'bomb' && !ui.mathReviewVisible && blasterFocus) {
      event.preventDefault();
      held.add(key);
      input.firingChanged();
      return;
    }
    if (matchesBinding(key, 'bomb') && state?.phase === 'flying' && supportsMathBomb(mode)) {
      consume(event, () => { input.action('deploy-bomb'); });
      return;
    }
    if (matchesBinding(key, 'continue')) {
      if (ui.mathReviewVisible && (!control || control.id === 'math-review-continue')) {
        consume(event, () => { ui.continueMathReview(); });
        return;
      }
      if (state?.phase === 'dialogue' && (!control || control.id === 'talk-advance')) {
        // Consume a focused Continue press as well as a cockpit press so
        // the browser cannot also click the next card on key-up.
        consume(event, input.confirm);
        return;
      }
    }
    if (control) return;
    if (state?.question && matchesBinding(key, 'submitMath')) consume(event, input.confirm);
    else if ((ui.bayVisible || ui.resultVisible) && matchesBinding(key, 'confirm')) {
      consume(event, input.confirm);
    }
  });

  window.addEventListener('keyup', event => {
    const key = readKeyboardKey(event);
    if (!key || !held.delete(key)) return;
    input.directionChanged();
    input.firingChanged();
  });
}
