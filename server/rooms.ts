import { en } from '../src/shared/i18n/en.ts';
import { createTranslator } from '../src/shared/i18n/translate.ts';
import { wireText } from '../src/shared/i18n/wire-text.ts';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { IncomingMessage, Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { GameSession } from '../src/game/session.ts';
import { parseClientMessage, ROOM_LEAVE_CODE, SEAT_REPLACED_CODE } from '../src/shared/protocol.ts';
import type { ClientMessage, ServerMessage } from '../src/shared/protocol.ts';
import { APP_VERSION, PROTOCOL_VERSION } from '../src/shared/version.ts';

const CODE_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EMPTY_ROOM_GRACE = 120_000;
const LOBBY_SEAT_GRACE = 45_000;
const STATE_LIMIT = 128 * 1024;
const STEP_MS = 50;

const english = createTranslator(en);

interface Seat {
  id: string;
  token: string;
  socket: WebSocket | null;
  leftAt: number;
  sentRevision: number;
}

interface Room {
  code: string;
  game: GameSession;
  seats: Map<string, Seat>;
}

interface Connection {
  room: Room;
  seat: Seat;
}

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function sendState(game: GameSession, seat: Seat): void {
  const socket = seat.socket;
  const revision = game.stateRevision;
  // Leave the revision pending when the socket is backed up. The next tick
  // can send the latest snapshot once the queue drains.
  if (socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount >= STATE_LIMIT || seat.sentRevision === revision) return;
  send(socket, { type: 'state', state: game.snapshot(seat.id) });
  seat.sentRevision = revision;
}

function sameOrigin(request: IncomingMessage): boolean {
  // Browser clients use the same host as the page. A hosted reverse proxy must
  // preserve Host. CLI clients can connect without an Origin header.
  if (!request.headers.origin) return true;
  try { return new URL(request.headers.origin).host === request.headers.host; } catch { return false; }
}

export function attachRooms(http: Server): () => void {
  const listener = new WebSocketServer({ noServer: true, maxPayload: 2048 });
  const rooms = new Map<string, Room>();

  function makeRoom(): Room {
    let code: string;
    do {
      code = Array.from({ length: 6 }, () => CODE_CHARACTERS[randomInt(CODE_CHARACTERS.length)]).join('');
    } while (rooms.has(code));
    const room: Room = { code, game: new GameSession({ code }), seats: new Map() };
    rooms.set(code, room);
    return room;
  }

  function attach(socket: WebSocket, room: Room, seat: Seat): Connection {
    const previous = seat.socket;
    seat.socket = socket;
    seat.leftAt = 0;
    seat.sentRevision = -1;
    room.game.setConnected(seat.id, true);
    previous?.close(SEAT_REPLACED_CODE, 'Reconnected elsewhere');
    send(socket, { type: 'joined', code: room.code, token: seat.token, playerId: seat.id, protocol: PROTOCOL_VERSION });
    sendState(room.game, seat);
    return { room, seat };
  }

  function join(socket: WebSocket, room: Room): Connection | undefined {
    const id = randomUUID();
    if (!room.game.addPlayer(id)) {
      send(socket, { type: 'error', message: room.game.phase === 'lobby' ? wireText('room.error.full') : wireText('room.error.inProgress') });
      return;
    }
    const seat: Seat = { id, token: randomBytes(24).toString('hex'), socket: null, leftAt: 0, sentRevision: -1 };
    room.seats.set(seat.token, seat);
    return attach(socket, room, seat);
  }

  function enter(socket: WebSocket, message: ClientMessage): Connection | undefined {
    if (!('protocol' in message)) return;
    if (message.protocol !== PROTOCOL_VERSION) {
      send(socket, {
        type: 'error', message: english('room.versionMismatch', { version: APP_VERSION }), requiredVersion: APP_VERSION,
      });
      return;
    }
    if (message.type === 'create') return join(socket, makeRoom());
    const room = rooms.get(message.code);
    if (!room) {
      send(socket, { type: 'error', message: wireText('room.error.invalidCode') });
      return;
    }
    if (message.type === 'join') return join(socket, room);
    const seat = room.seats.get(message.token);
    if (seat) return attach(socket, room, seat);
    send(socket, { type: 'error', message: wireText('room.error.seatExpired') });
  }

  listener.on('connection', socket => {
    let connection: Connection | undefined;
    socket.on('error', () => { socket.close(); });
    socket.on('message', raw => {
      const payload = Array.isArray(raw) ? Buffer.concat(raw) : Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
      const message = parseClientMessage(payload.toString('utf8'));
      if (!message) return;
      if (!connection) {
        connection = enter(socket, message);
        return;
      }
      if (message.type === 'create' || message.type === 'join' || message.type === 'resume') return;
      if (connection.seat.socket !== socket) return;
      const error = connection.room.game.command(connection.seat.id, message);
      if (error) send(socket, { type: 'error', message: wireText(error) });
    });
    socket.on('close', code => {
      if (connection?.seat.socket !== socket) return;
      connection.seat.socket = null;
      if (code === ROOM_LEAVE_CODE) {
        connection.room.seats.delete(connection.seat.token);
        connection.room.game.leavePlayer(connection.seat.id);
        return;
      }
      connection.seat.leftAt = Date.now();
      connection.room.game.setConnected(connection.seat.id, false);
    });
  });

  http.on('upgrade', (request, socket, head) => {
    if (request.url?.split('?')[0] !== '/ws') return;
    if (!sameOrigin(request)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    listener.handleUpgrade(request, socket, head, client => listener.emit('connection', client, request));
  });

  let latest = performance.now();
  const heartbeat = setInterval(() => {
    const now = performance.now();
    const delta = Math.min((now - latest) / 1000, 0.25);
    latest = now;
    const wallTime = Date.now();
    for (const [code, room] of rooms) {
      const seats = [...room.seats.values()];
      if (seats.some(seat => seat.socket)) {
        room.game.tick(delta);
        for (const [token, seat] of room.seats) {
          if (seat.socket) {
            sendState(room.game, seat);
          } else if (wallTime - seat.leftAt >= LOBBY_SEAT_GRACE && room.game.pruneLobbyPlayer(seat.id)) {
            room.seats.delete(token);
          }
        }
      } else if (seats.every(seat => wallTime - seat.leftAt >= EMPTY_ROOM_GRACE)) {
        rooms.delete(code);
      }
    }
  }, STEP_MS);

  // Rooms deliberately live in one process for the prototype. Clean shutdown
  // and a short reconnect window keep test runs repeatable without persistence.
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(heartbeat);
    for (const client of listener.clients) client.terminate();
    listener.close();
  };
}
