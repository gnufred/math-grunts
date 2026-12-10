import type { FlightMode, SteeringMode } from '../shared/model.ts';
import { requireElement } from './dom.ts';
import { bindingKeys, crewPilotNavigation, flightKeyboard, gameMenuNavigation, KEYBOARD_KEYS, launchNavigation } from './keyboard.ts';
import type { KeyboardAction, KeyboardKey } from './keyboard.ts';
import { t } from './locale.ts';
import type { PlainMessageKey } from '../shared/i18n/translate.ts';
import { CREW_ROOMS_AVAILABLE } from './site.ts';
import { INVERTIBLE_MODES } from './vertical-controls.ts';
import type { VerticalControls } from './vertical-controls.ts';

interface ControlRow {
  actions: readonly KeyboardAction[];
  label: PlainMessageKey;
  detail: PlainMessageKey;
  hint?: boolean;
}

type GuideSection = FlightMode | 'menus';

function directionActions(mode: SteeringMode): KeyboardAction[] {
  const { horizontal, vertical } = flightKeyboard[mode];
  return vertical ? [vertical[1], vertical[0], ...horizontal] : [...horizontal];
}

const guide: Readonly<Record<GuideSection, { title: PlainMessageKey; rows: readonly ControlRow[] }>> = {
  'fast-math': {
    title: 'mode.fastMath',
    rows: [
      { actions: directionActions('math-tunnel'), label: 'controls.steer', detail: 'controls.fastMathSteering' },
      { actions: flightKeyboard['math-tunnel'].roll ?? [], label: 'controls.roll', detail: 'controls.rollDetail' },
      { actions: ['numberTile'], label: 'controls.numberTile', detail: 'controls.numberTileDetail' },
      { actions: ['submitMath'], label: 'controls.submitAnswers', detail: 'controls.fastMathSubmit' },
    ],
  },
  'math-tunnel': {
    title: 'mode.mathTunnel',
    rows: [
      { actions: directionActions('math-tunnel'), label: 'controls.steer', hint: true,
        detail: 'controls.mathSteering' },
      { actions: flightKeyboard['math-tunnel'].roll ?? [], label: 'controls.roll', hint: true,
        detail: 'controls.rollDetail' },
      { actions: ['submitMath'], label: 'controls.submitAnswers', detail: 'controls.submitDetail' },
      { actions: ['focusNext', 'focusPrevious'], label: 'controls.answerFocus',
        detail: 'controls.answerFocusDetail' },
      { actions: ['quizChoice'], label: 'controls.quizChoice', detail: 'controls.quizChoiceDetail' },
      { actions: ['continue'], label: 'common.continue', detail: 'controls.continueDetail' },
      { actions: ['rankDown', 'rankUp'], label: 'weapon.adjustRank', detail: 'controls.adjustRankDetail' },
      { actions: ['bomb'], label: 'weapon.deployBomb', detail: 'controls.deployBombDetail' },
      { actions: flightKeyboard['math-tunnel'].horizontal, label: 'controls.chooseRoute',
        detail: 'controls.chooseRouteDetail' },
    ],
  },
  'side-shooter': {
    title: 'mode.sideShooter',
    rows: [
      { actions: directionActions('side-shooter'), label: 'controls.steer', hint: true,
        detail: 'controls.gallerySteering' },
      { actions: ['blaster'], label: 'gallery.holdFire', hint: true,
        detail: 'controls.galleryFire' },
      { actions: ['bomb'], label: 'weapon.deployBomb', detail: 'controls.deployBombDetail' },
    ],
  },
  'magnetic-sprint': {
    title: 'mode.magneticSprint',
    rows: [
      { actions: flightKeyboard['magnetic-sprint'].horizontal, label: 'sprint.orbit', hint: true,
        detail: 'controls.sprintSteering' },
      { actions: flightKeyboard['magnetic-sprint'].roll ?? [], label: 'controls.roll', hint: true,
        detail: 'controls.rollDetail' },
    ],
  },
  menus: {
    title: 'controls.menus',
    rows: [
      { actions: launchNavigation.levels, label: 'controls.launchLevels',
        detail: CREW_ROOMS_AVAILABLE ? 'controls.launchLevelsDetail' : 'controls.launchHostingDetail' },
      ...(CREW_ROOMS_AVAILABLE ? [
        { actions: launchNavigation.rooms, label: 'controls.launchRooms', detail: 'controls.launchRoomsDetail' },
      ] as const : []),
      { actions: crewPilotNavigation, label: 'bay.pickPilot', detail: 'controls.crewPilotDetail' },
      { actions: ['confirm'], label: 'common.confirm', detail: 'controls.confirmDetail' },
      { actions: gameMenuNavigation, label: 'controls.navigate', detail: 'controls.gameMenuNavigation' },
      { actions: ['focusNext', 'focusPrevious'], label: 'controls.moveFocus', detail: 'controls.moveFocusDetail' },
      { actions: ['activate'], label: 'controls.activateButton', detail: 'controls.activateButtonDetail' },
      { actions: ['back'], label: 'controls.back',
        detail: 'controls.backDetail' },
    ],
  },
};

const sections = Object.keys(guide) as GuideSection[];

export function keycap(key: KeyboardKey): string {
  const definition = KEYBOARD_KEYS[key];
  const modifier = 'shift' in definition && definition.shift ? `${t('key.shift')}+` : '';
  const name = modifier + ('label' in definition ? t(definition.label) : definition.key.toUpperCase());
  const visible = 'symbol' in definition ? definition.symbol : name;
  return `<kbd aria-label="${name}">${visible}</kbd>`;
}

export function primaryKey(action: KeyboardAction): string {
  const key = bindingKeys(action).at(0);
  return key ? keycap(key) : '';
}

export function keycaps(actions: readonly KeyboardAction[]): string {
  const keys = [...new Set(actions.flatMap(bindingKeys))];
  if (actions.length === 1 && actions[0] === 'numberTile') return `${keycap(keys[0])}–${keycap(keys[keys.length - 1])}`;
  return keys.map(keycap).join('');
}

export function keyShortcuts(action: KeyboardAction): string {
  return bindingKeys(action).map(key => {
    const definition = KEYBOARD_KEYS[key];
    const value = definition.key.length === 1 ? definition.key.toUpperCase() : definition.key;
    if (key === 'plus') return 'Plus';
    const name = value === ' ' ? 'Space' : value;
    return 'shift' in definition && definition.shift ? `Shift+${name}` : name;
  }).join(' ');
}

export function flightKeyHints(mode: FlightMode): string {
  return guide[mode].rows.filter(row => row.hint).map(({ actions, label }) =>
    `<span class="flight-key-hint">${keycaps(actions)} ${t(label)}</span>`).join('');
}

function inversionOption(section: GuideSection): string {
  if (!INVERTIBLE_MODES.some(mode => mode === section)) return '';
  return `<label class="control-option">
    <input id="invert-vertical-${section}" type="checkbox" aria-labelledby="invert-label-${section}" aria-describedby="invert-hint-${section}">
    <span>
      <strong id="invert-label-${section}">${t('controls.invertVertical')}</strong>
      <small id="invert-hint-${section}">${t('controls.invertVerticalDetail')}</small>
    </span>
  </label>`;
}

export const controlsMarkup = `
  <dialog id="controls-dialog" class="controls-dialog heavy-panel" aria-labelledby="controls-title">
    <header class="controls-header">
      <h2 id="controls-title">${t('controls.keyboard')}</h2>
      <button id="controls-close" class="text-button" type="button" aria-keyshortcuts="${keyShortcuts('back')}">${t('common.close')} ${primaryKey('back')}</button>
    </header>
    <div class="controls-nav" role="group" aria-label="${t('controls.sections')}">
      ${sections.map(section => `<button type="button" class="text-button" data-controls-nav="${section}"
        aria-controls="controls-${section}" aria-pressed="false">${t(guide[section].title)}</button>`).join('')}
    </div>
    <div class="controls-content" tabindex="0">
      ${sections.map(section => `<section id="controls-${section}" aria-label="${t(guide[section].title)}" hidden>
        ${inversionOption(section)}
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

  constructor(dialog: HTMLDialogElement, settings: VerticalControls, onInversionChange: () => void) {
    this.dialog = dialog;
    this.body = requireElement(dialog, '.controls-content');
    this.views = sections.map(section => {
      const button = requireElement(dialog, `[data-controls-nav="${section}"]`, HTMLButtonElement);
      button.addEventListener('click', () => { this.select(section); });
      return { section, button, panel: requireElement(dialog, `#controls-${section}`) };
    });
    for (const mode of INVERTIBLE_MODES) {
      const option = requireElement(dialog, `#invert-vertical-${mode}`, HTMLInputElement);
      option.checked = settings.isInverted(mode);
      option.addEventListener('change', () => {
        settings.setInverted(mode, option.checked);
        onInversionChange();
      });
    }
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
