import type { FlightMode } from '../shared/model.ts';
import { requireElement } from './dom.ts';
import { bindingKeys, flightKeyboard, KEYBOARD_KEYS, launchNavigation } from './keyboard.ts';
import type { KeyboardAction, KeyboardKey } from './keyboard.ts';
import { t } from './locale.ts';
import type { Message } from './locale.ts';

interface ControlRow {
  actions: readonly KeyboardAction[];
  label: Message;
  detail: Message;
  hint?: boolean;
}

type GuideSection = FlightMode | 'menus';

function directionActions(mode: FlightMode): KeyboardAction[] {
  const { horizontal, vertical: [down, up] } = flightKeyboard[mode];
  return [up, down, ...horizontal];
}

const guide: Readonly<Record<GuideSection, { title: Message; rows: readonly ControlRow[] }>> = {
  'math-tunnel': {
    title: 'Math Tunnel',
    rows: [
      { actions: directionActions('math-tunnel'), label: 'Steer', hint: true,
        detail: 'Fly in two axes during combat, crew comms, and questions.' },
      { actions: flightKeyboard['math-tunnel'].roll ?? [], label: 'Roll', hint: true,
        detail: 'Hold to turn the hull on edge. Release to level it.' },
      { actions: ['submitMath'], label: 'Submit answers', detail: 'Type an integer in each answer field, then submit the shot.' },
      { actions: ['focusNext', 'focusPrevious'], label: 'Move between answers',
        detail: 'Cycle through the fields of a Math Bomb.' },
      { actions: ['continue'], label: 'Continue', detail: 'Advance crew comms or close a worked answer.' },
      { actions: ['bomb'], label: 'Arm Math Bomb', detail: 'Arm a collected bomb before the next shot.' },
      { actions: flightKeyboard['math-tunnel'].horizontal, label: 'Choose a route',
        detail: 'The squad leader steers left for an easier route and right for a harder one.' },
    ],
  },
  'side-shooter': {
    title: 'Seizure Gallery',
    rows: [
      { actions: directionActions('side-shooter'), label: 'Steer', hint: true,
        detail: 'Move ahead or fall back, and climb or descend in the side view.' },
      { actions: ['blaster'], label: 'Hold to fire', hint: true,
        detail: 'Tap for a single blaster pulse or hold for continuous fire.' },
    ],
  },
  'magnetic-sprint': {
    title: 'Magnetic Sprint',
    rows: [
      { actions: flightKeyboard['magnetic-sprint'].horizontal, label: 'Orbit', hint: true,
        detail: 'Steer around the tunnel wall.' },
      { actions: [flightKeyboard['magnetic-sprint'].vertical[1]], label: 'Boost', hint: true,
        detail: 'Hold to accelerate. Release to return to cruise speed.' },
      { actions: [flightKeyboard['magnetic-sprint'].vertical[0]], label: 'Brake', hint: true,
        detail: 'Hold to slow down for tighter turns.' },
      { actions: flightKeyboard['magnetic-sprint'].roll ?? [], label: 'Roll', hint: true,
        detail: 'Hold to turn the hull on edge. Release to level it.' },
    ],
  },
  menus: {
    title: 'Menus',
    rows: [
      { actions: launchNavigation, label: 'Select', detail: 'Highlight an option in the launch bay.' },
      { actions: ['confirm'], label: 'Confirm', detail: 'Confirm the highlighted option or submit the crew code.' },
      { actions: ['focusNext', 'focusPrevious'], label: 'Move focus', detail: 'Move to the next or previous button or link.' },
      { actions: ['activate'], label: 'Activate a button', detail: 'Use the focused button.' },
      { actions: ['back'], label: 'Menu or back',
        detail: 'Open the game menu during flight. Close Controls to return to the menu you came from.' },
    ],
  },
};

const sections = Object.keys(guide) as GuideSection[];

function keycap(key: KeyboardKey): string {
  const definition = KEYBOARD_KEYS[key];
  const modifier = 'shift' in definition && definition.shift ? `${t('Shift')}+` : '';
  const name = modifier + ('label' in definition ? t(definition.label) : definition.key.toUpperCase());
  const visible = 'symbol' in definition ? definition.symbol : name;
  return `<kbd aria-label="${name}">${visible}</kbd>`;
}

export function primaryKey(action: KeyboardAction): string {
  const key = bindingKeys(action).at(0);
  return key ? keycap(key) : '';
}

export function keycaps(actions: readonly KeyboardAction[]): string {
  return [...new Set(actions.flatMap(bindingKeys))].map(keycap).join('');
}

export function keyShortcuts(action: KeyboardAction): string {
  return bindingKeys(action).map(key => {
    const definition = KEYBOARD_KEYS[key];
    const value = definition.key.length === 1 ? definition.key.toUpperCase() : definition.key;
    const name = value === ' ' ? 'Space' : value;
    return 'shift' in definition && definition.shift ? `Shift+${name}` : name;
  }).join(' ');
}

export function flightKeyHints(mode: FlightMode): string {
  return guide[mode].rows.filter(row => row.hint).map(({ actions, label }) =>
    `<span class="flight-key-hint">${keycaps(actions)} ${t(label)}</span>`).join('');
}

export const controlsMarkup = `
  <dialog id="controls-dialog" class="controls-dialog heavy-panel" aria-labelledby="controls-title">
    <header class="controls-header">
      <h2 id="controls-title">${t('Keyboard controls')}</h2>
      <button id="controls-close" class="text-button" type="button" aria-keyshortcuts="${keyShortcuts('back')}">${t('Close')} ${primaryKey('back')}</button>
    </header>
    <div class="controls-nav" role="group" aria-label="${t('Control sections')}">
      ${sections.map(section => `<button type="button" class="text-button" data-controls-nav="${section}"
        aria-controls="controls-${section}" aria-pressed="false">${t(guide[section].title)}</button>`).join('')}
    </div>
    <div class="controls-content" tabindex="0">
      ${sections.map(section => `<section id="controls-${section}" aria-label="${t(guide[section].title)}" hidden>
        <dl>${guide[section].rows.map(({ actions, label, detail }) => `<div class="control-row">
          <dt>${t(label)}</dt><dd class="control-keycaps">${keycaps(actions)}</dd><dd class="control-detail">${t(detail)}</dd>
        </div>`).join('')}</dl>
      </section>`).join('')}
    </div>
  </dialog>`;

export class ControlGuide {
  private readonly dialog: HTMLDialogElement;
  private readonly body: HTMLElement;
  private readonly views: { section: GuideSection; button: HTMLButtonElement; panel: HTMLElement }[];

  constructor(dialog: HTMLDialogElement) {
    this.dialog = dialog;
    this.body = requireElement(dialog, '.controls-content');
    this.views = sections.map(section => {
      const button = requireElement(dialog, `[data-controls-nav="${section}"]`, HTMLButtonElement);
      button.addEventListener('click', () => { this.select(section); });
      return { section, button, panel: requireElement(dialog, `#controls-${section}`) };
    });
    requireElement(dialog, '#controls-close').addEventListener('click', () => { this.close(); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); this.close(); });
  }

  get open(): boolean { return this.dialog.open; }

  show(section: GuideSection): void {
    if (this.open) return;
    this.select(section);
    this.dialog.showModal();
    this.views.find(view => view.section === section)?.button.focus({ preventScroll: true });
  }

  close(): void {
    if (this.open) this.dialog.close();
  }

  private select(section: GuideSection): void {
    for (const view of this.views) {
      const selected = view.section === section;
      view.button.setAttribute('aria-pressed', String(selected));
      view.panel.hidden = !selected;
    }
    this.body.scrollTop = 0;
  }
}
