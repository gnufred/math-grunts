import './shipyard.css';
import { requireElement } from '../client/dom.ts';
import { SHIP_DESIGNS } from '../client/ships/designs.ts';
import { portraitUrl, SITE_BASE } from '../client/site.ts';
import { PILOTS, isPilot } from '../shared/model.ts';
import type { PilotId } from '../shared/model.ts';
import { APP_VERSION } from '../shared/version.ts';
import { draftParams, isView, MAX_PROPORTION, MIN_PROPORTION, newDraft, PROPORTIONS, readDraft, VIEWS } from './draft.ts';
import type { Proportion } from './draft.ts';
import { ShipStudio } from './studio.ts';
import { language, languageQuery, t } from '../client/locale.ts';

const root = requireElement(document, '#shipyard');
document.documentElement.lang = language;
document.title = `${t('Shipyard')} · MATH GRUNTS`;

const labels: Record<Proportion, string> = { span: t('Wingspan'), height: t('Height'), length: t('Length') };
const pilots = Object.keys(PILOTS) as PilotId[];
root.innerHTML = `
  <header class="yard-header">
    <a class="yard-brand" href="${SITE_BASE}${languageQuery}"><span aria-hidden="true">MG</span><strong>MATH GRUNTS</strong></a>
    <span class="yard-version">v${APP_VERSION}</span>
    <a class="quiet-button return-link" href="${SITE_BASE}${languageQuery}">${t('Launch bay')}</a>
  </header>
  <main class="yard-main">
    <div class="yard-title">
      <h1>${t('Shipyard')}</h1>
      <p>${t('Inspect a hull, try a finish, or capture a design for review.')}</p>
    </div>
    <div class="yard-layout">
      <section class="fleet-panel yard-panel" aria-labelledby="fleet-heading">
        <h2 id="fleet-heading" class="panel-label">${t('Fleet')}</h2>
        <div class="fleet-list">
          ${pilots.map(pilot => `<button type="button" class="fleet-button" data-pilot="${pilot}" aria-pressed="false"
            style="--fleet-color:${SHIP_DESIGNS[pilot].color}">
            <img src="${portraitUrl(pilot)}" alt="">
            <span><strong>${PILOTS[pilot].name}</strong><small>${SHIP_DESIGNS[pilot].name}</small></span>
            <i aria-hidden="true"></i>
          </button>`).join('')}
        </div>
      </section>
      <section class="viewport yard-panel" aria-labelledby="ship-name">
        <div class="viewport-stage">
          <canvas id="studio-canvas" aria-label="${t('Interactive 3D ship model')}"></canvas>
          <div class="stage-title">
            <span id="ship-class" class="panel-label"></span>
            <h2 id="ship-name"></h2>
          </div>
          <div class="viewport-help">${t('Drag to orbit')} <span aria-hidden="true">·</span> ${t('Scroll to zoom')}</div>
        </div>
        <div class="view-controls" aria-label="${t('Camera views')}">
          ${Object.entries(VIEWS).map(([id, view]) =>
            `<button type="button" data-view="${id}" aria-pressed="false">${t(view.label)}</button>`).join('')}
        </div>
      </section>
      <section class="draft-panel yard-panel" aria-labelledby="draft-heading">
        <div class="draft-header">
          <h2 id="draft-heading" class="panel-label">${t('Design draft')}</h2>
          <button type="button" id="reset-draft" class="text-button">${t('Reset')}</button>
        </div>
        <p id="design-brief" class="design-brief"></p>
        <label class="paint-row" for="paint">
          <span>${t('Hull paint')}</span><output id="paint-readout" for="paint"></output>
          <input type="color" id="paint" aria-label="${t('Hull paint')}">
        </label>
        <div class="measurements">
          ${PROPORTIONS.map(axis => `<label class="range-control" for="${axis}">
            <span>${labels[axis]}</span><output id="${axis}-readout" for="${axis}">100%</output>
            <input id="${axis}" data-axis="${axis}" type="range" min="${MIN_PROPORTION}" max="${MAX_PROPORTION}" value="100">
          </label>`).join('')}
        </div>
        <div class="display-options">
          <label><input id="grid" type="checkbox" checked> ${t('Grid')}</label>
          <label><input id="wire" type="checkbox"> ${t('Wireframe')}</label>
          <label><input id="spin" type="checkbox"> ${t('Turntable')}</label>
        </div>
        <div class="review-actions">
          <button type="button" id="capture" class="capture-button">${t('Download PNG')}</button>
          <button type="button" id="copy-preset" class="quiet-button">${t('Copy preset link')}</button>
        </div>
        <input type="text" id="preset-link" readonly aria-label="${t('Preset link')}" hidden>
        <p id="yard-status" class="yard-status" role="status"></p>
      </section>
    </div>
  </main>`;

function get(id: string): HTMLElement {
  return requireElement(root, `#${id}`);
}

const captureButton = requireElement(root, '#capture', HTMLButtonElement);
const paint = requireElement(root, '#paint', HTMLInputElement);
const ranges = PROPORTIONS.map(axis => ({ axis, input: requireElement(root, `#${axis}`, HTMLInputElement) }));
const toggles = (['grid', 'wire', 'spin'] as const).map(option => ({
  option, input: requireElement(root, `#${option}`, HTMLInputElement),
}));
let draft = readDraft(new URLSearchParams(location.search));
let studio: ShipStudio | undefined;
try {
  studio = new ShipStudio(requireElement(root, '#studio-canvas', HTMLCanvasElement));
} catch (error) {
  console.warn('Shipyard WebGL 2 could not start', error);
  get('yard-status').textContent = t('This preview needs WebGL 2.');
  captureButton.disabled = true;
}

function previewURL(): URL {
  const url = new URL(location.pathname, location.href);
  url.search = draftParams(draft).toString();
  if (languageQuery) url.searchParams.set('lang', language);
  return url;
}

function render(reset = false, writeURL = true): void {
  const design = SHIP_DESIGNS[draft.pilot];
  root.style.setProperty('--yard-accent', draft.paint);
  get('ship-name').textContent = design.name;
  get('ship-class').textContent = t(design.className);
  get('design-brief').textContent = t(design.brief);
  paint.value = draft.paint;
  get('paint-readout').textContent = draft.paint.toUpperCase();
  for (const { axis, input } of ranges) {
    input.value = String(draft.proportions[axis]);
    get(`${axis}-readout`).textContent = `${draft.proportions[axis]}%`;
  }
  for (const { option, input } of toggles) input.checked = draft[option];
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-pilot]')) {
    button.setAttribute('aria-pressed', String(button.dataset.pilot === draft.pilot));
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === draft.view));
  }
  studio?.update(draft, reset);
  if (writeURL) history.replaceState(null, '', previewURL());
}

root.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target.closest('button[data-pilot], button[data-view]') : null;
  if (!(target instanceof HTMLButtonElement)) return;
  const pilot = target.dataset.pilot;
  const view = target.dataset.view ?? null;
  if (isPilot(pilot) && pilot !== draft.pilot) {
    const { grid, wire, spin, view: currentView } = draft;
    draft = { ...newDraft(pilot), grid, wire, spin, view: currentView };
    render(true);
  } else if (isView(view)) {
    draft.view = view;
    render(true);
  }
});

paint.addEventListener('input', () => {
  draft.paint = paint.value;
  render(false, false);
});
paint.addEventListener('change', () => { render(); });
for (const { axis, input } of ranges) {
  input.addEventListener('input', () => {
    draft.proportions[axis] = Number(input.value);
    render(false, false);
  });
  input.addEventListener('change', () => { render(); });
}
for (const { option, input } of toggles) {
  input.addEventListener('change', () => {
    draft[option] = input.checked;
    render();
  });
}
get('reset-draft').addEventListener('click', () => {
  draft = newDraft(draft.pilot);
  render(true);
  get('yard-status').textContent = t('Draft reset.');
});

async function copyPreset(): Promise<void> {
  const link = previewURL().href;
  try {
    await navigator.clipboard.writeText(link);
    get('yard-status').textContent = t('Preset link copied.');
  } catch {
    const field = requireElement(root, '#preset-link', HTMLInputElement);
    field.value = link;
    field.hidden = false;
    field.select();
    get('yard-status').textContent = t('Copy the selected link.');
  }
}
get('copy-preset').addEventListener('click', () => { void copyPreset(); });

async function downloadPreview(studio: ShipStudio): Promise<void> {
  const filename = `math-grunts-${draft.pilot}-${draft.view}.png`;
  try {
    const blob = await studio.capture();
    if (!blob) throw new Error('The preview is empty.');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => { URL.revokeObjectURL(url); }, 1000);
    get('yard-status').textContent = t('PNG downloaded.');
  } catch {
    get('yard-status').textContent = t('The preview could not be captured.');
  }
}
captureButton.addEventListener('click', () => {
  if (studio) void downloadPreview(studio);
});

render(true, false);
if (studio) {
  function draw(now: number): void {
    studio?.draw(now);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
