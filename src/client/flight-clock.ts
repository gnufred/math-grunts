// Use one presentation clock for the world and the effects that play over it.
// The UI still uses wall time for notices and the pause menu.
export class FlightClock {
  private heldAt: number | null = null;
  private pausedFor = 0;

  setPaused(paused: boolean, now: number): void {
    if (paused) this.heldAt ??= now;
    else if (this.heldAt !== null) {
      this.pausedFor += now - this.heldAt;
      this.heldAt = null;
    }
  }

  time(now: number): number {
    return (this.heldAt ?? now) - this.pausedFor;
  }
}
