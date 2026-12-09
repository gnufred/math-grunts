import './music-garage.css';
import { CueAudio } from '../client/audio.ts';
import { requireElement } from '../client/dom.ts';
import { language, languageQuery, t } from '../client/locale.ts';
import { MUSIC } from '../client/music/catalog.ts';
import { musicVolume, MusicPlayer, saveMusicVolume } from '../client/music/player.ts';
import { MUSIC_IDS } from '../client/music/score-cues.ts';
import type { MusicId } from '../client/music/score-cues.ts';
import { SITE_BASE } from '../client/site.ts';
import { GarageScene } from './garage-scene.ts';

const root = requireElement(document, '#music-garage');
document.documentElement.lang = language;
document.title = `${t('music.garage')} · MATH GRUNTS`;
document.querySelector('meta[name="description"]')?.setAttribute('content', t('music.description'));

root.innerHTML = `
  <header class="garage-header">
    <a class="garage-brand" href="${SITE_BASE}${languageQuery}"><span aria-hidden="true">MG</span><strong>MATH GRUNTS</strong></a>
    <a class="back-link" href="${SITE_BASE}${languageQuery}"><span aria-hidden="true">←</span> ${t('launch.title')}</a>
  </header>
  <main class="garage-main">
    <h1>${t('music.garage')}</h1>
    <div class="garage-layout">
      <section class="listening-room">
        <div class="garage-view">
          <canvas id="garage-canvas" role="img" aria-label="${t('music.canvas')}"></canvas>
          <p id="garage-video-status" hidden>${t('music.webglUnavailable')}</p>
        </div>
        <div class="transport">
          <button id="garage-play" class="play-button" type="button">${t('music.play')}</button>
          <div class="transport-track">
            <strong id="garage-track"></strong>
            <div class="transport-time">
              <progress id="garage-progress" max="1" value="0" aria-label="${t('music.progress')}"></progress>
              <span id="garage-clock" aria-hidden="true">0:00</span>
            </div>
          </div>
          <a id="garage-download" class="download-link" download>${t('music.download')} <span aria-hidden="true">↓</span></a>
          <p id="garage-status" role="status" hidden></p>
        </div>
      </section>
      <section class="garage-tracks" aria-labelledby="garage-tracks-label">
        <h2 id="garage-tracks-label">${t('music.tracklist')}</h2>
        <div class="track-buttons">
          ${MUSIC_IDS.map(id => `<button type="button" class="track" data-track="${id}" aria-pressed="false">
            <span class="track-marker" aria-hidden="true"></span>
            <span class="track-title">${t(MUSIC[id].title)}</span>
            <span class="track-mode">${t(MUSIC[id].mode)}</span>
          </button>`).join('')}
        </div>
        <label class="volume-row" for="garage-volume">
          <span>${t('music.volume')}</span>
          <input type="range" id="garage-volume" min="0" max="100" step="1">
        </label>
      </section>
    </div>
  </main>`;

const canvas = requireElement(root, '#garage-canvas', HTMLCanvasElement);
const play = requireElement(root, '#garage-play', HTMLButtonElement);
const progress = requireElement(root, '#garage-progress', HTMLProgressElement);
const clock = requireElement(root, '#garage-clock');
const title = requireElement(root, '#garage-track');
const download = requireElement(root, '#garage-download', HTMLAnchorElement);
const volume = requireElement(root, '#garage-volume', HTMLInputElement);
const status = requireElement(root, '#garage-status');
const tracks = MUSIC_IDS.map(id => ({ id, button: requireElement(root, `[data-track="${id}"]`, HTMLButtonElement) }));
const audio = new CueAudio();
const music = new MusicPlayer();
let studio: GarageScene | undefined;
let analyser: AnalyserNode | undefined;
let bins: Uint8Array<ArrayBuffer> | undefined;
let selected: MusicId = 'bay';
let playing = false;
let request = 0;

try {
  studio = new GarageScene(canvas);
} catch {
  requireElement(root, '#garage-video-status').hidden = false;
}

volume.value = String(Math.round(musicVolume() * 100));
volume.addEventListener('input', () => {
  const level = Number(volume.value) / 100;
  music.setVolume(level);
  saveMusicVolume(level);
});

function renderSelection(): void {
  title.textContent = t(MUSIC[selected].title);
  download.href = MUSIC[selected].url;
  download.download = `math-grunts-${selected}.mid`;
  play.textContent = t(playing ? 'music.stop' : 'music.play');
  for (const { id, button } of tracks) button.setAttribute('aria-pressed', String(id === selected));
}

function message(text: string): void {
  status.hidden = !text;
  status.textContent = text;
}

async function listen(id: MusicId): Promise<void> {
  const ticket = ++request;
  selected = id;
  const context = audio.unlock();
  playing = Boolean(context);
  renderSelection();
  if (!context) {
    message(t('music.failed'));
    return;
  }
  music.attach(context);
  if (!analyser) {
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    bins = new Uint8Array(analyser.frequencyBinCount);
    music.monitor(analyser);
  }
  message(t('music.loading'));
  const ready = await music.select(id, false);
  if (ticket !== request) return;
  playing = ready;
  renderSelection();
  message(ready ? '' : t('music.failed'));
}

function stop(): void {
  request++;
  playing = false;
  void music.select(null, false);
  renderSelection();
  message('');
}

for (const { id, button } of tracks) button.addEventListener('click', () => { void listen(id); });
play.addEventListener('click', () => {
  if (playing) stop();
  else void listen(selected);
});
renderSelection();

function frame(now: number): void {
  const position = music.position();
  const elapsed = position?.id === selected ? position.elapsed : 0;
  const seconds = Math.floor(elapsed);
  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  if (clock.textContent !== label) clock.textContent = label;
  progress.value = position?.id === selected ? elapsed / position.duration : 0;
  let bass = 0;
  if (studio && position && analyser && bins) {
    analyser.getByteFrequencyData(bins);
    bass = (bins[1] + bins[2] + bins[3] + bins[4]) / (4 * 255);
  }
  studio?.draw(now, Boolean(position), bass);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
