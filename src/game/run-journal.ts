import type { BossId } from '../shared/boss-encounters.ts';
import type { Difficulty, Route, SteeringMode } from '../shared/model.ts';
import type { BossResolution, RunReport, RunWaypoint } from '../shared/run-report.ts';

// Keep the full flown route outside the bounded combat-event feed sent during flight.
export class RunJournal {
  private readonly waypoints: RunWaypoint[] = [];
  private mode: SteeringMode | undefined;
  private shieldRestored = 0;
  private shipsLost = 0;

  enterMode(mode: SteeringMode, at: number, grade: Difficulty): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.waypoints.push({ kind: 'mode', mode, at, grade });
  }

  choosePassage(junction: string, choice: Route, at: number, grade: Difficulty): void {
    this.waypoints.push({ kind: 'junction', junction, choice, at, grade });
  }

  reachBoss(boss: BossId, at: number, grade: Difficulty): void {
    this.waypoints.push({ kind: 'boss', boss, at, grade });
  }

  resolveBoss(boss: BossId, outcome: BossResolution['outcome'], at: number): void {
    const index = this.waypoints.findLastIndex(point => point.kind === 'boss' && point.boss === boss);
    if (index < 0) return;
    const point = this.waypoints[index];
    if (point.kind === 'boss' && !point.resolution) {
      this.waypoints[index] = { ...point, resolution: { outcome, at } };
    }
  }

  repairShield(amount: number): void { this.shieldRestored += amount; }
  loseShip(): void { this.shipsLost++; }

  finish(): RunReport {
    return { waypoints: this.waypoints.slice(), shieldRestored: this.shieldRestored, shipsLost: this.shipsLost };
  }
}
