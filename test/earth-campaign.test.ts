import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectPresent } from './expect-present.ts';
import { constrainFlight, flightPoint } from '../src/game/collision.ts';
import { countRooms, planContract } from '../src/game/course.ts';
import { CourseRoute } from '../src/game/course-route.ts';
import { OrbitalField } from '../src/game/earth/debris.ts';
import { NumberNerdDeck } from '../src/game/earth/number-nerd.ts';
import { ISS_FLYBY } from '../src/game/story/earth.ts';
import { issStationAlongTrack, withinIssFlyby } from '../src/shared/earth-station.ts';
import { trackDistance } from '../src/shared/flight-path.ts';
import { hitEnemy, makeWave, tickEnemies } from '../src/game/encounter.ts';
import { gradeShot, createMathReview, makeQuestion } from '../src/game/math.ts';
import { seededRandom } from '../src/game/random.ts';
import { SessionPlaytest, solvePrompt } from '../scripts/playtest/session.ts';
import { GameSession } from '../src/game/session.ts';
import { planGallery } from '../src/game/side-shooter.ts';
import { isGalleryBoss, isMathBoss } from '../src/shared/boss-encounters.ts';
import { EARTH_DEPARTURE_SECONDS } from '../src/shared/earth-victory.ts';
import type { Route, EnemyKind } from '../src/shared/model.ts';
import { SALVAGE_POINTS } from '../src/shared/orbit-salvage.ts';
import { roomPoints } from '../src/shared/course-score.ts';
import { catalogs } from '../src/shared/i18n/translate.ts';
import { keyForWireText, wireText } from '../src/shared/i18n/wire-text.ts';

function campaignPatrols(seed: number, format: 'mixed' | 'earth-orbit', pilots: string[], choices: readonly Route[]) {
  const orbit = format === 'earth-orbit';
  const steps = planContract(seed, format);
  const course = new CourseRoute(seed, orbit);
  const patrols: EnemyKind[] = [];
  let fork = 0;
  let sequence = 0;
  let reinforcements = 0;
  for (const step of steps) {
    if (step.kind === 'dialogue' || step.kind === 'departure' || step.kind === 'finish') continue;
    const grade = course.gradeFor(step);
    course.setRoomGrade(grade);
    const baseGrade = step.campaign?.baseGrade ?? grade;
    if (step.kind === 'fork') {
      course.openFork(step, fork * 25);
      course.lockFork(choices[fork++] === 'pressure' ? 6.4 : -6.4, step.repairAfter);
    }
    if (step.kind === 'side') {
      const { patrols: gallery } = planGallery(baseGrade, pilots.length, seededRandom(seed), step.layout, orbit);
      assert.deepEqual(gallery.map(({ kind }) => kind).filter(isGalleryBoss), [orbit ? 'recall-relay' : 'repo-tug']);
      patrols.push(...gallery.map(({ kind }) => kind).filter(kind => !isGalleryBoss(kind)));
    }
    if (step.kind === 'combat') {
      const wave = makeWave(step, pilots, 0, grade, () => ++sequence, undefined, baseGrade);
      patrols.push(...wave.map(({ kind }) => kind).filter(kind => !isMathBoss(kind)));
      const initialSize = wave.length;
      for (const enemy of wave) hitEnemy(enemy, enemy.maxShield * 0.3);
      tickEnemies(wave, pilots, 0.1, () => ++sequence);
      const afterReinforcements = wave.length;
      tickEnemies(wave, pilots, 0.2, () => ++sequence);
      assert.equal(wave.length, afterReinforcements);
      reinforcements += wave.length - initialSize;
    }
  }
  return { scheduled: patrols.length, reinforcements, types: new Set(patrols).size, rooms: countRooms(steps) };
}

void test('the paired campaign routes schedule the same number of patrols and reinforcements for every squad size', () => {
  const routes = ['bypass', 'pressure'] as const;
  const choices = routes.flatMap(first => routes.flatMap(second => routes.flatMap(third =>
    routes.map(fourth => [first, second, third, fourth]))));
  // Together these seeds draw all six Gallery layouts in both campaigns.
  for (const seed of [1, 2, 3, 6, 9, 10, 18, 34]) {
    const seats = ['vesper', 'tali', 'wrench', 'general'];
    for (let crew = 1; crew <= seats.length; crew++) {
      const pilots = seats.slice(0, crew);
      for (const path of choices) {
        const levelOne = campaignPatrols(seed, 'mixed', pilots, path);
        assert.deepEqual(campaignPatrols(seed, 'earth-orbit', pilots, path), levelOne, `${seed} / ${crew} / ${path.join(', ')}`);
        assert.equal(levelOne.types, 4);
        assert.equal(levelOne.rooms, 12);
        assert.equal(levelOne.scheduled, 4 + crew * 5);
      }
    }
  }
});

void test('Earth opens the same briefing for both pilots and uses an open flight envelope at grade two', () => {
  const session = new GameSession({ seed: () => 517 });
  session.addPlayer('host');
  session.addPlayer('guest');
  session.command('host', { type: 'contract-format', format: 'earth-orbit' });
  session.command('guest', { type: 'ready' });
  assert.equal(session.command('host', { type: 'start' }), undefined);
  const first = expectPresent(session.snapshot('host').dialogue);
  assert.equal(first.length, 4);
  assert.deepEqual(session.snapshot('guest').dialogue, first);
  session.command('host', { type: 'advance', dialogue: first.id });
  session.tick(25);
  const waiting = session.snapshot('guest');
  assert.deepEqual(waiting.dialogue, { ...first, ready: 1 });
  assert.equal(waiting.time, 0);
  assert.equal(waiting.stage, null);
  session.command('guest', { type: 'advance', dialogue: first.id });
  for (let index = 1; index < first.length; index++) {
    const card = expectPresent(session.snapshot('host').dialogue);
    assert.equal(card.index, index);
    session.command('host', { type: 'advance', dialogue: card.id });
    session.command('guest', { type: 'advance', dialogue: card.id });
  }
  const entry = session.snapshot('host');
  assert.equal(entry.stage?.id, 'earth-arrival');
  assert.equal(entry.time, 0);
  assert.equal(entry.score?.current?.grade, 2);
  assert.equal(entry.players[0].weapons.rank, 1);
  assert.equal(entry.track.orbit, true);
  assert.deepEqual(entry.orbitalSalvage, session.snapshot('guest').orbitalSalvage);
  assert.equal(constrainFlight({ x: 0, y: 0 }, { x: 20, y: 9 }, 0, 5, [], 0, 0, false, true).hit, false);
});

void test('Earth holds the evidence scene after either miniboss and calls the ISS over live flight on both routes', () => {
  const cases = [
    { seed: 1, boss: 'array-marshal', route: 'bypass' },
    { seed: 517, boss: 'number-nerd', route: 'pressure' },
  ] as const;
  for (const { seed, boss, route } of cases) {
    const orbit = new SessionPlaytest({ mode: 'earth', seed, humanCount: 4, route });
    orbit.go('room:7');
    assert.equal(orbit.status().bossIntro?.kind, boss);
    orbit.go('comms');
    const story = orbit.status();
    const card = expectPresent(story.dialogue);
    assert.equal(card.total, 4);
    assert.equal(card.length, 3);
    assert.equal(story.score?.completed, 7);
    assert.equal(issStationAlongTrack(story.track), undefined);
    assert.equal(story.radio, undefined);
    orbit.send({ type: 'advance', dialogue: card.id });
    orbit.step(25);
    const held = orbit.status();
    const heldCard = expectPresent(held.dialogue);
    assert.equal(heldCard.id, card.id);
    assert.equal(heldCard.ready, 1);
    assert.deepEqual(held.stage, story.stage);
    assert.deepEqual(held.score, story.score);
    assert.equal(held.time, story.time);

    orbit.go('room:8');
    const choosing = orbit.status();
    assert.equal(choosing.track.junctions.at(-1)?.landmark, 'iss');
    assert.equal(choosing.radio, undefined);
    orbit.go('stage:earth-station-junction-' + route);
    const flyby = orbit.status();
    const station = expectPresent(issStationAlongTrack(flyby.track));
    assert.equal(flyby.track.junctions.at(-1)?.route, route);
    assert.ok(withinIssFlyby(station - trackDistance(flyby.time, flyby.track)));
    assert.deepEqual(flyby.radio, ISS_FLYBY);
    assert.equal(flyby.dialogue, null);
    orbit.step(0.55);
    assert.ok(orbit.status().time > flyby.time);
    assert.deepEqual(orbit.status().radio, ISS_FLYBY);
    orbit.go('room:9');
    assert.equal(orbit.status().radio, undefined);
  }
});

void test('an orbit salvage sweep can bank a drifting tag once for the room', () => {
  let id = 0;
  const field = new OrbitalField(517, 'earth-relay', 5, 0, 20, () => ++id);
  const survey = field.survey(1, { junctions: [], orbit: true });
  assert.ok(survey.some(piece => piece.kind === 'satellite-wreck'));
  assert.ok(survey.some(piece => piece.kind === 'mine'));
  const tag = expectPresent(field.salvage.values().next().value);
  const before = flightPoint(tag, tag.station - 10, []);
  const after = flightPoint(tag, tag.station + 8, []);
  assert.deepEqual(field.collect(before, after, []), [tag]);
  assert.deepEqual(field.collect(before, after, []), []);
  assert.equal(roomPoints({ kind: 'damage', dealt: 36, taken: 4, salvage: SALVAGE_POINTS }, 5), 112);
});

void test('Number Nerd deals localized trivia once per deck and grades the numbered option', () => {
  const deck = new NumberNerdDeck(seededRandom(905));
  const weapon = { kind: 'priority', level: 3 } as const;
  const questions = Array.from({ length: 13 }, (_, index) => deck.question(index + 1, 21, weapon, 10));
  const prompts = questions.map(question => question.prompt.expressions[0]);
  assert.equal(new Set(prompts.slice(0, 12)).size, 12);
  assert.notEqual(prompts[11], prompts[12]);
  const facts = new Map(questions.map(({ prompt, solutions }) => [prompt.expressions[0], solutions[0].answer]));
  assert.equal(facts.get(wireText('orbit.quiz.golden')), 1.618);
  assert.equal(facts.get(wireText('orbit.quiz.hitchhiker')), 42);
  for (const question of questions) {
    const { prompt } = question;
    const quiz = expectPresent(prompt.quiz);
    const key = expectPresent(keyForWireText(prompt.expressions[0]));
    assert.match(key, /^orbit\.quiz\./u);
    assert.notEqual(catalogs.en[key], catalogs.fr[key]);
    assert.deepEqual(prompt.weapon, weapon);
    assert.equal(prompt.lesson, null);
    assert.equal(prompt.deadline - prompt.openedAt, 17);
    assert.equal(new Set(quiz.choices).size, 3);
    assert.deepEqual(Object.keys(quiz), ['choices']);
    const correct = solvePrompt(prompt);
    assert.equal(gradeShot(question, correct).reason, 'correct');
    assert.equal(gradeShot(question, ['0']).reason, 'wrong-answer');
    assert.equal(gradeShot(question, ['4']).reason, 'wrong-answer');
    const wrongIndex = Number(correct[0]) % quiz.choices.length + 1;
    const wrong = gradeShot(question, [String(wrongIndex)]);
    assert.equal(wrong.reason, 'wrong-answer');
    const review = createMathReview(question, wrong, 0);
    assert.equal(review.quiz, true);
    assert.equal(review.problems[0].submitted, quiz.choices[wrongIndex - 1]);
    assert.equal(review.problems[0].solution.answer, quiz.choices[Number(correct[0]) - 1]);
    const note = expectPresent(keyForWireText(expectPresent(review.problems[0].solution.annotation).note));
    assert.match(note, /^orbit\.fact\./u);
    assert.notEqual(catalogs.en[note], catalogs.fr[note]);
  }
});

void test('the Earth finale keeps the selected math family', () => {
  const random = seededRandom(905);
  const final = makeQuestion(2, 22, { kind: 'division', level: 2 }, 0, random, {}, [], 'elon');
  assert.equal(final.prompt.quiz, undefined);
  assert.match(final.prompt.expressions[0], / ÷ /u);
  assert.equal(final.prompt.lesson?.skill, 'division');
  assert.equal(gradeShot(final, solvePrompt(final.prompt)).reason, 'correct');
});

void test('defeating Elon banks the twelfth room before the exchange and untimed exit', () => {
  const orbit = new SessionPlaytest({ mode: 'earth', seed: 517, humanCount: 1, route: 'pressure' });
  orbit.go('stage:earth-exit');
  const defeat = orbit.status();
  const first = expectPresent(defeat.dialogue);
  assert.equal(first.voice, 'elon');
  assert.equal(first.text, 'Who are you guys?');
  assert.equal(first.textFr, 'Vous êtes qui, vous ?');
  assert.equal(first.total, 1);
  const wreck = expectPresent(defeat.earthVictory).wreck;
  assert.ok(wreck.station > 0);
  assert.equal(defeat.enemies.length, 0);
  assert.equal(defeat.question, null);
  assert.equal(defeat.result, null);
  orbit.send({ type: 'set-paused', paused: true });
  orbit.step(2);
  assert.equal(orbit.status().dialogue?.id, first.id);
  assert.equal(orbit.status().earthVictory?.age, defeat.earthVictory?.age);
  orbit.send({ type: 'set-paused', paused: false });
  orbit.step(25);
  assert.equal(orbit.status().dialogue?.id, first.id);
  assert.equal(orbit.status().time, defeat.time);
  orbit.send({ type: 'advance', dialogue: first.id });
  const reply = expectPresent(orbit.status().dialogue);
  assert.equal(reply.speaker, 'vesper');
  assert.equal(reply.text, 'We are Star Gunks!');
  assert.equal(reply.textFr, 'On est les Star Gunks !');
  orbit.step(25);
  assert.equal(orbit.status().dialogue?.id, reply.id);
  assert.equal(orbit.status().earthVictory?.departureAt, undefined);
  orbit.send({ type: 'advance', dialogue: reply.id });
  const flyout = orbit.status();
  assert.equal(flyout.dialogue, null);
  assert.equal(flyout.time, defeat.time);
  assert.equal(flyout.score?.completed, 12);
  const cueAt = expectPresent(flyout.earthVictory?.departureAt);
  assert.equal(cueAt, flyout.earthVictory?.age);
  assert.deepEqual(flyout.players, defeat.players);
  orbit.step(EARTH_DEPARTURE_SECONDS - 0.1);
  assert.equal(orbit.status().result, null);
  orbit.step(0.1);
  assert.equal(orbit.status().earthVictory, undefined);
  const result = expectPresent(orbit.status().result);
  assert.equal(result.reason, 'complete');
  const report = expectPresent(result.report);
  assert.equal(report.score.completed, 12);
  assert.equal(result.time, defeat.time);
  assert.equal(report.score.rooms.at(-1)?.grade, 5);
  const bosses = report.waypoints.filter(entry => entry.kind === 'boss');
  assert.deepEqual(bosses.map(entry => entry.boss), ['recall-relay', 'gate-snake', 'number-nerd', 'elon']);
  assert.equal(bosses[1].resolution?.outcome, 'passed');
  assert.ok(bosses[0].resolution);
  for (const boss of bosses.slice(-2)) assert.equal(boss.resolution?.outcome, 'defeated');
});
