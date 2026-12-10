import { PILOTS } from '../shared/model.ts';
import type { StoryLine } from '../shared/model.ts';
import { requireElement } from './dom.ts';
import { storyText } from './locale.ts';
import { portraitUrl } from './site.ts';

const REACTION_MS = 3500;

interface Reaction {
  line: StoryLine;
  report: string;
}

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
  private readonly queue: Reaction[] = [];
  private active?: Reaction;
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

  frame(now: number, keepLast: boolean, radio?: StoryLine): void {
    if (now >= this.until) {
      const next = this.queue.shift();
      this.active = next ?? (keepLast ? this.active : undefined);
      this.until = next ? now + REACTION_MS : 0;
    }
    // Live flyby and approach chatter belong to the current snapshot.
    // They never wait in the reaction queue and play over a later room.
    this.render(this.active?.line ?? radio, this.active?.report ?? '');
  }

  private render(line: StoryLine | undefined, report: string): void {
    const hidden = !line;
    if (this.root.hidden !== hidden) this.root.hidden = hidden;
    if (!line) return;
    const { speaker } = line;
    const name = PILOTS[speaker].name;
    if (this.speaker.textContent !== name) {
      this.root.style.setProperty('--speaker', PILOTS[speaker].color);
      this.portrait.src = portraitUrl(speaker);
      this.speaker.textContent = name;
    }
    if (this.report.textContent !== report) this.report.textContent = report;
    const message = storyText(line);
    if (this.message.textContent !== message) this.message.textContent = message;
  }

  clear(): void {
    this.queue.length = 0;
    this.active = undefined;
    this.until = 0;
    this.root.hidden = true;
  }
}
