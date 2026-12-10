import { wireText } from '../../shared/i18n/wire-text.ts';
import { CAMPAIGN_ROOMS, campaignGrade, campaignPassageGrade } from '../../shared/campaign-plan.ts';
import type { Difficulty, Route } from '../../shared/model.ts';
import { MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION } from '../../shared/flight-path.ts';
import type { CampaignRooms } from '../campaign-course.ts';
import type { ForkStep } from '../course.ts';
import type { PassagePlan } from '../navigation-rooms.ts';
import { pick, randomFor } from '../random.ts';

export const ORBIT_START_GRADE = campaignGrade(2, CAMPAIGN_ROOMS[0].grade);
export const ORBIT_ROUTES = { bypass: 'orbit.route.low', pressure: 'orbit.route.high' } as const;

export function orbitCampaignRooms(seed: number): CampaignRooms {
  const screen = pick(randomFor(seed, 'campaign:patrol'), ['sun-harvester', 'scrap-tug'] as const);
  const miniboss = pick(randomFor(seed, 'campaign:miniboss'), [
    { kind: 'combat', id: 'earth-nerd', label: wireText('orbit.stage.exam'), enemy: 'number-nerd' },
    { kind: 'combat', id: 'earth-array', label: wireText('orbit.stage.array'), enemy: 'array-marshal' },
  ] as const);
  return {
    briefing: { kind: 'dialogue', beat: 'earth-launch' },
    intake: { kind: 'travel', id: 'earth-arrival', label: wireText('orbit.stage.arrival'), seconds: 6.5 },
    openingPatrol: { kind: 'combat', id: 'earth-relay', label: wireText('orbit.stage.relay'), enemy: screen },
    forks: [
      { kind: 'fork', id: 'earth-wake-junction', label: wireText('orbit.stage.wake') },
      { kind: 'fork', id: 'earth-constellation-junction', label: wireText('orbit.stage.constellation') },
      { kind: 'fork', id: 'earth-station-junction', label: wireText('orbit.stage.station'), landmark: 'iss' },
      { kind: 'fork', id: 'earth-reentry-junction', label: wireText('orbit.stage.reentry') },
    ],
    miniboss,
    midpoint: { kind: 'dialogue', beat: 'earth-midpoint', miniboss: miniboss.enemy },
    latePatrol: { kind: 'combat', id: 'earth-harvester-line', label: wireText('orbit.stage.harvesters'),
      enemy: screen === 'sun-harvester' ? 'scrap-tug' : 'sun-harvester',
      escort: { kind: 'relay-skimmer', from: 3 } },
    final: { kind: 'combat', id: 'earth-board-meeting', label: wireText('orbit.stage.board'), enemy: 'elon',
      escort: { kind: 'grok-drone', from: ORBIT_START_GRADE } },
    closing: [{ kind: 'departure', id: 'earth-exit', label: wireText('orbit.stage.exit') }],
  };
}

export function planOrbitJunction(fork: ForkStep, current: Difficulty): Record<Route, PassagePlan> {
  const branchSeconds = PORTAL_AFTER_DECISION + 6.2 + MERGE_EXIT_SECONDS;
  function lane(route: Route): PassagePlan {
    const grade = campaignPassageGrade(fork.campaign?.baseGrade ?? current, route);
    const high = route === 'pressure';
    return {
      difficulty: grade, layout: high ? 'upper-orbit' : 'lower-orbit',
      view: { mouthWidth: 0.84, width: 0.89, hazardLabel: wireText(high ? 'orbit.route.dense' : 'orbit.route.sparse'),
        shape: { entryBend: high ? 0.8 : -0.5, exitBend: high ? -1.25 : 0.65, pinch: high ? 0.21 : 0.06 } },
      travel: { kind: 'travel', id: `${fork.id}-${route}`, label: wireText(ORBIT_ROUTES[route]), seconds: branchSeconds },
    };
  }
  return { bypass: lane('bypass'), pressure: lane('pressure') };
}
