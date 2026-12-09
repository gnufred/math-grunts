import type { Language } from '../shared/language.ts';
import { french } from './fr.ts';

const PREFERENCE = 'math-grunts:language';

function isLanguage(value: string | null): value is Language {
  return value === 'en' || value === 'fr';
}

const fromUrl = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('lang');

function savedLanguage(): Language {
  if (isLanguage(fromUrl)) return fromUrl;
  if (typeof window === 'undefined') return 'en';
  try { return localStorage.getItem(PREFERENCE) === 'fr' ? 'fr' : 'en'; } catch { return 'en'; }
}

export const language = savedLanguage();
export const languageQuery = isLanguage(fromUrl) ? `?lang=${fromUrl}` : '';
const quantities = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
const percentages = new Intl.NumberFormat(language, { style: 'percent' });

export function numberLabel(value: number): string {
  return quantities.format(value);
}

export function percentLabel(value: number): string {
  return percentages.format(value);
}

export function chooseLanguage(value: string): void {
  if (!isLanguage(value) || value === language) return;
  const url = new URL(location.href);
  try {
    localStorage.setItem(PREFERENCE, value);
    url.searchParams.delete('lang');
  } catch {
    url.searchParams.set('lang', value);
  }
  // The launch bay owns the preference. Reload both markup and labels before a run starts.
  if (url.href === location.href) location.reload();
  else location.replace(url);
}

export type Message = keyof typeof french;

// Snapshot labels and older room notices can arrive as preformatted English.
export function localize(text: string): string {
  return language === 'fr' && Object.hasOwn(french, text) ? french[text as Message] : text;
}

export function t(message: Message, values?: Partial<Record<string, string | number>>): string {
  const translated = language === 'fr' ? french[message] : message;
  if (!values) return translated;
  return translated.replace(/\{(\w+)\}/gu, (token, key: string) => {
    const value = values[key];
    return value === undefined ? token : String(value);
  });
}

export function secondsLabel(seconds: number, precision = 0): string {
  const number = seconds.toFixed(precision);
  return language === 'fr' ? `${number.replace('.', ',')}\u00a0s` : `${number}s`;
}

export function timecode(seconds: number): string {
  const centiseconds = Math.max(0, Math.floor(seconds * 100 + 1e-6));
  const minutes = Math.floor(centiseconds / 6000);
  const remaining = Math.floor(centiseconds / 100) % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}.${String(centiseconds % 100).padStart(2, '0')}`;
}
