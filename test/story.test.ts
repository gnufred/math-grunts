import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXCHANGES, getExchange, JOBS } from '../src/game/story.ts';
import type { StoryBeat } from '../src/game/story.ts';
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
