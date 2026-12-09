import { bossIntroHoldsRail } from '../shared/boss-encounters.ts';
import { trackDistance } from '../shared/flight-path.ts';
import { pilotCanFly } from '../shared/model.ts';
import type { AutopilotCompetency, PlayerView, QuestionView, Snapshot } from '../shared/model.ts';
import type { GameInput } from '../shared/protocol.ts';
import { galleryAutopilot, sprintAutopilot, tunnelAutopilot } from './autopilot-flight.ts';
import { chooseNumberTiles, trySolve } from './autopilot-math.ts';
import { autopilotProfile } from './autopilot-profile.ts';
import type { FlightProfile } from './autopilot-profile.ts';
import { BOMB } from './math.ts';
import type { Random } from './random.ts';

export const AUTOPILOT_UPDATE_SECONDS = 0.15;

interface PlannedAnswer {
  questionId: number;
  readyAt: number;
  values?: string[];
}

interface PlannedLane {
  station: number;
  choice?: number;
}

// The controller reads the same per-pilot view a cockpit receives. It can only
// ask the session to do things a player can do through the input protocol.
export class Autopilot {
  readonly rating: AutopilotCompetency;
  private readonly random: Random;
  private readonly profile: FlightProfile;
  private answer: PlannedAnswer | undefined;
  private galleryLane: PlannedLane | undefined;
  private sprintAnswer: PlannedLane | undefined;

  constructor(rating: AutopilotCompetency, random: Random) {
    this.rating = rating;
    this.random = random;
    this.profile = autopilotProfile(rating);
  }

  resetIntent(): void {
    this.answer = undefined;
    this.galleryLane = undefined;
    this.sprintAnswer = undefined;
  }

  inputs(state: Snapshot): GameInput[] {
    const pilot = state.players.find(member => member.id === state.selfId);
    if (!pilot || !pilotCanFly(pilot) || state.paused) return [];
    if (state.dialogue || (state.modeRecap && state.flightMode !== 'fast-math')) {
      return [{ type: 'drive', ...tunnelAutopilot(state, pilot, this.profile) }];
    }
    if (state.phase !== 'flying' || bossIntroHoldsRail(state.bossIntro?.kind) || state.modeRecap) return [];
    if (state.flightMode === 'magnetic-sprint') {
      return [{ type: 'race-drive', ...sprintAutopilot(state, pilot, this.profile, this.sprintLane(state)) }];
    }
    if (state.flightMode === 'side-shooter') {
      const { drive, firing } = galleryAutopilot(state, pilot, this.profile, this.galleryAim(state));
      return [{ type: 'drive', ...drive }, { type: 'blaster', firing }];
    }

    const fastMath = state.flightMode === 'fast-math';
    const inputs: GameInput[] = fastMath ? [] : [{ type: 'drive', ...tunnelAutopilot(state, pilot, this.profile) }];
    if (state.bossIntro) return inputs;
    if (state.mathReview) inputs.push({ type: 'continue-math-review', question: state.mathReview.questionId });
    if (state.question && this.wantsBomb(state, pilot)) {
      inputs.push({ type: 'arm' });
      return inputs;
    }
    if (state.question) {
      const shot = this.planAnswer(state.question, state.time, fastMath);
      if (shot.values && state.time >= shot.readyAt) inputs.push({ type: 'answer', question: shot.questionId, values: shot.values });
    }
    return inputs;
  }

  private wantsBomb(state: Snapshot, pilot: PlayerView): boolean {
    return state.flightMode === 'math-tunnel' && this.rating >= 4 && pilot.bomb && !pilot.armed && !pilot.inSpacesuit &&
      state.enemies.length >= 2 && state.players.every(member => !member.armed &&
        (member.shield === 0 || member.shield >= BOMB.backblast + 18));
  }

  private planAnswer(question: QuestionView, time: number, fastMath: boolean): PlannedAnswer {
    if (this.answer?.questionId === question.id) return this.answer;
    const rank = question.weapon === 'bomb' ? 3 : question.weapon;
    const baseTime = fastMath ? this.profile.quickThink : this.profile.tunnelThink;
    const hesitation = this.random() * (fastMath ? 0.55 : 1.35);
    const readyAt = time + baseTime + (rank - 1) * 0.45 + hesitation + (question.numberTarget ? 0.8 : 0);
    const correct = this.random() < this.profile.accuracy;
    let values: string[] | undefined;
    if (question.numberTarget) values = chooseNumberTiles(question.numberTarget, correct);
    else {
      const answers = question.expressions.map(trySolve);
      if (answers.length && answers.every(answer => answer !== undefined)) {
        values = answers;
        if (!correct) values[0] = String(Number(values[0]) + 1);
      }
    }
    this.answer = { questionId: question.id, readyAt, values };
    return this.answer;
  }

  private galleryAim(state: Snapshot): number | undefined {
    const gallery = state.sideShooter;
    const lead = gallery?.pilots.find(pose => pose.id === state.selfId)?.lead ?? 0;
    const station = trackDistance(state.time, state.track) + lead;
    const row = gallery?.mathRows.find(item => item.station >= station - 1 && item.station - station < this.profile.lookAhead * 13);
    if (!row) return;
    if (this.galleryLane?.station !== row.station) {
      const correct = this.random() < this.profile.accuracy;
      const lane = row.cells.find(cell => {
        const [expression, answer] = cell.text.split(' = ');
        const solved = trySolve(expression);
        return solved !== undefined && (solved === answer) === correct;
      });
      this.galleryLane = { station: row.station, choice: lane?.y };
    }
    return this.galleryLane.choice;
  }

  private sprintLane(state: Snapshot): number | undefined {
    const cue = state.magneticRace?.mathCue;
    if (!cue || cue.kind === 'missed') return;
    if (cue.kind === 'remember' && this.sprintAnswer?.station !== cue.distance) {
      const solved = trySolve(cue.expression);
      const lanes = state.track.magnetic?.mathGates.find(gate => gate.distance === cue.distance)?.lanes;
      const answer = solved === undefined ? undefined : Number(solved);
      const choice = answer === undefined || this.random() < this.profile.accuracy ? answer :
        lanes?.find(lane => lane.value !== answer)?.value;
      this.sprintAnswer = { station: cue.distance, choice };
    }
    if (cue.kind !== 'choose' || this.sprintAnswer?.station !== cue.distance) return;
    const { choice } = this.sprintAnswer;
    return state.track.magnetic?.mathGates.find(gate => gate.distance === cue.distance)
      ?.lanes.find(lane => lane.value === choice)?.angle;
  }
}
