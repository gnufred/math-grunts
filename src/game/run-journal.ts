import type { BossId } from '../shared/boss-encounters.ts';
import type { Difficulty, PlayerView, Route, SteeringMode } from '../shared/model.ts';
import type { BossResolution, ModeTotals, PilotStats, RunReport, RunWaypoint, SprintResult } from '../shared/run-report.ts';
import type { SectionStats } from '../shared/mode-recap.ts';

const EMPTY_TOTALS: ModeTotals = { kills: 0, correct: 0, attempted: 0, shieldRestored: 0, shipsLost: 0 };

type PilotEntry = Pick<PlayerView, 'id' | 'pilot'> & ModeTotals & { sprint?: SprintResult };

function sum(rows: Iterable<Readonly<ModeTotals>>): ModeTotals {
  const total = { ...EMPTY_TOTALS };
  for (const row of rows) {
    total.kills += row.kills;
    total.correct += row.correct;
    total.attempted += row.attempted;
    total.shieldRestored += row.shieldRestored;
    total.shipsLost += row.shipsLost;
  }
  return total;
}

// Keep the full flown route outside the bounded combat-event feed sent during flight.
export class RunJournal {
  private readonly waypoints: RunWaypoint[] = [];
  private readonly pilots: Map<string, PilotEntry>;
  private currentMode: SteeringMode | undefined;
  private modeStartedAt = 0;
  private readonly baseline = new Map<string, ModeTotals>();

  constructor(crew: readonly Pick<PlayerView, 'id' | 'pilot'>[] = []) {
    this.pilots = new Map(crew.map(({ id, pilot }) => [id, { id, pilot, ...EMPTY_TOTALS }]));
  }

  get mode(): SteeringMode | undefined { return this.currentMode; }

  enterMode(mode: SteeringMode, at: number, grade: Difficulty): void {
    if (mode === this.currentMode) return;
    this.currentMode = mode;
    this.modeStartedAt = at;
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
      };
    });
    return { seconds: at - this.modeStartedAt, pilots, ...sum(pilots) };
  }

  combatTotals(): Pick<ModeTotals, 'kills' | 'correct' | 'attempted'> {
    const { kills, correct, attempted } = sum(this.pilots.values());
    return { kills, correct, attempted };
  }

  finish(): RunReport {
    const pilots = Array.from(this.pilots.values(), (pilot): PilotStats => ({ ...pilot }));
    const { shieldRestored, shipsLost } = sum(pilots);
    return { waypoints: this.waypoints.slice(), pilots, shieldRestored, shipsLost };
  }

  private entry(id: string): PilotEntry {
    const pilot = this.pilots.get(id);
    if (!pilot) throw new Error(`Missing run journal entry for pilot ${id}.`);
    return pilot;
  }
}
