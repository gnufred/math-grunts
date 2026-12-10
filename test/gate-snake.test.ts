import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MagneticRace } from '../src/game/magnetic-race.ts';
import { seededRandom } from '../src/game/random.ts';
import { planSprintLayout, SPRINT_VARIANTS } from '../src/game/sprint-layouts.ts';
import { planSprintMath } from '../src/game/sprint-math.ts';
import { gateSnakeAngle } from '../src/shared/gate-snake.ts';
import type { GateSnake } from '../src/shared/gate-snake.ts';
import {
  angleBetween, MAGNETIC_CRUISE_SPEED, MAGNETIC_ENTRY_SECONDS, MAGNETIC_START, magneticSlotHullArc,
} from '../src/shared/magnetic-track.ts';
import { clamp } from '../src/shared/model.ts';
import { sprintBossCellDistance } from '../src/shared/sprint-boss.ts';
import { expectPresent } from './expect-present.ts';

void test('the rotating gap checks the whole hull across the angular seam and only slows ships that clip it', () => {
  const distance = 138;
  const rate = 0.60;
  const passTime = (distance - MAGNETIC_START) / MAGNETIC_CRUISE_SPEED;
  const snake: GateSnake = {
    kind: 'gate-snake', distance, initialAngle: Math.PI - rate * passTime, radiansPerSecond: rate, gapHalfArc: 0.57,
  };
  const safeOffset = snake.gapHalfArc - magneticSlotHullArc(0);
  const pilots = [
    { id: 'center', roll: 0, inSpacesuit: false, target: Math.PI },
    // At the front face this ship fits. The edge swings into its trailing wing before it clears.
    { id: 'tail', roll: 0, inSpacesuit: false, target: Math.PI - safeOffset + 0.025 },
    { id: 'blocked', roll: 0, inSpacesuit: false, target: 0.51 },
    { id: 'suit', roll: 0, inSpacesuit: true, target: Math.PI - 0.30 },
  ];
  const milestones: string[] = [];
  const race = new MagneticRace(pilots, [], snake, progress => milestones.push(progress));
  const hits = new Map<string, number>();
  const cells: { id: string; distance: number; angle: number; age: number }[] = [];
  const advance = (delta: number) => {
    const drivers = new Map(race.view().racers.map((racer, index) => {
      const offset = angleBetween(racer.angle, pilots[index].target);
      return [racer.id, { turn: clamp(offset * 10, -1, 1) }];
    }));
    race.advance(delta, drivers, (id, boss) => {
      assert.equal(boss, 'gate-snake');
      assert.ok(!hits.has(id), 'A continuous overlap must count as one impact.');
      hits.set(id, expectPresent(race.view().racers.find(racer => racer.id === id)).distance);
    }, () => assert.fail('The gate is a speed penalty.'), (id, age, station, angle) => cells.push({ id, age, distance: station, angle }));
  };
  advance(MAGNETIC_ENTRY_SECONDS);
  while (race.view().elapsed < passTime + 1.4) advance(1 / 120);
  assert.deepEqual(milestones, ['reached', 'passed']);
  assert.deepEqual([...hits.keys()], ['blocked', 'tail']);
  assert.ok(expectPresent(hits.get('blocked')) < distance);
  assert.ok(expectPresent(hits.get('tail')) > distance, 'The pilot fit through the gap until after center crossing.');
  assert.deepEqual(cells.map(cell => cell.id), ['center']);
  const [cell] = cells;
  assert.equal(cell.distance, sprintBossCellDistance(snake));
  assert.ok(Math.abs(cell.angle - gateSnakeAngle(snake, cell.age - MAGNETIC_ENTRY_SECONDS)) < 1e-8);
  const [center, tail, blocked, suit] = race.view().racers;
  assert.equal(center.distance, suit.distance);
  assert.ok(center.distance > blocked.distance && center.distance > tail.distance);
  assert.equal(center.speed, MAGNETIC_CRUISE_SPEED);
});

void test('Orbital Collection gives the moving opening clear track and keeps the boost rows readable at both grades', () => {
  for (const variant of SPRINT_VARIANTS) {
    for (const grade of [2, 3] as const) {
      const layout = planSprintLayout(0, grade, variant, 517, 0, true);
      const { boss, obstacles, bends } = layout;
      assert.equal(boss.kind, 'gate-snake');
      assert.deepEqual(boss, planSprintLayout(0, grade, variant, 517, 0, true).boss);
      const cell = sprintBossCellDistance(boss);
      assert.ok(obstacles.every(obstacle => obstacle.distance < boss.distance - 71 || obstacle.distance > cell + 9));
      assert.ok(cell + 9 < bends[0][0]);
      const math = planSprintMath(seededRandom(517), true, boss);
      assert.ok(math[0].gate.distance < boss.distance - 90);
      assert.ok(math[1].gate.previewFrom > cell && math[1].gate.previewUntil - math[1].gate.previewFrom >= 30);
      assert.equal(math.length, 3);
    }
    const low = planSprintLayout(0, 2, variant, 517, 0, true).boss;
    const high = planSprintLayout(0, 3, variant, 517, 0, true).boss;
    assert.equal(low.kind, 'gate-snake');
    assert.equal(high.kind, 'gate-snake');
    assert.ok(low.gapHalfArc > high.gapHalfArc && Math.abs(low.radiansPerSecond) < Math.abs(high.radiansPerSecond));
  }
});
