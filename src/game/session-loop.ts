import type { Snapshot } from '../shared/model.ts';
import type { GameSession } from './session.ts';

export const SESSION_STEP_MS = 50;
const MAX_CATCH_UP_MS = 250;

// Local play and WebSocket rooms use the same fixed steps and latest-revision
// snapshots. Each transport decides when its observer can receive an update.
export class SessionLoop {
  readonly session: GameSession;
  private lastAt: number;
  private pendingMs = 0;

  constructor(session: GameSession, now: number) {
    this.session = session;
    this.lastAt = now;
  }

  advance(now: number, occupied = true): void {
    const elapsed = Math.min(Math.max(0, now - this.lastAt), MAX_CATCH_UP_MS);
    this.lastAt = now;
    if (!occupied) {
      this.pendingMs = 0;
      return;
    }
    this.pendingMs += elapsed;
    while (this.pendingMs >= SESSION_STEP_MS) {
      this.session.tick(SESSION_STEP_MS / 1000);
      this.pendingMs -= SESSION_STEP_MS;
    }
  }

  changedSnapshot(seat: string, lastRevision: number): Snapshot | undefined {
    if (this.session.stateRevision !== lastRevision) return this.session.snapshot(seat);
  }
}
