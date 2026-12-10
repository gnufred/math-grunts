import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXCHANGES, getExchange, JOBS } from '../src/game/story.ts';
import type { StoryBeat } from '../src/game/story.ts';
import { CREW_DOSSIERS } from '../src/game/story/crew-dossiers.ts';
import { CREW_LOSS_REACTIONS, EJECTION_REACTIONS } from '../src/game/story/crew-loss.ts';
import { moonCargoCallback } from '../src/game/story/boss.ts';
import { earthMidpoint } from '../src/game/story/earth.ts';
import { bombReaction } from '../src/game/story/math-bomb.ts';
import { EASTER_EGGS, getEasterEgg } from '../src/game/story/easter-eggs.ts';
import { BOSS_ARRIVALS, BOSS_VENTS } from '../src/game/story/encounter-bosses.ts';
import { PILOTS } from '../src/shared/model.ts';
import type { Route } from '../src/shared/model.ts';

const routesAtBeat: Record<StoryBeat, readonly (Route | null)[]> = {
  launch: [null], salvage: ['bypass', 'pressure'], boss: ['bypass', 'pressure'], exit: ['bypass', 'pressure'],
};

void test('shuffled story batches keep the chosen contract and its payoff through both routes', () => {
  for (const beat of Object.keys(routesAtBeat) as StoryBeat[]) {
    const options = EXCHANGES[beat];
    for (const route of routesAtBeat[beat]) {
      for (const job of JOBS) {
        const distinctExchanges = new Set<string>();
        const distinctFrenchExchanges = new Set<string>();
        for (const index of options.keys()) {
          const scene = getExchange(beat, job, route, () => (index + 0.5) / options.length);
          const cue = `${job.label}, ${beat}, ${route ?? 'no route'}, exchange ${index + 1}`;
          const text = scene.map(card => card.text).join('\n');
          const french = scene.map(card => card.textFr).join('\n');

          assert.ok(scene.length >= 2 && scene.length <= 4, cue);
          assert.ok(scene.every(card => card.text.trim() && card.textFr.trim() && Object.hasOwn(PILOTS, card.speaker)), cue);
          if (beat === 'launch' || beat === 'boss' || beat === 'exit') {
            assert.ok(text.includes(job.cargo), cue);
            assert.ok(french.includes(job.fr.cargo), cue);
          }
          if (beat === 'salvage') {
            assert.ok(text.includes(job.fraud), cue);
            assert.ok(french.includes(job.fr.fraud), cue);
          }
          if (beat === 'exit') {
            assert.ok(scene.some(card => card.speaker === job.payoff.speaker &&
              card.text === job.payoff.text && card.textFr === job.payoff.textFr), cue);
          }
          distinctExchanges.add(text);
          distinctFrenchExchanges.add(french);
        }
        assert.equal(distinctExchanges.size, options.length, `${beat} for ${job.label} on ${route ?? 'no route'}`);
        assert.equal(distinctFrenchExchanges.size, options.length, `${beat} for ${job.fr.label} on ${route ?? 'no route'}`);
      }
    }
  }
});

void test('each easter egg catalogue draws complete exchanges with the same speaker order', () => {
  for (const [index, deck] of EASTER_EGGS.entries()) {
    const english = Object.values(deck.en);
    const french = Object.values(deck.fr);
    assert.ok(english.length && french.length);
    for (let variant = 0; variant < Math.max(english.length, french.length); variant++) {
      const en = variant % english.length;
      const fr = (variant + 1) % french.length;
      const draws = [(index + 0.5) / EASTER_EGGS.length, (en + 0.5) / english.length, (fr + 0.5) / french.length];
      let next = 0;
      const scene = getEasterEgg(() => draws[next++]);
      assert.deepEqual(scene.map(card => card.speaker), deck.speakers);
      assert.deepEqual(scene.map(card => card.text), english[en]);
      assert.deepEqual(scene.map(card => card.textFr), french[fr]);
      assert.ok(scene.every(card => card.text.trim() && card.textFr.trim() && card.text !== card.textFr));
    }
  }
});

void test('all job cards, dossiers, and standalone radio calls have complete bilingual copy', () => {
  for (const job of JOBS) {
    for (const field of ['label', 'cargo', 'fraud'] as const) {
      assert.ok(job[field].trim() && job.fr[field].trim(), `${job.label} · ${field}`);
    }
  }
  for (const [pilot, dossier] of Object.entries(CREW_DOSSIERS)) {
    for (const field of ['pronouns', 'story'] as const) {
      assert.ok(dossier[field].trim() && dossier.fr[field].trim(), `${pilot} · ${field}`);
    }
  }
  const calls = [...CREW_LOSS_REACTIONS, ...EJECTION_REACTIONS, ...Object.values(BOSS_ARRIVALS).flat(), ...BOSS_VENTS];
  for (const { speaker, text, textFr } of calls) {
    assert.ok(text.trim() && textFr.trim(), `${speaker} · ${text}`);
  }
});

void test('the campaign variations preserve the cargo and the orbital command source in both languages', () => {
  for (const job of JOBS) for (const draw of [0, 0.25, 0.5, 0.75]) {
    const callback = moonCargoCallback(job, () => draw);
    assert.ok(callback.text.includes(job.cargo));
    assert.ok(callback.textFr.includes(job.fr.cargo));
  }
  for (const miniboss of ['number-nerd', 'array-marshal'] as const) {
    for (const draw of [0, 0.75]) {
      const [evidence, source, order] = earthMidpoint(miniboss, () => draw);
      assert.match(evidence.text, miniboss === 'number-nerd' ? /quiz|buzzer/ : /panel/i);
      assert.equal(source.speaker, 'general');
      assert.match(source.text, /still taking orders.*Elon’s ship/);
      assert.match(source.textFr, /toujours des ordres.*vaisseau d’Elon/);
      assert.equal(order.speaker, 'vesper');
    }
  }
});

void test('bomb praise about wreckage requires a destroyed wave', () => {
  const intact = new Set<string>();
  const destroyed = new Set<string>();
  for (let index = 0; index < 24; index++) {
    const draw = () => index / 24;
    const damaged = bombReaction('vesper', 'hit', draw);
    const wrecked = bombReaction('vesper', 'destroyed', draw);
    intact.add(damaged.text);
    destroyed.add(wrecked.text);
    assert.notEqual(wrecked.speaker, 'vesper');
    assert.ok(damaged.textFr && wrecked.textFr);
  }
  assert.ok(![...intact].some(text => /aerosol|pieces|little parts/.test(text)));
  assert.ok([...destroyed].some(text => text.includes('aerosol')));
});
