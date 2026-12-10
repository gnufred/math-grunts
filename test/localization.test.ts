import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planContract } from '../src/game/course.ts';
import { planJunction } from '../src/game/navigation-rooms.ts';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { LESSONS } from '../src/game/math-curriculum.ts';
import { weaponLesson } from '../src/game/weapon-curriculum.ts';
import { WEAPON_LEVELS, WEAPON_ORDER } from '../src/shared/weapons.ts';
import { seededRandom } from '../src/game/random.ts';
import type { MessageCatalog, MessageKey } from '../src/shared/i18n/en.ts';
import { catalogs, createTranslator, placeholderPattern } from '../src/shared/i18n/translate.ts';
import { keyForWireText, wireText, wireTextKeys } from '../src/shared/i18n/wire-text.ts';
import { LANGUAGES } from '../src/shared/language.ts';
import { expectPresent } from './expect-present.ts';

const placeholders = (message: string) => [...message.matchAll(placeholderPattern)].map(match => match[1]).sort();

void test('every supported locale has the full catalog, with non-blank text and matching placeholders', () => {
  const keys = (Object.keys(catalogs.en) as MessageKey[]).sort();
  assert.deepEqual(Object.keys(catalogs).sort(), [...LANGUAGES].sort());
  for (const locale of LANGUAGES) {
    const translated: Partial<MessageCatalog> = catalogs[locale];
    assert.deepEqual(Object.keys(translated).sort(), keys, `Message IDs for ${locale}`);
    for (const id of keys) {
      const text = expectPresent(translated[id], `Missing translation for ${locale}:${id}`);
      assert.ok(text.trim(), `Empty translation for ${locale}:${id}`);
      assert.doesNotMatch(text.replace(placeholderPattern, ''), /[{}]/u, `Malformed placeholder for ${locale}:${id}`);
      assert.deepEqual(placeholders(text), placeholders(catalogs.en[id]), `Placeholders for ${locale}:${id}`);
    }
  }
});

void test('named interpolation uses the selected locale, including braces in values and zero values', () => {
  const english = createTranslator(catalogs.en);
  const french = createTranslator(catalogs.fr);
  assert.equal(english('debrief.difficultyGrade', { grade: 4 }), 'Difficulty 4 of 5');
  assert.equal(french('debrief.difficultyGrade', { grade: 4 }), 'Difficulté 4 sur 5');
  assert.equal(french('repair.rebuiltMany', { count: 0 }), '0 vaisseaux réparés');
  assert.equal(french('review.submitted', { answer: '{answer}' }), 'Vous avez saisi {answer}.');
});

void test('wire text maps back to one message ID and covers every generated route and lesson', () => {
  for (const id of wireTextKeys) assert.equal(keyForWireText(wireText(id)), id, `Wire text for ${id}`);

  const random = seededRandom(42);
  for (const step of planContract(42)) {
    if ('label' in step) assert.ok(keyForWireText(step.label), step.label);
    if (step.kind !== 'fork') continue;
    for (const passage of Object.values(planJunction(step, 3, undefined, 42))) {
      assert.ok(keyForWireText(passage.travel.label), passage.travel.label);
    }
  }
  for (const { hazardLabel } of Object.values(DIFFICULTIES)) assert.ok(keyForWireText(hazardLabel), hazardLabel);

  const weapons = WEAPON_ORDER.flatMap(kind => WEAPON_LEVELS.map(level => weaponLesson({ kind, level })));
  const bossLessons = (['compound', 'moon'] as const).map(boss => weaponLesson({ kind: 'priority', level: boss === 'moon' ? 4 : 2 }, boss));
  const french = createTranslator(catalogs.fr);
  for (const lesson of [...LESSONS, ...weapons, ...bossLessons]) {
    assert.ok(keyForWireText(lesson.label), lesson.label);
    for (let correct = 0; correct < 4; correct++) {
      const { hint } = lesson.generate(random, correct);
      const id = expectPresent(keyForWireText(hint), hint);
      assert.ok(french(id).trim(), id);
    }
  }
});
