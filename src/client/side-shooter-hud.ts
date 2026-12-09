import type { Snapshot } from '../shared/model.ts';
import { SIDE_SECONDS, SIDE_TURN_SECONDS } from '../shared/side-shooter.ts';
import { requireElement } from './dom.ts';

export const sideShooterHudMarkup = `
  <section id="side-hud" class="side-hud heavy-panel" aria-label="Side-view blaster" hidden>
    <div class="side-head">
      <strong id="side-status" role="status"></strong>
      <span id="side-kills"></span>
      <span id="side-time"></span>
    </div>
    <progress id="side-progress" aria-label="Gallery progress" max="${SIDE_SECONDS}" value="0"></progress>
    <div class="side-controls">
      <span class="side-key-label"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Steer</span>
      <span class="side-key-label"><kbd>Space</kbd> Hold to fire</span>
      <span>Fly through blue orbs to repair</span>
    </div>
  </section>`;

export class SideShooterHud {
  private readonly root: HTMLElement;
  private readonly status: HTMLElement;
  private readonly kills: HTMLElement;
  private readonly time: HTMLElement;
  private readonly progress: HTMLProgressElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.status = requireElement(root, '#side-status');
    this.kills = requireElement(root, '#side-kills');
    this.time = requireElement(root, '#side-time');
    this.progress = requireElement(root, '#side-progress', HTMLProgressElement);
  }

  render(state: Snapshot | null): void {
    const side = state?.phase === 'flying' && state.sideShooter;
    this.root.hidden = !side;
    if (!side || !state.stage) return;
    const { age } = state.stage;
    const alive = state.players.some(pilot => pilot.id === state.selfId && pilot.shield > 0);
    const closing = age >= SIDE_SECONDS - SIDE_TURN_SECONDS;
    const status = !alive ? 'Watching patrol' : closing ? 'Returning to tunnel' :
      age < SIDE_TURN_SECONDS ? 'Entering blaster run' : 'Blaster live';
    const kills = `${side.kills} cleared`;
    const time = `${Math.ceil(SIDE_SECONDS - age)}s`;
    if (this.status.textContent !== status) this.status.textContent = status;
    if (this.kills.textContent !== kills) this.kills.textContent = kills;
    if (this.time.textContent !== time) this.time.textContent = time;
    this.progress.value = age;
  }
}
