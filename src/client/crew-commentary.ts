import { integer } from '../game/random.ts';
import { PILOTS } from '../shared/model.ts';
import type { PilotId } from '../shared/model.ts';
import { CrewTalkDeck } from './crew-talk-deck.ts';
import { requireElement } from './dom.ts';
import { language, t } from './locale.ts';
import { portraitUrl } from './site.ts';

const PILOT_IDS = Object.keys(PILOTS) as PilotId[];
const COMMENT_MS = 3000;

export const crewCommentaryMarkup = `
  <section id="dossier-talk" class="dossier-talk" aria-labelledby="dossier-talk-title">
    <div class="dossier-talk-head">
      <h3 id="dossier-talk-title">${t('dossier.shitTalk')}</h3>
      <button id="dossier-rotation" class="text-button" type="button" aria-controls="dossier-quote"></button>
    </div>
    <button id="dossier-quote" class="dossier-quote" type="button" aria-label="${t('dossier.nextComment')}"
        aria-describedby="dossier-speaker-name dossier-line">
      <img id="dossier-speaker-portrait" alt="" width="48" height="48" decoding="async">
      <span class="dossier-quote-copy" aria-live="off" aria-atomic="true" id="dossier-quote-copy">
        <strong id="dossier-speaker-name"></strong>
        <span id="dossier-line"></span>
      </span>
      <span class="dossier-next" aria-hidden="true">${t('dossier.nextComment')} <b>→</b></span>
      <span class="dossier-timer" aria-hidden="true"><span id="dossier-progress"></span></span>
    </button>
  </section>`;

export class CrewCommentary {
  private readonly deck = new CrewTalkDeck(Math.random, language);
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly quote: HTMLButtonElement;
  private readonly copy: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly speakerName: HTMLElement;
  private readonly line: HTMLElement;
  private readonly progress: HTMLElement;
  private readonly rotation: HTMLButtonElement;
  private subject?: PilotId;
  private speakers: PilotId[] = [];
  private nextSpeaker = 0;
  private rotating = !this.reducedMotion.matches;
  private hovering = false;
  private timer?: Animation;

  constructor(root: HTMLElement) {
    this.quote = requireElement(root, '#dossier-quote', HTMLButtonElement);
    this.copy = requireElement(root, '#dossier-quote-copy');
    this.portrait = requireElement(root, '#dossier-speaker-portrait', HTMLImageElement);
    this.speakerName = requireElement(root, '#dossier-speaker-name');
    this.line = requireElement(root, '#dossier-line');
    this.progress = requireElement(root, '#dossier-progress');
    this.rotation = requireElement(root, '#dossier-rotation', HTMLButtonElement);
    this.quote.addEventListener('click', () => { this.advance(); });
    this.quote.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      this.hovering = true;
      this.updateRotation();
    });
    this.quote.addEventListener('pointerleave', () => {
      this.hovering = false;
      this.updateRotation();
    });
    this.quote.addEventListener('focus', () => {
      if (!this.quote.matches(':focus-visible')) return;
      this.rotating = false;
      this.updateRotation();
    });
    this.rotation.addEventListener('click', () => {
      this.rotating = !this.rotating;
      this.updateRotation();
    });
    this.reducedMotion.addEventListener('change', event => {
      if (!event.matches) return;
      this.rotating = false;
      this.updateRotation();
    });
    document.addEventListener('visibilitychange', () => { this.updateRotation(); });
  }

  show(subject: PilotId): void {
    this.subject = subject;
    this.speakers = PILOT_IDS.filter(pilot => pilot !== subject);
    this.nextSpeaker = integer(Math.random, 0, this.speakers.length - 1);
    this.advance();
  }

  hide(): void {
    this.subject = undefined;
    this.hovering = false;
    this.timer?.cancel();
    this.timer = undefined;
  }

  private advance(): void {
    if (!this.subject) return;
    const speaker = this.speakers[this.nextSpeaker];
    const line = this.deck.draw(speaker, this.subject);
    if (!line) return;
    this.nextSpeaker = (this.nextSpeaker + 1) % this.speakers.length;
    const { name, color } = PILOTS[speaker];
    this.quote.style.setProperty('--speaker-color', color);
    this.portrait.src = portraitUrl(speaker);
    this.speakerName.textContent = name;
    this.line.textContent = line;

    // The animation is the timer, so reading pauses hold the visible bar and the next switch together.
    this.timer?.cancel();
    const timer = this.progress.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: COMMENT_MS, fill: 'both',
    });
    timer.onfinish = () => { if (this.timer === timer) this.advance(); };
    this.timer = timer;
    this.updateRotation();
  }

  private updateRotation(): void {
    const playing = Boolean(this.subject) && this.rotating && !this.hovering && !document.hidden;
    if (playing) this.timer?.play();
    else this.timer?.pause();
    this.rotation.textContent = t(this.rotating ? 'dossier.pauseComments' : 'dossier.playComments');
    this.copy.setAttribute('aria-live', playing ? 'off' : 'polite');
  }
}
