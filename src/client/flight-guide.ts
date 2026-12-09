import { constrainToTunnel } from '../game/collision.ts';
import { difficultyAfterChoice, STARTING_DIFFICULTY } from '../game/difficulty.ts';
import { ROUTE_NAME_KEYS } from '../game/navigation-rooms.ts';
import { BOMB, WEAPONS } from '../game/math.ts';
import { isInPickupLane, PICKUP_DETAILS } from '../game/pickups.ts';
import { trackDistance } from '../shared/flight-path.ts';
import { MAX_SHIELD, PILOTS, pilotDamageScale } from '../shared/model.ts';
import type { Difficulty, JunctionView, PickupView, PlayerView, Route, Snapshot, StageView } from '../shared/model.ts';
import { ORBS_PER_PILOT, SHIELD_ORB_COLOR, SHIELD_PER_ORB } from '../shared/shield-orbs.ts';
import { routeFromSteering, trackLandmarks } from '../shared/track-layout.ts';
import { pickupIconMarkup } from './pickup-icons.ts';
import { requireElement } from './dom.ts';
import { wireLabel, numberLabel, secondsLabel, t } from './locale.ts';
import { scoreGradeLabel } from './score-hud.ts';

const GATE_NOTICE_SECONDS = 2.6;
const ROUTES: Route[] = ['bypass', 'pressure'];

function setLabel(element: Element, label: string): void {
  if (element.textContent !== label) element.textContent = label;
}

export function approachingGates(stage: Pick<StageView, 'age' | 'pickups'>): PickupView[] {
  // Show the next row together once the pilot is close enough to act on it.
  const ahead = stage.pickups.filter(gate => gate.at > stage.age && gate.at - stage.age <= GATE_NOTICE_SECONDS);
  const firstAt = Math.min(...ahead.map(gate => gate.at));
  return ahead.filter(gate => gate.at === firstAt);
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
    if (stage.kind === 'recovery') {
      if (self.inSpacesuit) this.hide();
      else this.recovery(stage, self);
      return;
    }

    const junction = state.track.junctions.at(-1);
    if (stage.kind === 'fork' && junction?.id === stage.id) {
      const leader = state.players.find(player => player.id === state.leaderId) ?? self;
      this.fork(stage, junction, leader, leader.id === self.id, state.score?.current?.grade ?? STARTING_DIFFICULTY);
      return;
    }
    if (stage.kind === 'travel' && junction?.route && state.time < junction.splitAt) {
      this.entry(state, junction, junction.route, self);
      return;
    }

    const gates = approachingGates(stage);
    if (gates.length) this.gates(state, stage, self, gates);
    else this.hide();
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

  private fork(stage: StageView, junction: JunctionView, leader: PlayerView, local: boolean, grade: Difficulty): void {
    this.show('fork', `fork:${stage.id}:${leader.id}:${String(local)}:${grade}`, () => `<div class="route-guide-heading">
        <span class="guide-caption">${local ? t('passage.steer') : t('passage.leaderChoice', { name: PILOTS[leader.pilot].name })}</span>
        <span class="route-deadline" role="timer">${t('passage.lockCountdown')} <strong data-route-time data-countdown></strong></span>
      </div>
      <div class="guide-grid">${ROUTES.map(route => `<div class="guide-item" data-route-card="${route}">
        <i>${route === 'bypass' ? t('passage.easier') : t('passage.harder')}</i><b>${t(ROUTE_NAME_KEYS[route])}</b>
        <span class="guide-stat">${scoreGradeLabel(difficultyAfterChoice(grade, route))}</span>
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
    const needsRoom = constrainToTunnel(self, entrance, trackLandmarks(state.track), self.roll, self.inSpacesuit).hit;
    const hint = requireElement(this.root, '[data-entry-hint]');
    setLabel(hint, needsRoom ? t('passage.centerHint') : t('passage.mouthApproach'));
    hint.classList.toggle('entry-warning', needsRoom);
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

  private gates(state: Snapshot, stage: StageView, self: PlayerView, gates: PickupView[]): void {
    const remaining = gates[0].at - stage.age;
    const key = JSON.stringify([stage.id, gates, self.weapon, self.bomb, self.inSpacesuit]);
    this.show('gates', key, () => `<div class="route-guide-heading"><span class="guide-caption" data-gate-hint></span>
      <span class="route-deadline" role="timer">${t('shield.recoveryCountdown')} <strong data-countdown></strong></span></div>
      <div class="guide-grid">${gates.map(gate => this.gateCard(gate, self)).join('')}</div>`);
    const obstaclesAhead = state.debris.some(obstacle => obstacle.at > state.time && obstacle.at < state.time + remaining);
    const alignedGate = gates.find(gate => isInPickupLane(gate.x, self.x));
    const hint = obstaclesAhead ? t('pickup.gatesAfterObstacles') :
      alignedGate ? t('pickup.aligned', { gear: t(PICKUP_DETAILS[alignedGate.item].nameKey) }) : t('pickup.lineUp');
    setLabel(requireElement(this.root, '[data-gate-hint]'), hint);
    for (const card of this.root.querySelectorAll<HTMLElement>('[data-gate-x]')) {
      const aligned = String(isInPickupLane(Number(card.dataset.gateX), self.x));
      if (card.dataset.aligned !== aligned) card.dataset.aligned = aligned;
    }
    this.countdown(remaining);
  }

  private gateCard({ x, item }: PickupView, self: PlayerView): string {
    const lane = x < -1 ? t('pickup.left') : x > 1 ? t('pickup.right') : t('pickup.center');
    const gear = PICKUP_DETAILS[item];
    const title = item === 'bomb' ? lane : t('pickup.laneRank', { lane, rank: item });
    const damage = (item === 'bomb' ? BOMB.damage : WEAPONS[item].damage) * pilotDamageScale(self.inSpacesuit);
    const damageLabel = t(item === 'bomb' ? 'weapon.damageAll' : 'weapon.hitDamage', { damage: numberLabel(damage) });
    const own = item === 'bomb' ? self.bomb : self.weapon === item;
    const skill = item === 'bomb' ? t('pickup.bombReviewCount') : t(WEAPONS[item].skillKey);
    return `<div class="guide-item" data-gate-x="${x}" style="--rank:${gear.color}"><i>${title}</i>
      <b>${pickupIconMarkup(item)}<span>${t(gear.nameKey)}</span></b><span class="guide-stat">${damageLabel}</span>
      <span>${own ? (item === 'bomb' ? t('pickup.alreadyCarried') : t('pickup.alreadyEquipped')) : skill}</span></div>`;
  }
}
