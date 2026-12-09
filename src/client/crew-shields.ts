import { MAX_SHIELD, PILOTS } from '../shared/model.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';
import { crewSlots } from './crew-roster.ts';
import type { CrewSlot } from './crew-roster.ts';
import { requireElement } from './dom.ts';
import { portraitUrl } from './site.ts';
import { numberLabel, t } from './locale.ts';

const STATUS_TEXT = {
  active: '', spacesuit: t('roster.suit'), down: t('roster.down'), offline: t('roster.offline'), empty: t('roster.empty'),
} satisfies Record<CrewSlot['status'], string>;

interface ShieldRow {
  root: HTMLElement;
  role: HTMLElement;
  value: HTMLElement;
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
      if (slot.status !== prior?.status) row.root.dataset.status = slot.status;
      if (slot.own !== prior?.own || slot.lead !== prior.lead || slot.autopilot !== prior.autopilot) {
        row.root.dataset.autopilot = String(slot.autopilot);
        row.root.dataset.self = String(slot.own);
        if (slot.own) row.value.id = 'self-shield';
        else row.value.removeAttribute('id');
        row.role.textContent = slot.own ? (slot.lead ? t('roster.youLead') : t('roster.you')) :
          slot.lead ? t('roster.routeLead') : slot.autopilot ? t('roster.autopilot') : '';
        row.role.hidden = !row.role.textContent;
      }

      // Keep the fill in place so damage and repairs can animate between values.
      if (slot.shield !== prior?.shield) {
        row.root.style.setProperty('--shield', String((slot.shield ?? 0) / MAX_SHIELD));
        if (slot.shield === null) {
          row.meter.setAttribute('aria-hidden', 'true');
          row.meter.removeAttribute('aria-valuenow');
        } else {
          row.meter.removeAttribute('aria-hidden');
          row.meter.setAttribute('aria-valuenow', String(slot.shield));
        }
      }
      if (slot.shield !== prior?.shield || slot.status !== prior.status) {
        row.value.textContent = slot.status === 'active' ? numberLabel(slot.shield ?? 0) : STATUS_TEXT[slot.status];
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
      <b class="crew-value"></b>
      <div class="crew-track" role="meter" aria-label="${t('roster.shieldLabel', { name: pilot.name })}" aria-valuemin="0" aria-valuemax="${MAX_SHIELD}"><i></i></div>`;
    const row = {
      root,
      role: requireElement(root, 'small'),
      value: requireElement(root, '.crew-value'),
      meter: requireElement(root, '.crew-track'),
    };
    this.rows.set(id, row);
    this.root.append(root);
    return row;
  }
}
