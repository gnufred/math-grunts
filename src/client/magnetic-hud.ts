import {
  angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_PLATE_HALF_DEPTH, MAGNETIC_SPEED,
  magneticProgress, magneticSlotHullArc,
} from '../shared/magnetic-track.ts';
import type { MagneticRacerView } from '../shared/magnetic-track.ts';
import { SPRINT_MATH_ACCENT, sprintMathLane } from '../shared/sprint-math.ts';
import type { SprintMathCue } from '../shared/sprint-math.ts';
import { pilotHull, ROLL_GATE_HULL } from '../shared/ship-roll.ts';
import { PILOTS, pilotCanFly } from '../shared/model.ts';
import type { Snapshot } from '../shared/model.ts';
import { numberLabel, secondsLabel, t } from './locale.ts';
import { flightKeyHints } from './control-guide.ts';

export const magneticHudMarkup = `
  <section id="magnetic-hud" class="magnetic-hud heavy-panel" style="--sprint-math:${SPRINT_MATH_ACCENT}" aria-label="${t('mode.magneticSprint')}" hidden>
    <div class="magnetic-head">
      <strong id="magnetic-status" role="status"></strong>
      <span id="magnetic-position"></span>
      <span id="magnetic-time"></span>
    </div>
    <div id="magnetic-progress" class="magnetic-progress" role="progressbar" aria-label="${t('sprint.progress')}"><i></i></div>
    <div class="magnetic-controls">
      ${flightKeyHints('magnetic-sprint')}
      <b id="magnetic-pace"></b>
    </div>
    <p class="magnetic-math" id="magnetic-math" role="status" hidden><span id="magnetic-math-label"></span><b id="magnetic-math-detail"></b></p>
    <ul class="magnetic-math-lanes" id="magnetic-math-lanes" aria-label="${t('sprintMath.lanes')}" hidden></ul>
    <p class="magnetic-slot" id="magnetic-slot" hidden></p>
    <p class="magnetic-slot" id="magnetic-spider" hidden></p>
  </section>`;

export class MagneticHud {
  private readonly root: HTMLElement;
  private readonly elements = new Map<string, HTMLElement>();
  private lastLanes = '';

  constructor(root: HTMLElement) {
    this.root = root;
    root.querySelectorAll<HTMLElement>('[id]').forEach(element => this.elements.set(element.id, element));
  }

  render(state: Snapshot | null): void {
    const race = state?.phase === 'flying' ? state.magneticRace : null;
    this.root.hidden = !race || race.phase === 'regroup';
    if (!race || !state || race.phase === 'regroup') return;

    const rivals = race.racers.filter(racer => state.players.some(player =>
      player.id === racer.id && pilotCanFly(player)));
    const me = rivals.find(racer => racer.id === state.selfId);
    const place = me ? 1 + rivals.filter(racer => racer.distance > me.distance + 1e-6).length : 0;
    const progress = magneticProgress(me?.distance ?? Math.max(0, ...rivals.map(racer => racer.distance)));
    const entry = race.phase === 'entry';
    this.text('magnetic-status', entry ? t('sprint.magneticLock') : !me ? t('sprint.spectating') :
      me.penalty ? this.impactLabel(state) : t('sprint.live'));
    this.root.dataset.impact = String(Boolean(me?.penalty));
    this.text('magnetic-position', rivals.length > 1 && me ? t('sprint.place', { place, count: rivals.length }) : '');
    this.text('magnetic-time', secondsLabel(entry ? Math.max(0, MAGNETIC_ENTRY_SECONDS - race.phaseAge) : race.elapsed, entry ? 1 : 2));
    this.text('magnetic-pace', me && !entry ?
      `${me.speed > MAGNETIC_SPEED.cruise + 2 ? t('controls.boost') : me.speed < MAGNETIC_SPEED.cruise - 2 ? t('sprint.slow') : t('sprint.cruise')} ${Math.round(me.speed)}` : '');
    const inSpacesuit = state.players.some(player => player.id === state.selfId && player.inSpacesuit);
    this.showMath(state, me, race.mathCue);
    this.showSlot(state, entry ? undefined : me, inSpacesuit);
    this.showSpider(state, entry ? undefined : me?.distance, inSpacesuit);
    const meter = this.get('magnetic-progress');
    meter.style.setProperty('--magnetic-progress', String(progress));
    meter.setAttribute('aria-valuenow', String(Math.floor(progress * 100)));
  }

  private showMath(state: Snapshot, racer: MagneticRacerView | undefined, cue: SprintMathCue | null): void {
    let label = '';
    let detail = '';
    let lanes = '';
    if (racer) {
      switch (cue?.kind) {
        case 'remember':
          label = t('sprintMath.remember');
          detail = cue.expression;
          break;
        case 'choose': {
          label = t('sprintMath.choose');
          const gate = state.track.magneticSections?.at(-1)?.mathGates.find(gate => gate.distance === cue.distance);
          const aligned = gate && sprintMathLane(gate, racer.angle);
          if (aligned) detail = t('sprintMath.lane', { value: numberLabel(aligned.value) });
          if (gate) lanes = gate.lanes.map(lane => {
            const direction = angleBetween(racer.angle, lane.angle) < 0 ? '←' : '→';
            return `<li data-aligned="${String(lane === aligned)}">${numberLabel(lane.value)}${lane === aligned ? '' : ` <span>${direction}</span>`}</li>`;
          }).join('');
          break;
        }
        case 'missed':
          label = t('sprintMath.missed', { value: numberLabel(cue.answer) });
          break;
        default:
          if (racer.mathBoost > 0) label = t('sprintMath.active');
      }
    }
    const status = this.get('magnetic-math');
    status.hidden = !label;
    status.dataset.step = cue?.kind ?? '';
    this.text('magnetic-math-label', label);
    this.text('magnetic-math-detail', detail);
    const laneList = this.get('magnetic-math-lanes');
    laneList.hidden = !lanes;
    if (lanes !== this.lastLanes) {
      this.lastLanes = lanes;
      laneList.innerHTML = lanes;
    }
  }

  private impactLabel(state: Snapshot): string {
    const hit = state.events.findLast(event => event.type === 'race-bump' &&
      (event.actorId === state.selfId || event.targetId === state.selfId));
    const rivalId = hit?.actorId === state.selfId ? hit.targetId : hit?.actorId;
    const rival = state.players.find(player => player.id === rivalId);
    if (hit?.boss === 'spider') return t('boss.spiderStrike');
    return rival ? t('sprint.bumpedPilot', { name: PILOTS[rival.pilot].name }) : t('sprint.impact');
  }

  private showSpider(state: Snapshot, distance: number | undefined, inSpacesuit: boolean): void {
    const spider = state.track.magneticSections?.at(-1)?.spider;
    const start = spider?.legs.at(0);
    const end = spider?.legs.at(-1);
    const label = this.get('magnetic-spider');
    label.hidden = true;
    if (!spider || !start || !end || distance === undefined) return;
    if (distance > start.distance - 50 && distance < end.distance + 1.5) {
      label.hidden = false;
      this.text('magnetic-spider', t('boss.spiderClaws'));
    } else if (!inSpacesuit && distance >= end.distance + 1.5 && distance < spider.cell.distance + 1.1) {
      label.hidden = false;
      this.text('magnetic-spider', t('boss.spiderCell'));
    }
  }

  private showSlot(state: Snapshot, racer: { angle: number; distance: number; roll: number } | undefined, inSpacesuit: boolean): void {
    const clearDepth = MAGNETIC_PLATE_HALF_DEPTH + pilotHull(inSpacesuit, ROLL_GATE_HULL).z;
    const slot = racer && state.track.magneticSections?.at(-1)?.obstacles.find(obstacle =>
      obstacle.slotHalfArc !== undefined && obstacle.distance >= racer.distance - clearDepth);
    const visible = Boolean(racer && slot && slot.distance - racer.distance < 78);
    const label = this.get('magnetic-slot');
    label.hidden = !visible;
    if (!racer || !slot?.slotHalfArc || !visible) return;

    const offset = angleBetween(racer.angle, slot.angle);
    if (inSpacesuit) {
      const fits = Math.abs(offset) + magneticSlotHullArc(racer.roll, true) < slot.slotHalfArc;
      this.text('magnetic-slot', t(fits ? 'sprint.gapStraight' : offset < 0 ? 'sprint.gapLeft' : 'sprint.gapRight'));
      return;
    }
    const aimed = Math.abs(offset) + magneticSlotHullArc(Math.PI / 2) < slot.slotHalfArc;
    const ready = aimed && Math.abs(offset) + magneticSlotHullArc(racer.roll) < slot.slotHalfArc;
    this.text('magnetic-slot', ready ? t('sprint.gapAligned') : aimed ? t('sprint.gapRoll') :
      t(offset < 0 ? 'sprint.gapLeftWithRoll' : 'sprint.gapRightWithRoll'));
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
