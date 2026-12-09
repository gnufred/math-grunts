import { pilotCanFly } from '../shared/model.ts';
import type { QuestionView, Snapshot } from '../shared/model.ts';
import type { GameInput } from '../shared/protocol.ts';
import { galleryAutopilot, sprintAutopilot, tunnelAutopilot } from './autopilot-flight.ts';
import { chooseNumberTiles, solve } from './autopilot-math.ts';
import type { Random } from './random.ts';

export const AUTOPILOT_UPDATE_SECONDS = 0.15;

interface PlannedAnswer {
  questionId: number;
  readyAt: number;
  values?: string[];
}

// The controller reads the same per-pilot view a cockpit receives. It can only
// ask the session to do things a player can do through the input protocol.
export class Autopilot {
  private readonly random: Random;
  private answer: PlannedAnswer | undefined;

  constructor(random: Random) {
    this.random = random;
  }

  inputs(state: Snapshot): GameInput[] {
    const pilot = state.players.find(member => member.id === state.selfId);
    if (!pilot?.connected || !pilotCanFly(pilot) || state.paused) return [];
    if (state.dialogue) {
      const inputs: GameInput[] = [{ type: 'drive', ...tunnelAutopilot(state, pilot) }];
      if (!state.dialogue.advanced) inputs.push({ type: 'advance', dialogue: state.dialogue.id });
      return inputs;
    }
    if (state.phase !== 'flying' || state.bossIntro || state.modeRecap) return [];
    if (state.flightMode === 'magnetic-sprint') return [{ type: 'race-drive', ...sprintAutopilot(state, pilot) }];
    if (state.flightMode === 'side-shooter') {
      return [
        { type: 'drive', ...galleryAutopilot(state, pilot) },
        { type: 'blaster', firing: Boolean(state.sideShooter?.enemies.length) },
      ];
    }

    const inputs: GameInput[] = state.flightMode === 'math-tunnel' ? [{ type: 'drive', ...tunnelAutopilot(state, pilot) }] : [];
    if (state.mathReview) inputs.push({ type: 'continue-math-review', question: state.mathReview.questionId });
    if (state.question) {
      const shot = this.planAnswer(state.question, state.flightMode === 'fast-math');
      if (shot.values && state.time >= shot.readyAt) inputs.push({ type: 'answer', question: shot.questionId, values: shot.values });
    }
    return inputs;
  }

  private planAnswer(question: QuestionView, fastMath: boolean): PlannedAnswer {
    if (this.answer?.questionId === question.id) return this.answer;
    const hesitation = this.random() * (fastMath ? 0.95 : 1.9);
    const baseTime = fastMath ? 2.1 : 4.25 + 0.5 * (question.weapon === 'bomb' ? 3 : question.weapon);
    const readyAt = question.openedAt + baseTime + hesitation + (question.numberTarget ? 0.6 : 0);
    const correct = this.random() >= (fastMath ? 0.06 : 0.1);
    let values: string[] | undefined;
    try {
      if (question.numberTarget) values = chooseNumberTiles(question.numberTarget, correct);
      else {
        values = question.expressions.map(solve);
        if (!correct) values[0] = String(Number(values[0]) + 1);
      }
    } catch (error) {
      // A new problem format can wait out its timer before the controller learns it.
      if (!(error instanceof Error)) throw error;
    }
    this.answer = { questionId: question.id, readyAt, values };
    return this.answer;
  }
}
