import { isPilot } from './model.ts';
import type { PilotId, Snapshot, Steering } from './model.ts';
import type { MagneticControls } from './magnetic-track.ts';
import type { RollDirection } from './ship-roll.ts';
import { isFastMathTier, isMatchMode } from './fast-math.ts';
import type { FastMathTier, MatchMode } from './fast-math.ts';
import { isContractFormat } from './contract-format.ts';
import type { ContractFormat } from './contract-format.ts';
import { isWeaponLevel, weaponFamilies } from './weapons.ts';
import type { WeaponLoadout } from './weapons.ts';

export interface FlightControls extends Steering {
  roll?: RollDirection;
}

export type GameInput =
  | { type: 'pilot'; pilot: PilotId }
  | { type: 'match-mode'; mode: MatchMode }
  | { type: 'contract-format'; format: ContractFormat }
  | { type: 'fast-math-tier'; tier: FastMathTier }
  | ({ type: 'math-loadout' } & WeaponLoadout)
  | { type: 'weapon-rank'; step: -1 | 1 }
  | { type: 'ready' }
  | { type: 'start' }
  | { type: 'set-paused'; paused: boolean }
  | ({ type: 'drive' } & FlightControls)
  | ({ type: 'race-drive' } & MagneticControls)
  | { type: 'blaster'; firing: boolean }
  | { type: 'advance'; dialogue: number }
  | { type: 'answer'; question: number; values: string[] }
  | { type: 'continue-math-review'; question: number }
  | { type: 'deploy-bomb' }
  | { type: 'lobby' };

export type RoomRequest =
  | { type: 'create' }
  | { type: 'join'; code: string }
  | { type: 'resume'; code: string; token: string };

export type ClientMessage = GameInput | (RoomRequest & { protocol: number });

export type ServerMessage =
  | { type: 'joined'; code: string; token: string; playerId: string; protocol: number }
  | { type: 'state'; state: Snapshot }
  | { type: 'error'; message: string; requiredVersion?: string };

export const CODE_PATTERN = /^[A-Z0-9]{6}$/;
export const SEAT_TOKEN_PATTERN = /^[a-f0-9]{48}$/;
export const ROOM_LEAVE_CODE = 4000;
export const SEAT_REPLACED_CODE = 4001;

function envelope(json: string): Record<string, unknown> | null {
  let value: unknown;
  try { value = JSON.parse(json); } catch { return null; }
  return value !== null && typeof value === 'object' && 'type' in value ? value : null;
}

export function parseServerMessage(json: string): ServerMessage | null {
  const message = envelope(json);
  if (!message) return null;
  switch (message.type) {
    case 'joined': {
      const { code, token, playerId } = message;
      const protocol = typeof message.protocol === 'number' ? message.protocol : 0;
      if (typeof code === 'string' && CODE_PATTERN.test(code) && typeof token === 'string' && SEAT_TOKEN_PATTERN.test(token) &&
          typeof playerId === 'string') return { type: 'joined', code, token, playerId, protocol };
      return null;
    }
    case 'state': {
      const { state } = message;
      // The room protocol owns the snapshot schema. Check the envelope and
      // identity before passing state from the versioned server to the cockpit.
      if (!state || typeof state !== 'object' || !('revision' in state) || typeof state.revision !== 'number' ||
          !('selfId' in state) || typeof state.selfId !== 'string' || !('players' in state) || !Array.isArray(state.players)) return null;
      return { type: 'state', state: state as Snapshot };
    }
    case 'error':
      return typeof message.message === 'string' ?
        { type: 'error', message: message.message, requiredVersion: typeof message.requiredVersion === 'string' ? message.requiredVersion : undefined } : null;
    default:
      return null;
  }
}

function axis(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1;
}

function rollDirection(value: unknown): value is RollDirection | undefined {
  return value === undefined || value === -1 || value === 0 || value === 1;
}

function isAnswerList(value: unknown): value is string[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 3) return false;
  return value.every((answer: unknown) => typeof answer === 'string' && answer.length <= 16);
}

// Keep transport validation at the boundary. The session can then reject stale or
// out-of-phase commands without handling arbitrary JSON or trusting browser timers.
export function parseClientMessage(json: string): ClientMessage | null {
  const message = envelope(json);
  if (!message) return null;
  const protocol = typeof message.protocol === 'number' ? message.protocol : 0;
  switch (message.type) {
    case 'create':
      return { type: 'create', protocol };
    case 'ready':
    case 'start':
    case 'deploy-bomb':
    case 'lobby':
      return { type: message.type };
    case 'set-paused':
      if (typeof message.paused === 'boolean') return { type: 'set-paused', paused: message.paused };
      break;
    case 'blaster':
      if (typeof message.firing === 'boolean') return { type: 'blaster', firing: message.firing };
      break;
    case 'join':
      if (typeof message.code === 'string' && CODE_PATTERN.test(message.code)) {
        return { type: 'join', code: message.code, protocol };
      }
      break;
    case 'resume':
      if (typeof message.code === 'string' && CODE_PATTERN.test(message.code) &&
          typeof message.token === 'string' && SEAT_TOKEN_PATTERN.test(message.token)) {
        return { type: 'resume', code: message.code, token: message.token, protocol };
      }
      break;
    case 'pilot':
      if (isPilot(message.pilot)) return { type: 'pilot', pilot: message.pilot };
      break;
    case 'match-mode':
      if (isMatchMode(message.mode)) return { type: 'match-mode', mode: message.mode };
      break;
    case 'contract-format':
      if (isContractFormat(message.format)) return { type: 'contract-format', format: message.format };
      break;
    case 'fast-math-tier':
      if (isFastMathTier(message.tier)) return { type: 'fast-math-tier', tier: message.tier };
      break;
    case 'math-loadout': {
      const families = weaponFamilies(message.families);
      if (families && isWeaponLevel(message.rank)) return { type: 'math-loadout', families, rank: message.rank };
      break;
    }
    case 'weapon-rank':
      if (message.step === -1 || message.step === 1) return { type: 'weapon-rank', step: message.step };
      break;
    case 'drive':
      if (axis(message.x) && axis(message.y) && rollDirection(message.roll)) {
        return { type: 'drive', x: message.x, y: message.y, ...(message.roll === undefined ? {} : { roll: message.roll }) };
      }
      break;
    case 'race-drive':
      if (axis(message.turn) && rollDirection(message.roll)) {
        return { type: 'race-drive', turn: message.turn, ...(message.roll === undefined ? {} : { roll: message.roll }) };
      }
      break;
    case 'advance':
      if (typeof message.dialogue === 'number' && Number.isSafeInteger(message.dialogue)) {
        return { type: 'advance', dialogue: message.dialogue };
      }
      break;
    case 'answer':
      if (typeof message.question === 'number' && Number.isSafeInteger(message.question) && isAnswerList(message.values)) {
        return { type: 'answer', question: message.question, values: message.values };
      }
      break;
    case 'continue-math-review':
      if (typeof message.question === 'number' && Number.isSafeInteger(message.question)) {
        return { type: 'continue-math-review', question: message.question };
      }
      break;
  }
  return null;
}
