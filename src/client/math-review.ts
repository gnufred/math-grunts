import type { MathReview, MathStep } from '../shared/model.ts';
import { MATH_FAILURE_LABELS } from './weapon-feedback.ts';

const STEP_TITLES = { parentheses: 'Do the parentheses first', 'multiply-first': 'Multiply first', 'left-to-right': 'Work from left to right' };
const OPERATION_TITLES = { '+': 'Count forward', '−': 'Count back', '×': 'Make equal groups' };

function numberLine({ operator, left, right, result }: MathStep['operation']): string {
  const forward = operator === '+';
  const first = Math.min(left, result);
  const last = Math.max(left, result);
  const labels = right <= 9 ? Array.from({ length: right + 1 }, (_, index) => first + index) : [first, last];
  return `<div class="review-number-line" aria-hidden="true">
    <span class="review-jump">${forward ? `+${right} →` : `← −${right}`}</span>
    <div class="review-ticks">${'<i></i>'.repeat(labels.length)}</div>
    <div class="review-tick-labels">${labels.map(label => `<b>${label}</b>`).join('')}</div>
  </div>`;
}

function equalGroups({ left, right }: MathStep['operation']): string {
  const group = `<span class="review-dot-group" style="--columns:${Math.min(right, 5)}">${'<i></i>'.repeat(right)}</span>`;
  return `<div class="review-groups" aria-hidden="true">${group.repeat(left)}</div>`;
}

function renderStep(step: MathStep, multipleSteps: boolean): HTMLElement {
  const { operation } = step;
  const { left, operator, right, result } = operation;
  const item = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = step.rule ? STEP_TITLES[step.rule] : OPERATION_TITLES[operator];
  item.append(title);
  if (multipleSteps) {
    const equation = document.createElement('div');
    equation.className = 'review-transformation';
    for (const part of step.expression) {
      if (part.selected) {
        const mark = document.createElement('mark');
        mark.textContent = part.text;
        equation.append(mark);
      } else {
        equation.append(part.text);
      }
    }
    equation.append(` → ${step.nextExpression}`);
    item.append(equation);
  }
  const explanation = document.createElement('p');
  const direction = operator === '+' ? 'right' : 'left';
  explanation.textContent = operator === '×' ? `${left} groups of ${right} make ${result}.` :
    `Start at ${left}. Move ${right} ${right === 1 ? 'step' : 'steps'} ${direction} to reach ${result}.`;
  item.append(explanation);
  item.insertAdjacentHTML('beforeend', operator === '×' ? equalGroups(operation) : numberLine(operation));
  return item;
}

type ReviewContext = 'hidden' | 'combat' | 'flight' | 'spectating' | 'results';

const REVIEW_CONTEXT: Record<Exclude<ReviewContext, 'hidden'>, string> = {
  combat: 'Flight and enemy fire continue.',
  flight: 'Flight continues.',
  spectating: 'Your ship is down. The crew is still flying.',
  results: 'Run ended.',
};

export class MathReviewPanel {
  private readonly element: HTMLElement;
  private readonly onContinue: (question: number) => void;
  private readonly title: HTMLElement;
  private readonly outcome: HTMLElement;
  private readonly problems: HTMLElement;
  private readonly content: HTMLElement;
  private readonly equation: HTMLElement;
  private readonly answer: HTMLElement;
  private readonly submission: HTMLElement;
  private readonly steps: HTMLElement;
  private readonly status: HTMLElement;
  private readonly continueLabel: HTMLElement;
  private review: MathReview | null = null;
  private context: ReviewContext = 'hidden';

  constructor(element: HTMLElement, onContinue: (question: number) => void) {
    this.element = element;
    this.onContinue = onContinue;
    element.innerHTML = `
      <header class="review-header">
        <h2 id="math-review-title" tabindex="-1"></h2>
        <p id="math-review-outcome"></p>
      </header>
      <div class="review-content" tabindex="0" aria-label="Worked answer">
        <div class="review-problems" role="group" aria-label="Bomb problems"></div>
        <p class="review-answer-label">Correct answer</p>
        <p class="review-equation"><span></span> <b></b></p>
        <p class="review-submission" hidden></p>
        <ol class="review-steps" aria-label="Worked steps"></ol>
      </div>
      <footer class="review-footer">
        <p class="review-status"></p>
        <button id="math-review-continue" class="primary" type="button" aria-keyshortcuts="Space Enter"><span>Continue</span> <kbd>Space</kbd></button>
      </footer>`;
    this.title = element.querySelector<HTMLElement>('#math-review-title')!;
    this.outcome = element.querySelector<HTMLElement>('#math-review-outcome')!;
    this.content = element.querySelector<HTMLElement>('.review-content')!;
    this.problems = element.querySelector<HTMLElement>('.review-problems')!;
    this.equation = element.querySelector<HTMLElement>('.review-equation span')!;
    this.answer = element.querySelector<HTMLElement>('.review-equation b')!;
    this.submission = element.querySelector<HTMLElement>('.review-submission')!;
    this.steps = element.querySelector<HTMLElement>('.review-steps')!;
    this.status = element.querySelector<HTMLElement>('.review-status')!;
    const continueButton = element.querySelector<HTMLButtonElement>('#math-review-continue')!;
    this.continueLabel = continueButton.querySelector<HTMLElement>('span')!;
    continueButton.addEventListener('click', () => this.continue());
  }

  get visible(): boolean { return !this.element.hidden; }

  continue(): void {
    if (this.visible && this.review) this.onContinue(this.review.questionId);
  }

  render(review: MathReview | null, context: ReviewContext): void {
    const wasVisible = this.visible;
    this.element.hidden = !review || context === 'hidden';
    const newReview = review?.questionId !== this.review?.questionId;
    if (newReview) {
      this.review = review;
      if (review) this.showReview(review);
    }
    if (!review || context === 'hidden') return;
    if (context !== this.context) {
      this.context = context;
      this.status.textContent = REVIEW_CONTEXT[context];
      this.continueLabel.textContent = context === 'results' ? 'See results' : 'Continue';
    }
    if (newReview || !wasVisible) this.title.focus({ preventScroll: true });
  }

  private showReview(review: MathReview): void {
    this.title.textContent = MATH_FAILURE_LABELS[review.reason];
    this.outcome.textContent = review.weapon === 'bomb' ? `Math Bomb backblast · −${review.shieldLost} shield` : 'Shot spent';
    this.problems.hidden = review.problems.length < 2;
    const buttons = review.problems.map(({ submitted, solution }, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const correct = submitted === solution.answer;
      button.textContent = `Problem ${index + 1}${correct ? ' ✓' : ''}`;
      if (correct) button.setAttribute('aria-label', `Problem ${index + 1}, answered correctly`);
      button.addEventListener('click', () => this.showProblem(review, index));
      return button;
    });
    this.problems.replaceChildren(...buttons);
    const firstMissed = review.problems.findIndex(problem => problem.submitted !== problem.solution.answer);
    this.showProblem(review, Math.max(firstMissed, 0));
  }

  private showProblem(review: MathReview, index: number): void {
    const { solution, submitted } = review.problems[index];
    this.equation.textContent = `${solution.expression} =`;
    this.answer.textContent = String(solution.answer);
    this.submission.hidden = review.reason === 'timeout';
    this.submission.textContent = submitted === null ? 'No whole number submitted.' :
      submitted === solution.answer ? 'You got this one right.' : `You entered ${submitted}.`;
    [...this.problems.children].forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    this.steps.replaceChildren(...solution.steps.map(step => renderStep(step, solution.steps.length > 1)));
    this.content.scrollTop = 0;
  }
}
