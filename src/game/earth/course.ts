import { wireText } from '../../shared/i18n/wire-text.ts';
import { SIDE_SECONDS } from '../../shared/side-shooter.ts';
import type { Difficulty, Route } from '../../shared/model.ts';
import { MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION } from '../../shared/flight-path.ts';
import type { CourseStep, ForkStep } from '../course.ts';
import { difficultyAfterChoice } from '../difficulty.ts';
import { GALLERY_VARIANTS } from '../gallery-layouts.ts';
import type { PassagePlan } from '../navigation-rooms.ts';
import { upgradeGateFor } from '../upgrade-gates.ts';
import { pick, randomFor } from '../random.ts';
import { SPRINT_VARIANTS } from '../sprint-layouts.ts';

export const ORBIT_START_GRADE = 2;
export const ORBIT_ROUTES = { bypass: 'orbit.route.low', pressure: 'orbit.route.high' } as const;
// Earth starts one grade higher, so Level 1's grade 3 escort starts at grade 4 here.
const ORBIT_ESCORT_GRADE = 4;

export function orbitGradeAfterChoice(current: Difficulty, route: Route): Difficulty {
  const grade = difficultyAfterChoice(current, route);
  return grade < ORBIT_START_GRADE ? ORBIT_START_GRADE : grade;
}

export function planEarthCourse(seed: number): CourseStep[] {
  const approach = randomFor(seed, 'earth:opener');
  const sprint = pick(approach, SPRINT_VARIANTS);
  const gallery = pick(approach, GALLERY_VARIANTS);
  const screen = pick(approach, ['sun-harvester', 'scrap-tug'] as const);
  return [
    { kind: 'dialogue', beat: 'earth-launch' },
    { kind: 'travel', id: 'earth-arrival', label: wireText('orbit.stage.arrival'), seconds: 6.5,
      upgradeGate: upgradeGateFor('earth-arrival') },
    { kind: 'combat', id: 'earth-relay', label: wireText('orbit.stage.relay'), enemy: screen },
    { kind: 'fork', id: 'earth-wake-junction', label: wireText('orbit.stage.wake') },
    { kind: 'magnetic', id: 'earth-air-sprint', label: wireText('orbit.stage.air'), layout: sprint },
    { kind: 'side', id: 'earth-crossfire', label: wireText('orbit.stage.crossfire'), layout: gallery, seconds: SIDE_SECONDS },
    { kind: 'dialogue', beat: 'earth-station' },
    { kind: 'travel', id: 'earth-station-pass', label: wireText('orbit.stage.station'), seconds: 5.8,
      upgradeGate: upgradeGateFor('earth-station-pass') },
    { kind: 'combat', id: 'earth-nerd', label: wireText('orbit.stage.exam'), enemy: 'number-nerd' },
    { kind: 'fork', id: 'earth-constellation-junction', label: wireText('orbit.stage.constellation') },
    { kind: 'combat', id: 'earth-array', label: wireText('orbit.stage.array'), enemy: 'array-marshal',
      escort: { kind: screen, from: ORBIT_ESCORT_GRADE, reinforcement: 'relay-skimmer' } },
    { kind: 'fork', id: 'earth-reentry-junction', label: wireText('orbit.stage.reentry') },
    { kind: 'combat', id: 'earth-harvester-line', label: wireText('orbit.stage.harvesters'),
      enemy: screen === 'sun-harvester' ? 'scrap-tug' : 'sun-harvester',
      escort: { kind: screen, from: ORBIT_ESCORT_GRADE } },
    { kind: 'dialogue', beat: 'earth-board' },
    { kind: 'combat', id: 'earth-board-meeting', label: wireText('orbit.stage.board'), enemy: 'elon',
      escort: { kind: 'grok-drone', from: ORBIT_START_GRADE } },
    { kind: 'departure', id: 'earth-exit', label: wireText('orbit.stage.exit') },
    { kind: 'finish' },
  ];
}

export function planOrbitJunction(fork: ForkStep, current: Difficulty): Record<Route, PassagePlan> {
  const branchSeconds = PORTAL_AFTER_DECISION + 6.2 + MERGE_EXIT_SECONDS;
  function lane(route: Route): PassagePlan {
    const grade = orbitGradeAfterChoice(current, route);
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
