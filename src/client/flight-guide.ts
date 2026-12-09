import { ORBIT_ROUTES, orbitGradeAfterChoice } from '../game/earth/course.ts';
import { constrainToTunnel } from '../game/collision.ts';
import { difficultyAfterChoice, STARTING_DIFFICULTY } from '../game/difficulty.ts';
import { ROUTE_NAME_KEYS } from '../game/navigation-rooms.ts';
import { SKIP_GATE_COLOR, WEAPON_DETAILS, weaponDamage, withUpgrade } from '../shared/weapons.ts';
import { weaponGateFor } from '../game/pickups.ts';
import { trackDistance } from '../shared/flight-path.ts';
import { MAX_SHIELD, PILOTS, pilotCanFly, pilotDamageScale } from '../shared/model.ts';
import type { Difficulty, JunctionView, PickupView, PlayerView, Route, Snapshot, StageView } from '../shared/model.ts';
import { ORBS_PER_PILOT, SHIELD_ORB_COLOR, SHIELD_PER_ORB } from '../shared/shield-orbs.ts';
import { railOffsetAt, routeFromSteering, trackLandmarks } from '../shared/track-layout.ts';
import { pickupIconMarkup, weaponLabel } from './pickup-icons.ts';
import { requireElement } from './dom.ts';
import { wireLabel, numberLabel, secondsLabel, t } from './locale.ts';
import { scoreGradeLabel } from './score-hud.ts';

const GATE_NOTICE_SECONDS = 2.6;
const ROUTES: Route[] = ['bypass', 'pressure'];

function setLabel(element: Element, label: string): void {
  if (element.textContent !== label) element.textContent = label;
}

export function approachingGates(stage: Pick<StageView, 'age' | 'pickups'>): PickupView[] {
  const first = stage.pickups.at(0);
  if (!first) return [];
  const remaining = first.at - stage.age;
  return remaining > 0 && remaining <= GATE_NOTICE_SECONDS ? stage.pickups : [];
}

export class FlightGuide {
  private key = '';
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  hide(): void {
    this.root.hidden = true;
    this.key = '';
  }

  render(state: Snapshot, self: PlayerView): void {
    const stage = state.stage;
    if (state.phase !== 'flying' || !stage) { this.hide(); return; }
    const gates = approachingGates(stage);
    if (gates.length && pilotCanFly(self)) {
      this.gates(stage, self, gates);
      return;
    }
    if (stage.kind === 'recovery') {
      if (self.inSpacesuit) this.hide();
      else this.recovery(stage, self);
      return;
    }

    const junction = state.track.junctions.at(-1);
    if (stage.kind === 'fork' && junction?.id === stage.id) {
      const leader = state.players.find(player => player.id === state.leaderId) ?? self;
      this.fork(stage, junction, leader, leader.id === self.id, state.score?.current?.grade ?? STARTING_DIFFICULTY, Boolean(state.track.orbit));
      return;
    }
    if (stage.kind === 'travel' && !state.track.orbit && junction?.route && state.time < junction.splitAt) {
      this.entry(state, junction, junction.route, self);
      return;
    }

    this.hide();
  }

  private show(kind: string, key: string, markup: () => string): void {
    this.root.hidden = false;
    if (this.key === key) return;
    this.key = key;
    this.root.dataset.guide = kind;
    this.root.innerHTML = markup();
  }

  private countdown(seconds: number): void {
    const timer = requireElement(this.root, '[data-countdown]');
    setLabel(timer, secondsLabel(Math.max(0, seconds), 1));
  }

  private fork(stage: StageView, junction: JunctionView, leader: PlayerView, local: boolean, grade: Difficulty, orbit: boolean): void {
    const names = orbit ? ORBIT_ROUTES : ROUTE_NAME_KEYS;
    const nextGrade = orbit ? orbitGradeAfterChoice : difficultyAfterChoice;
    this.show('fork', `fork:${stage.id}:${leader.id}:${String(local)}:${grade}`, () => `<div class="route-guide-heading">
        <span class="guide-caption">${local ? t('passage.steer') : t('passage.leaderChoice', { name: PILOTS[leader.pilot].name })}</span>
        <span class="route-deadline" role="timer">${t('passage.lockCountdown')} <strong data-route-time data-countdown></strong></span>
      </div>
      <div class="guide-grid">${ROUTES.map(route => `<div class="guide-item" data-route-card="${route}">
        <i>${route === 'bypass' ? t('passage.easier') : t('passage.harder')}</i><b>${t(names[route])}</b>
        <span class="guide-stat">${scoreGradeLabel(nextGrade(grade, route))}</span>
        <span>${wireLabel(junction.passages[route].hazardLabel)}</span></div>`).join('')}</div>`);
    const picked = routeFromSteering(leader.x);
    for (const card of this.root.querySelectorAll<HTMLElement>('[data-route-card]')) {
      const selected = String(card.dataset.routeCard === picked);
      if (card.dataset.selected === selected) continue;
      card.dataset.selected = selected;
      card.setAttribute('aria-current', selected);
    }
    this.countdown(stage.duration - stage.age);
  }

  private entry(state: Snapshot, junction: JunctionView, route: Route, self: PlayerView): void {
    this.show('entry', `entry:${junction.id}`, () => `<span>${t('passage.locked')}</span><strong>${t(ROUTE_NAME_KEYS[route])}</strong>
      <span data-entry-hint></span>`);
    const entrance = trackDistance(junction.splitAt, state.track);
    const station = trackDistance(state.time, state.track);
    const marks = trackLandmarks(state.track);
    const x = railOffsetAt(self.x, station, entrance, marks);
    const fit = constrainToTunnel({ x, y: self.y }, entrance, marks, self.roll, self.inSpacesuit);
    const correction = fit.position.x - x;
    const cue = correction < -0.05 ? 'passage.steerLeft' : correction > 0.05 ? 'passage.steerRight' : 'passage.centerHint';
    const hint = requireElement(this.root, '[data-entry-hint]');
    setLabel(hint, t(fit.hit ? cue : 'passage.mouthApproach'));
    hint.classList.toggle('entry-warning', fit.hit);
  }

  private recovery(stage: Extract<StageView, { kind: 'recovery' }>, self: PlayerView): void {
    const full = self.shield >= MAX_SHIELD;
    const limit = stage.orbsCollected >= ORBS_PER_PILOT;
    const caption = full ? t('shield.full') : limit ? t('shield.pickupLimit') : t('shield.flyNearOrbs');
    this.show('recovery', `recovery:${stage.orbsCollected}:${caption}`, () => `<div class="recovery-guide" style="--orb:${SHIELD_ORB_COLOR}">
      ${pickupIconMarkup('shield')}<div><strong>${caption}</strong>${!full && !limit ? `<span>${t('shield.perOrb', { points: SHIELD_PER_ORB })}</span>` : ''}</div>
      <b aria-label="${t('shield.orbsCollected')}">${stage.orbsCollected}/${ORBS_PER_PILOT}</b><span role="timer" data-recovery-time data-countdown></span></div>`);
    this.countdown(stage.duration - stage.age);
  }

  private gates(stage: StageView, self: PlayerView, gates: PickupView[]): void {
    const remaining = gates[0].at - stage.age;
    const key = JSON.stringify([stage.id, gates, self.inSpacesuit]);
    this.show('gates', key, () => `<div class="route-guide-heading"><span class="guide-caption">${t('pickup.chooseGate')}</span>
      <span class="route-deadline" role="timer">${t('pickup.gatesIn')} <strong data-countdown></strong></span></div>
      <div class="guide-grid">${gates.map(gate => this.gateCard(gate, self)).join('')}</div>`);
    const alignedGate = weaponGateFor(gates, self.x);
    for (const card of this.root.querySelectorAll<HTMLElement>('[data-gate-x]')) {
      const aligned = String(alignedGate?.x === Number(card.dataset.gateX));
      if (card.dataset.aligned === aligned) continue;
      card.dataset.aligned = aligned;
      card.setAttribute('aria-current', aligned);
    }
    this.countdown(remaining);
  }

  private gateCard({ x, item }: PickupView, self: PlayerView): string {
    const lane = t(x === 0 ? 'pickup.center' : x < 0 ? 'pickup.left' : 'pickup.right');
    if (!item) return `<div class="guide-item" data-gate-x="${x}" style="--rank:${SKIP_GATE_COLOR}">
      <i>${lane}</i>
      <b>${pickupIconMarkup('skip')}<span>${t('pickup.keep')}</span></b></div>`;
    const details = WEAPON_DETAILS[item.kind];
    const damage = weaponDamage(item, withUpgrade(self.weapons, item)) * pilotDamageScale(self.inSpacesuit);
    return `<div class="guide-item" data-gate-x="${x}" style="--rank:${details.color}"><i>${lane}</i>
      <b>${pickupIconMarkup(item.kind)}<span>${weaponLabel(item)}</span></b>
      <span class="guide-stat">${t('weapon.hitDamage', { damage: numberLabel(damage) })}</span>
      <span>${t(details.detailKey)}</span></div>`;
  }
}
