import { MAX_SHIELD, PILOTS } from '../shared/model.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';
import { crewSlots } from './crew-roster.ts';
import type { CrewSlot } from './crew-roster.ts';
import { requireElement } from './dom.ts';
import { portraitUrl } from './site.ts';
import { numberLabel, t } from './locale.ts';

interface ShieldRow {
  root: HTMLElement;
  role: HTMLElement;
  value: HTMLElement;
  suit: HTMLElement;
  meter: HTMLElement;
  previous?: CrewSlot;
}

export class CrewShields {
  private readonly root: HTMLElement;
  private readonly rows = new Map<PilotId, ShieldRow>();

  constructor(root: HTMLElement) {
    this.root = root;
  }

  render(state: Snapshot): void {
    for (const slot of crewSlots(state)) {
      const row = this.rows.get(slot.pilot) ?? this.addRow(slot.pilot);
      const prior = row.previous;
      if (slot.status !== prior?.status) {
        row.root.dataset.status = slot.status;
        row.suit.hidden = slot.status !== 'spacesuit';
      }
      if (slot.own !== prior?.own || slot.lead !== prior.lead || slot.autopilot !== prior.autopilot) {
        row.root.dataset.autopilot = String(slot.autopilot !== undefined);
        row.root.dataset.self = String(slot.own);
        if (slot.own) row.value.id = 'self-shield';
        else row.value.removeAttribute('id');
        row.role.textContent = slot.own ? (slot.lead ? t('roster.youLead') : t('roster.you')) :
          slot.lead ? t('roster.routeLead') : slot.autopilot ? t('roster.autopilotRating', { rating: slot.autopilot }) : '';
        row.role.hidden = !row.role.textContent;
      }

      // Keep the fill in place so damage and repairs can animate between values.
      if (slot.shield !== prior?.shield || slot.maxShield !== prior.maxShield) {
        row.root.style.setProperty('--shield', String(slot.shield / slot.maxShield));
        row.meter.setAttribute('aria-valuenow', String(slot.shield));
        row.meter.setAttribute('aria-valuemax', String(slot.maxShield));
      }
      if (slot.shield !== prior?.shield || slot.status !== prior.status) {
        row.value.textContent = slot.status === 'down' ? t('roster.down') : numberLabel(slot.shield);
      }
      row.previous = slot;
    }
  }

  private addRow(id: PilotId): ShieldRow {
    const pilot = PILOTS[id];
    const root = document.createElement('div');
    root.className = 'crew-shield';
    root.dataset.pilot = id;
    root.style.setProperty('--pilot', pilot.color);
    root.innerHTML = `
      <img src="${portraitUrl(id)}" alt="" decoding="async">
      <div class="crew-name"><strong>${pilot.name}</strong><small hidden></small></div>
      <b class="crew-value"><span></span><small hidden>${t('roster.suit')}</small></b>
      <div class="crew-track" role="meter" aria-label="${t('roster.shieldLabel', { name: pilot.name })}" aria-valuemin="0" aria-valuemax="${MAX_SHIELD}"><i></i></div>`;
    const row = {
      root,
      role: requireElement(root, '.crew-name small'),
      value: requireElement(root, '.crew-value span'),
      suit: requireElement(root, '.crew-value small'),
      meter: requireElement(root, '.crew-track'),
    };
    this.rows.set(id, row);
    this.root.append(root);
    return row;
  }
}
