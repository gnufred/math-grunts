import { scoreMultiplier } from '../shared/course-score.ts';
import type { ScoreBasis, ScoreProgress } from '../shared/course-score.ts';
import type { Difficulty } from '../shared/model.ts';
import { requireElement } from './dom.ts';
import { language, numberLabel, t, timecode } from './locale.ts';

const multiplierFormat = new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function scoreGradeLabel(grade: Difficulty): string {
  return t('score.gradeMultiplier', { grade, multiplier: multiplierFormat.format(scoreMultiplier(grade)) });
}

export function pointsLabel(points: number): string {
  return t('score.points', { points: numberLabel(points) });
}

export function pointsDeltaLabel(points: number): string {
  return points > 0 ? t('score.gain', { points: numberLabel(points) }) : pointsLabel(points);
}

export function scoreBasisLabel(basis: ScoreBasis): string {
  if (basis.kind === 'sprint') {
    return basis.firstFinishSeconds === null ? t('score.noFinisher') :
      t('score.firstFinish', { time: timecode(basis.firstFinishSeconds) });
  }
  if (basis.kind === 'fast-math') return t('score.fastMathBasis', { count: numberLabel(basis.cleared) });
  const damage = basis.dealt || basis.taken ? t('score.damageBasis', { dealt: numberLabel(basis.dealt), taken: numberLabel(basis.taken) }) : '';
  const salvage = basis.salvage ? t('orbit.salvage.scored', { points: numberLabel(basis.salvage) }) : '';
  return [damage, salvage].filter(Boolean).join(' · ');
}

export const scoreHudMarkup = `
  <div id="flight-score" class="flight-score" aria-label="${t('score.squadTotal')}" hidden>
    <span id="score-room"></span>
    <strong id="score-points"></strong>
    <span id="score-grade"></span><span id="score-salvage" class="score-salvage" hidden></span>
  </div>`;

function setLabel(element: HTMLElement, label: string): void {
  if (element.textContent !== label) element.textContent = label;
}

export class ScoreHud {
  private readonly root: HTMLElement;
  private readonly room: HTMLElement;
  private readonly points: HTMLElement;
  private readonly grade: HTMLElement;
  private readonly salvage: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.room = requireElement(root, '#score-room');
    this.points = requireElement(root, '#score-points');
    this.grade = requireElement(root, '#score-grade');
    this.salvage = requireElement(root, '#score-salvage');
  }

  render(score: ScoreProgress | null, held: boolean): void {
    this.root.hidden = !score;
    if (!score) return;
    const { current, completed, roomCount, total } = score;
    setLabel(this.points, pointsLabel(total));
    setLabel(this.room, current ? t('score.roomProgress', { room: current.number, total: roomCount }) :
      t('score.roomsCleared', { count: completed, total: roomCount }));
    setLabel(this.grade, held ? t('score.held') : current ? scoreGradeLabel(current.grade) : '');
    this.grade.hidden = !held && !current;
    const salvage = current?.basis.kind === 'damage' ? current.basis.salvage : undefined;
    this.salvage.hidden = !salvage;
    if (salvage) setLabel(this.salvage, t('orbit.salvage.bonus', { points: numberLabel(salvage) }));
    this.points.dataset.negative = String(total < 0);
  }
}
