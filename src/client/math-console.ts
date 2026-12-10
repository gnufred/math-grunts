import { WEAPON_DETAILS, weaponDamage } from '../shared/weapons.ts';
import { BOMB } from '../shared/math-bomb.ts';
import type { FastMathTier } from '../shared/fast-math.ts';
import { clamp, pilotDamageScale } from '../shared/model.ts';
import type { QuestionView } from '../shared/model.ts';
import { keycap, keyShortcuts, primaryKey } from './control-guide.ts';
import { cycleButtonFocus, escapeHtml, requireElement } from './dom.ts';
import { fastMathPoints, fastMathTierName } from './fast-math-hud.ts';
import { keyboardBindings, KEYBOARD_KEYS } from './keyboard.ts';
import { numberLabel, quizChoiceLabel, secondsLabel, t, wireLabel } from './locale.ts';
import { NumberTargetInput } from './number-target.ts';
import { pickupIconMarkup, weaponLabel } from './pickup-icons.ts';

const FAST_MATH_COLORS: Readonly<Record<FastMathTier, string>> = {
  basic: WEAPON_DETAILS.addition.color, standard: WEAPON_DETAILS.multiplication.color, expert: WEAPON_DETAILS.priority.color,
};
const QUIZ_KEYS = keyboardBindings.quizChoice;
const QUIZ_HINT = t('orbit.quiz.hint', { keys: `${KEYBOARD_KEYS[QUIZ_KEYS[0]].key}–${KEYBOARD_KEYS[QUIZ_KEYS[2]].key}` });

export function mathConsoleMarkup(): string {
  return `
    <section id="math" class="math heavy-panel" aria-label="${t('math.console')}" hidden>
      <div id="math-prompt">
        <div class="math-header">
          <span id="math-weapon"></span>
          <div class="math-readout"><span id="math-damage"></span><strong id="math-time" class="math-time"></strong></div>
        </div>
        <div class="math-timer-track"><div id="math-fill" class="math-timer"></div></div>
        <form id="math-form" autocomplete="off">
          <div id="equations" class="equations"></div>
          <button id="math-submit" class="primary" type="submit" aria-keyshortcuts="${keyShortcuts('submitMath')}">
            <span id="math-submit-label">${t('controls.fire')}</span> ${primaryKey('submitMath')}
          </button>
        </form>
        <div class="math-details">
          <strong id="math-skill"></strong>
          <div id="math-example" class="math-example" hidden><span>${t('math.example')}</span><strong id="example-expression"></strong></div>
        </div>
        <div class="math-guidance"><p id="hint"></p></div>
      </div>
    </section>`;
}

function setText(element: HTMLElement, value: string): void {
  if (element.textContent !== value) element.textContent = value;
}


type SendAnswer = (question: number, values: string[]) => boolean;

export class MathConsole {
  private readonly root: HTMLElement;
  private readonly form: HTMLFormElement;
  private readonly equations: HTMLElement;
  private readonly fire: HTMLButtonElement;
  private readonly damage: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly timerFill: HTMLElement;
  private readonly timerLabel: HTMLElement;
  private readonly send: SendAnswer;
  private readonly blocked: () => boolean;
  private question: QuestionView | null = null;
  private pending = false;
  private numberTarget: NumberTargetInput | null = null;
  private quizButtons: HTMLButtonElement[] = [];
  private lastAnswer: HTMLInputElement | null = null;

  constructor(root: HTMLElement, send: SendAnswer, blocked: () => boolean) {
    this.root = root;
    this.send = send;
    this.blocked = blocked;
    this.form = requireElement(root, '#math-form', HTMLFormElement);
    this.fire = requireElement(root, '#math-submit', HTMLButtonElement);
    this.equations = this.element('equations');
    this.damage = this.element('math-damage');
    this.hint = this.element('hint');
    this.timerFill = this.element('math-fill');
    this.timerLabel = this.element('math-time');

    this.form.addEventListener('submit', event => {
      event.preventDefault();
      if (this.fire.disabled) return;
      const values = this.numberTarget ? this.numberTarget.values : this.inputs().map(input => input.value);
      if (values) this.submit(values);
    });
    this.equations.addEventListener('focusin', event => {
      if (event.target instanceof HTMLInputElement) this.lastAnswer = event.target;
    });
    document.addEventListener('focusin', () => { queueMicrotask(() => { this.restoreFocus(); }); });
    window.addEventListener('focus', () => { this.restoreFocus(); });
  }

  private element(id: string): HTMLElement { return requireElement(this.root, `#${id}`); }
  private inputs(): HTMLInputElement[] { return [...this.equations.querySelectorAll('input')]; }

  private submit(values: string[], id = this.question?.id): void {
    const question = this.question;
    if (!question || id !== question.id || this.pending || this.blocked()) return;
    // The local connection can acknowledge a shot during the send call.
    if (this.send(question.id, values) && this.question === question) {
      this.pending = true;
      this.updateMathSubmit();
    }
  }

  requestSubmit(): void {
    if (!this.question || this.blocked()) return;
    if (this.question.quiz) {
      this.quizButtons.find(button => button === document.activeElement)?.click();
      return;
    }
    if (this.fire.disabled) return;
    if (this.question.weapon === 'bomb') {
      const inputs = this.inputs();
      const current = this.lastAnswer ? inputs.indexOf(this.lastAnswer) : -1;
      const nextBlank = inputs.find((input, index) => index > current && input.value.trim() === '') ??
        inputs.find(input => input.value.trim() === '');
      if (nextBlank) {
        nextBlank.focus({ preventScroll: true });
        return;
      }
    }
    this.form.requestSubmit();
  }

  preserveFocus(event: PointerEvent): void {
    if (this.question && !this.blocked() && event.target instanceof Element && !event.target.closest('input, button, label')) {
      event.preventDefault();
    }
  }

  restoreFocus(): boolean {
    if (!this.question || this.blocked()) return false;
    if (this.question.quiz) {
      if (!this.form.contains(document.activeElement)) this.element('quiz-question').focus({ preventScroll: true });
      return true;
    }
    if (this.numberTarget) {
      if (!this.form.contains(document.activeElement)) this.numberTarget.focus();
      return true;
    }
    if (!this.lastAnswer?.isConnected) return false;
    if (document.activeElement !== this.lastAnswer) this.lastAnswer.focus({ preventScroll: true });
    return true;
  }

  cycleFocus(step: -1 | 1): boolean {
    if (!this.question || this.blocked()) return false;
    if (this.question.quiz) return Boolean(cycleButtonFocus(this.equations, step));
    const inputs = this.inputs();
    if (!inputs.length) return false;
    const index = inputs.indexOf(this.lastAnswer ?? inputs[0]);
    inputs[(index + step + inputs.length) % inputs.length].focus({ preventScroll: true });
    return true;
  }

  allowRetry(): void {
    // A resumed socket can bring back the same question and answer field.
    this.pending = false;
    this.updateMathSubmit();
  }

  toggleTile(tile: number): void {
    if (!this.numberTarget || this.pending || this.blocked()) return;
    this.numberTarget.toggle(tile);
    this.updateMathSubmit();
  }

  chooseQuizAnswer(choice: number): void {
    this.quizButtons[choice - 1]?.click();
  }

  frame(time: number): void {
    const question = this.question;
    if (!question) return;
    const left = Math.max(0, question.deadline - time);
    this.timerFill.style.setProperty('--time-left', String(clamp(left / (question.deadline - question.openedAt), 0, 1)));
    setText(this.timerLabel, secondsLabel(left, 1));
    const urgent = String(left < 2);
    if (this.root.dataset.urgent !== urgent) this.root.dataset.urgent = urgent;
  }

  private updateMathSubmit(): void {
    this.fire.disabled = this.fire.hidden || this.pending || Boolean(this.numberTarget && !this.numberTarget.values);
    for (const button of this.quizButtons) button.disabled = this.pending;
  }

  render(question: QuestionView | null, inSpacesuit: boolean,
    fastMath?: { tier: FastMathTier; pointsPerTarget: number }): void {
    const box = this.root;
    const previous = this.question;
    this.question = question;
    box.hidden = !question;
    this.element('math-prompt').hidden = !question;
    if (!question) {
      this.pending = false;
      this.numberTarget = null;
      this.quizButtons = [];
      this.lastAnswer = null;
      return;
    }
    const isBomb = question.weapon === 'bomb';
    const weapon = typeof question.weapon === 'object' ? question.weapon : undefined;
    const scale = pilotDamageScale(inSpacesuit);
    const damage = weapon ? weaponDamage(weapon.level) : BOMB.damage;
    const tier = fastMath?.tier;
    setText(this.damage, fastMath ? fastMathPoints(fastMath.pointsPerTarget) :
      t(isBomb ? 'weapon.bombDamage' : 'weapon.hitDamage', { damage: numberLabel(damage * scale) }));
    setText(this.hint, question.quiz ? QUIZ_HINT :
      isBomb ? wireLabel(question.hint) : question.numberTarget ? t('fastMath.targetHint') :
        question.lesson?.example && question.lesson.skill !== 'two-numbers' ? wireLabel(question.hint) : '');
    // Keep an open answer and its focus through mid-question ejection.
    if (previous?.id === question.id) return;
    this.pending = false;
    const color = isBomb ? BOMB.color : weapon ? WEAPON_DETAILS[weapon.kind].color : FAST_MATH_COLORS[tier ?? 'basic'];
    box.style.setProperty('--rank', color);
    box.dataset.bomb = String(isBomb);
    box.dataset.quiz = String(Boolean(question.quiz));
    const title = question.quiz && weapon ? t('weapon.rankName', { name: t('boss.name.numberNerd'), rank: weapon.level }) :
      isBomb ? t('math.bombActive') : weapon ? weaponLabel(weapon) : fastMathTierName(tier ?? 'basic');
    const icon = isBomb ? pickupIconMarkup('bomb') : weapon && !question.quiz ? pickupIconMarkup(weapon.kind) : '';
    this.element('math-weapon').innerHTML = `${icon}<span>${title}</span>`;
    const skill = question.lesson?.skill;
    const titleAddsContext = question.weapon === 'fast-math' || skill === 'distribution' || skill === 'difference-of-squares' ||
      skill === 'remainder' || skill === 'linear-equation';
    const skillTitle = question.numberTarget ? t('fastMath.makeTarget') :
      question.lesson && titleAddsContext ? wireLabel(question.lesson.label) : '';
    this.element('math-skill').textContent = skillTitle;
    this.element('math-skill').hidden = !skillTitle;
    const example = question.lesson?.example;
    this.element('math-example').hidden = !example;
    this.element('example-expression').textContent = example ?? '';
    setText(this.element('math-submit-label'), isBomb ? t('math.detonate') : t('controls.fire'));
    this.fire.hidden = Boolean(question.quiz);
    this.quizButtons = [];
    this.numberTarget = question.numberTarget ?
      new NumberTargetInput(question.numberTarget, tile => { this.toggleTile(tile); }) : null;
    if (this.numberTarget) this.equations.replaceChildren(this.numberTarget.element);
    else if (question.quiz) this.renderQuiz(question, question.quiz.choices);
    else this.equations.innerHTML = question.expressions.map((expression, index) => {
      const label = isBomb ? t('math.numberedAnswer', { number: index + 1 }) : t('math.answer');
      return `<label class="equation"><span id="expression-${index}" class="expression">${escapeHtml(expression)}</span>
        <span class="equals" aria-hidden="true">${question.lesson?.skill === 'linear-equation' ? '→ x =' : '='}</span><input aria-label="${label}" aria-describedby="expression-${index} hint" type="text" inputmode="numeric" maxlength="10" autocomplete="off" spellcheck="false" required placeholder="?"></label>`;
    }).join('');
    this.lastAnswer = this.equations.querySelector('input');
    this.updateMathSubmit();
    this.restoreFocus();
  }

  private renderQuiz(question: QuestionView, choices: readonly number[]): void {
    this.equations.innerHTML = `<p class="quiz-question" id="quiz-question" tabindex="-1">${escapeHtml(wireLabel(question.expressions[0]))}</p>
      <div class="quiz-choices" role="group" aria-labelledby="quiz-question" aria-describedby="hint">
        ${choices.map((choice, index) => `<button type="button" class="quiz-choice" aria-keyshortcuts="${KEYBOARD_KEYS[QUIZ_KEYS[index]].key}">
          ${keycap(QUIZ_KEYS[index])}<strong>${quizChoiceLabel(choice)}</strong>
        </button>`).join('')}
      </div>`;
    this.quizButtons = [...this.equations.querySelectorAll<HTMLButtonElement>('.quiz-choice')];
    this.quizButtons.forEach((button, index) => {
      button.addEventListener('click', () => { this.submit([String(index + 1)], question.id); });
    });
  }
}
