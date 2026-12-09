import { WEAPONS } from '../game/math.ts';
import { BOMB } from '../shared/math-bomb.ts';
import { FAST_MATH_TIERS } from '../shared/fast-math.ts';
import type { FastMathTier } from '../shared/fast-math.ts';
import { clamp, pilotDamageScale } from '../shared/model.ts';
import type { QuestionView } from '../shared/model.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { fastMathPoints, fastMathTierName } from './fast-math-hud.ts';
import { numberLabel, secondsLabel, singular, t, wireLabel } from './locale.ts';
import { NumberTargetInput } from './number-target.ts';
import { pickupIconMarkup } from './pickup-icons.ts';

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
        <div class="math-guidance"><p id="hint"></p><p id="math-next" hidden></p></div>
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
  private readonly blocked: () => boolean;
  private question: QuestionView | null = null;
  private pending = false;
  private numberTarget: NumberTargetInput | null = null;
  private lastAnswer: HTMLInputElement | null = null;

  constructor(root: HTMLElement, send: SendAnswer, blocked: () => boolean) {
    this.root = root;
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
      const id = this.question?.id;
      if (id === undefined || this.fire.disabled || this.blocked()) return;
      const values = this.numberTarget ? this.numberTarget.values : this.inputs().map(input => input.value);
      if (!values) return;
      // The local connection can acknowledge a shot during the send call.
      if (send(id, values) && this.question?.id === id) {
        this.pending = true;
        this.updateMathSubmit();
      }
    });
    this.equations.addEventListener('focusin', event => {
      if (event.target instanceof HTMLInputElement) this.lastAnswer = event.target;
    });
    document.addEventListener('focusin', () => { queueMicrotask(() => { this.restoreFocus(); }); });
    window.addEventListener('focus', () => { this.restoreFocus(); });
  }

  private element(id: string): HTMLElement { return requireElement(this.root, `#${id}`); }
  private inputs(): HTMLInputElement[] { return [...this.equations.querySelectorAll('input')]; }

  requestSubmit(): void {
    if (!this.question || this.fire.disabled || this.blocked()) return;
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
    this.fire.disabled = this.pending || Boolean(this.numberTarget && !this.numberTarget.values);
  }

  render(question: QuestionView | null, inSpacesuit: boolean, tier?: FastMathTier, heldByCrew = false): void {
    const box = this.root;
    const wasHidden = box.hidden;
    const previous = this.question;
    this.question = question;
    box.hidden = !question || heldByCrew;
    this.element('math-prompt').hidden = !question;
    if (!question) {
      this.pending = false;
      this.numberTarget = null;
      this.lastAnswer = null;
      return;
    }
    const isBomb = question.weapon === 'bomb';
    const weapon = question.weapon === 'bomb' ? BOMB : WEAPONS[question.weapon];
    const scale = pilotDamageScale(inSpacesuit);
    setText(this.damage, tier ? fastMathPoints(FAST_MATH_TIERS[tier].points) :
      t(isBomb ? 'weapon.bombDamage' : 'weapon.hitDamage', { damage: numberLabel(weapon.damage * scale) }));
    setText(this.hint, question.numberTarget ? t('fastMath.targetHint') :
      isBomb ? t('math.bombHint', { points: numberLabel(BOMB.backblast * scale) }) :
        question.lesson?.example && question.lesson.skill !== 'two-numbers' ? wireLabel(question.hint) : '');
    // Keep an open answer and its focus through mid-question ejection.
    if (previous?.id === question.id) {
      if (wasHidden && !box.hidden) this.restoreFocus();
      return;
    }
    this.pending = false;
    box.style.setProperty('--rank', weapon.color);
    box.dataset.bomb = String(isBomb);
    const title = tier ? fastMathTierName(tier) :
      isBomb ? t('math.bombActive') : t('weapon.rankName', { rank: question.weapon, name: t(weapon.nameKey) });
    this.element('math-weapon').innerHTML = `${tier ? '' : pickupIconMarkup(question.weapon)}<span>${title}</span>`;
    this.element('math-skill').textContent = question.numberTarget ? t('fastMath.makeTarget') :
      question.lesson ? wireLabel(question.lesson.label) : '';
    this.element('math-skill').hidden = !question.lesson && !question.numberTarget;
    const example = question.lesson?.example;
    this.element('math-example').hidden = !example;
    this.element('example-expression').textContent = example ?? '';
    const next = question.lesson?.next;
    this.element('math-next').hidden = !next;
    this.element('math-next').textContent = next ? t(singular(next.correctNeeded) ? 'math.nextLesson.one' :
      'math.nextLesson.other', { count: next.correctNeeded, lesson: wireLabel(next.label) }) : '';
    setText(this.element('math-submit-label'), isBomb ? t('math.detonate') : t('controls.fire'));
    this.numberTarget = question.numberTarget ?
      new NumberTargetInput(question.numberTarget, tile => { this.toggleTile(tile); }) : null;
    if (this.numberTarget) this.equations.replaceChildren(this.numberTarget.element);
    else this.equations.innerHTML = question.expressions.map((expression, index) => {
      const label = isBomb ? t('math.numberedAnswer', { number: index + 1 }) : t('math.answer');
      return `<label class="equation"><span id="expression-${index}" class="expression">${escapeHtml(expression)}</span>
        <span class="equals" aria-hidden="true">=</span><input aria-label="${label}" aria-describedby="expression-${index} hint" type="text" inputmode="numeric" maxlength="10" autocomplete="off" spellcheck="false" required placeholder="?"></label>`;
    }).join('');
    this.lastAnswer = this.equations.querySelector('input');
    this.updateMathSubmit();
    this.restoreFocus();
  }

}
