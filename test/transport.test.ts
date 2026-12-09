import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { onlineConnection, readSeat, soloConnection } from '../src/client/transport.ts';
import type { Snapshot } from '../src/shared/model.ts';
import type { GameInput } from '../src/shared/protocol.ts';
import { ROOM_LEAVE_CODE, SEAT_REPLACED_CODE } from '../src/shared/protocol.ts';
import { PROTOCOL_VERSION } from '../src/shared/version.ts';
import { expectPresent } from './expect-present.ts';

function replaceGlobal(t: TestContext, name: string, value: unknown): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, value });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original);
    else Reflect.deleteProperty(globalThis, name);
  });
}

void test('solo stays in the crew bay until the selected pilot launches', t => {
  replaceGlobal(t, 'window', { setInterval, clearInterval });
  const updates: Snapshot[] = [];
  const latest = () => expectPresent(updates.at(-1), 'Expected the solo connection to send a snapshot');
  const connection = soloConnection({
    state: state => updates.push(state),
    status: () => undefined,
    error: message => { assert.fail(message); },
  });
  try {
    assert.equal(latest().phase, 'lobby');
    assert.equal(latest().runId, null);
    connection.command({ type: 'pilot', pilot: 'molt' });
    assert.equal(latest().phase, 'lobby');
    assert.equal(latest().players[0].pilot, 'molt');
    connection.command({ type: 'start' });
    assert.equal(latest().phase, 'dialogue');
    assert.ok(latest().runId);
    assert.equal(latest().players.find(player => player.id === latest().selfId)?.pilot, 'molt');
    assert.equal(latest().players.filter(player => player.autopilot).length, 3);
    assert.equal(latest().leaderId, latest().selfId);
  } finally {
    connection.close();
  }
});

const seat = { code: 'ABC234', token: 'a'.repeat(48) };
const joined = { type: 'joined', ...seat, playerId: 'pilot', protocol: PROTOCOL_VERSION };

function roomFixture(t: TestContext) {
  const sockets: RoomSocket[] = [];
  const pending: (() => void)[] = [];
  class RoomSocket extends EventTarget {
    static readonly OPEN = 1;
    readyState = 0;
    closeCode: number | undefined;
    readonly sent: unknown[] = [];

    constructor() {
      super();
      sockets.push(this);
    }

    open(): void {
      this.readyState = RoomSocket.OPEN;
      this.dispatchEvent(new Event('open'));
    }

    send(json: string): void { this.sent.push(JSON.parse(json)); }

    receive(message: object): void {
      this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) }));
    }

    close(code = 1000): void {
      this.closeCode = code;
      this.readyState = 3;
      this.dispatchEvent(Object.assign(new Event('close'), { code }));
    }
  }

  let saved: string | null = '{"code":"ABC234"}';
  replaceGlobal(t, 'sessionStorage', {
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value; },
    removeItem: () => { saved = null; },
  });
  replaceGlobal(t, 'location', { href: 'http://localhost/' });
  replaceGlobal(t, 'window', {
    setTimeout(callback: () => void) { return pending.push(callback); },
    clearTimeout() { pending.length = 0; },
  });
  replaceGlobal(t, 'WebSocket', RoomSocket);
  return { sockets, pending };
}

void test('an interrupted shot can be retried after the room acknowledges the resumed seat', t => {
  const { sockets, pending } = roomFixture(t);
  assert.equal(readSeat(), null);

  const shot = { type: 'answer', question: 17, values: ['5'] } satisfies GameInput;
  let acknowledgments = 0;
  const connection = onlineConnection({ type: 'create' }, {
    state: () => undefined,
    status: () => undefined,
    error: message => { assert.fail(message); },
    joined: () => { acknowledgments++; },
  });
  try {
    sockets[0].open();
    assert.equal(connection.command(shot), false);
    sockets[0].receive(joined);
    assert.deepEqual(readSeat(), seat);
    assert.equal(connection.command(shot), true);
    sockets[0].close();
    assert.equal(connection.command(shot), false);

    const reconnect = pending.shift();
    assert.ok(reconnect);
    reconnect();
    sockets[1].open();
    assert.deepEqual(sockets[1].sent, [{ type: 'resume', ...seat, protocol: PROTOCOL_VERSION }]);
    assert.equal(connection.command(shot), false);
    sockets[1].receive(joined);
    assert.equal(acknowledgments, 2);
    assert.equal(connection.command(shot), true);
    assert.deepEqual(sockets[1].sent.at(-1), shot);
  } finally {
    connection.close();
  }
  assert.equal(sockets[1].closeCode, ROOM_LEAVE_CODE);
  assert.equal(readSeat(), null);
});

void test('a replaced tab clears its seat instead of reclaiming it on refresh', t => {
  const { sockets, pending } = roomFixture(t);
  let replaced = 0;
  const errors: string[] = [];
  const connection = onlineConnection({ type: 'create' }, {
    state: () => undefined,
    status: () => undefined,
    error: message => { errors.push(message); },
    seatReplaced: () => { replaced++; },
  });
  t.after(() => { connection.close(); });
  sockets[0].open();
  sockets[0].receive(joined);
  assert.deepEqual(readSeat(), seat);

  sockets[0].close(SEAT_REPLACED_CODE);
  assert.equal(readSeat(), null);
  assert.equal(replaced, 1);
  assert.equal(errors.length, 1);
  assert.deepEqual(pending, []);
  assert.equal(connection.command({ type: 'start' }), false);
  connection.close();
  assert.equal(sockets[0].closeCode, SEAT_REPLACED_CODE);
});
