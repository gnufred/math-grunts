import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planCampaign } from '../src/game/campaign-course.ts';
import { CourseRoute } from '../src/game/course-route.ts';
import { makeWave } from '../src/game/encounter.ts';
import { isMathBoss } from '../src/shared/boss-encounters.ts';
import { CAMPAIGN_ROOMS, campaignGrade, campaignPassageGrade } from '../src/shared/campaign-plan.ts';
import { PLAYABLE_LEVELS } from '../src/shared/campaign.ts';
import type { Route } from '../src/shared/model.ts';
import { expectPresent } from './expect-present.ts';

void test('both campaigns deal exactly the fixed room budget while independently shuffling the two legal pairs', () => {
  for (const { number } of PLAYABLE_LEVELS) {
    const orders = new Set<string>();
    for (let seed = 0; seed < 32; seed++) {
      const plan = planCampaign(seed, number);
      const rooms = plan.flatMap(step => 'campaign' in step && step.campaign ? [{ step, spec: step.campaign }] : []);
      assert.deepEqual(rooms.map(({ spec }) => spec.slot), CAMPAIGN_ROOMS.map(({ slot }) => slot));
      assert.deepEqual(rooms.map(({ spec }) => spec.number), Array.from({ length: 12 }, (_, index) => index + 1));
      assert.equal(new Set(rooms.map(({ step }) => step.id)).size, 12);
      assert.deepEqual(rooms.filter(({ step }) => step.kind === 'travel' || step.kind === 'fork').map(({ spec }) => spec.number),
        [1, 3, 5, 8, 11]);
      assert.deepEqual(rooms.filter(({ step }) => step.kind === 'fork' ? step.mergeUpgrade :
        step.kind === 'travel' && step.upgradeGate).map(({ spec }) => spec.number), [1, 5, 8, 11]);
      assert.deepEqual(rooms.filter(({ step }) => step.kind === 'combat' && isMathBoss(step.enemy)).map(({ spec }) => spec.number),
        [7, 12]);
      assert.deepEqual([rooms[3].step.kind, rooms[5].step.kind].sort(), ['magnetic', 'side']);
      assert.deepEqual([rooms[8].step.kind, rooms[9].step.kind].sort(), ['combat', 'fast-math']);
      assert.equal(plan[0].kind, 'dialogue');
      assert.equal(plan[8].kind, 'dialogue');
      orders.add(rooms.map(({ step }) => step.kind).join(','));
    }
    assert.equal(orders.size, 4);
  }
  assert.deepEqual(PLAYABLE_LEVELS.map(({ number }) => number), [1, 2]);
  assert.deepEqual(CAMPAIGN_ROOMS.map(({ grade }) => campaignGrade(3, grade)), [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5]);
  assert.equal(campaignPassageGrade(5, 'pressure'), 5);
});

void test('all fork combinations have the advertised two-room grade and keep each gate on the merged rail', () => {
  const forkSlots = [3, 5, 8, 11];
  for (const { number } of PLAYABLE_LEVELS) for (let mask = 0; mask < 16; mask++) {
    const course = new CourseRoute(517, number === 2);
    const plan = planCampaign(517, number);
    for (const step of plan) {
      if (!('campaign' in step) || !step.campaign) continue;
      const { baseGrade, number: room } = step.campaign;
      const precedingFork = forkSlots.indexOf(room - 1);
      const pressure = precedingFork >= 0 && Boolean(mask & (1 << precedingFork));
      const grade = course.gradeFor(step);
      assert.equal(grade, baseGrade + Number(pressure));
      course.setRoomGrade(grade);
      if (step.kind !== 'fork') continue;
      const choice: Route = mask & (1 << forkSlots.indexOf(room)) ? 'pressure' : 'bypass';
      course.openFork(step, room * 25);
      const preview = expectPresent(course.track.junctions.at(-1));
      const { passage } = course.lockFork(choice === 'pressure' ? 6.4 : -6.4, step.mergeUpgrade);
      const chosenGrade = baseGrade + Number(choice === 'pressure');
      assert.equal(preview.grades?.[choice], chosenGrade);
      assert.equal(passage.difficulty, chosenGrade);
      assert.equal(course.grade, chosenGrade);
      if (step.mergeUpgrade) {
        const gate = expectPresent(passage.travel.upgradeGate);
        assert.ok(preview.lockAt + gate.at > preview.mergeAt && gate.at < passage.travel.seconds);
      }
    }
    const final = plan.find(step => step.kind === 'combat' && step.campaign?.slot === 'final');
    assert.ok(final?.kind === 'combat');
    const baseGrade = expectPresent(final.campaign).baseGrade;
    const safe = makeWave(final, ['pilot'], 0, baseGrade, () => 1)[0];
    const hard = makeWave(final, ['pilot'], 0, campaignPassageGrade(baseGrade, 'pressure'), () => 1, undefined, baseGrade)[0];
    assert.equal(hard.shield, safe.shield);
    assert.equal(hard.tuning.damage, safe.tuning.damage);
    assert.ok(hard.attackAt < safe.attackAt);
  }
});
