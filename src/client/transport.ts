import { GameSession } from '../game/session.ts';
import type { Snapshot } from '../shared/model.ts';
import type { GameInput, RoomRequest, ServerMessage } from '../shared/protocol.ts';
import { APP_VERSION, PROTOCOL_VERSION } from '../shared/version.ts';

export interface ConnectionCallbacks {
  state: (snapshot: Snapshot) => void;
  status: (text: string) => void;
  error: (text: string) => void;
}

export interface GameConnection {
  command: (input: GameInput) => void;
  close: () => void;
}

interface RoomIdentity {
  code: string;
  token: string;
  playerId: string;
}

const SEAT_KEY = 'math-grunts:seat';

export function readSeat(): RoomIdentity | null {
  try {
    const data = sessionStorage.getItem(SEAT_KEY);
    return data ? JSON.parse(data) as RoomIdentity : null;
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
  game.addPlayer('local');
  let latest = performance.now();
  const timer = window.setInterval(() => {
    const now = performance.now();
    game.tick(Math.min((now - latest) / 1000, 0.25));
    latest = now;
    callbacks.state(game.snapshot('local'));
  }, 50);
  game.command('local', { type: 'start' });
  callbacks.state(game.snapshot('local'));
  return {
    command(input) {
      const error = game.command('local', input);
      if (error) callbacks.error(error);
      callbacks.state(game.snapshot('local'));
    },
    close() { window.clearInterval(timer); },
  };
}

export function onlineConnection(request: RoomRequest, callbacks: ConnectionCallbacks): GameConnection {
  let socket: WebSocket | null = null;
  let closed = false;
  let joining = true;
  let retryTimer = 0;
  let retries = 0;
  let identity: RoomIdentity | null = request.type === 'resume' ? readSeat() : null;

  function connect(): void {
    if (closed) return;
    callbacks.status(retries ? 'Reconnecting to crew…' : 'Opening crew channel…');
    const url = new URL('/ws', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const current = new WebSocket(url);
    socket = current;
    joining = true;
    current.addEventListener('open', () => {
      const room = identity ? { type: 'resume', code: identity.code, token: identity.token } : request;
      current.send(JSON.stringify({ ...room, protocol: PROTOCOL_VERSION }));
    });
    current.addEventListener('message', event => {
      if (closed || current !== socket) return;
      const message = JSON.parse(String(event.data)) as ServerMessage;
      if (message.type === 'joined') {
        // A pre-versioned server can accept the room request but won't
        // understand the second steering axis. Stop before taking its seat.
        if (message.protocol !== PROTOCOL_VERSION) {
          closed = true;
          storeSeat(null);
          current.close();
          callbacks.status('');
          callbacks.error(`Start the MATH GRUNTS v${APP_VERSION} server to join this crew.`);
          return;
        }
        identity = { code: message.code, token: message.token, playerId: message.playerId };
        storeSeat(identity);
        retries = 0;
        joining = false;
        callbacks.status('');
      } else if (message.type === 'state') {
        callbacks.state(message.state);
      } else {
        if (joining && (identity || request.type === 'resume')) {
          identity = null;
          storeSeat(null);
          closed = true;
          current.close();
        }
        callbacks.status('');
        callbacks.error(message.message);
      }
    });
    current.addEventListener('close', event => {
      if (closed || current !== socket) return;
      if (event.code === 4001) {
        callbacks.error('This pilot is active in another tab.');
        return;
      }
      if (identity && retries < 6) {
        retries++;
        callbacks.status('Crew channel dropped. Reconnecting…');
        retryTimer = window.setTimeout(connect, Math.min(800 * retries, 3500));
      } else {
        callbacks.status('');
        callbacks.error('Could not reach the room server. Try the crew code again.');
      }
    });
  }

  connect();
  return {
    command(input) {
      if (socket?.readyState === WebSocket.OPEN && identity) socket.send(JSON.stringify(input));
    },
    close() {
      closed = true;
      window.clearTimeout(retryTimer);
      socket?.close();
      storeSeat(null);
    },
  };
}
