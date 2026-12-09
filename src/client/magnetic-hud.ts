import {
  angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_PLATE_HALF_DEPTH, MAGNETIC_RESULTS_SECONDS, MAGNETIC_SPEED,
  magneticProgress, magneticSlotHullArc,
} from '../shared/magnetic-track.ts';
import type { MagneticRaceView } from '../shared/magnetic-track.ts';
import { pilotHull, ROLL_GATE_HULL } from '../shared/ship-roll.ts';
import { PILOTS, pilotCanFly } from '../shared/model.ts';
import type { Snapshot } from '../shared/model.ts';
import { secondsLabel, t } from './locale.ts';
import { flightKeyHints } from './control-guide.ts';

export const magneticHudMarkup = `
  <section id="magnetic-hud" class="magnetic-hud heavy-panel" aria-label="${t('Magnetic Sprint')}" hidden>
    <div id="magnetic-live">
      <div class="magnetic-head">
        <strong id="magnetic-status" role="status"></strong>
        <span id="magnetic-position"></span>
        <span id="magnetic-time"></span>
      </div>
      <div id="magnetic-progress" class="magnetic-progress" role="progressbar" aria-label="${t('Sprint progress')}"><i></i></div>
      <div class="magnetic-controls">
        ${flightKeyHints('magnetic-sprint')}
        <b id="magnetic-pace"></b>
      </div>
      <p class="magnetic-slot" id="magnetic-slot" hidden></p>
      <p class="magnetic-slot" id="magnetic-spider" hidden></p>
    </div>
    <div id="magnetic-results" hidden>
      <div class="magnetic-head">
        <strong id="magnetic-winner" role="status"></strong>
        <span id="magnetic-finish-time"></span>
      </div>
      <ol id="magnetic-ranks" aria-label="${t('Sprint standings')}"></ol>
      <p class="magnetic-rejoin">${t('Reforming squad')} <span id="magnetic-rejoin-time"></span></p>
    </div>
  </section>`;

export class MagneticHud {
  private readonly root: HTMLElement;
  private readonly elements = new Map<string, HTMLElement>();
  private resultsShown = false;

  constructor(root: HTMLElement) {
    this.root = root;
    root.querySelectorAll<HTMLElement>('[id]').forEach(element => this.elements.set(element.id, element));
  }

  render(state: Snapshot | null): void {
    const race = state?.phase === 'flying' ? state.magneticRace : null;
    this.root.hidden = !race;
    if (!race || !state) {
      this.resultsShown = false;
      return;
    }

    const closing = race.phase === 'regroup';
    this.get('magnetic-live').hidden = closing;
    this.get('magnetic-results').hidden = !closing;
    if (closing) {
      this.root.dataset.impact = 'false';
      if (!this.resultsShown) this.showStandings(state, race);
      this.resultsShown = true;
      this.text('magnetic-rejoin-time', secondsLabel(Math.max(0, MAGNETIC_RESULTS_SECONDS - race.phaseAge), 1));
      return;
    }

    const rivals = race.racers.filter(racer => state.players.some(player =>
      player.id === racer.id && player.connected && pilotCanFly(player)));
    const me = rivals.find(racer => racer.id === state.selfId);
    const place = me ? 1 + rivals.filter(racer => racer.distance > me.distance + 1e-6).length : 0;
    const progress = magneticProgress(me?.distance ?? Math.max(0, ...rivals.map(racer => racer.distance)));
    const entry = race.phase === 'entry';
    this.text('magnetic-status', entry ? t('Magnetic lock') : !me ? t('Watching sprint') :
      me.penalty ? this.impactLabel(state) : t('Sprint live'));
    this.root.dataset.impact = String(Boolean(me?.penalty));
    this.text('magnetic-position', rivals.length > 1 && me ? t('Place {place}/{count}', { place, count: rivals.length }) : '');
    this.text('magnetic-time', secondsLabel(entry ? Math.max(0, MAGNETIC_ENTRY_SECONDS - race.phaseAge) : race.elapsed, entry ? 1 : 2));
    this.text('magnetic-pace', me && !entry ?
      `${me.speed > MAGNETIC_SPEED.cruise + 2 ? t('Boost') : me.speed < MAGNETIC_SPEED.cruise - 2 ? t('Slow') : t('Cruise')} ${Math.round(me.speed)}` : '');
    const inSpacesuit = state.players.some(player => player.id === state.selfId && player.inSpacesuit);
    this.showSlot(state, entry ? undefined : me, inSpacesuit);
    this.showSpider(state, entry ? undefined : me?.distance, inSpacesuit);
    const meter = this.get('magnetic-progress');
    meter.style.setProperty('--magnetic-progress', String(progress));
    meter.setAttribute('aria-valuenow', String(Math.floor(progress * 100)));
  }

  private impactLabel(state: Snapshot): string {
    const hit = state.events.findLast(event => event.type === 'race-bump' &&
      (event.actorId === state.selfId || event.targetId === state.selfId));
    const rivalId = hit?.actorId === state.selfId ? hit.targetId : hit?.actorId;
    const rival = state.players.find(player => player.id === rivalId);
    if (hit?.boss === 'spider') return t('Spider strike · Speed lost');
    return rival ? t('Bumped {name} · Speed lost', { name: PILOTS[rival.pilot].name }) : t('Impact · Speed lost');
  }

  private showSpider(state: Snapshot, distance: number | undefined, inSpacesuit: boolean): void {
    const spider = state.track.magnetic?.spider;
    const start = spider?.legs.at(0);
    const end = spider?.legs.at(-1);
    const label = this.get('magnetic-spider');
    label.hidden = true;
    if (!spider || !start || !end || distance === undefined) return;
    if (distance > start.distance - 50 && distance < end.distance + 1.5) {
      label.hidden = false;
      this.text('magnetic-spider', t('Lien Spider · Steer around the claws'));
    } else if (!inSpacesuit && distance >= end.distance + 1.5 && distance < spider.cell.distance + 1.1) {
      label.hidden = false;
      this.text('magnetic-spider', t('Blue shield cell on the wall'));
    }
  }

  private showSlot(state: Snapshot, racer: { angle: number; distance: number; roll: number } | undefined, inSpacesuit: boolean): void {
    const clearDepth = MAGNETIC_PLATE_HALF_DEPTH + pilotHull(inSpacesuit, ROLL_GATE_HULL).z;
    const slot = racer && state.track.magnetic?.obstacles.find(obstacle =>
      obstacle.slotHalfArc !== undefined && obstacle.distance >= racer.distance - clearDepth);
    const visible = Boolean(racer && slot && slot.distance - racer.distance < 78);
    const label = this.get('magnetic-slot');
    label.hidden = !visible;
    if (!racer || !slot?.slotHalfArc || !visible) return;

    const offset = angleBetween(racer.angle, slot.angle);
    if (inSpacesuit) {
      const fits = Math.abs(offset) + magneticSlotHullArc(racer.roll, true) < slot.slotHalfArc;
      this.text('magnetic-slot', t(fits ? 'Cyan gap · Fly through' : offset < 0 ? 'Cyan gap · Orbit left' : 'Cyan gap · Orbit right'));
      return;
    }
    const aimed = Math.abs(offset) + magneticSlotHullArc(Math.PI / 2) < slot.slotHalfArc;
    const ready = aimed && Math.abs(offset) + magneticSlotHullArc(racer.roll) < slot.slotHalfArc;
    this.text('magnetic-slot', ready ? t('Gap lined up · Keep roll held') : aimed ? t('Cyan gap · Hold roll') :
      t(offset < 0 ? 'Cyan gap · Orbit left and roll' : 'Cyan gap · Orbit right and roll'));
  }

  private showStandings(state: Snapshot, { standings, elapsed }: MagneticRaceView): void {
    const winners = standings.filter(row => row.place === 1);
    const winner = state.players.find(player => player.id === winners.at(0)?.id);
    this.text('magnetic-winner', !state.online ? t('Sprint clear') : winners.length > 1 ? t('Dead heat') :
      winner ? t('{name} wins', { name: PILOTS[winner.pilot].name }) : t('Sprint results'));
    this.text('magnetic-finish-time', secondsLabel(elapsed, 2));
    const entries: HTMLLIElement[] = [];
    for (const row of standings) {
      const player = state.players.find(member => member.id === row.id);
      if (!player) continue;
      const pilot = PILOTS[player.pilot];
      const item = document.createElement('li');
      item.style.setProperty('--pilot', pilot.color);
      if (row.id === state.selfId) item.dataset.self = 'true';
      const place = document.createElement('b');
      place.textContent = row.place === null ? '—' : String(row.place);
      const name = document.createElement('strong');
      name.textContent = pilot.name + (row.id === state.selfId ? t(' · You') : '');
      const progress = document.createElement('span');
      progress.textContent = row.place === null ? t(player.connected && !pilotCanFly(player) ? 'Ship destroyed' : 'Offline') :
        row.place === 1 ? t('Finished') : `${Math.floor(magneticProgress(row.distance) * 100)}%`;
      item.append(place, name, progress);
      entries.push(item);
    }
    this.get('magnetic-ranks').replaceChildren(...entries);
  }

  private text(id: string, value: string): void {
    const element = this.get(id);
    if (element.textContent !== value) element.textContent = value;
  }

  private get(id: string): HTMLElement {
    const element = this.elements.get(id);
    if (!element) throw new Error(`Missing sprint HUD element ${id}`);
    return element;
  }
}
