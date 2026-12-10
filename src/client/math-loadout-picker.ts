import { STARTING_LOADOUT, isWeaponLevel, weaponDamage, weaponFamilies, WEAPON_DETAILS, WEAPON_LEVELS, WEAPON_ORDER } from '../shared/weapons.ts';
import type { WeaponLoadout } from '../shared/weapons.ts';
import { requireElement } from './dom.ts';
import { primaryKey } from './control-guide.ts';
import { t } from './locale.ts';

export const mathLoadoutMarkup = `
  <fieldset id="lobby-math-loadout" class="math-loadout heavy-panel" hidden>
    <legend>${t('weapon.chooseTypes')}</legend>
    <div class="math-type-options">
      ${WEAPON_ORDER.map(kind => `<label class="math-type">
        <input type="checkbox" value="${kind}"${kind === 'addition' ? ' checked' : ''}>
        <span><strong>${t(WEAPON_DETAILS[kind].nameKey)}</strong>
          <small data-example="${kind}"></small></span>
      </label>`).join('')}
    </div>
    <div class="math-setup-rank">
      <label>${t('weapon.startingRank')}
        <select id="lobby-math-rank" aria-describedby="lobby-rank-hint">
          ${WEAPON_LEVELS.map(rank => `<option value="${rank}">${t('weapon.rankOption', { rank, damage: weaponDamage(rank) })}</option>`).join('')}
        </select>
      </label>
      <p id="lobby-rank-hint">${primaryKey('rankDown')} ${primaryKey('rankUp')} ${t('weapon.rankHint')}</p>
    </div>
  </fieldset>`;

export class MathLoadoutPicker {
  private readonly root: HTMLFieldSetElement;
  private readonly rank: HTMLSelectElement;
  private readonly options: readonly HTMLInputElement[];
  private rendered = '';

  constructor(root: HTMLFieldSetElement, onChange: (loadout: WeaponLoadout) => void) {
    this.root = root;
    this.rank = requireElement(root, '#lobby-math-rank', HTMLSelectElement);
    this.options = [...root.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
    root.addEventListener('change', () => {
      const families = weaponFamilies(this.options.filter(input => input.checked).map(input => input.value));
      const rank = Number(this.rank.value);
      if (!families || !isWeaponLevel(rank)) return;
      const loadout = { families, rank };
      this.updateOptions(loadout);
      onChange(loadout);
    });
  }

  render(visible: boolean, loadout: WeaponLoadout = STARTING_LOADOUT): void {
    this.root.hidden = !visible;
    if (!visible) {
      this.rendered = '';
      return;
    }
    const key = JSON.stringify(loadout);
    if (key === this.rendered) return;
    this.rendered = key;
    this.updateOptions(loadout);
  }

  private updateOptions({ families, rank }: WeaponLoadout): void {
    this.rank.value = String(rank);
    for (const [index, kind] of WEAPON_ORDER.entries()) {
      const input = this.options[index];
      input.checked = families.includes(kind);
      input.disabled = input.checked && families.length === 1;
      requireElement(this.root, `[data-example="${kind}"]`).textContent = WEAPON_DETAILS[kind].examples[rank][0];
    }
  }
}
