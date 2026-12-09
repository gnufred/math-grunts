import './shipyard.css';
import { SHIP_DESIGNS } from '../client/ships/designs.ts';
import { portraitUrl, SITE_BASE } from '../client/site.ts';
import { PILOTS, isPilot } from '../shared/model.ts';
import type { PilotId } from '../shared/model.ts';
import { APP_VERSION } from '../shared/version.ts';
import { draftParams, isView, MAX_PROPORTION, MIN_PROPORTION, newDraft, PROPORTIONS, readDraft, VIEWS } from './draft.ts';
import type { Proportion } from './draft.ts';
import { ShipStudio } from './studio.ts';

const root = document.querySelector<HTMLElement>('#shipyard');
if (!root) throw new Error('Missing shipyard entry point.');

const labels: Record<Proportion, string> = { span: 'Wingspan', height: 'Height', length: 'Length' };
const pilots = Object.keys(PILOTS) as PilotId[];
root.innerHTML = `
  <header class="yard-header">
    <a class="yard-brand" href="${SITE_BASE}"><span aria-hidden="true">MG</span><strong>MATH GRUNTS</strong></a>
    <span class="yard-version">v${APP_VERSION}</span>
    <a class="quiet-button return-link" href="${SITE_BASE}">Launch bay</a>
  </header>
  <main class="yard-main">
    <div class="yard-title">
      <h1>Shipyard</h1>
      <p>Inspect a hull, try a finish, or capture a design for review.</p>
    </div>
    <div class="yard-layout">
      <section class="fleet-panel yard-panel" aria-labelledby="fleet-heading">
        <h2 id="fleet-heading" class="panel-label">Fleet</h2>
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
          <canvas id="studio-canvas" aria-label="Interactive 3D ship model"></canvas>
          <div class="stage-title">
            <span id="ship-class" class="panel-label"></span>
            <h2 id="ship-name"></h2>
          </div>
          <div class="viewport-help">Drag to orbit <span aria-hidden="true">·</span> Scroll to zoom</div>
        </div>
        <div class="view-controls" aria-label="Camera views">
          ${Object.entries(VIEWS).map(([id, view]) =>
            `<button type="button" data-view="${id}" aria-pressed="false">${view.label}</button>`).join('')}
        </div>
      </section>
      <section class="draft-panel yard-panel" aria-labelledby="draft-heading">
        <div class="draft-header">
          <h2 id="draft-heading" class="panel-label">Design draft</h2>
          <button type="button" id="reset-draft" class="text-button">Reset</button>
        </div>
        <p id="design-brief" class="design-brief"></p>
        <label class="paint-row" for="paint">
          <span>Hull paint</span><output id="paint-readout" for="paint"></output>
          <input type="color" id="paint" aria-label="Hull paint">
        </label>
        <div class="measurements">
          ${PROPORTIONS.map(axis => `<label class="range-control" for="${axis}">
            <span>${labels[axis]}</span><output id="${axis}-readout" for="${axis}">100%</output>
            <input id="${axis}" data-axis="${axis}" type="range" min="${MIN_PROPORTION}" max="${MAX_PROPORTION}" value="100">
          </label>`).join('')}
        </div>
        <div class="display-options">
          <label><input id="grid" type="checkbox" checked> Grid</label>
          <label><input id="wire" type="checkbox"> Wireframe</label>
          <label><input id="spin" type="checkbox"> Turntable</label>
        </div>
        <div class="review-actions">
          <button type="button" id="capture" class="capture-button">Download PNG</button>
          <button type="button" id="copy-preset" class="quiet-button">Copy preset link</button>
        </div>
        <input type="text" id="preset-link" readonly aria-label="Preset link" hidden>
        <p id="yard-status" class="yard-status" role="status"></p>
      </section>
    </div>
  </main>`;

function get<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing shipyard control ${id}`);
  return element as T;
}

let draft = readDraft(new URLSearchParams(location.search));
let studio: ShipStudio | undefined;
try {
  studio = new ShipStudio(get<HTMLCanvasElement>('studio-canvas'));
} catch (error) {
  console.warn('Shipyard WebGL 2 could not start', error);
  get('yard-status').textContent = 'This preview needs WebGL 2.';
  get<HTMLButtonElement>('capture').disabled = true;
}

function previewURL(): URL {
  const url = new URL(location.pathname, location.href);
  url.search = draftParams(draft).toString();
  return url;
}

function render(reset = false, writeURL = true): void {
  const design = SHIP_DESIGNS[draft.pilot];
  root?.style.setProperty('--yard-accent', draft.paint);
  get('ship-name').textContent = design.name;
  get('ship-class').textContent = design.className;
  get('design-brief').textContent = design.brief;
  get<HTMLInputElement>('paint').value = draft.paint;
  get('paint-readout').textContent = draft.paint.toUpperCase();
  for (const axis of PROPORTIONS) {
    get<HTMLInputElement>(axis).value = String(draft.proportions[axis]);
    get(`${axis}-readout`).textContent = `${draft.proportions[axis]}%`;
  }
  for (const option of ['grid', 'wire', 'spin'] as const) get<HTMLInputElement>(option).checked = draft[option];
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
  const target = (event.target as Element).closest<HTMLButtonElement>('button[data-pilot], button[data-view]');
  const pilot = target?.dataset.pilot;
  const view = target?.dataset.view ?? null;
  if (isPilot(pilot) && pilot !== draft.pilot) {
    const { grid, wire, spin, view: currentView } = draft;
    draft = { ...newDraft(pilot), grid, wire, spin, view: currentView };
    render(true);
  } else if (isView(view)) {
    draft.view = view;
    render(true);
  }
});

get<HTMLInputElement>('paint').addEventListener('input', event => {
  draft.paint = (event.currentTarget as HTMLInputElement).value;
  render(false, false);
});
get<HTMLInputElement>('paint').addEventListener('change', () => render());
for (const axis of PROPORTIONS) {
  get<HTMLInputElement>(axis).addEventListener('input', event => {
    draft.proportions[axis] = Number((event.currentTarget as HTMLInputElement).value);
    render(false, false);
  });
  get<HTMLInputElement>(axis).addEventListener('change', () => render());
}
for (const option of ['grid', 'wire', 'spin'] as const) {
  get<HTMLInputElement>(option).addEventListener('change', event => {
    draft[option] = (event.currentTarget as HTMLInputElement).checked;
    render();
  });
}
get('reset-draft').addEventListener('click', () => {
  draft = newDraft(draft.pilot);
  render(true);
  get('yard-status').textContent = 'Draft reset.';
});
get('copy-preset').addEventListener('click', async () => {
  const link = previewURL().href;
  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(link);
    get('yard-status').textContent = 'Preset link copied.';
  } catch {
    const field = get<HTMLInputElement>('preset-link');
    field.value = link;
    field.hidden = false;
    field.select();
    get('yard-status').textContent = 'Copy the selected link.';
  }
});

get('capture').addEventListener('click', async () => {
  if (!studio) return;
  const filename = `math-grunts-${draft.pilot}-${draft.view}.png`;
  const blob = await studio.capture();
  if (!blob) {
    get('yard-status').textContent = 'The preview could not be captured.';
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  get('yard-status').textContent = 'PNG downloaded.';
});

render(true, false);
if (studio) {
  function draw(now: number): void {
    studio?.draw(now);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
