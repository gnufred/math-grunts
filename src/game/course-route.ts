import { JUNCTION_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION, trackDistance } from '../shared/flight-path.ts';
import type { Difficulty, Route, TrackView } from '../shared/model.ts';
import type { MagneticSection } from '../shared/magnetic-track.ts';
import type { SideGallery } from '../shared/side-shooter.ts';
import { routeFromSteering } from '../shared/track-layout.ts';
import type { ForkStep } from './course.ts';
import { STARTING_DIFFICULTY } from './difficulty.ts';
import { magneticObstacles, planSprintSpider } from './magnetic-race.ts';
import { planJunction } from './navigation-rooms.ts';
import type { PassagePlan } from './navigation-rooms.ts';
import { randomFor } from './random.ts';
import { planSprintMath } from './sprint-math.ts';
import type { SprintMathPlan } from './sprint-math.ts';

interface SprintSurvey {
  section: MagneticSection;
  math: readonly SprintMathPlan[];
}

// Keep the room's layout history on the same rail used for physics and WebGL.
// The session decides when a fork opens or a stage starts.
export class CourseRoute {
  readonly seed: number;
  private survey: TrackView = { junctions: [] };
  private difficulty: Difficulty = STARTING_DIFFICULTY;
  private choice: Route | null = null;
  private previous: PassagePlan['layout'] | undefined;
  private choices: Record<Route, PassagePlan> | null = null;
  private sprintMath: readonly SprintMathPlan[] = [];

  constructor(seed = 0) {
    this.seed = seed;
  }

  get track(): TrackView { return this.survey; }
  get grade(): Difficulty { return this.difficulty; }
  get lastChoice(): Route | null { return this.choice; }

  setRoomGrade(grade: Difficulty): void { this.difficulty = grade; }

  openFork(fork: ForkStep, at: number): void {
    const choices = planJunction(fork, this.difficulty, this.previous, this.seed);
    this.choices = choices;
    const lockAt = at + JUNCTION_SECONDS;
    const splitAt = lockAt + PORTAL_AFTER_DECISION;
    const mergeAt = lockAt + choices.bypass.travel.seconds - MERGE_EXIT_SECONDS;
    this.survey = { ...this.survey, junctions: [...this.survey.junctions, {
      id: fork.id, lockAt, splitAt, mergeAt, route: null,
      passages: { bypass: choices.bypass.view, pressure: choices.pressure.view },
    }] };
  }

  lockFork(leaderX: number): { route: Route; passage: PassagePlan } {
    const junction = this.survey.junctions.at(-1);
    if (!junction || !this.choices) throw new Error('Expected two planned passages at the junction.');
    const route = routeFromSteering(leaderX);
    const passage = this.choices[route];
    this.difficulty = passage.difficulty;
    this.previous = passage.layout;
    this.choice = route;
    this.choices = null;
    this.survey = { ...this.survey, junctions: [...this.survey.junctions.slice(0, -1), { ...junction, route }] };
    return { route, passage };
  }

  galleryAt(startAt: number): SideGallery {
    const galleries = this.survey.sideGalleries ?? [];
    const latest = galleries.at(-1);
    if (latest?.startAt === startAt) return latest;
    const gallery = { startAt, station: trackDistance(startAt, this.survey), grade: this.difficulty };
    this.survey = { ...this.survey, sideGalleries: [...galleries, gallery] };
    return gallery;
  }

  sprintAt(startAt: number): SprintSurvey {
    const sections = this.survey.magneticSections ?? [];
    const latest = sections.at(-1);
    if (latest?.exitAt === null) return { section: latest, math: this.sprintMath };
    const station = trackDistance(startAt, this.survey);
    const variation = sections.length ? `:${sections.length + 1}` : '';
    const spider = planSprintSpider(this.difficulty, randomFor(this.seed, `sprint-spider${variation}`));
    const math = planSprintMath(randomFor(this.seed, `sprint-math${variation}`));
    // The leg rows take the place of ordinary plates. Keep the red mines and
    // the later roll gates on the authored grade lines.
    const obstacles = magneticObstacles(this.difficulty, randomFor(this.seed, `magnetic-sprint${variation}`))
      .filter(obstacle => obstacle.kind === 'mine' || obstacle.slotHalfArc !== undefined ||
        obstacle.distance < spider.distance - 26 || obstacle.distance > spider.cell.distance + 4);
    const section = { startAt, station, exitAt: null, grade: this.difficulty, obstacles, spider, mathGates: math.map(plan => plan.gate) };
    this.sprintMath = math;
    this.survey = { ...this.survey, magneticSections: [...sections, section] };
    return { section, math };
  }

  joinSprintExit(exitAt: number): void {
    const sections = this.survey.magneticSections;
    const latest = sections?.at(-1);
    if (!sections || latest?.exitAt !== null) throw new Error('Expected an open Sprint at the turnout.');
    this.survey = { ...this.survey, magneticSections: [...sections.slice(0, -1), { ...latest, exitAt }] };
  }
}
