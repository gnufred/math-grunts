import { constrainToTunnel } from '../game/collision.ts';
import { ROUTE_NAMES } from '../game/course.ts';
import { BOMB, WEAPONS } from '../game/math.ts';
import { isInPickupLane, PICKUP_DETAILS } from '../game/pickups.ts';
import { trackDistance } from '../shared/flight-path.ts';
import { MAX_SHIELD, PILOTS } from '../shared/model.ts';
import type { JunctionView, PickupView, PlayerView, Route, Snapshot, StageView } from '../shared/model.ts';
import { ORBS_PER_PILOT, SHIELD_ORB_COLOR, SHIELD_PER_ORB } from '../shared/shield-orbs.ts';
import { routeFromSteering, trackLandmarks } from '../shared/track-layout.ts';
import { pickupIconMarkup } from './pickup-icons.ts';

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
    if (state.phase !== 'flying' || !stage) return this.hide();
    if (self.shield <= 0) {
      return this.show('down', 'down', () => '<strong>Ship down</strong><span>Spectating your crew</span>');
    }
    if (stage.kind === 'recovery') return this.recovery(stage, self);

    const junction = state.track.junctions.at(-1);
    if (stage.kind === 'fork' && junction?.id === stage.id) {
      const leader = state.players.find(player => player.id === state.leaderId) ?? self;
      return this.fork(stage, junction, leader, leader.id === self.id);
    }
    if (stage.kind === 'travel' && junction?.route && state.time < junction.splitAt) {
      return this.entry(state, junction, junction.route, self);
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
    const timer = this.root.querySelector('[data-countdown]')!;
    setLabel(timer, `${Math.max(0, seconds).toFixed(1)}s`);
  }

  private fork(stage: StageView, junction: JunctionView, leader: PlayerView, local: boolean): void {
    this.show('fork', `fork:${stage.id}:${leader.id}:${local}`, () => `<div class="route-guide-heading">
        <span class="guide-caption">${local ? 'Steer left or right' : `${PILOTS[leader.pilot].name} chooses the route`}</span>
        <span class="route-deadline" role="timer">Locks in <strong data-route-time data-countdown></strong></span>
      </div>
      <div class="guide-grid">${ROUTES.map(route => `<div class="guide-item" data-route-card="${route}">
        <i>${route === 'bypass' ? 'LEFT · EASIER' : 'RIGHT · HARDER'}</i><b>${ROUTE_NAMES[route]}</b>
        <span>${junction.passages[route].hazardLabel}</span></div>`).join('')}</div>`);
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
    this.show('entry', `entry:${junction.id}`, () => `<span>Route locked</span><strong>${ROUTE_NAMES[route]}</strong>
      <span data-entry-hint></span>`);
    const entrance = trackDistance(junction.splitAt, state.track);
    const needsRoom = constrainToTunnel(self, entrance, trackLandmarks(state.track)).hit;
    const hint = this.root.querySelector<HTMLElement>('[data-entry-hint]')!;
    setLabel(hint, needsRoom ? 'Center your ship' : 'Approaching the mouth');
    hint.classList.toggle('entry-warning', needsRoom);
  }

  private recovery(stage: Extract<StageView, { kind: 'recovery' }>, self: PlayerView): void {
    const full = self.shield >= MAX_SHIELD;
    const limit = stage.orbsCollected >= ORBS_PER_PILOT;
    const caption = full ? 'Shield full' : limit ? 'Pickup limit reached' : 'Fly near the shield orbs';
    this.show('recovery', `recovery:${stage.orbsCollected}:${caption}`, () => `<div class="recovery-guide" style="--orb:${SHIELD_ORB_COLOR}">
      ${pickupIconMarkup('shield')}<div><strong>${caption}</strong>${!full && !limit ? `<span>+${SHIELD_PER_ORB} shield each</span>` : ''}</div>
      <b aria-label="Orbs collected">${stage.orbsCollected}/${ORBS_PER_PILOT}</b><span role="timer" data-recovery-time data-countdown></span></div>`);
    this.countdown(stage.duration - stage.age);
  }

  private gates(state: Snapshot, stage: StageView, self: PlayerView, gates: PickupView[]): void {
    const remaining = gates[0].at - stage.age;
    const key = JSON.stringify([stage.id, gates, self.weapon, self.bomb]);
    this.show('gates', key, () => `<div class="route-guide-heading"><span class="guide-caption" data-gate-hint></span>
      <span class="route-deadline" role="timer">Passing in <strong data-countdown></strong></span></div>
      <div class="guide-grid">${gates.map(gate => this.gateCard(gate, self)).join('')}</div>`);
    const obstaclesAhead = state.debris.some(obstacle => obstacle.at > state.time && obstacle.at < state.time + remaining);
    const alignedGate = gates.find(gate => isInPickupLane(gate.x, self.x));
    const hint = obstaclesAhead ? 'Gates after the obstacles' :
      alignedGate ? `Lined up for ${PICKUP_DETAILS[alignedGate.item].name}` : 'Line up with a gate';
    setLabel(this.root.querySelector('[data-gate-hint]')!, hint);
    for (const card of this.root.querySelectorAll<HTMLElement>('[data-gate-x]')) {
      const aligned = String(isInPickupLane(Number(card.dataset.gateX), self.x));
      if (card.dataset.aligned !== aligned) card.dataset.aligned = aligned;
    }
    this.countdown(remaining);
  }

  private gateCard({ x, item }: PickupView, self: PlayerView): string {
    const lane = x < -1 ? 'LEFT' : x > 1 ? 'RIGHT' : 'CENTER';
    const gear = PICKUP_DETAILS[item];
    const title = item === 'bomb' ? lane : `${lane} · LV ${item}`;
    const damage = item === 'bomb' ? `${BOMB.damage} damage to all enemies` : `${WEAPONS[item].damage} damage per hit`;
    const own = item === 'bomb' ? self.bomb : self.weapon === item;
    const skill = item === 'bomb' ? '3 review answers' : WEAPONS[item].skill;
    return `<div class="guide-item" data-gate-x="${x}" style="--rank:${gear.color}"><i>${title}</i>
      <b>${pickupIconMarkup(item)}<span>${gear.name}</span></b><span class="guide-stat">${damage}</span>
      <span>${own ? (item === 'bomb' ? 'Already carried' : 'Already equipped') : skill}</span></div>`;
  }
}
