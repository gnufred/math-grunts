import { BOMB } from '../shared/math-bomb.ts';
import { isUpgradeChoice, nextWeaponUpgrade, UPGRADE_CHOICES, UPGRADE_SECONDS } from '../shared/upgrades.ts';
import type { UpgradeChoice, UpgradeView } from '../shared/upgrades.ts';
import { WEAPON_DETAILS } from '../shared/weapons.ts';
import type { WeaponLoadout } from '../shared/weapons.ts';
import { keycap, keycaps } from './control-guide.ts';
import { cycleButtonFocus, requireElement } from './dom.ts';
import { gameMenuNavigation, KEYBOARD_KEYS, UPGRADE_SHORTCUTS } from './keyboard.ts';
import { secondsLabel, t } from './locale.ts';
import { pickupIconMarkup } from './pickup-icons.ts';

export const upgradeMenuMarkup = `
  <dialog id="upgrade-menu" class="game-menu upgrade-menu heavy-panel" aria-labelledby="upgrade-title" aria-describedby="upgrade-status">
    <header class="upgrade-header">
      <h2 id="upgrade-title">${t('upgrade.title')}</h2>
      <strong id="upgrade-time" role="timer"></strong>
    </header>
    <progress id="upgrade-countdown" max="${UPGRADE_SECONDS}" aria-label="${t('upgrade.time')}"></progress>
    <p id="upgrade-status" role="status" tabindex="-1"></p>
    <div id="upgrade-options"></div>
    <footer class="upgrade-footer">
      <span class="game-menu-keys">
        <span>${keycaps(gameMenuNavigation)} ${t('controls.navigate')}</span>
        <span>${keycaps(['activate'])} ${t('common.select')}</span>
      </span>
      <small id="upgrade-ready"></small>
    </footer>
  </dialog>`;

function choiceName(choice: UpgradeChoice): string {
  if (choice === 'skip') return t('upgrade.skip');
  return t(choice === 'bomb' ? BOMB.nameKey : WEAPON_DETAILS[choice].nameKey);
}

function choiceMarkup(choice: UpgradeChoice, view: UpgradeView, loadout: WeaponLoadout, carriesBomb: boolean): string {
  const shortcut = UPGRADE_SHORTCUTS[choice];
  const weapon = choice !== 'skip' && choice !== 'bomb' ? choice : null;
  const next = weapon ? nextWeaponUpgrade(loadout, weapon, view) : undefined;
  const current = weapon ? loadout[weapon] : undefined;
  const enabled = view.canChoose && view.choice === null &&
    (choice === 'skip' || (choice === 'bomb' ? view.canStockBomb : next !== undefined));
  const name = choiceName(choice);
  const detail = weapon ? t(WEAPON_DETAILS[weapon].detailKey) : '';
  let note = '';
  if (next) note = current === undefined ? t('upgrade.unlock', { level: next.level }) :
    t('upgrade.raise', { current, level: next.level });
  else if (current !== undefined) note = t('upgrade.max', { level: current });
  else if (choice === 'bomb') note = t(carriesBomb ? 'upgrade.bombStocked' : 'upgrade.bombCharge');
  return `<button type="button" class="text-button upgrade-option" data-upgrade-choice="${choice}"
    data-chosen="${String(view.choice === choice)}" aria-keyshortcuts="${KEYBOARD_KEYS[shortcut].key}"${enabled ? '' : ' disabled'}>
    ${keycap(shortcut)}
    ${choice === 'skip' ? '' : pickupIconMarkup(choice)}
    <strong class="upgrade-name">${name}</strong>
    ${detail ? `<small class="upgrade-detail">${detail}</small>` : ''}
    ${note ? `<span class="upgrade-note">${note}</span>` : ''}
  </button>`;
}

export class UpgradeMenu {
  private readonly dialog: HTMLDialogElement;
  private readonly options: HTMLElement;
  private readonly status: HTMLElement;
  private readonly time: HTMLElement;
  private readonly ready: HTMLElement;
  private readonly progress: HTMLProgressElement;
  private view: UpgradeView | null = null;
  private optionsKey = '';

  constructor(dialog: HTMLDialogElement, choose: (gate: number, choice: UpgradeChoice) => void) {
    this.dialog = dialog;
    this.options = requireElement(dialog, '#upgrade-options');
    this.status = requireElement(dialog, '#upgrade-status');
    this.time = requireElement(dialog, '#upgrade-time');
    this.ready = requireElement(dialog, '#upgrade-ready');
    this.progress = requireElement(dialog, '#upgrade-countdown', HTMLProgressElement);
    this.dialog.addEventListener('cancel', event => { event.preventDefault(); });
    this.options.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button:enabled') : null;
      const choice = button?.dataset.upgradeChoice;
      const view = this.view;
      if (view?.canChoose && view.choice === null && isUpgradeChoice(choice)) choose(view.id, choice);
    });
  }

  get open(): boolean { return this.dialog.open; }

  moveFocus(step: -1 | 1): void { cycleButtonFocus(this.options, step); }

  select(choice: UpgradeChoice): void {
    this.options.querySelector<HTMLButtonElement>(`[data-upgrade-choice="${choice}"]:enabled`)?.click();
  }

  render(view: UpgradeView | null, loadout: WeaponLoadout, carriesBomb: boolean): void {
    this.view = view;
    if (!view) {
      if (this.open) this.dialog.close();
      this.optionsKey = '';
      return;
    }

    this.progress.value = view.remaining;
    const time = secondsLabel(Math.ceil(view.remaining));
    if (this.time.textContent !== time) this.time.textContent = time;
    const ready = view.total > 1 ? t('comms.readyCount', { ready: view.ready, total: view.total }) : '';
    if (this.ready.textContent !== ready) this.ready.textContent = ready;
    this.ready.hidden = !ready;

    const optionsKey = JSON.stringify([view.id, view.choice, view.canChoose, view.canStockBomb, loadout, carriesBomb]);
    if (this.optionsKey === optionsKey) return;
    this.optionsKey = optionsKey;
    this.options.innerHTML = UPGRADE_CHOICES.map(choice => choiceMarkup(choice, view, loadout, carriesBomb)).join('');
    this.status.textContent = view.choice === 'skip' ? t('upgrade.passed') :
      view.choice ? t('upgrade.chosen', { name: choiceName(view.choice) }) :
      view.canChoose ? t('upgrade.choose') : t('upgrade.spectating');
    if (!this.open) this.dialog.showModal();
    const firstOption = this.options.querySelector<HTMLButtonElement>('button:enabled');
    (firstOption ?? this.status).focus({ preventScroll: true });
  }
}
