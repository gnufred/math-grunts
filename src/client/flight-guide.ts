import { ORBIT_ROUTES } from '../game/earth/course.ts';
import { constrainToTunnel } from '../game/collision.ts';
import { ROUTE_NAME_KEYS } from '../game/navigation-rooms.ts';
import { trackDistance } from '../shared/flight-path.ts';
import { MAX_SHIELD, PILOTS } from '../shared/model.ts';
import type { JunctionView, PlayerView, Route, Snapshot, StageView } from '../shared/model.ts';
import { ORBS_PER_PILOT, SHIELD_ORB_COLOR, SHIELD_PER_ORB } from '../shared/shield-orbs.ts';
import { railOffsetAt, routeFromSteering, trackLandmarks } from '../shared/track-layout.ts';
import { pickupIconMarkup } from './pickup-icons.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { wireLabel, secondsLabel, t } from './locale.ts';
import { scoreGradeLabel } from './score-hud.ts';

const GATE_NOTICE_SECONDS = 2.6;
const ROUTES: Route[] = ['bypass', 'pressure'];

function setLabel(element: Element, label: string): void {
  if (element.textContent !== label) element.textContent = label;
}

export function approachingUpgradeGate(time: number, at: number | undefined): number | undefined {
  if (at === undefined) return;
  const remaining = at - time;
  return remaining > 0 && remaining <= GATE_NOTICE_SECONDS ? remaining : undefined;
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
    const gate = approachingUpgradeGate(state.time, stage.upgradeGateAt);
    if (gate !== undefined) {
      this.show('upgrade', `upgrade:${stage.id}`, () => `<strong>${t('upgrade.title')}</strong>
        <span role="timer" data-countdown></span>`);
      this.countdown(gate);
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
      this.fork(stage, junction, leader, leader.id === self.id, Boolean(state.track.orbit));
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

  private fork(stage: StageView, junction: JunctionView, leader: PlayerView, local: boolean, orbit: boolean): void {
    const { grades } = junction;
    if (!grades) { this.hide(); return; }
    const names = orbit ? ORBIT_ROUTES : ROUTE_NAME_KEYS;
    this.show('fork', `fork:${stage.id}:${leader.id}:${String(local)}:${grades.bypass}:${grades.pressure}`, () => `<div class="route-guide-heading">
        <span class="guide-caption">${local ? t('passage.steer') : t('passage.leaderChoice', { name: PILOTS[leader.pilot].name })}</span>
        <span class="route-deadline" role="timer">${t('passage.lockCountdown')} <strong data-route-time data-countdown></strong></span>
      </div>
      <div class="guide-grid">${ROUTES.map(route => `<div class="guide-item" data-route-card="${route}">
        <i>${route === 'bypass' ? t('passage.easier') : t('passage.harder')}</i><b>${t(names[route])}</b>
        <span class="guide-stat">${scoreGradeLabel(grades[route])}</span>
        <span>${wireLabel(junction.passages[route].hazardLabel)}</span>
        ${junction.nextRoom ? `<span>${escapeHtml(wireLabel(junction.nextRoom.label))}${route === 'pressure' && junction.nextRoom.pressure ?
          ` · ${escapeHtml(wireLabel(junction.nextRoom.pressure))}` : ''}</span>` : ''}</div>`).join('')}</div>`);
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
}
