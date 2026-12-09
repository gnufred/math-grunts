import { clamp } from '../shared/model.ts';

const channels = {
  music: { key: 'math-grunts:music-volume', defaultVolume: 0.70 },
  effects: { key: 'math-grunts:effects-volume', defaultVolume: 1 },
} as const;

export type SoundChannel = keyof typeof channels;

export function soundVolume(channel: SoundChannel, fallback: number = channels[channel].defaultVolume): number {
  try {
    const saved = localStorage.getItem(channels[channel].key);
    if (saved !== null && Number.isFinite(Number(saved))) return clamp(Number(saved), 0, 1);
  } catch { /* The mixer also works without browser storage. */ }
  return fallback;
}

function saveSoundVolume(channel: SoundChannel, volume: number): void {
  try { localStorage.setItem(channels[channel].key, String(volume)); }
  catch { /* The live mixer retains the level for this page. */ }
}

export function bindSoundVolume(channel: SoundChannel, slider: HTMLInputElement, change: (volume: number) => void): void {
  let volume = soundVolume(channel);
  const display = () => {
    slider.valueAsNumber = Math.round(volume * 100);
    change(volume);
  };
  display();
  slider.addEventListener('input', () => {
    volume = slider.valueAsNumber / 100;
    saveSoundVolume(channel, volume);
    change(volume);
  });
  window.addEventListener('pageshow', () => {
    // History navigation can restore an old slider position after pageshow.
    requestAnimationFrame(() => {
      volume = soundVolume(channel, volume);
      display();
    });
  });
}
