import type { NumberTarget } from '../shared/number-target.ts';

export class NumberTargetInput {
  readonly element = document.createElement('div');
  private readonly target: NumberTarget;
  private readonly slots: HTMLElement[];
  private readonly tileButtons: HTMLButtonElement[];
  private readonly selected: number[] = [];

  constructor(target: NumberTarget, onChoose: (tile: number) => void) {
    this.target = target;
    this.element.className = 'number-target';
    this.element.tabIndex = -1;
    this.element.setAttribute('role', 'group');
    this.element.setAttribute('aria-labelledby', 'math-skill');
    this.element.setAttribute('aria-describedby', 'number-target-pattern hint');
    this.element.innerHTML = `
      <div id="number-target-pattern" class="number-target-pattern" aria-live="polite" aria-atomic="true">
        ${['', ...target.operators].map(operator =>
          `${operator ? `<span>${operator}</span>` : ''}<span class="number-target-slot" data-empty="true">?</span>`).join('')}
        <span>=</span><strong>${target.goal}</strong>
      </div>
      <div class="number-target-tiles">
        ${target.tiles.map(tile => `<button type="button" class="number-target-tile" data-tile="${tile}"
          aria-pressed="false" aria-keyshortcuts="${tile}">${tile}</button>`).join('')}
      </div>`;
    this.slots = [...this.element.querySelectorAll<HTMLElement>('.number-target-slot')];
    this.tileButtons = [...this.element.querySelectorAll('button')];
    this.tileButtons.forEach((button, index) => {
      button.addEventListener('click', event => {
        onChoose(target.tiles[index]);
        // Keyboard and assistive activation keep native button focus. A pointer
        // press returns focus to the puzzle so Space can fire right away.
        if (event.detail > 0) this.focus();
      });
    });
  }

  get values(): string[] | null {
    return this.selected.length === this.slots.length ? this.selected.map(String) : null;
  }

  focus(): void { this.element.focus({ preventScroll: true }); }

  toggle(tile: number): void {
    if (!this.target.tiles.includes(tile)) return;
    const index = this.selected.indexOf(tile);
    if (index >= 0) this.selected.splice(index, 1);
    else if (this.selected.length < this.slots.length) this.selected.push(tile);
    else return;
    this.slots.forEach((slot, position) => {
      const value = this.selected.at(position);
      slot.textContent = value === undefined ? '?' : String(value);
      slot.dataset.empty = String(value === undefined);
    });
    this.tileButtons.forEach((button, position) => {
      button.setAttribute('aria-pressed', String(this.selected.includes(this.target.tiles[position])));
    });
  }
}
