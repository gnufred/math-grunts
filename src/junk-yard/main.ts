import './junk-yard.css';
import { campaignLevelOptions } from '../client/campaign-picker.ts';
import { requireElement } from '../client/dom.ts';
import { language, languageQuery, t } from '../client/locale.ts';
import { SITE_BASE } from '../client/site.ts';
import { PILOTS } from '../shared/model.ts';
import { ANIMATIONS, exhibitsForLevel, GROUPS, selectExhibit } from './catalog.ts';
import type { Animation, Exhibit, ExhibitGroup } from './catalog.ts';
import { inspectionParams, readExhibitLevel, readInspection, VIEWS } from './inspection.ts';
import type { View } from './inspection.ts';
import { JunkYardViewer } from './viewer.ts';

const root = requireElement(document, '#junk-yard');
const groups = Object.keys(GROUPS) as ExhibitGroup[];
const views = Object.keys(VIEWS) as View[];
const params = new URLSearchParams(location.search);
const initial = readInspection(params);
let group = initial.exhibit.group;
let selected: Exhibit | undefined;
let view = initial.view;
let level = initial.level;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

const levelOptions = campaignLevelOptions(number => exhibitsForLevel(number).some(exhibit => exhibit.levels !== 'shared'));

document.documentElement.lang = language;
document.title = `${t('app.junkYard')} · MATH GRUNTS`;
document.querySelector('meta[name="description"]')?.setAttribute('content', t('junkYard.intro'));
root.innerHTML = `
  <header class="yard-header">
    <a class="yard-brand" href="${SITE_BASE}${languageQuery}"><span aria-hidden="true">MG</span>MATH GRUNTS</a>
    <a class="yard-return" href="${SITE_BASE}${languageQuery}">${t('launch.title')}</a>
  </header>
  <main class="yard-main">
    <div class="yard-title">
      <h1>${t('app.junkYard')}</h1>
      <p>${t('junkYard.intro')}</p>
    </div>
    <div class="yard-layout">
      <aside class="yard-index" aria-label="${t('junkYard.catalog')}">
        <div class="yard-level">
          <select id="yard-level" class="campaign-picker" aria-label="${t('junkYard.level')}">
            <option value="all">${t('junkYard.allLevels')}</option>
            ${levelOptions}
          </select>
        </div>
        <div class="yard-groups" role="group" aria-label="${t('junkYard.categories')}">
          ${groups.map(id => `<button type="button" aria-pressed="false" data-group="${id}">${t(GROUPS[id])}</button>`).join('')}
        </div>
        <div id="yard-list" class="yard-list"></div>
        <select id="yard-picker" class="yard-picker" aria-label="${t('junkYard.chooseModel')}"></select>
      </aside>

      <section class="yard-exhibit" aria-labelledby="yard-model-name">
        <div class="model-heading" aria-live="polite">
          <h2 id="yard-model-name"></h2>
          <p id="yard-model-type"></p>
        </div>
        <div class="yard-viewport">
          <canvas id="yard-canvas" aria-label="${t('junkYard.canvas')}"></canvas>
          <p id="yard-render-error" role="status" hidden>${t('junkYard.webglUnavailable')}</p>
        </div>
        <div id="yard-camera" class="yard-camera">
          <div class="yard-views" role="group" aria-label="${t('junkYard.cameraViews')}">
            ${views.map(id => `<button type="button" data-view="${id}" aria-pressed="false">${t(VIEWS[id].label)}</button>`).join('')}
          </div>
          <p>${t('junkYard.inspectHelp')}</p>
        </div>
        <div class="yard-details">
          <div id="yard-motion" class="yard-motion">
            <h3 id="yard-animations-heading">${t('junkYard.animations')}</h3>
            <div id="yard-clips" class="yard-clips" role="group" aria-labelledby="yard-animations-heading"></div>
            <button type="button" id="yard-play" class="yard-play"></button>
          </div>
          <p id="yard-description"></p>
        </div>
      </section>
    </div>
  </main>
`;

const get = (id: string) => requireElement(root, `#${id}`);
const list = get('yard-list');
const picker = requireElement(root, '#yard-picker', HTMLSelectElement);
const levelPicker = requireElement(root, '#yard-level', HTMLSelectElement);
const clips = get('yard-clips');
const play = get('yard-play');
const canvas = requireElement(root, '#yard-canvas', HTMLCanvasElement);
let viewer: JunkYardViewer | undefined;
try {
  viewer = new JunkYardViewer(canvas);
} catch {
  canvas.hidden = get('yard-camera').hidden = get('yard-motion').hidden = true;
  get('yard-render-error').hidden = false;
}

function exhibitName({ name }: Exhibit): string {
  return typeof name === 'string' ? name : t(name.key);
}

function button(label: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.setAttribute('aria-pressed', 'false');
  return element;
}

function setView(angle: View): void {
  view = angle;
  viewer?.setView(angle);
  updateViewButtons();
  updateAddress();
}

function updateViewButtons(): void {
  for (const element of root.querySelectorAll<HTMLButtonElement>('[data-view]')) {
    element.setAttribute('aria-pressed', String(element.dataset.view === view));
  }
}

function updateAddress(): void {
  if (!selected) return;
  const url = new URL(location.href);
  url.search = inspectionParams(selected.id, view, params.get('lang'), level).toString();
  if (url.href !== location.href) history.replaceState(null, '', url);
}

function setClip(id: Animation): void {
  viewer?.setClip(id);
  for (const element of clips.querySelectorAll('button')) {
    element.setAttribute('aria-pressed', String(element.dataset.clip === id));
  }
}

function showExhibit(exhibit: Exhibit): void {
  picker.value = exhibit.id;
  for (const element of list.querySelectorAll('button')) {
    element.setAttribute('aria-pressed', String(element.dataset.model === exhibit.id));
  }
  // Keep the pose and animation when the filter still includes this model.
  if (selected === exhibit) {
    updateAddress();
    return;
  }
  selected = exhibit;
  const { subject, subtitle } = exhibit;
  const type = subtitle ? t(subtitle) : t(exhibit.group === 'bosses' ? 'junkYard.boss' : exhibit.group === 'landmarks' ? 'junkYard.landmark' : 'junkYard.enemy');
  get('yard-model-name').textContent = exhibitName(exhibit);
  get('yard-model-type').textContent = subject.kind === 'ship' ? `${PILOTS[subject.pilot].name} · ${type}` : type;
  get('yard-description').textContent = t(exhibit.description);
  get('yard-model-name').style.setProperty('--model-color', exhibit.color);
  clips.replaceChildren(...exhibit.clips.map(id => {
    const clip = button(t(ANIMATIONS[id]));
    clip.dataset.clip = id;
    clip.setAttribute('aria-pressed', String(id === exhibit.clips[0]));
    clip.addEventListener('click', () => { setClip(id); });
    return clip;
  }));
  viewer?.show(exhibit, view);
  updateViewButtons();
  updateAddress();
}

function showGroup(category: ExhibitGroup, preferred = selected): void {
  const available = exhibitsForLevel(level);
  const exhibit = selectExhibit(available, category, preferred);
  group = exhibit.group;
  const entries = available.filter(entry => entry.group === group);
  for (const element of root.querySelectorAll<HTMLButtonElement>('[data-group]')) {
    element.hidden = !available.some(entry => entry.group === element.dataset.group);
    element.setAttribute('aria-pressed', String(element.dataset.group === group));
  }
  list.replaceChildren(...entries.map(entry => {
    const element = button(exhibitName(entry));
    element.dataset.model = entry.id;
    element.style.setProperty('--model-color', entry.color);
    element.addEventListener('click', () => {
      if (selected !== entry) showExhibit(entry);
    });
    return element;
  }));
  picker.replaceChildren(...entries.map(entry => new Option(exhibitName(entry), entry.id)));
  showExhibit(exhibit);
}

function updatePlayback(): void {
  play.textContent = t(playing ? 'junkYard.pause' : 'junkYard.play');
  viewer?.setPlaying(playing);
}

for (const category of groups) {
  requireElement(root, `[data-group="${category}"]`).addEventListener('click', () => {
    if (category !== group) showGroup(category);
  });
}
for (const angle of views) {
  requireElement(root, `[data-view="${angle}"]`).addEventListener('click', () => { setView(angle); });
}
picker.addEventListener('change', () => {
  const exhibit = exhibitsForLevel(level).find(entry => entry.group === group && entry.id === picker.value);
  if (exhibit) showExhibit(exhibit);
});
levelPicker.addEventListener('change', () => {
  level = readExhibitLevel(levelPicker.value);
  showGroup(group === 'ships' && level !== undefined ? 'enemies' : group);
});
play.addEventListener('click', () => {
  playing = !playing;
  updatePlayback();
});
levelPicker.value = level === undefined ? 'all' : String(level);
showGroup(group, initial.exhibit);
updatePlayback();
