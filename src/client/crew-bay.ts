import './crew-dossier.css';
import { PILOTS } from '../shared/model.ts';
import { CONTRACT_FORMATS, CONTRACT_GRADES, includesMathTunnel } from '../shared/contract-format.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';
import { CrewDossier, crewDossierMarkup } from './crew-dossier.ts';
import { requireElement } from './dom.ts';
import { SHIP_DESIGNS } from './ships/designs.ts';
import { ShipPreviews } from './ships/ship-previews.ts';
import type { ShipPreviewSlot } from './ships/ship-previews.ts';
import { portraitUrl } from './site.ts';
import { t } from './locale.ts';
import { FAST_MATH_MISS_DAMAGE, FAST_MATH_SECONDS, FAST_MATH_TARGETS, FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathTier } from '../shared/fast-math.ts';
import { fastMathTierName } from './fast-math-hud.ts';

const PILOT_IDS = Object.keys(PILOTS) as PilotId[];
const FORMAT_LABELS = {
  mixed: 'contract.mixed', 'math-challenges': 'contract.mathChallenges', race: 'contract.race', 'side-shooter': 'contract.sideShooter',
} as const satisfies Record<ContractFormat, string>;
const TIER_DETAILS = {
  basic: 'fastMath.tierBasicDetail', standard: 'fastMath.tierStandardDetail', expert: 'fastMath.tierExpertDetail',
} as const satisfies Record<FastMathTier, string>;

function pilotCard(id: PilotId): string {
  const pilot = PILOTS[id];
  return `<button class="pilot-card" style="--pilot:${pilot.color}" type="button" data-action="pilot" data-value="${id}" aria-pressed="false">
    <span class="pilot-portrait">
      <img src="${portraitUrl(id)}" alt="" loading="lazy" decoding="async">
      <span class="pilot-state" hidden></span>
    </span>
    <span class="pilot-ship-view" aria-hidden="true"></span>
    <span class="pilot-info">
      <span class="pilot-name"><strong>${pilot.name}</strong><span class="pilot-ship-name">${SHIP_DESIGNS[id].name}</span></span>
      <span class="pilot-role">${t(pilot.roleKey)} / ${t(pilot.speciesKey)}</span>
      ${id === 'vesper' ? `<span class="pilot-leader">${t('bay.squadLeader')}</span>` : ''}
      <span class="pilot-description">${t(pilot.descriptionKey)}</span>
    </span>
  </button>`;
}

export const crewBayMarkup = `
  <section id="lobby" class="lobby" aria-labelledby="lobby-heading" hidden>
    <div class="lobby-heading">
      <div><p class="eyebrow"><span class="short-rule"></span><span id="lobby-mode"></span></p><h2 id="lobby-heading">${t('bay.title')}</h2></div>
      <div class="lobby-tools">
        <div id="room-identity" class="room-identity heavy-panel" hidden>
          <div><span class="eyebrow">${t('room.codeHeading')}</span><strong id="room-code"></strong></div>
          <button type="button" data-action="copy" class="text-button">${t('bay.copyInvite')}</button>
        </div>
        <button id="dossier-open" class="text-button dossier-open" type="button" aria-haspopup="dialog">${t('bay.meetCrew')}</button>
      </div>
    </div>
    <div class="lobby-match-options">
      <label>${t('fastMath.gameMode')}
        <select id="lobby-match-mode">
          <option value="salvage">${t('mode.salvage')}</option>
          <option value="fast-math">${t('mode.fastMath')}</option>
        </select>
      </label>
      <label id="lobby-contract-option">${t('contract.format')}
        <select id="lobby-contract-format" aria-describedby="lobby-contract-owner">
          ${CONTRACT_FORMATS.map(format => `<option value="${format}">${t(FORMAT_LABELS[format])}</option>`).join('')}
        </select>
      </label>
      <label id="lobby-contract-grade-option" hidden>${t('contract.practiceGrade')}
        <select id="lobby-contract-grade" aria-describedby="lobby-contract-owner">
          ${CONTRACT_GRADES.map(grade => `<option value="${grade}">${t('debrief.difficultyGrade', { grade })}</option>`).join('')}
        </select>
      </label>
      <p id="lobby-contract-owner" hidden>${t('contract.leaderSelects')}</p>
      <label id="lobby-tier-option" hidden>${t('fastMath.difficulty')}
        <select id="lobby-fast-math-tier" aria-describedby="lobby-tier-detail">
          ${(Object.keys(FAST_MATH_TIERS) as FastMathTier[]).map(tier =>
            `<option value="${tier}">${t('fastMath.tierOption', { tier: fastMathTierName(tier), points: FAST_MATH_TIERS[tier].points })}</option>`).join('')}
        </select>
      </label>
      <div id="lobby-fast-math-rules" hidden>
        <p id="lobby-tier-detail"></p>
        <p>${t('fastMath.roundRules', { seconds: FAST_MATH_SECONDS, targets: FAST_MATH_TARGETS, damage: FAST_MATH_MISS_DAMAGE })}</p>
        <p>${t('fastMath.oneHit')}</p>
        <p>${t('fastMath.tileWave')}</p>
        <p>${t('fastMath.tieBreak')}</p>
      </div>
    </div>
    <label class="crew-autopilot-option">
      <input id="lobby-autopilot-crew" type="checkbox">
      <span>${t('bay.autopilotCrew')}</span>
    </label>
    <div class="pilot-picker">
      <div id="pilot-list" class="pilot-list" role="group" aria-label="${t('bay.pickPilot')}">${PILOT_IDS.map(pilotCard).join('')}</div>
      <canvas class="pilot-previews" aria-hidden="true"></canvas>
    </div>
    <div class="lobby-footer">
      <button type="button" class="text-button" id="lobby-leave" data-action="leave">${t('bay.backToMenu')}</button>
      <p id="lobby-status" role="status" hidden></p>
      <button type="button" class="primary" id="lobby-action" data-action="start">${t('bay.launchSolo')}</button>
    </div>
    ${crewDossierMarkup}
  </section>`;

export class CrewBay {
  private readonly root: HTMLElement;
  private readonly picker: HTMLElement;
  private readonly previewCanvas: HTMLCanvasElement;
  private readonly mode: HTMLSelectElement;
  private readonly format: HTMLSelectElement;
  private readonly grade: HTMLSelectElement;
  private readonly tier: HTMLSelectElement;
  private readonly autopilotCrew: HTMLInputElement;
  private readonly dossier: CrewDossier;
  private readonly cards: {
    pilot: PilotId; button: HTMLButtonElement; status: HTMLElement; element: HTMLElement;
  }[];
  private slots: readonly ShipPreviewSlot[];
  private previews?: ShipPreviews | null;
  private selected?: PilotId;

  constructor(root: HTMLElement, onOption: (name: string, value: string) => void) {
    this.root = root;
    this.picker = requireElement(root, '.pilot-picker');
    this.previewCanvas = requireElement(root, '.pilot-previews', HTMLCanvasElement);
    this.mode = requireElement(root, '#lobby-match-mode', HTMLSelectElement);
    this.format = requireElement(root, '#lobby-contract-format', HTMLSelectElement);
    this.grade = requireElement(root, '#lobby-contract-grade', HTMLSelectElement);
    this.tier = requireElement(root, '#lobby-fast-math-tier', HTMLSelectElement);
    this.autopilotCrew = requireElement(root, '#lobby-autopilot-crew', HTMLInputElement);
    this.autopilotCrew.addEventListener('change', () => { onOption('set-autopilot-crew', String(this.autopilotCrew.checked)); });
    this.mode.addEventListener('change', () => { onOption('match-mode', this.mode.value); });
    this.format.addEventListener('change', () => { onOption('contract-format', this.format.value); });
    this.grade.addEventListener('change', () => { onOption('contract-grade', this.grade.value); });
    this.tier.addEventListener('change', () => { onOption('fast-math-tier', this.tier.value); });
    this.cards = PILOT_IDS.map(pilot => {
      const button = requireElement(root, `[data-value="${pilot}"]`, HTMLButtonElement);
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
    this.get('lobby-mode').textContent = state.online ? t('bay.privateBanner') : t('bay.soloBanner');
    this.get('room-identity').hidden = !state.online;
    this.get('room-code').textContent = state.code ?? '';
    this.get('lobby-leave').textContent = state.online ? t('bay.leaveCrew') : t('bay.backToMenu');
    const fastMath = state.matchMode === 'fast-math';
    this.mode.disabled = !host;
    this.autopilotCrew.disabled = !host;
    this.autopilotCrew.checked = state.autopilotCrew;
    this.mode.value = state.matchMode;
    const leader = state.leaderId === state.selfId;
    const mathTunnel = includesMathTunnel(state.contract.format);
    this.format.disabled = !leader;
    this.format.value = state.contract.format;
    this.grade.disabled = !leader;
    this.grade.value = String(state.contract.grade);
    this.get('lobby-contract-option').hidden = fastMath;
    this.get('lobby-contract-grade-option').hidden = fastMath || mathTunnel;
    this.get('lobby-contract-owner').hidden = fastMath || leader;
    this.tier.value = state.fastMathTier;
    this.get('lobby-tier-option').hidden = !fastMath;
    this.get('lobby-fast-math-rules').hidden = !fastMath;
    this.get('lobby-tier-detail').textContent = t(TIER_DETAILS[state.fastMathTier]);

    for (const { pilot, button, status } of this.cards) {
      const player = state.players.find(member => member.pilot === pilot);
      const yours = pilot === this.selected;
      button.dataset.selected = String(yours);
      button.setAttribute('aria-pressed', String(yours));
      button.disabled = Boolean(player && !yours);
      const scheduled = state.autopilotCrew && !player;
      status.hidden = !state.online && !yours && !scheduled;
      status.textContent = yours ? t('bay.yourPilot') : player ? (player.connected ? t('bay.crewed') : t('bay.reconnecting')) :
        t(scheduled ? 'bay.autopilotOnLaunch' : 'bay.available');
    }

    const active = state.players.filter(player => player.connected);
    const waiting = active.some(player => player.id !== state.hostId && !player.ready);
    const needsLeader = !fastMath && mathTunnel && active.length > 1 && !active.some(player => player.pilot === 'vesper');
    const launch = requireElement(this.root, '#lobby-action', HTMLButtonElement);
    launch.dataset.action = host ? 'start' : 'ready';
    launch.textContent = state.online ? (host ? t('bay.launchCrew') : self?.ready ? t('bay.ready') : t('bay.readyUp')) : t('bay.launchSolo');
    launch.disabled = host && (waiting || needsLeader);
    const status = this.get('lobby-status');
    status.hidden = !state.online;
    const message = needsLeader ? t('bay.chooseVesper') :
      waiting ? t('bay.waitingForPilots') : t('bay.connectedCount', { count: active.length });
    if (status.textContent !== message) status.textContent = message;
  }

  enter(): void {
    // Repaint a retained canvas after it has been hidden during flight.
    this.previews?.invalidate();
    this.cards.find(card => card.pilot === this.selected)?.button.focus({ preventScroll: true });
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

  private get(id: string): HTMLElement {
    return requireElement(this.root, `#${id}`);
  }
}
