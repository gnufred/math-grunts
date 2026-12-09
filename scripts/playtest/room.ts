import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { attachRooms } from '../../server/rooms.ts';
import type { Snapshot } from '../../src/shared/model.ts';
import { parseServerMessage } from '../../src/shared/protocol.ts';
import type { ClientMessage, RoomRequest, ServerMessage } from '../../src/shared/protocol.ts';
import { PROTOCOL_VERSION } from '../../src/shared/version.ts';
import { solvePrompt } from './session.ts';

type Joined = Extract<ServerMessage, { type: 'joined' }>;

async function waitFor<T>(read: () => T | undefined, what: string): Promise<T> {
  const until = performance.now() + 5500;
  while (performance.now() < until) {
    const value = read();
    if (value !== undefined) return value;
    await sleep(20);
  }
  throw new Error(`Timed out waiting for ${what}.`);
}

class RoomPeer {
  readonly socket: WebSocket;
  joined?: Joined;
  state?: Snapshot;
  private error?: string;

  constructor(address: string) {
    this.socket = new WebSocket(address);
    this.socket.on('message', data => {
      const buffer = Array.isArray(data) ? Buffer.concat(data) : Buffer.isBuffer(data) ? data : Buffer.from(data);
      const message = parseServerMessage(buffer.toString('utf8'));
      if (message?.type === 'joined') this.joined = message;
      else if (message?.type === 'state') this.state = message.state;
      else this.error = message?.message ?? 'Invalid server message';
    });
    this.socket.on('error', error => { this.error = error.message; });
  }

  async enter(request: RoomRequest): Promise<Joined> {
    await once(this.socket, 'open', { signal: AbortSignal.timeout(5500) });
    this.send({ ...request, protocol: PROTOCOL_VERSION });
    return waitFor(() => {
      this.check();
      return this.joined;
    }, 'room acknowledgement');
  }

  send(input: ClientMessage): void { this.socket.send(JSON.stringify(input)); }

  wait(what: string, matches: (state: Snapshot) => boolean): Promise<Snapshot> {
    return waitFor(() => {
      this.check();
      return this.state && matches(this.state) ? this.state : undefined;
    }, what);
  }

  private check(): void {
    if (this.error) throw new Error(this.error);
  }
}

export async function playtestRoom() {
  const server = createServer();
  const stop = attachRooms(server);
  const peers: RoomPeer[] = [];
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No loopback room address.');
    const url = `ws://127.0.0.1:${address.port}/ws`;

    function connect() {
      const peer = new RoomPeer(url);
      peers.push(peer);
      return peer;
    }

    const host = connect();
    const { code, protocol } = await host.enter({ type: 'create' });
    assert.equal(protocol, PROTOCOL_VERSION);
    host.send({ type: 'match-mode', mode: 'fast-math' });
    await host.wait('Fast Math setting', state => state.matchMode === 'fast-math');

    const guest = connect();
    const joined = await guest.enter({ type: 'join', code });
    guest.send({ type: 'ready' });
    await host.wait('guest readiness', state => state.players.some(seat => seat.id === joined.playerId && seat.ready));
    host.send({ type: 'start' });
    const [hostView, guestView] = await Promise.all([
      host.wait('host prompt', state => Boolean(state.question)),
      guest.wait('guest prompt', state => Boolean(state.question)),
    ]);
    assert.equal(hostView.runId, guestView.runId);
    assert.equal(hostView.players.length, 4);
    assert(hostView.question && guestView.question);
    assert.notEqual(hostView.question.id, guestView.question.id);

    guest.send({ type: 'answer', question: guestView.question.id, values: solvePrompt(guestView.question) });
    const scored = (state: Snapshot) => (state.fastMath?.scores.find(pilot => pilot.id === joined.playerId)?.points ?? 0) > 0;
    const guestScore = await guest.wait('shared points', scored);
    await host.wait('guest points in host view', scored);
    guest.socket.terminate();
    await host.wait('autopilot handoff', state => state.players.some(seat => seat.id === joined.playerId && !seat.connected && seat.autopilot !== undefined));

    const resumed = connect();
    const resumedSeat = await resumed.enter({ type: 'resume', code, token: joined.token });
    assert.equal(resumedSeat.playerId, joined.playerId);
    const resumedState = await resumed.wait('resumed points', scored);
    assert.equal(resumedState.runId, guestScore.runId);
    return { protocol, seats: hostView.players.length, privatePrompts: true, sharedPoints: true, resumedSeat: true };
  } finally {
    for (const { socket } of peers) socket.terminate();
    stop();
    if (server.listening) await new Promise<void>(resolve => { server.close(() => { resolve(); }); });
  }
}
