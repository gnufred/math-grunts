import { isLanguage } from '../shared/language.ts';
import type { Language } from '../shared/language.ts';
import { catalogs, createTranslator } from '../shared/i18n/translate.ts';
import { keyForWireText } from '../shared/i18n/wire-text.ts';
import type { DialogueView } from '../shared/model.ts';

const PREFERENCE = 'math-grunts:language';

const fromUrl = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('lang');

function savedLanguage(): Language {
  if (isLanguage(fromUrl)) return fromUrl;
  if (typeof window === 'undefined') return 'en';
  try {
    const preference = localStorage.getItem(PREFERENCE);
    return isLanguage(preference) ? preference : 'en';
  } catch { return 'en'; }
}

export const language = savedLanguage();
export const languageQuery = isLanguage(fromUrl) ? `?lang=${fromUrl}` : '';
export const t = createTranslator(catalogs[language]);
const quantities = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
const quizChoices = new Intl.NumberFormat(language, { maximumFractionDigits: 3 });
const percentages = new Intl.NumberFormat(language, { style: 'percent' });
const plurals = new Intl.PluralRules(language);
const durationFormats = new Map<number, Intl.NumberFormat>();
type DialogueText = Pick<DialogueView, 'text' | 'textFr'>;
const dialogueField = { en: 'text', fr: 'textFr' } as const satisfies Record<Language, keyof DialogueText>;

export function numberLabel(value: number): string {
  return quantities.format(value);
}

export function quizChoiceLabel(value: number): string {
  return quizChoices.format(value);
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

export function wireLabel(text: string): string {
  const key = keyForWireText(text);
  return key ? t(key) : text;
}

export function storyText(line: DialogueText): string {
  return line[dialogueField[language]] ?? line.text;
}

export function singular(count: number): boolean {
  return plurals.select(count) === 'one';
}

export function secondsLabel(seconds: number, precision = 0): string {
  let format = durationFormats.get(precision);
  if (!format) {
    format = new Intl.NumberFormat(language, { useGrouping: false, minimumFractionDigits: precision, maximumFractionDigits: precision });
    durationFormats.set(precision, format);
  }
  return t('format.seconds', { value: format.format(seconds) });
}

export function timecode(seconds: number): string {
  const centiseconds = Math.max(0, Math.floor(seconds * 100 + 1e-6));
  const minutes = Math.floor(centiseconds / 6000);
  const remaining = Math.floor(centiseconds / 100) % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}.${String(centiseconds % 100).padStart(2, '0')}`;
}
