import { CAMPAIGN_ROOMS, campaignGrade } from '../shared/campaign-plan.ts';
import type { CampaignSlot } from '../shared/campaign-plan.ts';
import type { CampaignLevelNumber } from '../shared/campaign.ts';
import { CAMPAIGN_FAST_MATH_SECONDS } from '../shared/fast-math.ts';
import { wireText } from '../shared/i18n/wire-text.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import type { CombatStep, CourseRoomStep, CourseStep, DialogueStep, ForkStep, TravelStep } from './course.ts';
import { orbitCampaignRooms } from './earth/course.ts';
import { GALLERY_VARIANTS } from './gallery-layouts.ts';
import { planIntake } from './navigation-rooms.ts';
import { pick, randomFor } from './random.ts';
import { SPRINT_VARIANTS } from './sprint-layouts.ts';
import { flightAside } from './story/easter-eggs.ts';
import { campaignUpgradeLimits } from './upgrade-gates.ts';

export interface CampaignRooms {
  intake: TravelStep;
  openingPatrol: CombatStep;
  forks: readonly [ForkStep, ForkStep, ForkStep, ForkStep];
  miniboss: CombatStep;
  latePatrol: CombatStep;
  final: CombatStep;
  briefing: DialogueStep;
  midpoint: DialogueStep;
  closing: readonly CourseStep[];
}

function salvageCampaignRooms(seed: number): CampaignRooms {
  const miniboss = pick(randomFor(seed, 'campaign:miniboss'), [
    { kind: 'combat', id: 'canteen', label: wireText('stage.foodCourt'), enemy: 'warden' },
    { kind: 'combat', id: 'arbitration', label: wireText('stage.arbitration'), enemy: 'compound' },
  ] as const);
  return {
    intake: planIntake(seed),
    openingPatrol: { kind: 'combat', id: 'inspection', label: wireText('stage.inspection'), enemy: 'auditor' },
    forks: [
      { kind: 'fork', id: 'junction', label: wireText('stage.overflowJunction') },
      { kind: 'fork', id: 'salvage-junction', label: wireText('stage.salvageJunction') },
      { kind: 'fork', id: 'maintenance-junction', label: wireText('stage.maintenanceJunction') },
      { kind: 'fork', id: 'property-junction', label: wireText('stage.propertyJunction') },
    ],
    miniboss,
    latePatrol: { kind: 'combat', id: 'impound', label: wireText('stage.impound'),
      enemy: pick(randomFor(seed, 'campaign:patrol'), ['goose', 'printer'] as const), escort: { kind: 'cutlet', from: 2 } },
    final: { kind: 'combat', id: 'joint-property', label: wireText('stage.jointProperty'), enemy: 'moon' },
    briefing: { kind: 'dialogue', beat: 'launch' },
    midpoint: { kind: 'dialogue', beat: 'salvage' },
    closing: [{ kind: 'dialogue', beat: 'exit' }],
  };
}

export function planCampaign(seed: number, level: CampaignLevelNumber): CourseStep[] {
  const orbit = level === 2;
  const rooms = orbit ? orbitCampaignRooms(seed) : salvageCampaignRooms(seed);
  const sprint = pick(randomFor(seed, 'contract:sprint-order'), SPRINT_VARIANTS);
  const gallery = pick(randomFor(seed, 'contract:gallery-order'), GALLERY_VARIANTS);
  const flight: readonly CourseRoomStep[] = [
    { kind: 'magnetic', id: orbit ? 'earth-air-sprint' : 'magnetic-sprint', label: wireText(orbit ? 'orbit.stage.air' : sprint), layout: sprint },
    { kind: 'side', id: orbit ? 'earth-crossfire' : 'seizure-gallery',
      label: wireText(orbit ? 'orbit.stage.crossfire' : gallery), layout: gallery, seconds: SIDE_SECONDS },
  ];
  const math: readonly CourseRoomStep[] = [
    { kind: 'fast-math', id: 'fast-math-burst', label: wireText('mode.fastMath'), seconds: CAMPAIGN_FAST_MATH_SECONDS, level },
    rooms.latePatrol,
  ];
  const flightOrder = randomFor(seed, 'campaign:flight-order')() < 0.5 ? flight : flight.slice().reverse();
  const mathOrder = randomFor(seed, 'campaign:math-order')() < 0.5 ? math : math.slice().reverse();
  const bySlot = {
    intake: rooms.intake, 'opening-patrol': rooms.openingPatrol, 'fork-a': rooms.forks[0], 'flight-a': flightOrder[0],
    'fork-b': rooms.forks[1], 'flight-b': flightOrder[1], miniboss: rooms.miniboss, 'fork-c': rooms.forks[2],
    'math-a': mathOrder[0], 'math-b': mathOrder[1], 'fork-d': rooms.forks[3], final: rooms.final,
  } satisfies Record<CampaignSlot, CourseRoomStep>;

  const steps: CourseStep[] = [rooms.briefing];
  for (const [index, slot] of CAMPAIGN_ROOMS.entries()) {
    const room = bySlot[slot.slot];
    const campaign = {
      slot: slot.slot,
      number: index + 1,
      baseGrade: campaignGrade(level, slot.grade),
      ...('pressureFrom' in slot ? { pressureFrom: bySlot[slot.pressureFrom].id } : {}),
    };
    const limits = 'gate' in slot ? campaignUpgradeLimits(level, slot.gate) : undefined;
    if (room.kind === 'fork') {
      const { kind, label } = bySlot[CAMPAIGN_ROOMS[index + 1].slot];
      if (kind === 'travel' || kind === 'fork') throw new Error('A campaign fork must lead into an encounter.');
      steps.push({ ...room, campaign, mergeUpgrade: limits, nextRoom: { kind, label } });
    } else if (room.kind === 'travel' && limits) {
      steps.push({ ...room, campaign, upgradeGate: { ...limits, at: room.upgradeGate?.at ?? 2.45 },
        flightAside: flightAside(randomFor(seed, 'campaign:flight-aside')) });
    } else {
      steps.push({ ...room, campaign });
    }
    if (slot.slot === 'miniboss') steps.push(rooms.midpoint);
  }
  steps.push(...rooms.closing, { kind: 'finish' });
  return steps;
}
