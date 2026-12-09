import { FAST_MATH_MISS_DAMAGE, FAST_MATH_SECONDS, FAST_MATH_TARGETS, FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathMiss, FastMathScore, FastMathStatus, FastMathTier, FastMathView } from '../shared/fast-math.ts';
import { MAX_SHIELD } from '../shared/model.ts';
import type { EnemyKind, EnemyView, MathReview, MathSkill } from '../shared/model.ts';
import { DIFFERENCE_OF_SQUARES, DISTRIBUTION, drawProblem, LESSONS } from './math-curriculum.ts';
import { createMathReview, gradeShot } from './math.ts';
import { drawNumberTarget, gradeNumberTarget } from './fast-math-target.ts';
import type { FailedAnswer, Question } from './math.ts';
import { randomFor } from './random.ts';
import type { Random } from './random.ts';

const QUESTION_SECONDS = 12;
const WAVE = [
  { x: 0, depth: 19, yOffset: 0 }, { x: -3.6, depth: 23, yOffset: 0.25 }, { x: 3.6, depth: 23, yOffset: 0.25 },
  { x: -3.3, depth: 32, yOffset: 2.3 }, { x: 3.3, depth: 32, yOffset: 2.3 }, { x: 0, depth: 35, yOffset: 2.8 },
] as const;
const TARGET_TYPES: readonly EnemyKind[] = ['auditor', 'goose', 'printer', 'cutlet'];
const TIER_SKILLS = {
  basic: ['two-numbers'],
  standard: ['three-numbers', 'multiply', 'multiply-first'],
  expert: ['parentheses', 'distribution', 'difference-of-squares'],
} as const satisfies Record<FastMathTier, readonly MathSkill[]>;
const lessons = new Map([...LESSONS, DISTRIBUTION, DIFFERENCE_OF_SQUARES].map(lesson => [lesson.skill, lesson]));

type Entrant = Pick<FastMathScore, 'id' | 'pilot' | 'tier'>;
type FinishedStatus = Exclude<FastMathStatus, 'solving'>;

interface PilotRound extends Entrant {
  calculations: Random;
  numberTargets: Random;
  calculationsDrawn: number;
  previousCalculation: string[];
  cleared: number;
  shield: number;
  scoredAt: number;
  status: FastMathStatus;
  stoppedAt: number;
  targets: EnemyView[];
  question: Question | null;
  review: MathReview | null;
  miss: FastMathMiss | null;
}

export class FastMathMatch {
  private readonly pilots = new Map<string, PilotRound>();
  private readonly nextId: () => number;

  constructor(entrants: readonly Entrant[], seed: number, nextId: () => number) {
    this.nextId = nextId;
    for (const entrant of entrants) {
      // Separate streams give pilots on the same tier the same queue, regardless of answer speed.
      const pilot: PilotRound = {
        ...entrant, calculations: randomFor(seed, `fast-math:${entrant.tier}`),
        numberTargets: randomFor(seed, `fast-math-targets:${entrant.tier}`), calculationsDrawn: 0, previousCalculation: [], cleared: 0,
        shield: MAX_SHIELD, scoredAt: 0, stoppedAt: 0, status: 'solving', targets: [], question: null, review: null, miss: null,
      };
      this.pilots.set(pilot.id, pilot);
      this.spawnWave(pilot, 0);
      this.issueQuestion(pilot, 0);
    }
  }

  get finished(): boolean {
    return [...this.pilots.values()].every(pilot => pilot.status !== 'solving');
  }

  targets(id: string): EnemyView[] { return this.pilots.get(id)?.targets.slice() ?? []; }
  prompt(id: string): Question['prompt'] | null { return this.pilots.get(id)?.question?.prompt ?? null; }
  review(id: string): MathReview | null { return this.finished ? this.pilots.get(id)?.review ?? null : null; }

  dismissReview(id: string, questionId: number): void {
    const pilot = this.pilots.get(id);
    if (this.finished && pilot?.review?.questionId === questionId) pilot.review = null;
  }

  leave(id: string, at: number): void {
    const pilot = this.pilots.get(id);
    if (!this.finished && pilot) this.stop(pilot, 'left', at);
  }

  advance(to: number): number {
    const end = Math.min(to, FAST_MATH_SECONDS);
    for (const pilot of this.pilots.values()) {
      let deadline = pilot.question?.prompt.deadline ?? Infinity;
      while (deadline <= end && deadline < FAST_MATH_SECONDS) {
        this.miss(pilot, { reason: 'timeout' }, deadline);
        deadline = pilot.question?.prompt.deadline ?? Infinity;
      }
      if (end === FAST_MATH_SECONDS && pilot.status === 'solving') this.stop(pilot, 'time-up', end);
    }
    return this.finished ? Math.max(...[...this.pilots.values()].map(pilot => pilot.stoppedAt), 0) : end;
  }

  answer(id: string, questionId: number, values: string[], at: number): EnemyView | undefined {
    const pilot = this.pilots.get(id);
    if (!pilot?.question) return;
    const { question } = pilot;
    if (question.prompt.id !== questionId || at >= question.prompt.deadline) return;
    const targetPuzzle = question.prompt.numberTarget;
    const answer = targetPuzzle ? gradeNumberTarget(targetPuzzle, values) : gradeShot(question, values);
    if (!answer) return;
    if (answer.reason !== 'correct') {
      this.miss(pilot, answer, at);
      return;
    }
    const target = pilot.targets.shift();
    if (!target) throw new Error('A Fast Math question needs one live target.');
    pilot.cleared++;
    pilot.scoredAt = at;
    pilot.miss = null;
    if (pilot.cleared === FAST_MATH_TARGETS) this.stop(pilot, 'cleared', at);
    else {
      if (pilot.targets.length === 0) this.spawnWave(pilot, at);
      this.issueQuestion(pilot, at);
    }
    return target;
  }

  view(id: string): FastMathView {
    const finished = this.finished;
    const players = [...this.pilots.values()];
    const points = (pilot: PilotRound) => FAST_MATH_TIERS[pilot.tier].points * pilot.cleared;
    const standings = finished ? players.filter(pilot => pilot.status !== 'left')
      .sort((a, b) => points(b) - points(a) || a.scoredAt - b.scoredAt) : [];
    const order = finished ? [...standings, ...players.filter(pilot => pilot.status === 'left')] : players;
    return {
      finished, miss: this.pilots.get(id)?.miss ?? null,
      scores: order.map(pilot => {
        const { id, pilot: name, tier, cleared, shield, status, scoredAt } = pilot;
        const score = points(pilot);
        const place = score > 0 ? standings.findIndex(other => points(other) === score && other.scoredAt === scoredAt) : -1;
        return { id, pilot: name, tier, cleared, shield, status, points: score, place: status !== 'left' && place >= 0 ? place + 1 : null };
      }),
    };
  }

  private spawnWave(pilot: PilotRound, at: number): void {
    pilot.targets = WAVE.slice(0, FAST_MATH_TARGETS - pilot.cleared).map((position, index) => ({
      id: this.nextId(), kind: TARGET_TYPES[(pilot.cleared + index) % TARGET_TYPES.length], ...position,
      spawnedAt: at, shield: 1, maxShield: 1, attackingIn: FAST_MATH_SECONDS, targetIds: [], phase: 1,
    }));
  }

  private issueQuestion(pilot: PilotRound, at: number): void {
    const prompt = {
      id: this.nextId(), targetId: pilot.targets[0].id, weapon: FAST_MATH_TIERS[pilot.tier].points,
      openedAt: at, deadline: Math.min(at + QUESTION_SECONDS, FAST_MATH_SECONDS),
    };
    if (pilot.targets.length === 1) {
      const { target, example } = drawNumberTarget(pilot.tier, pilot.numberTargets);
      pilot.question = {
        prompt: { ...prompt, numberTarget: target, expressions: [], hint: '', lesson: null },
        solutions: [example],
      };
      return;
    }
    const skills = TIER_SKILLS[pilot.tier];
    const lesson = lessons.get(skills[pilot.calculationsDrawn % skills.length]);
    if (!lesson) throw new Error('Every Fast Math difficulty needs an arithmetic lesson.');
    const problem = drawProblem(lesson, pilot.calculationsDrawn, pilot.calculations, pilot.previousCalculation);
    pilot.calculationsDrawn++;
    pilot.previousCalculation = [problem.solution.expression];
    pilot.question = {
      prompt: {
        ...prompt, expressions: pilot.previousCalculation, hint: problem.hint, lesson: { skill: lesson.skill, label: lesson.label },
      },
      solutions: [problem.solution],
    };
  }

  private miss(pilot: PilotRound, failure: FailedAnswer, at: number): void {
    const question = pilot.question;
    if (!question) return;
    const shieldLost = Math.min(pilot.shield, FAST_MATH_MISS_DAMAGE);
    pilot.shield -= shieldLost;
    pilot.review = createMathReview(question, failure, shieldLost);
    const { expression, answer } = question.solutions[0];
    const tileTotal = question.prompt.numberTarget && failure.reason === 'wrong-answer' ? failure.submitted[0] : null;
    pilot.miss = { reason: failure.reason, expression, answer, shieldLost, ...(tileTotal === null ? {} : { tileTotal }) };
    if (pilot.shield === 0) this.stop(pilot, 'shield-lost', at);
    else this.issueQuestion(pilot, at);
  }

  private stop(pilot: PilotRound, status: FinishedStatus, at: number): void {
    pilot.status = status;
    pilot.stoppedAt = at;
    pilot.question = null;
    pilot.targets = [];
  }
}
