import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Difficulty } from '../src/game/difficulty.ts';
import { MagneticRace } from '../src/game/magnetic-race.ts';
import { magneticObstacles, planSprintLayout, SPRINT_VARIANTS } from '../src/game/sprint-layouts.ts';
import { planSprintMath } from '../src/game/sprint-math.ts';
import { seededRandom } from '../src/game/random.ts';
import { SPRINT_MATH_LANE_HALF_ARC, SPRINT_MATH_SPEED } from '../src/shared/sprint-math.ts';
import { angleBetween, MAGNETIC_CRUISE_SPEED, MAGNETIC_ENTRY_SECONDS, MAGNETIC_FINISH, MAGNETIC_START, magneticBendX } from '../src/shared/magnetic-track.ts';
import type { MagneticControls } from '../src/shared/magnetic-track.ts';
import { clamp } from '../src/shared/model.ts';
import type { SprintSpider } from '../src/shared/sprint-spider.ts';

const lineUp = (...ids: string[]) => ids.map(id => ({ id, roll: 0, inSpacesuit: false }));

void test('all three boost rows stay clear of plates, mines and spider legs across the six layouts', () => {
  const grades: Difficulty[] = [1, 2, 3, 4, 5];
  for (const seed of [8, 24, 517, 741]) {
    const gates = planSprintMath(seededRandom(seed));
    assert.deepEqual(gates, planSprintMath(seededRandom(seed)));
    assert.equal(gates.length, 3);
    for (const { gate, answer, expression } of gates) {
      assert.match(expression, /^[1-9] [−+] [1-9]$/);
      const [left, operation, right] = expression.split(' ');
      assert.equal(answer, operation === '+' ? Number(left) + Number(right) : Number(left) - Number(right));
      assert.ok(gate.previewUntil - gate.previewFrom >= 30 && gate.distance - gate.previewUntil >= 36);
      assert.equal(new Set(gate.lanes.map(lane => lane.value)).size, 3);
      assert.equal(gate.lanes.filter(lane => lane.value === answer).length, 1);
      assert.ok(gate.lanes.every(lane => Math.abs(lane.angle) > SPRINT_MATH_LANE_HALF_ARC));
      for (const grade of grades) {
        for (const variant of SPRINT_VARIANTS) {
          const { obstacles, boss } = planSprintLayout(0, grade, variant, seed, 0);
          assert.equal(boss.kind, 'spider');
          const hazards = [...obstacles, ...boss.legs];
          assert.ok(hazards.every(hazard => Math.abs(hazard.distance - gate.distance) > 3.5), variant);
        }
      }
    }
  }
});

void test('a sprint answer is recalled at the gate and gives only its pilot a temporary burst', () => {
  const gate = { distance: 76, previewFrom: 4, previewUntil: 37, lanes: [
    { angle: 0, value: 7 }, { angle: -0.51, value: 6 }, { angle: 1.4, value: 8 },
  ] };
  const race = new MagneticRace(lineUp('right', 'wrong', 'skip'), [], undefined, undefined, [
    { gate, expression: '3 + 4', answer: 7 },
  ]);
  const drivers = new Map<string, MagneticControls>([
    ['right', { turn: 0 }], ['wrong', { turn: 0 }], ['skip', { turn: 0 }],
  ]);
  const step = (seconds: number) => race.advance(seconds, drivers, () => assert.fail('Unexpected contact on a clear track.'));
  step(0.8);
  assert.deepEqual(race.view('right').mathCue, { kind: 'remember', distance: 76, expression: '3 + 4' });
  assert.equal(race.view().mathCue, null);
  step(MAGNETIC_ENTRY_SECONDS - 0.8);
  assert.deepEqual(race.view('right').mathCue, { kind: 'choose', distance: 76 });
  step(1.0);
  const [right, wrong, skip] = race.view().racers;
  assert.deepEqual([right.mathBoosts, wrong.mathBoosts, skip.mathBoosts], [1, 0, 0]);
  assert.ok(right.mathBoost > 1);
  assert.equal(wrong.speed, MAGNETIC_CRUISE_SPEED);
  assert.equal(skip.speed, MAGNETIC_CRUISE_SPEED);
  assert.deepEqual(race.view('wrong').mathCue, { kind: 'missed', answer: 7 });
  assert.equal(race.view('skip').mathCue, null);
  assert.equal(race.view('right').mathCue, null);
  step(0.75);
  const boosted = race.view().racers[0];
  assert.equal(boosted.speed, SPRINT_MATH_SPEED);
  assert.ok(boosted.distance > race.view().racers[1].distance);
  step(1.0);
  assert.equal(race.view().racers[0].speed, MAGNETIC_CRUISE_SPEED);
  assert.equal(race.view().racers[0].mathBoost, 0);
  assert.equal(race.view().racers[0].mathBoosts, 1);
  assert.equal(race.view('wrong').mathCue, null);
});

void test('the route grades keep earlier magnetic plates and make later layouts tighter', () => {
  const grades: Difficulty[] = [1, 2, 3, 4, 5];
  const startingLines = new Set<number>();
  assert.equal(MAGNETIC_FINISH - MAGNETIC_START, 480);
  for (const variant of SPRINT_VARIANTS) {
    const layouts = grades.map(grade => magneticObstacles(grade, () => 0.52, variant));
    startingLines.add(layouts[0][0].distance);
    assert.deepEqual(layouts.map(layout => layout.filter(obstacle => obstacle.kind !== 'mine').length), [5, 7, 9, 11, 12]);
    assert.deepEqual(layouts.map(layout => layout.filter(obstacle => obstacle.kind === 'mine').length), [0, 0, 0, 0, 4]);
    assert.deepEqual(layouts.map(layout => layout.filter(plate => plate.slotHalfArc !== undefined).length), [0, 0, 0, 2, 3]);
    assert.ok(layouts[0].every(plate => Math.abs(plate.angle) > plate.halfArc + 0.85));
    const { bends, obstacles, boss } = planSprintLayout(0, 1, variant, 517, 0);
    assert.equal(obstacles.filter(plate => plate.distance > MAGNETIC_START + 320).length, 3);
    assert.equal(boss.kind, 'spider');
    assert.ok(bends.length >= 2 && bends[0][0] > boss.cell.distance + 4);
    assert.equal(magneticBendX(bends, MAGNETIC_START), 0);
    assert.equal(magneticBendX(bends, MAGNETIC_FINISH), 0);
    for (const [start, apex, end, offset] of bends) {
      assert.equal(magneticBendX(bends, apex), offset);
      assert.equal(magneticBendX(bends, start), 0);
      assert.equal(magneticBendX(bends, end), 0);
    }
    for (const [index, layout] of layouts.slice(0, -1).entries()) {
      for (const plate of layout) {
        const after = layouts[index + 1].find(candidate => candidate.distance === plate.distance);
        assert.equal(after?.angle, plate.angle);
        assert.ok(after.halfArc > plate.halfArc);
      }
    }
  }
  assert.equal(startingLines.size, 6);
});

void test('a large sprint tick still destroys both pilots who touch one mine together and stops a wipe at contact', () => {
  const race = new MagneticRace(lineUp('one', 'two'), [
    { kind: 'mine', distance: MAGNETIC_START + 55, angle: -0.255, halfArc: 0.175 },
  ]);
  const drivers = new Map([
    ['one', { turn: 0 }], ['two', { turn: 0 }],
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
  assert.ok(spent < MAGNETIC_ENTRY_SECONDS + 55 / MAGNETIC_CRUISE_SPEED);
  assert.deepEqual(race.view().standings, []);
});

void test('a swept magnetic impact catches the wrapped angle once and slows only that ship', () => {
  const race = new MagneticRace(lineUp('pilot', 'wing'), [
    { distance: MAGNETIC_START + 72, angle: -Math.PI + 0.06, halfArc: 0.2 },
  ]);
  const orbit = { turn: 1 };
  const drivers = new Map([['pilot', orbit], ['wing', { turn: 0 }]]);
  const hits: string[] = [];
  const step = (delta: number) => race.advance(delta, drivers, id => hits.push(id));
  step(MAGNETIC_ENTRY_SECONDS + 1.49);
  assert.ok(race.view().racers[0].angle > 3 && race.view().racers[0].angle < Math.PI);
  orbit.turn = 0;
  for (let frame = 0; frame < 20 && hits.length === 0; frame++) step(0.12);
  assert.deepEqual(hits, ['pilot']);
  const [pilot, wing] = race.view().racers;
  assert.ok(pilot.penalty > 0 && pilot.speed < MAGNETIC_CRUISE_SPEED);
  assert.equal(wing.penalty, 0);
  step(1.2);
  assert.deepEqual(hits, ['pilot']);
  assert.equal(race.view().racers[0].penalty, 0);
});

void test('a moving spider claw slows one racer while the clear lane can collect its cell in the same sprint', () => {
  const spider: SprintSpider = {
    kind: 'spider', distance: 134, angle: Math.PI, cell: { distance: 180, angle: -0.51 },
    legs: [{ distance: 132, angle: 0.08, swing: 0.11, halfArc: 0.17, offset: 0 }],
  };
  const race = new MagneticRace(lineUp('clipped', 'clear'), [], spider);
  const drivers = new Map([
    ['clipped', { turn: 0 }],
    ['clear', { turn: 0 }],
  ]);
  const strikes: string[] = [];
  const cells: string[] = [];
  race.advance(16, drivers, (id, boss) => {
    assert.equal(boss, 'spider');
    strikes.push(id);
  }, () => assert.fail('A claw is a slowdown.'), id => cells.push(id));
  assert.deepEqual(strikes, ['clipped']);
  assert.deepEqual(cells, ['clear']);
  assert.equal(race.phase, 'regroup');
  assert.equal(race.view().standings[0].id, 'clear');
});

void test('mirrored sprint slots pass both rolls at cruise speed and catch a ship leveling inside the gap', () => {
  for (const [grade, mirror, variant] of [[4, 0.25, 'stage.sprintUtility'], [5, 0.75, 'stage.sprintLongBank']] as const) {
    const slot = magneticObstacles(grade, () => mirror, variant).findLast(plate => plate.slotHalfArc !== undefined);
    assert.ok(slot);
    for (const mode of ['left', 'right', 'flat', 'early-release'] as const) {
      const race: MagneticRace = new MagneticRace(lineUp('pilot'), [slot]);
      const controls: MagneticControls = { turn: 0 };
      const drivers = new Map([['pilot', controls]]);
      const hits: string[] = [];
      race.advance(MAGNETIC_ENTRY_SECONDS, drivers, () => assert.fail('Unexpected contact on the starting grid.'));
      for (let frame = 0; frame < 1000 && race.phase === 'racing'; frame++) {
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

void test('two pilots steer through the same spot at cruise speed', () => {
  const race = new MagneticRace(lineUp('one', 'two'), []);
  const turning = { turn: 0 };
  const drivers = new Map([['one', { turn: 0 }], ['two', turning]]);
  const step = (delta: number) => race.advance(delta, drivers, () => assert.fail('Overlapping racers received an impact.'));
  step(MAGNETIC_ENTRY_SECONDS + 0.25);

  turning.turn = 1;
  step(0.24);
  const [one, overlapping] = race.view().racers;
  assert.ok(Math.abs(angleBetween(one.angle, overlapping.angle)) < 0.03);
  assert.equal(one.distance, overlapping.distance);
  step(0.24);
  const [straight, crossed] = race.view().racers;
  assert.ok(angleBetween(straight.angle, crossed.angle) > 0.4);
  for (const racer of [straight, crossed]) {
    assert.equal(racer.speed, MAGNETIC_CRUISE_SPEED);
    assert.equal(racer.penalty, 0);
  }
  assert.equal(straight.distance, crossed.distance);
});

void test('the first crossing wins even on a large tick, and identical crossings tie', () => {
  const gate = { distance: MAGNETIC_FINISH - 2, previewFrom: MAGNETIC_FINISH - 80, previewUntil: MAGNETIC_FINISH - 40,
    lanes: [{ angle: -0.51, value: 7 }, { angle: 1.4, value: 8 }, { angle: -1.6, value: 6 }] };
  for (const withBoost of [false, true]) {
    const race = new MagneticRace(lineUp('first-seat', 'second-seat'), [], undefined, undefined,
      withBoost ? [{ gate, expression: '3 + 4', answer: 7 }] : []);
    const drivers = new Map([['first-seat', { turn: 0 }], ['second-seat', { turn: 0 }]]);
    race.advance(MAGNETIC_ENTRY_SECONDS + (MAGNETIC_FINISH - MAGNETIC_START) / MAGNETIC_CRUISE_SPEED + 0.2,
      drivers, () => assert.fail('Unexpected contact on a clear track.'));
    const { phase, standings } = race.view();
    assert.equal(phase, 'regroup');
    assert.ok(Math.abs(standings[0].distance - MAGNETIC_FINISH) < 1e-8);
    assert.ok(standings[0].distance - standings[1].distance < 0.3);
    assert.deepEqual(standings.map(row => [row.id, row.place]), withBoost ?
      [['second-seat', 1], ['first-seat', 2]] : [['first-seat', 1], ['second-seat', 1]]);
    assert.equal(race.view().racers[1].mathBoosts, Number(withBoost));
  }
});
