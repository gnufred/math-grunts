import { CREW_DOSSIERS } from '../game/story/crew-dossiers.ts';
import { PILOTS } from '../shared/model.ts';
import type { PilotId } from '../shared/model.ts';
import { CrewCommentary, crewCommentaryMarkup } from './crew-commentary.ts';
import { requireElement } from './dom.ts';
import { SHIP_DESIGNS } from './ships/designs.ts';
import type { ShipPreviewSlot } from './ships/ship-previews.ts';
import { dossierArtUrl } from './site.ts';
import { language, t } from './locale.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';

const PILOT_IDS = Object.keys(PILOTS) as PilotId[];

export const crewDossierMarkup = `
  <dialog id="crew-dossier" class="crew-dossier heavy-panel" aria-labelledby="dossier-name">
    <div class="dossier-bar">
      <nav class="dossier-tabs" aria-label="${t('dossier.title')}">
        ${PILOT_IDS.map(id => `<button class="dossier-tab" type="button" data-dossier-pilot="${id}" aria-pressed="false"
          style="--crew-color:${PILOTS[id].color}">${PILOTS[id].name}</button>`).join('')}
      </nav>
      <button id="dossier-close" class="text-button" type="button" aria-keyshortcuts="${keyShortcuts('back')}">${t('dossier.back')} ${primaryKey('back')}</button>
    </div>
    <div class="dossier-layout">
      <header class="dossier-intro">
        <p id="dossier-role" class="eyebrow"></p>
        <h2 id="dossier-name"></h2>
        <p id="dossier-identity" class="dossier-identity"></p>
      </header>
      ${crewCommentaryMarkup}
      <figure id="dossier-art" class="dossier-art"></figure>
      <p id="dossier-story" class="dossier-story"></p>
      <section class="dossier-ship" aria-labelledby="dossier-ship-name">
        <div class="dossier-ship-copy">
          <p id="dossier-ship-class" class="eyebrow"></p>
          <h3 id="dossier-ship-name"></h3>
          <p id="dossier-ship-brief"></p>
        </div>
        <div id="dossier-ship-preview" class="dossier-ship-preview" aria-hidden="true"></div>
      </section>
    </div>
  </dialog>`;

export class CrewDossier {
  private readonly dialog: HTMLDialogElement;
  private readonly onPreview: (slot: ShipPreviewSlot | null) => void;
  private readonly tabs: Map<PilotId, HTMLButtonElement>;
  private readonly commentary: CrewCommentary;
  private readonly art: HTMLElement;
  private readonly previewMount: HTMLElement;
  private subject: PilotId = 'vesper';

  constructor(dialog: HTMLDialogElement, onPreview: (slot: ShipPreviewSlot | null) => void) {
    this.dialog = dialog;
    this.onPreview = onPreview;
    this.art = this.get('dossier-art');
    this.previewMount = this.get('dossier-ship-preview');
    this.commentary = new CrewCommentary(this.get('dossier-talk'));
    this.tabs = new Map(PILOT_IDS.map(id => {
      const tab = requireElement(dialog, `[data-dossier-pilot="${id}"]`, HTMLButtonElement);
      tab.addEventListener('click', () => { this.present(id); });
      return [id, tab];
    }));
    this.get('dossier-close').addEventListener('click', () => { this.close(); });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      this.close();
    });
  }

  get open(): boolean { return this.dialog.open; }
  get pilot(): PilotId | undefined { return this.open ? this.subject : undefined; }

  show(id: PilotId): void {
    if (this.open) return;
    this.present(id);
    this.dialog.showModal();
    this.tabs.get(id)?.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.open) return;
    this.commentary.hide();
    this.dialog.close();
    this.onPreview(null);
  }

  private present(id: PilotId): void {
    if (id === this.subject && this.open) return;
    this.subject = id;
    const { name, roleKey, speciesKey, color } = PILOTS[id];
    const dossier = CREW_DOSSIERS[id];
    const { pronouns, story } = language === 'fr' ? dossier.fr : dossier;
    const ship = SHIP_DESIGNS[id];
    this.dialog.style.setProperty('--dossier-color', color);
    this.get('dossier-role').textContent = t(roleKey);
    this.get('dossier-name').textContent = name;
    this.get('dossier-identity').textContent = `${t(speciesKey)} · ${pronouns}`;
    this.get('dossier-story').textContent = story;
    this.get('dossier-ship-class').textContent = t(ship.classKey);
    this.get('dossier-ship-name').textContent = ship.name;
    this.get('dossier-ship-brief').textContent = t(ship.briefKey);

    // Swap the image element so a slow request can't leave the last pilot's
    // artwork on screen beside the new pilot's story.
    const image = new Image(768, 1152);
    image.alt = t('dossier.portraitAlt', { name });
    image.decoding = 'async';
    image.src = dossierArtUrl(id);
    this.art.replaceChildren(image);
    for (const [pilot, button] of this.tabs) button.setAttribute('aria-pressed', String(pilot === id));
    this.commentary.show(id);
    this.onPreview({ pilot: id, element: this.previewMount });
    this.dialog.scrollTop = 0;
  }

  private get(id: string): HTMLElement {
    return requireElement(this.dialog, `#${id}`);
  }
}
