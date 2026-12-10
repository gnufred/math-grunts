import { roomPoints } from '../shared/course-score.ts';
import type { CourseScoreReport, RoomScore, ScoredRoom, ScoreBasis, ScoreProgress } from '../shared/course-score.ts';
import type { Difficulty, Route } from '../shared/model.ts';

type RoomStart = Pick<RoomScore, 'id' | 'label' | 'mode' | 'grade' | 'baseGrade'>;

export class RunScoring {
  private readonly roomCount: number;
  private readonly rooms: ScoredRoom[] = [];
  private current: Omit<RoomScore, 'points'> | null = null;
  private banked = 0;
  private completed = 0;

  constructor(roomCount: number) {
    this.roomCount = roomCount;
  }

  get total(): number {
    const room = this.current;
    return this.banked + (room ? roomPoints(room.basis, room.grade) : 0);
  }

  open(room: RoomStart, startedAt: number): void {
    if (this.current || this.rooms.length >= this.roomCount) throw new Error(`Unexpected scored room ${room.id}.`);
    const basis: ScoreBasis = room.mode === 'magnetic-sprint' ? { kind: 'sprint', firstFinishSeconds: null } :
      room.mode === 'fast-math' ? { kind: 'fast-math', cleared: 0 } : { kind: 'damage', dealt: 0, taken: 0 };
    this.current = { ...room, number: this.rooms.length + 1, startedAt, basis };
  }

  lockPassage(route: Route, grade: Difficulty): void {
    if (this.current?.mode !== 'math-tunnel') throw new Error('Expected to be scoring a fork.');
    // The approach and chosen branch are one room, scored at the locked grade.
    this.current = { ...this.current, route, grade };
  }

  recordDamage(kind: 'dealt' | 'taken', amount: number): void {
    const room = this.current;
    if (room?.basis.kind !== 'damage') return;
    const { basis } = room;
    this.current = { ...room, basis: { ...basis, [kind]: basis[kind] + amount } };
  }

  recordSalvage(points: number): void {
    const room = this.current;
    if (room?.basis.kind !== 'damage') return;
    this.current = { ...room, basis: { ...room.basis, salvage: (room.basis.salvage ?? 0) + points } };
  }

  recordFastMathClear(): void {
    const room = this.current;
    if (room?.basis.kind !== 'fast-math') return;
    this.current = { ...room, basis: { kind: 'fast-math', cleared: room.basis.cleared + 1 } };
  }

  finishSprint(seconds: number): void {
    const room = this.current;
    if (room?.basis.kind !== 'sprint' || room.basis.firstFinishSeconds !== null) return;
    this.current = { ...room, basis: { kind: 'sprint', firstFinishSeconds: seconds } };
  }

  close(endedAt: number, cleared = true): void {
    const room = this.currentView();
    if (!room) return;
    this.rooms.push({ ...room, endedAt, cleared });
    this.banked += room.points;
    if (cleared) this.completed++;
    this.current = null;
  }

  progress(): ScoreProgress | null {
    if (this.roomCount === 0) return null;
    const current = this.currentView();
    return { total: this.banked + (current?.points ?? 0), completed: this.completed, roomCount: this.roomCount, current };
  }

  report(): CourseScoreReport {
    return { total: this.banked, completed: this.completed, roomCount: this.roomCount, rooms: this.rooms.slice() };
  }

  private currentView(): RoomScore | null {
    const room = this.current;
    return room ? { ...room, points: roomPoints(room.basis, room.grade) } : null;
  }
}
