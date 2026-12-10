import { campaignPassageGrade } from '../shared/campaign-plan.ts';
import { JUNCTION_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION, trackDistance } from '../shared/flight-path.ts';
import { wireText } from '../shared/i18n/wire-text.ts';
import type { RoomConnections } from '../shared/flight-path.ts';
import type { Difficulty, Route, TrackView } from '../shared/model.ts';
import { MAGNETIC_LENGTH } from '../shared/magnetic-track.ts';
import type { MagneticLayout, MagneticSection } from '../shared/magnetic-track.ts';
import type { SideGallery } from '../shared/side-shooter.ts';
import { routeFromSteering } from '../shared/track-layout.ts';
import type { CourseRoomStep, ForkStep } from './course.ts';
import type { UpgradeLimits } from '../shared/upgrades.ts';
import { STARTING_DIFFICULTY } from './difficulty.ts';
import { ORBIT_START_GRADE, planOrbitJunction } from './earth/course.ts';
import { planJunction } from './navigation-rooms.ts';
import type { PassagePlan } from './navigation-rooms.ts';
import { randomFor } from './random.ts';
import { planSprintLayout } from './sprint-layouts.ts';
import type { SprintVariant } from './sprint-layouts.ts';
import { planSprintMath } from './sprint-math.ts';
import type { SprintMathPlan } from './sprint-math.ts';

interface SprintSurvey {
  section: MagneticSection;
  math: readonly SprintMathPlan[];
}

interface SprintPlan {
  layout: MagneticLayout;
  math: readonly SprintMathPlan[];
}

const MERGE_GATE_APPROACH = 0.90;
const MERGE_GATE_RUNOUT = 1.65;

// Keep the room's layout history on the same rail used for physics and WebGL.
// The session decides when a fork opens or a stage starts.
export class CourseRoute {
  readonly seed: number;
  private survey: TrackView;
  private difficulty: Difficulty;
  private choice: Route | null = null;
  private previous: PassagePlan['layout'] | undefined;
  private choices: Record<Route, PassagePlan> | null = null;
  private sprintMath: readonly SprintMathPlan[] = [];
  private nextSprint?: SprintPlan;

  constructor(seed = 0, orbit = false) {
    this.seed = seed;
    this.survey = { junctions: [], ...(orbit ? { orbit: true } : {}) };
    this.difficulty = orbit ? ORBIT_START_GRADE : STARTING_DIFFICULTY;
  }

  get track(): TrackView { return this.survey; }
  get grade(): Difficulty { return this.difficulty; }
  get lastChoice(): Route | null { return this.choice; }

  setRoomGrade(grade: Difficulty): void { this.difficulty = grade; }

  gradeFor(room: CourseRoomStep): Difficulty {
    if (room.campaign) {
      const { baseGrade, pressureFrom } = room.campaign;
      const junction = this.survey.junctions.find(candidate => candidate.id === pressureFrom);
      return campaignPassageGrade(baseGrade, junction?.route ?? null);
    }
    return ('grade' in room ? room.grade : undefined) ?? this.difficulty;
  }

  openFork(fork: ForkStep, at: number): void {
    const choices = this.survey.orbit ? planOrbitJunction(fork, this.difficulty) : planJunction(fork, this.difficulty, this.previous, this.seed);
    this.choices = choices;
    const lockAt = at + JUNCTION_SECONDS;
    const splitAt = lockAt + PORTAL_AFTER_DECISION;
    const mergeAt = lockAt + choices.bypass.travel.seconds - MERGE_EXIT_SECONDS;
    const next = fork.nextRoom;
    const pressure = next?.kind === 'magnetic' ? (this.survey.orbit ? 'passage.pressure.serpent' : 'passage.pressure.spider') :
      next?.kind === 'side' ? 'passage.pressure.gallery' : next?.kind === 'fast-math' ? 'passage.pressure.fastMath' :
        'passage.pressure.combat';
    this.survey = { ...this.survey, junctions: [...this.survey.junctions, {
      id: fork.id, lockAt, splitAt, mergeAt, route: null,
      passages: { bypass: choices.bypass.view, pressure: choices.pressure.view },
      grades: { bypass: choices.bypass.difficulty, pressure: choices.pressure.difficulty },
      ...(next ? { nextRoom: { label: next.label,
        ...(choices.pressure.difficulty > choices.bypass.difficulty ? { pressure: wireText(pressure) } : {}) } } : {}),
      ...(fork.landmark ? { landmark: fork.landmark } : {}),
    }] };
  }

  lockFork(leaderX: number, mergeUpgrade?: UpgradeLimits): { route: Route; passage: PassagePlan } {
    const junction = this.survey.junctions.at(-1);
    if (!junction || !this.choices) throw new Error('Expected two planned passages at the junction.');
    const route = routeFromSteering(leaderX);
    const passage = this.choices[route];
    this.difficulty = passage.difficulty;
    this.previous = passage.layout;
    this.choice = route;
    this.choices = null;
    this.survey = { ...this.survey, junctions: [...this.survey.junctions.slice(0, -1), { ...junction, route }] };
    if (!mergeUpgrade) return { route, passage };
    // Both branches end at the same merge. Extend their shared rail only
    // after the survey so the upgrade never shifts the split or merge.
    const travel = {
      ...passage.travel,
      seconds: passage.travel.seconds + MERGE_GATE_RUNOUT,
      hazardSeconds: passage.travel.seconds - MERGE_EXIT_SECONDS,
      upgradeGate: { ...mergeUpgrade, at: passage.travel.seconds + MERGE_GATE_APPROACH },
    };
    return { route, passage: { ...passage, travel } };
  }

  galleryAt(startAt: number, connections?: RoomConnections, grade = this.difficulty,
    station = trackDistance(startAt, this.survey)): SideGallery {
    const galleries = this.survey.sideGalleries ?? [];
    const latest = galleries.at(-1);
    if (latest && Math.abs(latest.startAt - startAt) < 1e-8) return latest;
    const gallery = { startAt, station, grade, connections };
    this.survey = { ...this.survey, sideGalleries: [...galleries, gallery] };
    return gallery;
  }

  sprintAt(startAt: number, variant: SprintVariant, connections?: RoomConnections, grade = this.difficulty, obstacleGrade = grade): SprintSurvey {
    const sections = this.survey.magneticSections ?? [];
    const latest = sections.at(-1);
    if (latest?.exitAt === null) return { section: latest, math: this.sprintMath };
    const station = trackDistance(startAt, this.survey);
    const { layout, math } = this.nextSprint ?? this.planSprint(station, grade, variant, sections.length, connections, obstacleGrade);
    const section = { ...layout, startAt, exitAt: null };
    this.sprintMath = math;
    this.nextSprint = undefined;
    this.survey = { ...this.survey, magneticPreview: undefined, magneticSections: [...sections, section] };
    return { section, math };
  }

  previewSprintAfter(section: MagneticSection, variant: SprintVariant, grade: Difficulty, connectsToNext: boolean): void {
    // The following room's station is known before its start time. Survey its
    // fixtures now so they can be seen through the join during the recap.
    this.nextSprint = this.planSprint(section.station + MAGNETIC_LENGTH, grade, variant, this.survey.magneticSections?.length ?? 0, {
      fromPrevious: true, toNext: connectsToNext,
    });
    this.survey = { ...this.survey, magneticPreview: this.nextSprint.layout };
  }

  private planSprint(station: number, grade: Difficulty, variant: SprintVariant, index: number, connections?: RoomConnections,
    obstacleGrade = grade): SprintPlan {
    const race = planSprintLayout(station, grade, variant, this.seed, index, this.survey.orbit, obstacleGrade);
    const math = planSprintMath(randomFor(this.seed, `sprint-math:${index}`), this.survey.orbit, race.boss);
    return { layout: { ...race, connections, mathGates: math.map(plan => plan.gate) }, math };
  }

  joinSprintExit(exitAt: number): void {
    const sections = this.survey.magneticSections;
    const latest = sections?.at(-1);
    if (!sections || latest?.exitAt !== null) throw new Error('Expected an open Sprint at the turnout.');
    this.survey = { ...this.survey, magneticSections: [...sections.slice(0, -1), { ...latest, exitAt }] };
  }
}
