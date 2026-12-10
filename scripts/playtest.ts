import { createInterface } from 'node:readline';
import { stdin, stderr } from 'node:process';
import { isatty } from 'node:tty';
import { parseArgs } from 'node:util';
import { parseClientMessage } from '../src/shared/protocol.ts';
import type { Snapshot } from '../src/shared/model.ts';
import { CHECKPOINTS, MODES, SessionPlaytest, validCrewSize } from './playtest/session.ts';
import type { Mode } from './playtest/session.ts';

const HELP = `Usage
  npm run --silent qa -- [normal|earth|math|gallery|race|fast-math] [options]
  npm run --silent qa -- room

Options
  --seed N        Run seed (default 517)
  --pilots N      Scripted human seats (1–4, default 1)
  --route NAME    Fork choice for the leader (bypass or pressure)
  --think SECONDS Delay scripted regular math answers (default 0)
  --until NAME    Advance to a checkpoint (default result)
  --interactive   Read playtest commands from the terminal or stdin
  --json          Emit one JSON line per response
  --help          Show this help

Checkpoints
  ${CHECKPOINTS}, room:N, stage:ID

Interactive commands
  status          Show the current cockpit
  go NAME         Fly and solve to a checkpoint
  step SECONDS    Advance the current controls without scripted input
  answer VALUES   Submit numbers or type answer correct
  send JSON       Send a normal game input to the first seat
  events          Show the six latest game events
  quit            Close the playtest`;

const COMMANDS = 'status, go NAME, step SECONDS, answer VALUES, send JSON, events, quit';

const args = {
  seed: { type: 'string' },
  pilots: { type: 'string' },
  route: { type: 'string' },
  think: { type: 'string' },
  until: { type: 'string' },
  interactive: { type: 'boolean', short: 'i' },
  json: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
} as const;

function isMode(value: string): value is Mode { return Object.hasOwn(MODES, value); }

function rounded(seconds: number): number { return Number(seconds.toFixed(2)); }

function cockpit(state: Snapshot) {
  const prompt = state.question;
  const review = state.mathReview;
  const result = state.result;
  const score = state.score;
  const bomb = state.bombChallenge;
  return {
    phase: state.phase,
    mode: state.flightMode,
    stage: state.stage?.id,
    seconds: rounded(state.time),
    paused: state.paused || undefined,
    route: state.route ?? undefined,
    recap: state.modeRecap?.mode,
    bombChallenge: bomb ?? undefined,
    score: score ? {
      total: score.total, cleared: score.completed, rooms: score.roomCount, current: score.current,
    } : undefined,
    crew: state.players.map(pilot => ({
      pilot: pilot.pilot, shield: pilot.shield, weapons: pilot.weapons, bomb: pilot.bomb || undefined,
      suit: pilot.inSpacesuit || undefined, autopilot: pilot.autopilot,
      points: state.fastMath?.scores.find(score => score.id === pilot.id)?.points,
    })),
    dialogue: state.dialogue ? { id: state.dialogue.id, speaker: state.dialogue.speaker } : undefined,
    repairAt: state.stage?.repairAt,
    prompt: prompt ? { id: prompt.id, weapon: prompt.weapon, expressions: prompt.expressions.length ? prompt.expressions : undefined,
      target: prompt.numberTarget, secondsLeft: rounded(prompt.weapon === 'bomb' && bomb ? bomb.remaining :
        Math.max(0, prompt.deadline - state.time)) } : undefined,
    review: review ? { question: review.questionId, reason: review.reason, answers: review.problems.map(problem => ({
      expression: problem.solution.expression, answer: problem.solution.answer,
    })) } : undefined,
    result: result ? {
      reason: result.reason, kills: result.kills, correct: result.correct, attempted: result.attempted,
      roomScores: result.report?.score.rooms,
    } : undefined,
  };
}

function recentEvents(state: Snapshot) {
  return state.events.slice(-6).map(event => ({
    id: event.id, type: event.type, pilot: event.actorId ?? event.targetId, amount: event.amount,
    source: event.source, obstacle: event.debrisImpact?.obstacle.kind, boss: event.boss,
    bombHits: event.bombBlast?.hits, failure: event.failure?.reason, repair: event.repair,
  }));
}

function write(data: unknown, json: boolean): void {
  console.log(JSON.stringify(data, undefined, json ? undefined : 2));
}

function message(error: unknown): string { return error instanceof Error ? error.message : String(error); }

async function interact(game: SessionPlaytest, json: boolean): Promise<void> {
  const terminal = isatty(stdin.fd) && isatty(stderr.fd);
  const rl = createInterface({ input: stdin, output: stderr, terminal, prompt: 'qa> ' });
  if (terminal) {
    stderr.write(COMMANDS + '\n');
    rl.prompt();
  }
  write(cockpit(game.status()), json);
  try {
    for await (const line of rl) {
      const input = line.trim();
      const name = input.split(/\s/u, 1)[0];
      const argument = input.slice(name.length).trim();
      if (name === 'quit') break;
      try {
        switch (name) {
          case '': break;
          case 'help': write({ commands: COMMANDS, checkpoints: CHECKPOINTS }, json); break;
          case 'events': write({ events: recentEvents(game.status()) }, json); break;
          case 'status': write(cockpit(game.status()), json); break;
          case 'go': game.go(argument); write(cockpit(game.status()), json); break;
          case 'step': game.step(Number(argument)); write(cockpit(game.status()), json); break;
          case 'answer': game.answer(argument.split(/\s+/u)); write(cockpit(game.status()), json); break;
          case 'send': {
            const command = parseClientMessage(argument);
            if (!command || 'protocol' in command) throw new Error('Send a JSON game input, such as {"type":"deploy-bomb"}.');
            game.send(command);
            write(cockpit(game.status()), json);
            break;
          }
          default: throw new Error(`Unknown command "${name}". Use help.`);
        }
      } catch (error) {
        write({ error: message(error) }, json);
      }
      if (terminal) rl.prompt();
    }
  } finally { rl.close(); }
}

try {
  const { positionals, values } = parseArgs({ options: args, allowPositionals: true });
  const [mode = 'normal'] = positionals;
  if (values.help) console.log(HELP);
  else if (positionals.length > 1) throw new Error('Choose one playtest mode.');
  else if (mode === 'room') {
    const { playtestRoom } = await import('./playtest/room.ts');
    write(await playtestRoom(), Boolean(values.json));
  } else {
    if (!isMode(mode)) throw new Error(`Unknown mode "${mode}". Use --help.`);
    const seed = Number(values.seed ?? 517);
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('Seed takes an integer from 0 to 4294967295.');
    const humanCount = Number(values.pilots ?? 1);
    if (!validCrewSize(humanCount)) throw new Error('Pilots takes an integer from 1 to 4.');
    const route = values.route ?? 'bypass';
    if (route !== 'bypass' && route !== 'pressure') throw new Error('Route takes bypass or pressure.');
    const answerDelay = Number(values.think ?? 0);
    if (!Number.isFinite(answerDelay) || answerDelay < 0 || answerDelay > 60) throw new Error('Think takes 0 to 60 seconds.');
    const game = new SessionPlaytest({ mode, seed, humanCount, route, answerDelay });
    if (values.until || !values.interactive) game.go(values.until ?? 'result');
    if (values.interactive) await interact(game, Boolean(values.json));
    else write(cockpit(game.status()), Boolean(values.json));
  }
} catch (error) {
  stderr.write(message(error) + '\n');
  process.exitCode = 1;
}
