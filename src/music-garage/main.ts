import './music-garage.css';
import { CueAudio } from '../client/audio.ts';
import '../client/campaign-picker.css';
import { requireElement } from '../client/dom.ts';
import { language, languageQuery, t } from '../client/locale.ts';
import { MUSIC_CUE_LABELS, MUSIC_CUES, SOUNDTRACKS, soundtrackUrl } from '../client/music/catalog.ts';
import type { MusicCue } from '../client/music/catalog.ts';
import { MusicPlayer } from '../client/music/player.ts';
import { savedSoundtrack } from '../client/music/rotation.ts';
import { bindSoundVolume } from '../client/sound-preferences.ts';
import { SITE_BASE } from '../client/site.ts';
import { GarageScene } from './garage-scene.ts';

const root = requireElement(document, '#music-garage');
document.documentElement.lang = language;
document.title = `${t('music.garage')} · MATH GRUNTS`;
document.querySelector('meta[name="description"]')?.setAttribute('content', t('music.description'));

let soundtrack = savedSoundtrack() ?? SOUNDTRACKS[0];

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
        <div class="collection-heading">
          <h2 id="garage-tracks-label">${t('music.tracklist')}</h2>
          <select id="garage-collection" class="campaign-picker" aria-label="${t('music.collection')}">
            ${SOUNDTRACKS.map(set => `<option value="${set.id}"${set.id === soundtrack.id ? ' selected' : ''}>${t(set.title)}</option>`).join('')}
          </select>
        </div>
        <div class="track-buttons">
          ${MUSIC_CUES.map(cue => `<button type="button" class="track" data-track="${cue}" aria-pressed="false">
            <span class="track-marker" aria-hidden="true"></span>
            <span class="track-title">${t(MUSIC_CUE_LABELS[cue])}</span>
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
const collection = requireElement(root, '#garage-collection', HTMLSelectElement);
const status = requireElement(root, '#garage-status');
const tracks = MUSIC_CUES.map(cue => ({ cue, button: requireElement(root, `[data-track="${cue}"]`, HTMLButtonElement) }));
const audio = new CueAudio();
const music = new MusicPlayer();
let studio: GarageScene | undefined;
let analyser: AnalyserNode | undefined;
let bins: Uint8Array<ArrayBuffer> | undefined;
let selected: MusicCue = 'flight';
let playing = false;
let request = 0;

try {
  studio = new GarageScene(canvas);
} catch {
  requireElement(root, '#garage-video-status').hidden = false;
}

bindSoundVolume('music', volume, level => { music.setVolume(level); });

function renderSelection(): void {
  title.textContent = t(MUSIC_CUE_LABELS[selected]);
  download.href = soundtrackUrl(soundtrack, selected);
  download.download = `math-grunts-${soundtrack.id}-${selected}.mid`;
  play.textContent = t(playing ? 'music.stop' : 'music.play');
  for (const { cue, button } of tracks) button.setAttribute('aria-pressed', String(cue === selected));
}

function message(text: string): void {
  status.hidden = !text;
  status.textContent = text;
}

async function listen(cue: MusicCue): Promise<void> {
  const ticket = ++request;
  selected = cue;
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
  const ready = await music.select(soundtrackUrl(soundtrack, cue), false);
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

for (const { cue, button } of tracks) button.addEventListener('click', () => { void listen(cue); });
collection.addEventListener('change', () => {
  const next = SOUNDTRACKS.find(set => set.id === collection.value);
  if (!next) return;
  soundtrack = next;
  if (playing) void listen(selected);
  else {
    message('');
    renderSelection();
  }
});
play.addEventListener('click', () => {
  if (playing) stop();
  else void listen(selected);
});
renderSelection();

function frame(now: number): void {
  const position = music.position();
  const current = position?.url === download.href ? position : undefined;
  const elapsed = current?.elapsed ?? 0;
  const seconds = Math.floor(elapsed);
  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  if (clock.textContent !== label) clock.textContent = label;
  progress.value = current ? elapsed / current.duration : 0;
  let bass = 0;
  if (studio && position && analyser && bins) {
    analyser.getByteFrequencyData(bins);
    bass = (bins[1] + bins[2] + bins[3] + bins[4]) / (4 * 255);
  }
  studio?.draw(now, Boolean(position), bass);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
