import './crew-dossier.css';
import { PILOTS } from '../shared/model.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';
import { CrewDossier, crewDossierMarkup } from './crew-dossier.ts';
import { requireElement } from './dom.ts';
import { SHIP_DESIGNS } from './ships/designs.ts';
import { ShipPreviews } from './ships/ship-previews.ts';
import type { ShipPreviewSlot } from './ships/ship-previews.ts';
import { portraitUrl } from './site.ts';
import { t } from './locale.ts';

const PILOT_IDS = Object.keys(PILOTS) as PilotId[];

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
      <span class="pilot-role">${t(pilot.role)} / ${t(pilot.species)}</span>
      ${id === 'vesper' ? `<span class="pilot-leader">${t('Squad leader')}</span>` : ''}
      <span class="pilot-description">${t(pilot.description)}</span>
    </span>
  </button>`;
}

export const crewBayMarkup = `
  <section id="lobby" class="lobby" aria-labelledby="lobby-heading" hidden>
    <div class="lobby-heading">
      <div><p class="eyebrow"><span class="short-rule"></span><span id="lobby-mode"></span></p><h2 id="lobby-heading">${t('Crew bay')}</h2></div>
      <div class="lobby-tools">
        <div id="room-identity" class="room-identity heavy-panel" hidden>
          <div><span class="eyebrow">${t('ROOM CODE')}</span><strong id="room-code"></strong></div>
          <button type="button" data-action="copy" class="text-button">${t('Copy invite')}</button>
        </div>
        <button id="dossier-open" class="text-button dossier-open" type="button" aria-haspopup="dialog">${t('Meet the crew')}</button>
      </div>
    </div>
    <div class="pilot-picker">
      <div id="pilot-list" class="pilot-list" role="group" aria-label="${t('Pick your pilot')}">${PILOT_IDS.map(pilotCard).join('')}</div>
      <canvas class="pilot-previews" aria-hidden="true"></canvas>
    </div>
    <div class="lobby-footer">
      <button type="button" class="text-button" id="lobby-leave" data-action="leave">${t('Back to main menu')}</button>
      <p id="lobby-status" role="status" hidden></p>
      <button type="button" class="primary" id="lobby-action" data-action="start">${t('Launch solo')}</button>
    </div>
    ${crewDossierMarkup}
  </section>`;

export class CrewBay {
  private readonly root: HTMLElement;
  private readonly picker: HTMLElement;
  private readonly previewCanvas: HTMLCanvasElement;
  private readonly dossier: CrewDossier;
  private readonly cards: {
    pilot: PilotId; button: HTMLButtonElement; status: HTMLElement; element: HTMLElement;
  }[];
  private slots: readonly ShipPreviewSlot[];
  private previews?: ShipPreviews | null;
  private selected?: PilotId;

  constructor(root: HTMLElement) {
    this.root = root;
    this.picker = requireElement(root, '.pilot-picker');
    this.previewCanvas = requireElement(root, '.pilot-previews', HTMLCanvasElement);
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
    this.get('lobby-mode').textContent = state.online ? t('SEWAGE INTAKE / PRIVATE ROOM') : t('SEWAGE INTAKE / SOLO CONTRACT');
    this.get('room-identity').hidden = !state.online;
    this.get('room-code').textContent = state.code ?? '';
    this.get('lobby-leave').textContent = state.online ? t('Leave crew') : t('Back to main menu');

    for (const { pilot, button, status } of this.cards) {
      const player = state.players.find(member => member.pilot === pilot);
      const yours = pilot === this.selected;
      button.dataset.selected = String(yours);
      button.setAttribute('aria-pressed', String(yours));
      button.disabled = Boolean(player && !yours);
      status.hidden = !state.online && !yours;
      status.textContent = yours ? t('YOUR PILOT') : player ? (player.connected ? t('CREWED') : t('RECONNECTING')) : t('AVAILABLE');
    }

    const active = state.players.filter(player => player.connected);
    const waiting = active.some(player => player.id !== state.hostId && !player.ready);
    const needsLeader = active.length > 1 && !active.some(player => player.pilot === 'vesper');
    const launch = requireElement(this.root, '#lobby-action', HTMLButtonElement);
    launch.dataset.action = host ? 'start' : 'ready';
    launch.textContent = state.online ? (host ? t('Launch crew') : self?.ready ? t('Ready ✓') : t('Ready up')) : t('Launch solo');
    launch.disabled = host && (waiting || needsLeader);
    const status = this.get('lobby-status');
    status.hidden = !state.online;
    const message = needsLeader ? t('Choose Vesper to lead the route.') :
      waiting ? t('Waiting for pilots to ready up.') : t('{count}/4 pilots connected', { count: active.length });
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
