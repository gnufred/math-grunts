import type { Language } from '../language.ts';
import { en } from './en.ts';
import type { MessageCatalog, MessageKey } from './en.ts';
import { fr } from './fr.ts';

export const catalogs = { en, fr } satisfies Record<Language, MessageCatalog>;

type Placeholder<Text extends string> = Text extends `${string}{${infer Name}}${infer Rest}` ? Name | Placeholder<Rest> : never;
type Variables<Key extends MessageKey> = Placeholder<(typeof en)[Key]>;
type FormatValue = string | number;

export type PlainMessageKey = {
  [Key in MessageKey]: [Variables<Key>] extends [never] ? Key : never
}[MessageKey];

type InterpolatedMessageKey = Exclude<MessageKey, PlainMessageKey>;

export const placeholderPattern = /\{(\w+)\}/gu;

export function createTranslator(catalog: MessageCatalog) {
  function translate(key: PlainMessageKey): string;
  function translate<Key extends InterpolatedMessageKey>(key: Key, values: Readonly<Record<Variables<NoInfer<Key>>, FormatValue>>): string;
  function translate(key: MessageKey, values?: Readonly<Partial<Record<string, FormatValue>>>): string {
    if (!Object.hasOwn(catalog, key)) throw new Error(`Missing translation for ${key}`);
    const text = catalog[key];
    if (!values) return text;
    return text.replace(placeholderPattern, (_, name: string) => {
      const value = values[name];
      if (value === undefined) throw new Error(`Missing translation parameter {${name}} for ${key}`);
      return String(value);
    });
  }
  return translate;
}
