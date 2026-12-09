import type { BossId } from '../shared/boss-encounters.ts';
import type { Difficulty, Route, SteeringMode } from '../shared/model.ts';
import type { BossResolution, RunReport, RunWaypoint } from '../shared/run-report.ts';
import type { ModeTotals, SectionStats } from '../shared/mode-recap.ts';

// Keep the full flown route outside the bounded combat-event feed sent during flight.
export class RunJournal {
  private readonly waypoints: RunWaypoint[] = [];
  private currentMode: SteeringMode | undefined;
  private readonly totals: ModeTotals = { kills: 0, correct: 0, attempted: 0, shieldRestored: 0, shipsLost: 0 };
  private modeStartedAt = 0;
  private baseline: ModeTotals = { ...this.totals };

  get mode(): SteeringMode | undefined { return this.currentMode; }

  enterMode(mode: SteeringMode, at: number, grade: Difficulty): void {
    if (mode === this.currentMode) return;
    this.currentMode = mode;
    this.modeStartedAt = at;
    this.baseline = { ...this.totals };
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

  attemptShot(correct: boolean): void {
    this.totals.attempted++;
    if (correct) this.totals.correct++;
  }

  destroyEnemy(): void { this.totals.kills++; }
  repairShield(amount: number): void { this.totals.shieldRestored += amount; }
  loseShip(): void { this.totals.shipsLost++; }

  sectionStats(at: number): SectionStats {
    const { baseline, totals } = this;
    return {
      seconds: at - this.modeStartedAt,
      kills: totals.kills - baseline.kills,
      correct: totals.correct - baseline.correct,
      attempted: totals.attempted - baseline.attempted,
      shieldRestored: totals.shieldRestored - baseline.shieldRestored,
      shipsLost: totals.shipsLost - baseline.shipsLost,
    };
  }

  combatTotals(): Pick<ModeTotals, 'kills' | 'correct' | 'attempted'> {
    const { kills, correct, attempted } = this.totals;
    return { kills, correct, attempted };
  }

  finish(): RunReport {
    const { shieldRestored, shipsLost } = this.totals;
    return { waypoints: this.waypoints.slice(), shieldRestored, shipsLost };
  }
}
