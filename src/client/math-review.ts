import type { MathReview, MathStep } from '../shared/model.ts';
import { requireElement } from './dom.ts';
import { MATH_FAILURE_LABELS } from './weapon-feedback.ts';
import { quizChoiceLabel, singular, t, wireLabel } from './locale.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';

const STEP_TITLES = {
  parentheses: t('review.parenthesesFirst'), 'multiply-first': t('lesson.title.multiplyFirst'),
  'divide-first': t('review.divideFirst'), 'left-to-right': t('review.leftToRight'),
};
const OPERATION_TITLES = {
  '+': t('review.countForward'), '−': t('review.countBack'), '×': t('review.equalGroups'), '÷': t('review.equalShares'),
};
const MAX_DRAWN_DOTS = 81;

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

function equalGroups(groups: number, size: number): string {
  const group = `<span class="review-dot-group" style="--columns:${Math.min(size, 5)}">${'<i></i>'.repeat(size)}</span>`;
  return `<div class="review-groups" aria-hidden="true">${group.repeat(groups)}</div>`;
}

function showEquation(equation: string): string {
  return `<div class="review-transformation">${equation}</div>`;
}

function illustrate(operation: MathStep['operation']): { explanation: string; visual: string } {
  const { left, operator, right, result } = operation;
  switch (operator) {
    case '+':
    case '−':
      return {
        explanation: t(singular(right) ? 'review.numberLine.one' : 'review.numberLine.other',
          { left, right, direction: t(operator === '+' ? 'direction.right' : 'direction.left'), result }),
        visual: numberLine(operation),
      };
    case '÷':
      return {
        explanation: t('review.divisionExample', { left, right, result }),
        visual: left <= MAX_DRAWN_DOTS && result > 0 ? equalGroups(right, result) :
          showEquation(`${right} × ${result} = ${left}`),
      };
    case '×': {
      if (result <= MAX_DRAWN_DOTS) return {
        explanation: t('review.groupsExample', { left, right, result }),
        visual: left > 0 && right > 0 ? equalGroups(left, right) : showEquation(`${left} × ${right} = 0`),
      };
      const factor = Math.max(left, right);
      const other = Math.min(left, right);
      const ones = factor % 10;
      const tens = factor - ones;
      const first = tens * other;
      const last = ones * other;
      return {
        explanation: t('review.splitProduct', { left: factor, tens, ones, first, last, result }),
        visual: showEquation(`(${tens} × ${other}) + (${ones} × ${other}) = ${first} + ${last} = ${result}`),
      };
    }
  }
}

function renderStep(step: MathStep, multipleSteps: boolean): HTMLElement {
  const { operation } = step;
  const item = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = step.rule ? STEP_TITLES[step.rule] : OPERATION_TITLES[operation.operator];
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
  const { explanation, visual } = illustrate(operation);
  const paragraph = document.createElement('p');
  paragraph.textContent = explanation;
  item.append(paragraph);
  item.insertAdjacentHTML('beforeend', visual);
  return item;
}

type ReviewContext = 'hidden' | 'combat' | 'flight' | 'spectating' | 'results';

const REVIEW_CONTEXT: Record<Exclude<ReviewContext, 'hidden'>, string> = {
  combat: t('review.combatContinues'),
  flight: t('review.flightContinues'),
  spectating: t('review.spectating'),
  results: t('review.runEnded'),
};

export class MathReviewPanel {
  private readonly element: HTMLElement;
  private readonly onContinue: (question: number) => void;
  private readonly title: HTMLElement;
  private readonly outcome: HTMLElement;
  private readonly problems: HTMLElement;
  private readonly content: HTMLElement;
  private readonly quizQuestion: HTMLElement;
  private readonly answerLabel: HTMLElement;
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
      <div class="review-content" tabindex="0" aria-label="${t('review.title')}">
        <div class="review-problems" role="group" aria-label="${t('review.bombProblems')}"></div>
        <p class="quiz-question" hidden></p>
        <p class="review-answer-label"></p>
        <p class="review-equation"><span></span> <b></b></p>
        <p class="review-submission" hidden></p>
        <ol class="review-steps" aria-label="${t('review.workedSteps')}"></ol>
      </div>
      <footer class="review-footer">
        <p class="review-status"></p>
        <button id="math-review-continue" class="primary" type="button" aria-keyshortcuts="${keyShortcuts('continue')}"><span>${t('common.continue')}</span> ${primaryKey('continue')}</button>
      </footer>`;
    this.title = requireElement(element, '#math-review-title');
    this.outcome = requireElement(element, '#math-review-outcome');
    this.content = requireElement(element, '.review-content');
    this.problems = requireElement(element, '.review-problems');
    this.quizQuestion = requireElement(element, '.quiz-question');
    this.answerLabel = requireElement(element, '.review-answer-label');
    this.equation = requireElement(element, '.review-equation span');
    this.answer = requireElement(element, '.review-equation b');
    this.submission = requireElement(element, '.review-submission');
    this.steps = requireElement(element, '.review-steps');
    this.status = requireElement(element, '.review-status');
    const continueButton = requireElement(element, '#math-review-continue', HTMLButtonElement);
    this.continueLabel = requireElement(continueButton, 'span');
    continueButton.addEventListener('click', () => { this.continue(); });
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
      this.continueLabel.textContent = context === 'results' ? t('review.seeResults') : t('common.continue');
    }
    if (newReview || !wasVisible) this.title.focus({ preventScroll: true });
  }

  private showReview(review: MathReview): void {
    this.title.textContent = MATH_FAILURE_LABELS[review.reason];
    this.outcome.textContent = t(review.weapon === 'bomb' ? 'review.bombSpent' : 'review.shotSpent');
    this.problems.hidden = review.problems.length < 2;
    const buttons = review.problems.map(({ submitted, solution }, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const correct = submitted === solution.answer;
      button.textContent = t('review.problem', { number: index + 1 }) + (correct ? ' ✓' : '');
      if (correct) button.setAttribute('aria-label', t('review.problemCorrect', { number: index + 1 }));
      button.addEventListener('click', () => { this.showProblem(review, index); });
      return button;
    });
    this.problems.replaceChildren(...buttons);
    const firstMissed = review.problems.findIndex(problem => problem.submitted !== problem.solution.answer);
    this.showProblem(review, Math.max(firstMissed, 0));
  }

  private showProblem(review: MathReview, index: number): void {
    const { solution, submitted } = review.problems[index];
    this.answerLabel.textContent = t(review.numberTarget ? 'review.oneSolution' : 'review.correctAnswer');
    const note = solution.annotation;
    const expression = wireLabel(solution.expression);
    this.quizQuestion.hidden = !review.quiz;
    this.quizQuestion.textContent = review.quiz ? expression : '';
    this.equation.textContent = review.quiz ? '' : `${expression} ${note ? '→' : '='}`;
    this.answer.textContent = review.quiz ? quizChoiceLabel(solution.answer) : String(solution.answer);
    this.submission.hidden = review.reason === 'timeout' || Boolean(review.quiz && submitted === null);
    this.submission.textContent = submitted === null ? t('review.noWholeNumber') :
      submitted === solution.answer ? t('review.correctSubmission') :
      review.quiz ? t('orbit.quiz.submitted', { answer: quizChoiceLabel(submitted) }) :
      t(review.numberTarget ? 'fastMath.tileTotal' : 'review.submitted', { answer: submitted });
    [...this.problems.children].forEach((button, position) => { button.setAttribute('aria-pressed', String(position === index)); });
    this.steps.replaceChildren(...solution.steps.map(step => renderStep(step, solution.steps.length > 1)));
    if (note) {
      const item = document.createElement('li');
      const explanation = document.createElement('p');
      explanation.textContent = wireLabel(note.note);
      item.append(explanation);
      for (const line of note.working ?? []) {
        const working = document.createElement('div');
        working.className = 'review-transformation';
        working.textContent = line;
        item.append(working);
      }
      this.steps.append(item);
    }
    this.content.scrollTop = 0;
  }
}
