import type { BossId } from '../shared/boss-encounters.ts';
import type { Difficulty, FlightMode, PlayerView, Route } from '../shared/model.ts';
import type { FastMathScore } from '../shared/fast-math.ts';
import type { BossResolution, ModeTotals, PilotStats, RunReport, RunWaypoint, SprintResult } from '../shared/run-report.ts';
import type { SectionStats } from '../shared/mode-recap.ts';
import { RunScoring } from './run-scoring.ts';

const EMPTY_TOTALS: ModeTotals = {
  kills: 0, correct: 0, attempted: 0, shieldRestored: 0, shipsLost: 0, damageDealt: 0, damageTaken: 0,
};

type PilotEntry = Pick<PlayerView, 'id' | 'pilot'> & ModeTotals & { sprint?: SprintResult };

function sum(rows: Iterable<Readonly<ModeTotals>>): ModeTotals {
  const total = { ...EMPTY_TOTALS };
  for (const row of rows) {
    total.kills += row.kills;
    total.correct += row.correct;
    total.attempted += row.attempted;
    total.shieldRestored += row.shieldRestored;
    total.shipsLost += row.shipsLost;
    total.damageDealt += row.damageDealt;
    total.damageTaken += row.damageTaken;
  }
  return total;
}

// Keep the full flown route outside the bounded combat-event feed sent during flight.
export class RunJournal {
  readonly scoring: RunScoring;
  private readonly waypoints: RunWaypoint[] = [];
  private readonly pilots: Map<string, PilotEntry>;
  private currentMode: FlightMode | undefined;
  private modeStartedAt = 0;
  private modeStartedScore = 0;
  private readonly baseline = new Map<string, ModeTotals>();

  constructor(crew: readonly Pick<PlayerView, 'id' | 'pilot'>[] = [], roomCount = 0) {
    this.pilots = new Map(crew.map(({ id, pilot }) => [id, { id, pilot, ...EMPTY_TOTALS }]));
    this.scoring = new RunScoring(roomCount);
  }

  get mode(): FlightMode | undefined { return this.currentMode; }

  enterSection(mode: FlightMode, at: number, grade: Difficulty): void {
    this.currentMode = mode;
    this.modeStartedAt = at;
    this.modeStartedScore = this.scoring.total;
    for (const [id, pilot] of this.pilots) this.baseline.set(id, { ...pilot });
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

  attemptShot(id: string, correct: boolean): void {
    const pilot = this.entry(id);
    pilot.attempted++;
    if (correct) pilot.correct++;
  }

  destroyEnemy(id: string): void { this.entry(id).kills++; }
  finishFastMath(scores: readonly FastMathScore[]): void {
    for (const { id, cleared, attempted } of scores) {
      const pilot = this.entry(id);
      pilot.correct += cleared;
      pilot.attempted += attempted;
      pilot.kills += cleared;
    }
  }
  dealDamage(id: string, amount: number): void {
    this.entry(id).damageDealt += amount;
    this.scoring.recordDamage('dealt', amount);
  }
  takeDamage(id: string, amount: number): void {
    this.entry(id).damageTaken += amount;
    this.scoring.recordDamage('taken', amount);
  }
  repairShield(id: string, amount: number): void { this.entry(id).shieldRestored += amount; }
  loseShip(id: string): void { this.entry(id).shipsLost++; }
  finishSprint(id: string, result: SprintResult): void { this.entry(id).sprint = result; }

  sectionStats(at: number): SectionStats {
    const pilots = Array.from(this.pilots.values(), (row): PilotStats => {
      const before = this.baseline.get(row.id) ?? EMPTY_TOTALS;
      return {
        id: row.id, pilot: row.pilot, kills: row.kills - before.kills, correct: row.correct - before.correct,
        attempted: row.attempted - before.attempted, shieldRestored: row.shieldRestored - before.shieldRestored,
        shipsLost: row.shipsLost - before.shipsLost,
        damageDealt: row.damageDealt - before.damageDealt, damageTaken: row.damageTaken - before.damageTaken,
      };
    });
    return { seconds: at - this.modeStartedAt, points: this.scoring.total - this.modeStartedScore, pilots, ...sum(pilots) };
  }

  combatTotals(): Pick<ModeTotals, 'kills' | 'correct' | 'attempted'> {
    const { kills, correct, attempted } = sum(this.pilots.values());
    return { kills, correct, attempted };
  }

  finish(): RunReport {
    const pilots = Array.from(this.pilots.values(), (pilot): PilotStats => ({ ...pilot }));
    const { shieldRestored, shipsLost, damageDealt, damageTaken } = sum(pilots);
    return { waypoints: this.waypoints.slice(), pilots, shieldRestored, shipsLost, damageDealt, damageTaken, score: this.scoring.report() };
  }

  private entry(id: string): PilotEntry {
    const pilot = this.pilots.get(id);
    if (!pilot) throw new Error(`Missing run journal entry for pilot ${id}.`);
    return pilot;
  }
}
