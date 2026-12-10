import { galleryAutopilot, sprintAutopilot, tunnelAutopilot } from '../../src/game/autopilot-flight.ts';
import { quizAnswer } from '../../src/game/earth/math.ts';
import { chooseNumberTiles, solve } from '../../src/game/autopilot-math.ts';
import { autopilotProfile } from '../../src/game/autopilot-profile.ts';
import { GameSession } from '../../src/game/session.ts';
import { SESSION_STEP_MS, SessionLoop } from '../../src/game/session-loop.ts';
import { LATERAL_SPEED } from '../../src/game/math-tunnel.ts';
import type { ContractFormat } from '../../src/shared/contract-format.ts';
import { trackDistance } from '../../src/shared/flight-path.ts';
import type { QuestionView, Route, Snapshot } from '../../src/shared/model.ts';
import { clamp, MAX_PILOTS, RUN_LIMIT } from '../../src/shared/model.ts';
import { parseClientMessage } from '../../src/shared/protocol.ts';
import type { GameInput } from '../../src/shared/protocol.ts';
import { railX, ROUTE_SIDES, trackLandmarks } from '../../src/shared/track-layout.ts';
import { nextWeaponUpgrade } from '../../src/shared/upgrades.ts';
import { WEAPON_ORDER } from '../../src/shared/weapons.ts';

export const MODES = {
  normal: 'mixed',
  earth: 'earth-orbit',
  math: 'math-challenges',
  gallery: 'side-shooter',
  race: 'race',
  'fast-math': 'fast-math',
} as const satisfies Record<string, ContractFormat | 'fast-math'>;

export type Mode = keyof typeof MODES;

const MARKERS = {
  lobby: (state: Snapshot) => state.phase === 'lobby',
  comms: (state: Snapshot) => Boolean(state.dialogue),
  shot: (state: Snapshot) => Boolean(state.question),
  upgrade: (state: Snapshot) => Boolean(state.upgrade),
  tiles: (state: Snapshot) => Boolean(state.question?.numberTarget),
  fork: (state: Snapshot) => state.stage?.kind === 'fork',
  warden: (state: Snapshot) => state.bossIntro?.kind === 'warden',
  compound: (state: Snapshot) => state.bossIntro?.kind === 'compound',
  moon: (state: Snapshot) => state.bossIntro?.kind === 'moon',
  gallery: (state: Snapshot) => state.stage?.kind === 'side',
  sprint: (state: Snapshot) => state.stage?.kind === 'magnetic',
  result: (state: Snapshot) => state.phase === 'won' || state.phase === 'lost',
};

export const CHECKPOINTS = Object.keys(MARKERS).join(', ');

const STEP = SESSION_STEP_MS / 1000;
const PROFILE = { ...autopilotProfile(5), steeringGain: 3 };
// Leave space for held dialogue and boss reveals in addition to the race clock.
const PLAY_BUDGET = RUN_LIMIT + 240;

interface PlaytestSelection {
  mode: Mode;
  seed: number;
  humanCount: number;
  route: Route | readonly [Route, Route, Route, Route];
  keepStarterGear?: boolean;
}

function isMarker(name: string): name is keyof typeof MARKERS {
  return Object.hasOwn(MARKERS, name);
}

function checkpoint(name: string): (state: Snapshot) => boolean {
  if (isMarker(name)) return MARKERS[name];
  if (/^room:[1-9][0-9]*$/u.test(name)) {
    const room = Number(name.slice(5));
    return state => state.score?.current?.number === room;
  }
  if (/^stage:[a-z0-9-]+$/u.test(name)) return state => state.stage?.id === name.slice(6);
  throw new Error(`Unknown checkpoint "${name}". Use ${CHECKPOINTS}, room:N, or stage:ID.`);
}

export function solvePrompt(question: QuestionView): string[] {
  if (question.quiz) {
    const answer = quizAnswer(question);
    if (!answer) throw new Error(`Could not answer quiz ${question.id}.`);
    return [answer];
  }
  if (!question.numberTarget) return question.expressions.map(solve);
  const values = chooseNumberTiles(question.numberTarget, true);
  if (!values) throw new Error(`Could not solve tile prompt ${question.id}.`);
  return values;
}

export class SessionPlaytest {
  private readonly game: GameSession;
  private readonly loop: SessionLoop;
  private readonly seats: string[];
  private readonly route: PlaytestSelection['route'];
  private readonly keepStarterGear: boolean;
  private now = 0;

  constructor({ mode, seed, humanCount, route, keepStarterGear = false }: PlaytestSelection) {
    this.game = new GameSession({ seed: () => seed, code: humanCount > 1 ? 'QA2345' : undefined });
    this.loop = new SessionLoop(this.game, this.now);
    this.seats = Array.from({ length: humanCount }, (_, index) => `seat-${index + 1}`);
    this.route = route;
    this.keepStarterGear = keepStarterGear;
    for (const seat of this.seats) {
      if (!this.game.addPlayer(seat)) throw new Error(`Could not open ${seat}.`);
    }
    const format = MODES[mode];
    if (format === 'fast-math') this.send({ type: 'match-mode', mode: format });
    else this.send({ type: 'contract-format', format });
  }

  status(): Snapshot { return this.game.snapshot(this.seats[0]); }

  send(input: GameInput): void { this.command(this.seats[0], input); }

  answer(values: string[]): void {
    const question = this.status().question;
    if (!question) throw new Error('No open question. Use go shot.');
    const input = {
      type: 'answer', question: question.id, values: values[0] === 'correct' ? solvePrompt(question) : values,
    };
    const command = parseClientMessage(JSON.stringify(input));
    if (command?.type !== 'answer' || values.every(value => !value)) throw new Error('Supply answer values or type answer correct.');
    this.send(command);
  }

  step(seconds: number): void {
    const ticks = Math.round(seconds / STEP);
    if (!Number.isFinite(seconds) || ticks < 1 || seconds > 60 || Math.abs(ticks * STEP - seconds) > 1e-8) {
      throw new Error('Step takes 0.05 to 60 seconds in 0.05-second increments.');
    }
    for (let count = 0; count < ticks; count++) this.tick();
  }

  go(name: string): void {
    const reached = checkpoint(name);
    if (reached(this.status())) return;
    if (this.game.phase === 'lobby') this.launch();
    for (let elapsed = 0; elapsed <= PLAY_BUDGET / STEP; elapsed++) {
      const state = this.status();
      if (reached(state)) return;
      if (state.paused) throw new Error('Run paused. Use send {"type":"set-paused","paused":false} before going on.');
      if (MARKERS.result(state)) break;
      for (const id of this.seats) this.drive(id, this.game.snapshot(id));
      this.tick();
    }
    const state = this.status();
    throw new Error(`Checkpoint "${name}" was not reached. Stopped at ${state.stage?.id ?? state.phase} (${state.result?.reason ?? state.phase}).`);
  }

  private launch(): void {
    const lobby = this.status();
    for (const seat of lobby.players) {
      if (seat.id !== lobby.hostId && !seat.ready) this.command(seat.id, { type: 'ready' });
    }
    this.command(lobby.hostId, { type: 'start' });
  }

  private command(seat: string, input: GameInput): void {
    const error = this.game.command(seat, input);
    if (error) throw new Error(error);
  }

  private tick(): void {
    this.now += SESSION_STEP_MS;
    this.loop.advance(this.now);
  }

  private drive(id: string, state: Snapshot): void {
    const pilot = state.players.find(member => member.id === id);
    if (!pilot) return;
    if (state.dialogue) {
      this.command(id, { type: 'advance', dialogue: state.dialogue.id });
      return;
    }
    const upgrade = state.upgrade;
    if (upgrade) {
      if (upgrade.canChoose && !upgrade.choice) {
        const choice = this.keepStarterGear ? undefined : WEAPON_ORDER.find(kind => nextWeaponUpgrade(pilot.weapons, kind, upgrade));
        this.command(id, { type: 'choose-upgrade', gate: upgrade.id, choice: choice ?? 'skip' });
      }
      return;
    }
    if (state.bombChallenge && state.bombChallenge.pilotId !== id) return;
    if (state.mathReview) this.command(id, { type: 'continue-math-review', question: state.mathReview.questionId });
    if (state.question) this.command(id, { type: 'answer', question: state.question.id, values: solvePrompt(state.question) });
    if (state.flightMode === 'fast-math') return;
    if (state.flightMode === 'magnetic-sprint') {
      this.command(id, { type: 'race-drive', ...sprintAutopilot(state, pilot, PROFILE) });
    } else if (state.flightMode === 'side-shooter') {
      const { drive, firing } = galleryAutopilot(state, pilot, PROFILE);
      this.command(id, { type: 'drive', ...drive });
      this.command(id, { type: 'blaster', firing });
    } else if (state.stage?.kind === 'fork') {
      const route = typeof this.route === 'string' ? this.route : this.route[state.track.junctions.length - 1];
      const target = ROUTE_SIDES[route] * 6.4;
      this.command(id, { type: 'drive', x: clamp((target - pilot.x) * 3, -1, 1), y: 0 });
    } else {
      const drive = tunnelAutopilot(state, pilot, PROFILE);
      const marks = trackLandmarks(state.track);
      const before = railX(trackDistance(state.time, state.track), marks);
      const after = railX(trackDistance(state.time + STEP, state.track), marks);
      // The scripted human supplies its own steering around the bend.
      const turn = (after - before) / (STEP * LATERAL_SPEED);
      this.command(id, { type: 'drive', ...drive, x: clamp(drive.x + turn, -1, 1) });
    }
  }
}

export function validCrewSize(size: number): boolean {
  return Number.isInteger(size) && size >= 1 && size <= MAX_PILOTS;
}
