import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Difficulty } from '../src/game/difficulty.ts';
import { MagneticRace, magneticObstacles } from '../src/game/magnetic-race.ts';
import { angleBetween, MAGNETIC_ENTRY_SECONDS, MAGNETIC_FINISH, MAGNETIC_SPEED, MAGNETIC_START } from '../src/shared/magnetic-track.ts';
import type { MagneticControls } from '../src/shared/magnetic-track.ts';
import { clamp } from '../src/shared/model.ts';
import type { SprintSpider } from '../src/shared/sprint-spider.ts';

const lineUp = (...ids: string[]) => ids.map(id => ({ id, roll: 0, inSpacesuit: false }));

void test('the route grades keep earlier magnetic plates and make later layouts tighter', () => {
  const grades: Difficulty[] = [1, 2, 3, 4, 5];
  const startingLines = new Set<number>();
  for (const roll of [0.15, 0.52, 0.75]) {
    const layouts = grades.map(grade => magneticObstacles(grade, () => roll));
    startingLines.add(layouts[0][0].distance);
    assert.deepEqual(layouts.map(layout => layout.filter(obstacle => obstacle.kind !== 'mine').length), [2, 3, 5, 6, 7]);
    assert.deepEqual(layouts.map(layout => layout.filter(obstacle => obstacle.kind === 'mine').length), [0, 0, 0, 0, 3]);
    assert.deepEqual(layouts.map(layout => layout.filter(plate => plate.slotHalfArc !== undefined).length), [0, 0, 0, 1, 2]);
    assert.ok(layouts[0].every(plate => Math.abs(plate.angle) > plate.halfArc + 1.0));
    for (const [index, layout] of layouts.slice(0, -1).entries()) {
      for (const plate of layout) {
        const after = layouts[index + 1].find(candidate => candidate.distance === plate.distance);
        assert.equal(after?.angle, plate.angle);
        assert.ok(after.halfArc > plate.halfArc);
      }
    }
  }
  assert.equal(startingLines.size, 3);
});

void test('a large sprint tick still destroys both pilots who touch one mine together and stops a wipe at contact', () => {
  const race = new MagneticRace(lineUp('one', 'two'), [
    { kind: 'mine', distance: MAGNETIC_START + 55, angle: -0.255, halfArc: 0.175 },
  ]);
  const drivers = new Map([
    ['one', { turn: 0, throttle: 1 }], ['two', { turn: 0, throttle: 1 }],
  ]);
  const losses: { id: string; at: number }[] = [];
  const spent = race.advance(20, drivers, () => assert.fail('A mine is not a speed penalty.'),
    (id, at) => {
      losses.push({ id, at });
      return false;
    });
  assert.deepEqual(losses.map(loss => loss.id), ['one', 'two']);
  assert.equal(losses[0].at, losses[1].at);
  assert.ok(Math.abs(spent - losses[0].at) < 1e-8);
  assert.ok(spent < 3);
  assert.deepEqual(race.view().standings, []);
});

void test('a swept magnetic impact catches the wrapped angle once and slows only that ship', () => {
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

void test('a moving spider claw slows one racer while the clear lane can collect its cell in the same sprint', () => {
  const spider: SprintSpider = {
    distance: 134, angle: Math.PI, cell: { distance: 180, angle: -0.51 },
    legs: [{ distance: 132, angle: 0.08, swing: 0.11, halfArc: 0.17, offset: 0 }],
  };
  const race = new MagneticRace(lineUp('clipped', 'clear'), [], spider);
  const drivers = new Map([
    ['clipped', { turn: 0, throttle: 1 }],
    ['clear', { turn: 0, throttle: 1 }],
  ]);
  const strikes: string[] = [];
  const cells: string[] = [];
  race.advance(9, drivers, (id, _opponent, boss) => {
    assert.equal(boss, 'spider');
    strikes.push(id);
  }, () => assert.fail('A claw is a slowdown.'), id => cells.push(id));
  assert.deepEqual(strikes, ['clipped']);
  assert.deepEqual(cells, ['clear']);
  assert.equal(race.phase, 'regroup');
  assert.equal(race.view().standings[0].id, 'clear');
});

void test('mirrored sprint slots pass both rolls at full boost and catch a ship leveling inside the gap', () => {
  for (const [grade, mirror] of [[4, 0.25], [5, 0.75]] as const) {
    const slot = magneticObstacles(grade, () => mirror).findLast(plate => plate.slotHalfArc !== undefined);
    assert.ok(slot);
    for (const mode of ['left', 'right', 'flat', 'early-release'] as const) {
      const race: MagneticRace = new MagneticRace(lineUp('pilot'), [slot]);
      const controls: MagneticControls = { turn: 0, throttle: 1 };
      const drivers = new Map([['pilot', controls]]);
      const hits: string[] = [];
      race.advance(MAGNETIC_ENTRY_SECONDS, drivers, () => assert.fail('Unexpected contact on the starting grid.'));
      for (let frame = 0; frame < 420 && race.phase === 'racing'; frame++) {
        const [racer] = race.view().racers;
        const roll = mode === 'left' ? -1 :
          mode === 'right' || (mode === 'early-release' && racer.distance < slot.distance - 3.85) ? 1 : 0;
        const turn = clamp(angleBetween(racer.angle, slot.angle) * 32, -1, 1);
        Object.assign(controls, { turn, roll });
        race.advance(1 / 60, drivers, id => hits.push(id));
      }
      assert.deepEqual(hits, mode === 'flat' || mode === 'early-release' ? ['pilot'] : []);
      assert.equal(race.phase, 'regroup');
      race.advance(0.25, drivers, () => assert.fail('No hits during regroup.'));
      assert.equal(race.view().racers[0].roll, 0);
    }
  }
});

void test('a sideswipe slows both pilots once while touching and rearms when they separate', () => {
  const race = new MagneticRace(lineUp('leader', 'rammer', 'outside'), []);
  const leader = { turn: 0, throttle: 1 };
  const rammer = { turn: 0, throttle: 1 };
  const drivers = new Map([['leader', leader], ['rammer', rammer], ['outside', { turn: 0, throttle: 1 }]]);
  const hits: [string, string | undefined][] = [];
  const step = (delta: number) => race.advance(delta, drivers, (pilot, rival) => hits.push([pilot, rival]));
  step(MAGNETIC_ENTRY_SECONDS + 0.5);
  assert.deepEqual(hits, []);

  rammer.turn = 1;
  for (let frame = 0; frame < 15 && !hits.length; frame++) step(1 / 60);
  assert.deepEqual(hits, [['leader', 'rammer']]);
  const [first, second, outside] = race.view().racers;
  assert.ok(first.penalty > 0 && second.penalty > 0);
  assert.ok(first.speed <= 27 && second.speed <= 27);
  assert.equal(outside.penalty, 0);
  assert.equal(outside.speed, MAGNETIC_SPEED.boost);

  // Keep the two racers rubbed together through the full slowdown.
  const lane = (first.angle + second.angle) / 2;
  for (let frame = 0; frame < 48; frame++) {
    const [a, b] = race.view().racers;
    leader.turn = clamp(angleBetween(a.angle, lane) * 12, -1, 1);
    rammer.turn = clamp(angleBetween(b.angle, lane) * 12, -1, 1);
    step(1 / 60);
  }
  const [a, b, clear] = race.view().racers;
  assert.ok(Math.abs(angleBetween(a.angle, b.angle)) < 0.08);
  assert.equal(a.penalty, 0);
  assert.equal(b.penalty, 0);
  assert.ok(clear.distance > a.distance && clear.distance > b.distance);
  assert.deepEqual(hits, [['leader', 'rammer']]);

  leader.turn = 0;
  rammer.turn = -1;
  step(0.48);
  rammer.turn = 1;
  for (let frame = 0; frame < 30 && hits.length < 2; frame++) step(1 / 60);
  assert.deepEqual(hits, [['leader', 'rammer'], ['leader', 'rammer']]);
});

void test('a swept crew impact works across the orbit seam and holds the finish until both ships reach it', () => {
  const race = new MagneticRace(lineUp('one', 'two'), []);
  const left = { turn: 1, throttle: -1 };
  const right = { turn: -1, throttle: -1 };
  const drivers = new Map([['one', left], ['two', right]]);
  let acrossSeam = 0;
  race.advance(MAGNETIC_ENTRY_SECONDS + 1.6, drivers, (pilot, rival) => {
    const [one, two] = race.view().racers;
    assert.deepEqual([pilot, rival], ['one', 'two']);
    assert.ok(Math.abs(one.angle - two.angle) > Math.PI);
    assert.ok(one.penalty > 0 && two.penalty > 0);
    acrossSeam++;
  });
  assert.equal(acrossSeam, 1);

  const finish = new MagneticRace(lineUp('one', 'two'), []);
  left.turn = right.turn = 0;
  left.throttle = right.throttle = 1;
  const hits: string[][] = [];
  const step = (delta: number) => finish.advance(delta, drivers, (pilot, rival) => hits.push([pilot, rival ?? 'plate']));
  step(MAGNETIC_ENTRY_SECONDS + 1);
  const { distance } = finish.view().racers[0];
  step((MAGNETIC_FINISH - distance) / MAGNETIC_SPEED.boost - 0.070);
  right.turn = 1;
  step(0.074);
  assert.equal(finish.phase, 'racing', 'the contact should delay both projected finish times');
  assert.deepEqual(hits, [['one', 'two']]);
  right.turn = 0;
  step(0.3);
  assert.equal(finish.phase, 'regroup');
  assert.deepEqual(finish.view().standings.map(racer => racer.place), [1, 1]);
  assert.equal(hits.length, 1);
});

void test('crossing the finish in the same tick ranks by the first crossing and preserves a dead heat', () => {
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
