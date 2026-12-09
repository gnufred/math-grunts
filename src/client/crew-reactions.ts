import { PILOTS } from '../shared/model.ts';
import type { StoryLine } from '../shared/model.ts';
import { requireElement } from './dom.ts';
import { storyText } from './locale.ts';
import { portraitUrl } from './site.ts';

const REACTION_MS = 3500;

export const crewReactionMarkup = `
  <aside id="crew-reaction" class="crew-reaction heavy-panel" role="status" aria-atomic="true" hidden>
    <img alt="">
    <div>
      <header><strong></strong><span></span></header>
      <p></p>
    </div>
  </aside>`;

export class CrewReactions {
  private readonly root: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly speaker: HTMLElement;
  private readonly report: HTMLElement;
  private readonly message: HTMLElement;
  private readonly queue: { line: StoryLine; report: string }[] = [];
  private until = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.portrait = requireElement(root, 'img', HTMLImageElement);
    this.speaker = requireElement(root, 'strong');
    this.report = requireElement(root, 'header span');
    this.message = requireElement(root, 'p');
  }

  enqueue(line: StoryLine, report: string): void {
    this.queue.push({ line, report });
  }

  interject(line: StoryLine, report: string): void {
    this.queue.unshift({ line, report });
    this.until = 0;
  }

  frame(now: number, keepLast: boolean): void {
    if (now < this.until || (this.queue.length === 0 && (this.root.hidden || keepLast))) return;
    const next = this.queue.shift();
    this.root.hidden = !next;
    if (!next) return;
    const { speaker } = next.line;
    this.root.style.setProperty('--speaker', PILOTS[speaker].color);
    this.portrait.src = portraitUrl(speaker);
    this.speaker.textContent = PILOTS[speaker].name;
    this.report.textContent = next.report;
    this.message.textContent = storyText(next.line);
    this.until = now + REACTION_MS;
  }

  clear(): void {
    this.queue.length = 0;
    this.until = 0;
    this.root.hidden = true;
  }
}
