import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crewModeInputs, currentCrewMode } from '../src/client/crew-mode.ts';
import { GameSession } from '../src/game/session.ts';

function chooseMode(game: GameSession, id: string, mode: string): void {
  const inputs = crewModeInputs(game.snapshot(id), mode);
  assert.ok(inputs.length);
  for (const input of inputs) assert.equal(game.command(id, input), undefined);
  assert.equal(currentCrewMode(game.snapshot(id)), mode);
}

void test('the mode picker honors a separate host and route leader', () => {
  const game = new GameSession({ code: 'ABC234' });
  game.addPlayer('host');
  game.addPlayer('leader');
  assert.equal(game.command('host', { type: 'pilot', pilot: 'molt' }), undefined);
  assert.equal(game.command('leader', { type: 'pilot', pilot: 'vesper' }), undefined);

  assert.deepEqual(crewModeInputs(game.snapshot('host'), 'race'), []);
  assert.deepEqual(crewModeInputs(game.snapshot('leader'), 'fast-math'), []);
  chooseMode(game, 'leader', 'race');
  chooseMode(game, 'host', 'fast-math');

  assert.deepEqual(crewModeInputs(game.snapshot('leader'), 'race'), []);
  assert.deepEqual(crewModeInputs(game.snapshot('host'), 'mixed'), []);
  chooseMode(game, 'host', 'race');
  chooseMode(game, 'leader', 'side-shooter');
});

void test('a solo pilot can move from Fast Math directly to any salvage format', () => {
  const game = new GameSession();
  game.addPlayer('solo');
  chooseMode(game, 'solo', 'fast-math');
  chooseMode(game, 'solo', 'side-shooter');
  assert.deepEqual(crewModeInputs(game.snapshot('solo'), 'side-shooter'), []);
  assert.deepEqual(crewModeInputs(game.snapshot('solo'), 'unknown'), []);
});
