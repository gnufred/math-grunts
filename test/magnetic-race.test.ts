import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Difficulty } from '../src/game/difficulty.ts';
import { MagneticRace, magneticObstacles } from '../src/game/magnetic-race.ts';
import { angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_FINISH, MAGNETIC_START } from '../src/shared/magnetic-track.ts';
import type { MagneticControls } from '../src/shared/magnetic-track.ts';
import { clamp } from '../src/shared/model.ts';

const lineUp = (...ids: string[]) => ids.map(id => ({ id, roll: 0 }));

test('the route grades keep earlier magnetic plates and make later layouts tighter', () => {
  const grades: Difficulty[] = [1, 2, 3, 4, 5];
  const layouts = grades.map(grade => magneticObstacles(grade, () => 0.75));
  assert.deepEqual(layouts.map(layout => layout.length), [2, 3, 5, 6, 7]);
  assert.deepEqual(layouts.map(layout => layout.filter(plate => plate.slotHalfArc !== undefined).length), [0, 0, 0, 1, 2]);
  for (const [index, layout] of layouts.slice(0, -1).entries()) {
    for (const plate of layout) {
      const after = layouts[index + 1].find(candidate => candidate.distance === plate.distance);
      assert.equal(after?.angle, plate.angle);
      assert.ok(after.halfArc > plate.halfArc);
    }
  }
});

test('a swept magnetic impact catches the wrapped angle once and slows only that ship', () => {
  const race = new MagneticRace(lineUp('pilot', 'wing'), [
    { distance: MAGNETIC_START + 72, angle: -Math.PI + 0.06, halfArc: 0.2 },
  ]);
  const orbit = { turn: 1, throttle: -1 };
  const drivers = new Map([['pilot', orbit], ['wing', { turn: 0, throttle: 0 }]]);
  const hits: string[] = [];
  const step = (delta: number) => race.advance(delta, drivers, id => hits.push(id));
  step(MAGNETIC_ENTRY_SECONDS + 1.28);
  assert.ok(race.view().racers[0].angle > 3 && race.view().racers[0].angle < Math.PI);
  orbit.turn = 0;
  for (let frame = 0; frame < 20 && hits.length === 0; frame++) step(0.12);
  assert.deepEqual(hits, ['pilot']);
  const [pilot, wing] = race.view().racers;
  assert.ok(pilot.penalty > 0 && pilot.speed < 23);
  assert.equal(wing.penalty, 0);
  step(1.2);
  assert.deepEqual(hits, ['pilot']);
  assert.equal(race.view().racers[0].penalty, 0);
});

test('mirrored sprint slots pass both rolls at full boost and catch a ship leveling inside the gap', () => {
  const ids = ['left', 'right', 'flat', 'early-release'];
  for (const [grade, mirror] of [[4, 0.25], [5, 0.75]] as const) {
    const slot = magneticObstacles(grade, () => mirror).findLast(plate => plate.slotHalfArc !== undefined)!;
    const race = new MagneticRace(lineUp(...ids), [slot]);
    const drivers = new Map<string, MagneticControls>();
    const hits: string[] = [];
    race.advance(MAGNETIC_ENTRY_SECONDS, drivers, () => assert.fail('Unexpected contact on the starting grid.'));
    for (let frame = 0; frame < 360 && race.phase === 'racing'; frame++) {
      for (const racer of race.view().racers) {
        const roll = racer.id === 'left' ? -1 :
          racer.id === 'right' || (racer.id === 'early-release' && racer.distance < slot.distance - 3.85) ? 1 : 0;
        const turn = clamp(angleBetween(racer.angle, slot.angle) * 32, -1, 1);
        drivers.set(racer.id, { turn, throttle: 1, roll });
      }
      race.advance(1 / 60, drivers, id => hits.push(id));
    }
    assert.deepEqual(hits.toSorted(), ['early-release', 'flat']);
    const { phase, racers, standings } = race.view();
    assert.equal(phase, 'regroup');
    assert.deepEqual(standings.filter(row => row.place === 1).map(row => row.id), ['left', 'right']);
    assert.ok(racers[0].roll > 1.4 && racers[1].roll < -1.4);
    race.advance(0.25, drivers, () => assert.fail('No hits during regroup.'));
    assert.ok(race.view().racers.every(racer => racer.roll === 0));
  }
});

test('crossing the finish in the same tick ranks by the first crossing and preserves a dead heat', () => {
  for (const throttle of [0.998, 1]) {
    const race = new MagneticRace(lineUp('first-seat', 'second-seat'), []);
    const drivers = new Map([['first-seat', { turn: 0, throttle }], ['second-seat', { turn: 0, throttle: 1 }]]);
    race.advance(MAGNETIC_ENTRY_SECONDS + 5.5, drivers, () => assert.fail('Unexpected contact.'));
    assert.equal(race.phase, 'racing');
    race.advance(0.2, drivers, () => assert.fail('Unexpected contact.'));
    const { phase, standings } = race.view();
    assert.equal(phase, 'regroup');
    assert.ok(Math.abs(standings[0].distance - MAGNETIC_FINISH) < 1e-8);
    assert.ok(standings[0].distance - standings[1].distance < 0.3);
    assert.deepEqual(standings.map(row => [row.id, row.place]), throttle === 1 ?
      [['first-seat', 1], ['second-seat', 1]] : [['second-seat', 1], ['first-seat', 2]]);
  }
});
