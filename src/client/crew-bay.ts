import './crew-dossier.css';
import { MAX_PILOTS, PILOTS, RUN_LIMIT } from '../shared/model.ts';
import { CONTRACT_GRADES, includesMathTunnel } from '../shared/contract-format.ts';
import { CREW_MODES, crewModeInputs, currentCrewMode } from './crew-mode.ts';
import type { CrewMode } from './crew-mode.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';
import { CrewDossier, crewDossierMarkup } from './crew-dossier.ts';
import { keycaps, keyShortcuts, primaryKey } from './control-guide.ts';
import { cycleButtonFocus, requireElement } from './dom.ts';
import { crewPilotNavigation } from './keyboard.ts';
import { SHIP_DESIGNS } from './ships/designs.ts';
import { ShipPreviews } from './ships/ship-previews.ts';
import type { ShipPreviewSlot } from './ships/ship-previews.ts';
import { portraitUrl } from './site.ts';
import { t } from './locale.ts';
import { FAST_MATH_MISS_DAMAGE, FAST_MATH_SECONDS, FAST_MATH_TARGETS, FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathTier } from '../shared/fast-math.ts';
import { fastMathTierName } from './fast-math-hud.ts';
import { MathLoadoutPicker, mathLoadoutMarkup } from './math-loadout-picker.ts';
import type { WeaponLoadout } from '../shared/weapons.ts';

const PILOT_IDS = Object.keys(PILOTS) as PilotId[];
const MODE_LABELS = {
  mixed: 'contract.mixed', 'earth-orbit': 'contract.earth', 'math-challenges': 'contract.mathChallenges', race: 'contract.race',
  'side-shooter': 'contract.sideShooter', 'fast-math': 'mode.fastMath',
} as const satisfies Record<CrewMode, string>;

const MODE_GOALS = {
  mixed: t('contract.mixedGoal', { minutes: RUN_LIMIT / 60 }),
  'earth-orbit': t('contract.earthGoal', { minutes: RUN_LIMIT / 60 }),
  'math-challenges': t('contract.mathGoal', { minutes: RUN_LIMIT / 60 }),
  race: t('contract.raceGoal', { rooms: CONTRACT_GRADES.length }),
  'side-shooter': t('contract.sideGoal', { rooms: CONTRACT_GRADES.length }),
} as const;
const TIER_DETAILS = {
  basic: 'fastMath.tierBasicDetail', standard: 'fastMath.tierStandardDetail', expert: 'fastMath.tierExpertDetail',
} as const satisfies Record<FastMathTier, string>;

function pilotCard(id: PilotId): string {
  const pilot = PILOTS[id];
  return `<button class="pilot-card" style="--pilot:${pilot.color}" type="button" data-action="pilot" data-value="${id}" aria-pressed="false">
    <span class="pilot-portrait">
      <img src="${portraitUrl(id)}" alt="" loading="lazy" decoding="async">
    </span>
    <span class="pilot-ship-view" aria-hidden="true"></span>
    <span class="pilot-info">
      <span class="pilot-name"><strong>${pilot.name}</strong><span class="pilot-ship-name">${SHIP_DESIGNS[id].name}</span></span>
      <span class="pilot-role">${t(pilot.speciesKey)}${id === 'vesper' ? ` · ${t('bay.squadLeader')}` : ''}</span>
      <span class="pilot-state" hidden></span>
    </span>
  </button>`;
}

export const crewBayMarkup = `
  <section id="lobby" class="lobby" aria-labelledby="lobby-heading" hidden>
    <div class="lobby-heading">
      <h2 id="lobby-heading">${t('bay.title')}</h2>
      <div id="room-identity" class="room-identity heavy-panel" hidden>
        <div><span>${t('room.code')}</span><strong id="room-code"></strong></div>
        <button type="button" data-action="copy" class="text-button">${t('bay.copyInvite')}</button>
      </div>
    </div>
    <div class="lobby-setup heavy-panel">
      <div class="lobby-match-options">
        <label>${t('fastMath.gameMode')}
          <select id="lobby-match-mode" aria-describedby="lobby-mode-goal lobby-contract-owner">
            ${CREW_MODES.map(mode => `<option value="${mode}">${t(MODE_LABELS[mode])}</option>`).join('')}
          </select>
        </label>
        <label id="lobby-tier-option" hidden>${t('fastMath.difficulty')}
          <select id="lobby-fast-math-tier" aria-describedby="lobby-tier-detail">
            ${(Object.keys(FAST_MATH_TIERS) as FastMathTier[]).map(tier =>
              `<option value="${tier}">${t('fastMath.tierOption', { tier: fastMathTierName(tier), points: FAST_MATH_TIERS[tier].points })}</option>`).join('')}
          </select>
        </label>
      </div>
      <p id="lobby-mode-goal"></p>
      <p id="lobby-tier-detail" hidden></p>
      <p id="lobby-contract-owner" hidden></p>
    </div>
    <div class="pilot-section">
      <div class="pilot-section-heading">
        <h3 id="pilot-list-heading">${t('bay.pickPilot')}
          <span class="pilot-keys" aria-hidden="true">${keycaps(crewPilotNavigation)}</span>
        </h3>
        <button id="dossier-open" class="text-button dossier-open" type="button" aria-haspopup="dialog" aria-controls="crew-dossier">
          ${t('bay.meetCrew')} <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div class="pilot-picker">
        <div id="pilot-list" class="pilot-list" role="group" aria-labelledby="pilot-list-heading">${PILOT_IDS.map(pilotCard).join('')}</div>
        <canvas class="pilot-previews" aria-hidden="true"></canvas>
      </div>
    </div>
    ${mathLoadoutMarkup}
    <div class="lobby-footer">
      <button type="button" class="text-button" id="lobby-leave" data-action="leave">${t('bay.backToMenu')}</button>
      <p id="lobby-status" role="status" hidden></p>
      <button type="button" class="primary" id="lobby-action" data-action="start" aria-keyshortcuts="${keyShortcuts('confirm')}">
        <span id="lobby-action-label">${t('bay.launchCrew')}</span>
        <span class="lobby-action-key" aria-hidden="true">${primaryKey('confirm')}</span>
      </button>
    </div>
    ${crewDossierMarkup}
  </section>`;

export class CrewBay {
  private readonly root: HTMLElement;
  private readonly picker: HTMLElement;
  private readonly pilotList: HTMLElement;
  private readonly previewCanvas: HTMLCanvasElement;
  private readonly mode: HTMLSelectElement;
  private readonly tier: HTMLSelectElement;
  private readonly launch: HTMLButtonElement;
  private readonly dossier: CrewDossier;
  private readonly loadout: MathLoadoutPicker;
  private readonly cards: {
    pilot: PilotId; button: HTMLButtonElement; status: HTMLElement; element: HTMLElement;
  }[];
  private slots: readonly ShipPreviewSlot[];
  private previews?: ShipPreviews | null;
  private selected?: PilotId;

  constructor(root: HTMLElement, onOption: (name: string, value: string) => void, onLoadout: (loadout: WeaponLoadout) => void) {
    this.root = root;
    this.picker = requireElement(root, '.pilot-picker');
    this.pilotList = requireElement(root, '#pilot-list');
    this.previewCanvas = requireElement(root, '.pilot-previews', HTMLCanvasElement);
    this.mode = requireElement(root, '#lobby-match-mode', HTMLSelectElement);
    this.tier = requireElement(root, '#lobby-fast-math-tier', HTMLSelectElement);
    this.launch = requireElement(root, '#lobby-action', HTMLButtonElement);
    this.loadout = new MathLoadoutPicker(requireElement(root, '#lobby-math-loadout', HTMLFieldSetElement), onLoadout);
    this.mode.addEventListener('change', () => { onOption('crew-mode', this.mode.value); });
    this.tier.addEventListener('change', () => { onOption('fast-math-tier', this.tier.value); });
    const footer = requireElement(root, '.lobby-footer');
    this.cards = PILOT_IDS.map(pilot => {
      const button = requireElement(root, `[data-value="${pilot}"]`, HTMLButtonElement);
      button.addEventListener('focus', () => {
        // Native focus scrolling uses the viewport edge, so leave room for the sticky footer and focus ring.
        const overlap = button.getBoundingClientRect().bottom + 6 - footer.getBoundingClientRect().top;
        if (overlap > 0) window.scrollBy(0, overlap);
      });
      return {
        pilot, button, status: requireElement(button, '.pilot-state'),
        element: requireElement(button, '.pilot-ship-view'),
      };
    });
    this.slots = this.cards;
    const dialog = requireElement(root, '#crew-dossier', HTMLDialogElement);
    this.dossier = new CrewDossier(dialog, slot => { this.setPreviewTarget(slot); });
    this.get('dossier-open').addEventListener('click', () => { this.dossier.show(this.selected ?? 'vesper'); });
  }

  render(state: Snapshot): void {
    const self = state.players.find(player => player.id === state.selfId);
    const host = state.hostId === state.selfId;
    this.selected = self?.pilot;
    this.get('room-identity').hidden = state.code === null;
    this.get('room-code').textContent = state.code ?? '';
    const fastMath = state.matchMode === 'fast-math';
    const choice = currentCrewMode(state);
    this.loadout.render(!fastMath && includesMathTunnel(state.contract.format), self?.weapons);
    let canChangeMode = false;
    for (const option of this.mode.options) {
      const editable = crewModeInputs(state, option.value).length > 0;
      option.disabled = option.value !== choice && !editable;
      canChangeMode ||= editable;
    }
    this.mode.disabled = !canChangeMode;
    this.mode.value = choice;
    const leader = state.leaderId === state.selfId;
    const owner = this.get('lobby-contract-owner');
    owner.hidden = (fastMath && host) || (!fastMath && leader);
    owner.textContent = t(fastMath ? 'bay.hostChoosesMode' : 'contract.leaderSelects');
    this.get('lobby-mode-goal').textContent = fastMath ?
      t('fastMath.roundRules', { seconds: FAST_MATH_SECONDS, targets: FAST_MATH_TARGETS, damage: FAST_MATH_MISS_DAMAGE }) :
      MODE_GOALS[state.contract.format];
    this.tier.value = state.fastMathTier;
    this.get('lobby-tier-option').hidden = !fastMath;
    this.get('lobby-tier-detail').hidden = !fastMath;
    this.get('lobby-tier-detail').textContent = t(TIER_DETAILS[state.fastMathTier]);

    for (const { pilot, button, status } of this.cards) {
      const player = state.players.find(member => member.pilot === pilot);
      const yours = pilot === this.selected;
      button.dataset.selected = String(yours);
      button.setAttribute('aria-pressed', String(yours));
      button.disabled = Boolean(player && !yours);
      status.hidden = false;
      status.textContent = yours ? t('bay.yourPilot') : player ? (player.connected ? t('bay.crewed') : t('bay.reconnecting')) :
        t('bay.autopilotOnLaunch');
    }

    const active = state.players.filter(player => player.connected);
    const waiting = active.some(player => player.id !== state.hostId && !player.ready);
    this.launch.dataset.action = host ? 'start' : 'ready';
    if (host) this.launch.removeAttribute('aria-pressed');
    else this.launch.setAttribute('aria-pressed', String(Boolean(self?.ready)));
    this.get('lobby-action-label').textContent = t(host ? 'bay.launchCrew' : self?.ready ? 'bay.ready' : 'bay.readyUp');
    this.launch.disabled = host && waiting;
    const status = this.get('lobby-status');
    status.hidden = false;
    const message = waiting ? t('bay.waitingForPilots') :
      t('bay.crewCount', { humans: active.length, autopilots: MAX_PILOTS - active.length });
    if (status.textContent !== message) status.textContent = message;
  }

  enter(): void {
    // Repaint a retained canvas after it has been hidden during flight.
    this.previews?.invalidate();
    this.cards.find(card => card.pilot === this.selected)?.button.focus({ preventScroll: true });
  }

  movePilot(step: -1 | 1): void {
    const current = this.focusedPilotButton ?? this.cards.find(card => card.pilot === this.selected)?.button;
    const next = cycleButtonFocus(this.pilotList, step, current);
    if (next !== current) next?.click();
  }

  confirm(): void {
    if (this.launch.disabled) return;
    const focused = this.focusedPilotButton;
    if (focused && focused.dataset.value !== this.selected) focused.click();
    this.launch.click();
  }

  get dossierOpen(): boolean { return this.dossier.open; }

  closeDossier(): void { this.dossier.close(); }

  draw(now: number): void {
    if (this.root.hidden) return;
    if (this.previews === undefined) {
      try {
        this.previews = new ShipPreviews(this.previewCanvas, this.slots);
      } catch {
        this.previewCanvas.hidden = true;
        this.previews = null;
      }
    }
    this.previews?.draw(now, this.dossier.pilot ?? this.selected);
  }

  private setPreviewTarget(slot: ShipPreviewSlot | null): void {
    // Both surfaces use the same canvas and the same cached flight hulls.
    const parent = slot?.element ?? this.picker;
    if (this.previewCanvas.parentElement !== parent) parent.append(this.previewCanvas);
    this.slots = slot ? [slot] : this.cards;
    this.previews?.setSlots(this.slots);
  }

  private get focusedPilotButton(): HTMLButtonElement | undefined {
    return this.cards.find(({ button }) => button === document.activeElement && !button.disabled)?.button;
  }

  private get(id: string): HTMLElement {
    return requireElement(this.root, `#${id}`);
  }
}
