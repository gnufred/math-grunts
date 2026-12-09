import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CrewTalkDeck } from '../src/client/crew-talk-deck.ts';
import { crewTalkAbout } from '../src/game/story/crew-talk.ts';
import { LANGUAGES } from '../src/shared/language.ts';
import { PILOTS } from '../src/shared/model.ts';
import type { PilotId } from '../src/shared/model.ts';
import { expectPresent } from './expect-present.ts';

for (const language of LANGUAGES) {
  void test(`dossier speakers draw ten unique lines per crewmate before reshuffling (${language})`, () => {
    const pilots = Object.keys(PILOTS) as PilotId[];
    const pairs = pilots.flatMap(speaker => pilots.filter(subject => subject !== speaker).map(subject => ({ speaker, subject })));
    const deck = new CrewTalkDeck(() => 0, language);
    const draws = new Map(pairs.map(pair => [pair, new Set<string>()]));
    const closingLines = new Map<(typeof pairs)[number], string>();
    const corpus = new Set<string>();

    for (let round = 0; round < 10; round++) {
      for (const pair of pairs) {
        const { speaker, subject } = pair;
        const line = expectPresent(deck.draw(speaker, subject), `${speaker} about ${subject} · ${language}`);
        assert.ok(line.trim() && crewTalkAbout(speaker, subject, language).includes(line));
        const seen = draws.get(pair);
        assert.ok(seen);
        assert.ok(!seen.has(line) && !corpus.has(line));
        seen.add(line);
        corpus.add(line);
        closingLines.set(pair, line);
      }
    }
    assert.equal(corpus.size, 120);
    for (const pair of pairs) {
      const { speaker, subject } = pair;
      const first = deck.draw(speaker, subject);
      assert.ok(first && first !== closingLines.get(pair));
      const nextCycle = [first, ...Array.from({ length: 9 }, () => deck.draw(speaker, subject))];
      assert.deepEqual(new Set(nextCycle), draws.get(pair));
    }
    for (const pilot of pilots) assert.equal(deck.draw(pilot, pilot), undefined);
  });
}
