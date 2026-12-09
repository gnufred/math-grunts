import { requireElement } from './dom.ts';
import { keyShortcuts } from './control-guide.ts';
import { percentLabel, t } from './locale.ts';
import { bindSoundVolume } from './sound-preferences.ts';
import type { SoundChannel } from './sound-preferences.ts';

const sliders = [
  { channel: 'music', label: 'audio.music' },
  { channel: 'effects', label: 'audio.effects' },
] as const;

export const soundSettingsMarkup = `
  <dialog id="sound-settings" class="sound-settings heavy-panel" aria-labelledby="sound-settings-title">
    <header class="sound-settings-header">
      <h2 id="sound-settings-title">${t('audio.label')}</h2>
      <button type="button" class="text-button" data-action="close-sound-settings"
        aria-keyshortcuts="${keyShortcuts('back')}">${t('common.close')}</button>
    </header>
    ${sliders.map(({ channel, label }) => `
      <label class="sound-slider" for="sound-${channel}">
        <span>${t(label)}</span>
        <span id="sound-${channel}-level" class="sound-level" aria-hidden="true"></span>
        <input type="range" id="sound-${channel}" min="0" max="100" step="1"${channel === 'music' ? ' autofocus' : ''}>
      </label>`).join('')}
  </dialog>`;

export function bindSoundSettings(dialog: HTMLDialogElement, change: (channel: SoundChannel, level: number) => void): void {
  for (const { channel } of sliders) {
    const slider = requireElement(dialog, `#sound-${channel}`, HTMLInputElement);
    const readout = requireElement(dialog, `#sound-${channel}-level`);
    bindSoundVolume(channel, slider, level => {
      const percent = percentLabel(level);
      readout.textContent = percent;
      slider.setAttribute('aria-valuetext', percent);
      change(channel, level);
    });
  }
}
