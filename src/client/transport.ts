import { GameSession } from '../game/session.ts';
import { SESSION_STEP_MS, SessionLoop } from '../game/session-loop.ts';
import { keyForWireText } from '../shared/i18n/wire-text.ts';
import type { Snapshot } from '../shared/model.ts';
import { CODE_PATTERN, parseServerMessage, ROOM_LEAVE_CODE, SEAT_REPLACED_CODE, SEAT_TOKEN_PATTERN } from '../shared/protocol.ts';
import type { GameInput, RoomRequest } from '../shared/protocol.ts';
import { APP_VERSION, PROTOCOL_VERSION } from '../shared/version.ts';
import { t } from './locale.ts';

export interface ConnectionCallbacks {
  state: (snapshot: Snapshot) => void;
  status: (text: string) => void;
  error: (text: string) => void;
  joined?: () => void;
  seatReplaced?: () => void;
}

export interface GameConnection {
  command: (input: GameInput) => boolean;
  close: () => void;
}

type RoomIdentity = Pick<Extract<RoomRequest, { type: 'resume' }>, 'code' | 'token'>;

const SEAT_KEY = 'math-grunts:seat';

export function readSeat(): RoomIdentity | null {
  try {
    const data = sessionStorage.getItem(SEAT_KEY);
    const stored: unknown = data ? JSON.parse(data) : null;
    if (!stored || typeof stored !== 'object') return null;
    const { code, token } = stored as Partial<RoomIdentity>;
    if (typeof code !== 'string' || !CODE_PATTERN.test(code) || typeof token !== 'string' || !SEAT_TOKEN_PATTERN.test(token)) return null;
    return { code, token };
  } catch { return null; }
}

function storeSeat(identity: RoomIdentity | null): void {
  try {
    if (identity) sessionStorage.setItem(SEAT_KEY, JSON.stringify(identity));
    else sessionStorage.removeItem(SEAT_KEY);
  } catch { /* The current connection still works when storage is disabled. */ }
}

export function soloConnection(callbacks: ConnectionCallbacks): GameConnection {
  const game = new GameSession();
  const loop = new SessionLoop(game, performance.now());
  game.addPlayer('local');
  let sentRevision = -1;
  let closed = false;
  const publish = () => {
    const snapshot = loop.changedSnapshot('local', sentRevision);
    if (!snapshot) return;
    sentRevision = snapshot.revision;
    callbacks.state(snapshot);
  };
  const timer = window.setInterval(() => {
    loop.advance(performance.now());
    publish();
  }, SESSION_STEP_MS);
  // Solo uses the same pilot selection and launch commands as a crew room.
  publish();
  return {
    command(input) {
      if (closed) return false;
      const error = game.command('local', input);
      if (error) callbacks.error(t(error));
      publish();
      return true;
    },
    close() {
      closed = true;
      window.clearInterval(timer);
    },
  };
}

export function onlineConnection(request: RoomRequest, callbacks: ConnectionCallbacks): GameConnection {
  let socket: WebSocket | null = null;
  let closed = false;
  let joining = true;
  let retryTimer = 0;
  let retries = 0;
  let identity: RoomIdentity | null = request.type === 'resume' ? request : null;

  function connect(): void {
    if (closed) return;
    callbacks.status(retries ? t('room.reconnecting') : t('room.openingChannel'));
    const url = new URL('/ws', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const current = new WebSocket(url);
    socket = current;
    joining = true;
    current.addEventListener('open', () => {
      if (closed || current !== socket) return;
      const room = identity ? { type: 'resume', code: identity.code, token: identity.token } : request;
      current.send(JSON.stringify({ ...room, protocol: PROTOCOL_VERSION }));
    });
    current.addEventListener('message', event => {
      if (closed || current !== socket) return;
      const message = parseServerMessage(String(event.data));
      if (!message) return;
      if (message.type === 'joined') {
        // Check the room protocol before taking its seat. Every pilot needs
        // the same controls and obstacle shapes on the shared course.
        if (message.protocol !== PROTOCOL_VERSION) {
          closed = true;
          storeSeat(null);
          current.close();
          callbacks.status('');
          callbacks.error(t('room.protocolMismatch', { version: APP_VERSION }));
          return;
        }
        identity = { code: message.code, token: message.token };
        storeSeat(identity);
        retries = 0;
        joining = false;
        callbacks.joined?.();
        callbacks.status('');
      } else if (message.type === 'state') {
        if (!joining) callbacks.state(message.state);
      } else {
        if (joining && identity) {
          identity = null;
          storeSeat(null);
          closed = true;
          current.close();
        }
        callbacks.status('');
        const key = keyForWireText(message.message);
        callbacks.error(message.requiredVersion ? t('room.versionMismatch', { version: message.requiredVersion }) :
          key?.startsWith('room.error.') ? t(key) : t('room.error.unknown'));
      }
    });
    current.addEventListener('close', event => {
      if (closed || current !== socket) return;
      if (event.code === SEAT_REPLACED_CODE) {
        // A refresh in this tab must leave the new owner's connection alone.
        closed = true;
        socket = null;
        storeSeat(null);
        callbacks.seatReplaced?.();
        callbacks.status('');
        callbacks.error(t('room.seatInOtherTab'));
        return;
      }
      if (identity && retries < 6) {
        retries++;
        callbacks.status(t('room.connectionDropped'));
        retryTimer = window.setTimeout(connect, Math.min(800 * retries, 3500));
      } else {
        callbacks.status('');
        callbacks.error(t('room.unreachable'));
      }
    });
  }

  connect();
  return {
    command(input) {
      if (closed || joining || !identity || socket?.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(input));
      return true;
    },
    close() {
      if (closed) return;
      closed = true;
      window.clearTimeout(retryTimer);
      socket?.close(ROOM_LEAVE_CODE);
      storeSeat(null);
    },
  };
}
