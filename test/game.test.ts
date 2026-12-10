import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SessionPlaytest, solvePrompt } from '../scripts/playtest/session.ts';
import { GameSession } from '../src/game/session.ts';
import { countRooms, planContract } from '../src/game/course.ts';
import type { ContractFormat } from '../src/shared/contract-format.ts';
import { STARTING_LOADOUT, STARTING_WEAPON, weaponDamage } from '../src/shared/weapons.ts';
import { BOMB } from '../src/shared/math-bomb.ts';
import { railOffsetAt, railX, trackLandmarks } from '../src/shared/track-layout.ts';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { ENEMIES } from '../src/game/encounter.ts';
import { LATERAL_SPEED } from '../src/game/math-tunnel.ts';
import { GALLERY_VARIANTS } from '../src/game/gallery-layouts.ts';
import { planGallery, SideShooter } from '../src/game/side-shooter.ts';
import { randomFor } from '../src/game/random.ts';
import { SPRINT_VARIANTS } from '../src/game/sprint-layouts.ts';
import { getEasterEgg } from '../src/game/story/easter-eggs.ts';
import { EJECTION_REACTIONS } from '../src/game/story/crew-loss.ts';
import { JOBS } from '../src/game/story.ts';
import { MAX_SHIELD, REPO_CLAMP_KIND, SPACESUIT_DAMAGE_SCALE, SPACESUIT_MAX_SHIELD, clamp } from '../src/shared/model.ts';
import type { Snapshot, Steering } from '../src/shared/model.ts';
import { DEBRIS_DAMAGE, WALL_DAMAGE } from '../src/game/collision.ts';
import { BRANCH_SECONDS, FORWARD_SPEED, JUNCTION_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION, trackDistance, trackSpeed } from '../src/shared/flight-path.ts';
import { roomPoints, scoreMultiplier } from '../src/shared/course-score.ts';
import { angleBetween, MAGNETIC_CRUISE_SPEED, MAGNETIC_FINISH, MAGNETIC_LENGTH, MAGNETIC_RESULTS_SECONDS } from '../src/shared/magnetic-track.ts';
import { SIDE_SECONDS, SIDE_TURN_SECONDS } from '../src/shared/side-shooter.ts';
import { MODE_RECAP_SECONDS } from '../src/shared/mode-recap.ts';
import { newShipLosses } from '../src/client/ship-loss.ts';
import { expectPresent } from './expect-present.ts';
import { solve } from './solve.ts';

const crew = ['one', 'two', 'three', 'four'];
const INTAKE_HIT = Math.round(ENEMIES.auditor.damage * DIFFICULTIES[1].combat.damage);

function start(size: number, seed = 517, format?: ContractFormat): GameSession {
  const game = new GameSession({ code: size > 1 ? 'ABC234' : undefined, seed: () => seed });
  for (const id of crew.slice(0, size)) assert.ok(game.addPlayer(id));
  if (format) game.command(crew[0], { type: 'contract-format', format });
  for (const id of crew.slice(1, size)) game.command(id, { type: 'ready' });
  assert.equal(game.command(crew[0], { type: 'start' }), undefined);
  return game;
}

function clearDialogue(game: GameSession, size: number): void {
  const initial = game.snapshot(crew[0]).dialogue;
  const remaining = initial ? initial.length - initial.index : 0;
  for (let round = 0; round < remaining; round++) {
    const dialogue = game.snapshot(crew[0]).dialogue;
    if (!dialogue) return;
    for (const id of crew.slice(0, size)) game.command(id, { type: 'advance', dialogue: dialogue.id });
  }
  assert.equal(game.snapshot(crew[0]).dialogue, null, 'Shared conversation did not finish.');
}

function steer(game: GameSession, id: string, x: number, y?: number, roll?: -1 | 0 | 1, seconds = 0.05): void {
  const state = game.snapshot(id);
  const player = state.players.find(candidate => candidate.id === id);
  assert.ok(player);
  const track = state.track;
  const station = trackDistance(state.time, track);
  const target = state.sideShooter ? x : railOffsetAt(x, trackDistance(state.time + seconds, track), station, trackLandmarks(track));
  const aim = target === x ? Math.abs(x - player.x) < 0.45 ? 0 : Math.sign(x - player.x) :
    clamp((target - player.x) / (seconds * LATERAL_SPEED), -1, 1);
  game.command(id, { type: 'drive', x: aim,
    y: y === undefined || Math.abs(y - player.y) < 0.28 ? 0 : Math.sign(y - player.y), roll });
}

function followBypass(state: Snapshot): FlightPose {
  return { x: state.stage?.kind === 'fork' ? -6.4 : 0, y: 0 };
}

function pilotIn(state: Snapshot, id: string) {
  return expectPresent(state.players.find(player => player.id === id));
}

type FlightPose = Steering & { roll?: -1 | 0 | 1 };

function until(game: GameSession, predicate: (snap: Snapshot) => boolean,
  options: { size?: number; x?: number; answer?: boolean; pace?: number; pose?: (snap: Snapshot) => FlightPose;
    avoidSprintMines?: boolean } = {}): Snapshot {
  const size = options.size ?? 1;
  for (let step = 0; step < 6400; step++) {
    const snapshot = game.snapshot(crew[0]);
    if (predicate(snapshot)) return snapshot;
    if (snapshot.result) assert.fail(`Run ended in ${snapshot.stage?.id ?? 'flight'} (${snapshot.result.reason}).`);
    if (snapshot.dialogue) clearDialogue(game, size);
    if (options.answer !== false) {
      for (const id of crew.slice(0, size)) {
        const question = game.snapshot(id).question;
        if (question && snapshot.time - question.openedAt >= (options.pace ?? 0)) {
          game.command(id, { type: 'answer', question: question.id, values: solvePrompt(question) });
        }
      }
    }
    const pose = options.pose?.(snapshot);
    if (options.avoidSprintMines && snapshot.magneticRace?.phase === 'racing') {
      const mines = snapshot.track.magneticSections?.at(-1)?.obstacles.filter(obstacle => obstacle.kind === 'mine') ?? [];
      const lanes = [0.82, -0.82, 1.52, -1.52, 2.26, -2.26, Math.PI].filter(lane =>
        mines.every(mine => Math.abs(angleBetween(lane, mine.angle)) > 0.55));
      for (const [index, racer] of snapshot.magneticRace.racers.entries()) {
        const lane = lanes[index % lanes.length];
        game.command(racer.id, { type: 'race-drive', turn: clamp(angleBetween(racer.angle, lane) * 8, -1, 1) });
      }
    } else if (pose) for (const id of crew.slice(0, size)) steer(game, id, pose.x, pose.y, pose.roll);
    else if (options.x !== undefined) for (const id of crew.slice(0, size)) steer(game, id, options.x);
    game.tick(0.05);
  }
  assert.fail('Expected point was not reached during the simulated run.');
}

function flyHardRoutes(state: Snapshot, choices = 'RRRR'): FlightPose {
  const stage = state.stage;
  if (stage?.kind === 'fork') return { x: choices[state.track.junctions.length - 1] === 'R' ? 1.65 : -1.65, y: 0 };
  if (stage?.kind === 'side') {
    const mine = state.debris.find(item => item.kind === 'mine' && state.time > item.at - 1.0 && state.time < item.at + 0.6);
    return { x: 0, y: mine ? (mine.y > 0.3 ? -1.3 : 2.0) : 0 };
  }
  if (stage?.kind !== 'travel') return { x: 0, y: 0 };
  const obstacle = state.debris.find(item => state.time < item.at + (item.kind === 'roll-gate' ? 0.38 : 0.23));
  if (obstacle?.kind === 'mine') return { x: 0, y: obstacle.y < 0 ? 1.7 : 0 };
  if (obstacle?.kind === 'roll-gate') return { x: 0, y: 0, roll: state.time > obstacle.at - 0.65 ? -1 : 0 };
  if (obstacle?.kind === 'pillar') return { x: -Math.sign(obstacle.x) * 2, y: 0 };
  if (obstacle?.kind === REPO_CLAMP_KIND || obstacle?.kind === 'saw') return { x: 0, y: obstacle.y + (obstacle.y > 0.6 ? -2.0 : 2.0) };
  if (obstacle?.kind === 'scrap' && Math.abs(obstacle.x) < obstacle.radius + 1.65) {
    return { x: 0, y: obstacle.y > 0.9 ? 0 : obstacle.y + 1.55 };
  }
  if (obstacle?.kind === 'canister') return { x: 0, y: obstacle.y > 1 ? -0.75 : 2.3 };
  if (obstacle?.kind === 'beam' && obstacle.y < 0) return { x: 0, y: 2.3 };
  return { x: 0, y: 0 };
}

void test('Number Nerd grades each pilot privately while the boss keeps taking rank-based shots', () => {
  const [host, guest] = crew;
  const game = start(4, 517, 'earth-orbit');
  const ready = until(game, state => Boolean(state.question?.quiz), { size: 4, pose: followBypass });
  const hostQuestion = expectPresent(ready.question);
  const guestQuestion = expectPresent(game.snapshot(guest).question);
  assert.equal(ready.stage?.id, 'earth-nerd');
  assert.ok(guestQuestion.quiz);
  assert.notEqual(hostQuestion.id, guestQuestion.id);
  const target = expectPresent(ready.enemies.find(enemy => enemy.id === guestQuestion.targetId));
  game.command(host, { type: 'answer', question: guestQuestion.id, values: solvePrompt(guestQuestion) });
  assert.equal(game.snapshot(host).question?.id, hostQuestion.id);
  const [hostAnswer] = solvePrompt(hostQuestion);
  game.command(host, { type: 'answer', question: hostQuestion.id, values: [String(Number(hostAnswer) % 3 + 1)] });
  const missed = expectPresent(game.snapshot(host).mathReview);
  assert.equal(missed.reason, 'wrong-answer');
  assert.equal(missed.quiz, true);
  assert.equal(game.snapshot(guest).mathReview, null);
  assert.deepEqual(game.snapshot(guest).question, guestQuestion);

  game.command(guest, { type: 'answer', question: guestQuestion.id, values: solvePrompt(guestQuestion) });
  assert.equal(game.snapshot(host).enemies.find(enemy => enemy.id === target.id)?.shield,
    target.shield - weaponDamage(STARTING_WEAPON.level));
  assert.deepEqual(game.snapshot(host).mathReview, missed);
  game.command(host, { type: 'continue-math-review', question: hostQuestion.id });
  game.tick(1.1);
  const retry = expectPresent(game.snapshot(host).question);
  assert.notEqual(retry.expressions[0], hostQuestion.expressions[0]);
  assert.ok(retry.quiz);
  game.tick(retry.deadline - game.snapshot(host).time + 0.05);
  const expired = expectPresent(game.snapshot(host).mathReview);
  assert.equal(expired.quiz, true);
  assert.equal(expired.reason, 'timeout');
  assert.equal(expired.problems[0].submitted, null);
  assert.ok(expired.problems[0].solution.annotation?.note);
});

void test('the leader selects the Gallery and its first layout matches Normal at grade one', () => {
  const [host, guest] = crew;
  const game = new GameSession({ code: 'ABC234', seed: () => 517 });
  assert.ok(game.addPlayer(host));
  assert.ok(game.addPlayer(guest));
  game.command(host, { type: 'pilot', pilot: 'general' });
  game.command(guest, { type: 'pilot', pilot: 'vesper' });
  game.command(guest, { type: 'ready' });
  assert.equal(game.snapshot(host).leaderId, guest);
  assert.equal(game.command(host, { type: 'contract-format', format: 'side-shooter' }), 'room.error.leaderSetsContract');
  assert.equal(game.command(guest, { type: 'contract-format', format: 'side-shooter' }), undefined);
  assert.equal(game.command(host, { type: 'start' }), 'room.error.crewNotReady');
  assert.deepEqual(game.snapshot(host).contract, { format: 'side-shooter' });
  game.command(guest, { type: 'ready' });
  assert.equal(game.command(host, { type: 'start' }), undefined);
  const gallery = game.snapshot(host);
  assert.equal(gallery.stage?.age, 0);
  assert.equal(gallery.flightMode, 'side-shooter');
  assert.equal(gallery.dialogue, null);
  assert.equal(gallery.question, null);
  assert.deepEqual(expectPresent(gallery.sideShooter), game.snapshot(guest).sideShooter);
  assert.equal(gallery.score?.current?.grade, 1);
  assert.equal(gallery.score.roomCount, 5);
  assert.ok(!gallery.debris.some(item => item.kind === 'mine'));

  const mixed = start(2);
  const approach = until(mixed, state => Boolean(state.sideShooter), { size: 2 });
  assert.equal(approach.score?.current?.grade, 1);
  assert.equal(approach.stage?.label, gallery.stage.label);
  assert.deepEqual(gallery.debris.map(item => item.kind), approach.debris.map(item => item.kind));
  mixed.command(host, { type: 'blaster', firing: true });
  const fired = until(mixed, state => state.events.some(event => event.type === 'blaster' && event.actorId === host),
    { size: 2 });
  assert.equal(fired.flightMode, 'side-shooter');
  assert.equal(fired.modeRecap?.mode, 'math-tunnel');
  assert.equal(game.command(guest, { type: 'contract-format', format: 'race' }), undefined);
  assert.equal(game.snapshot(host).contract.format, 'side-shooter');
});

void test('a standalone Gallery banks each room, advances to grade five, and restarts at grade one', () => {
  const [pilot] = crew;
  const game = start(1, 517, 'side-shooter');
  game.command(pilot, { type: 'blaster', firing: true });
  const encounter = until(game, state => Boolean(state.sideShooter?.enemies.some(enemy => enemy.kind === 'repo-tug')));
  const tug = expectPresent(encounter.sideShooter?.enemies.find(enemy => enemy.kind === 'repo-tug'));
  assert.equal(tug.maxShield, 2 * Math.round(ENEMIES['repo-tug'].shield * 1.9));
  let done = encounter;
  for (const grade of [1, 2, 3, 4, 5]) {
    const opening = expectPresent(done.score);
    assert.deepEqual(done.track.sideGalleries?.at(-1)?.connections, { fromPrevious: grade > 1, toNext: grade < 5 });
    assert.equal(opening.current?.number, grade);
    assert.equal(opening.current.grade, grade);
    assert.equal(opening.completed, grade - 1);
    assert.equal(done.debris.some(obstacle => obstacle.kind === 'mine'), grade === 5);
    game.command(pilot, { type: 'blaster', firing: true });
    done = until(game, state => state.phase === 'won' || (state.score?.completed ?? 0) >= grade, { pose: flyHardRoutes });
    if (grade < 5) {
      assert.equal(done.phase, 'flying');
      assert.equal(done.result, null);
      assert.equal(done.sideShooter?.kills, 0);
      assert.deepEqual(done.sideShooter.enemies, []);
      assert.deepEqual(done.sideShooter.bolts, []);
      assert.equal(done.modeRecap?.mode, 'side-shooter');
      assert.equal(done.modeRecap.stats.seconds, SIDE_SECONDS);
      assert.equal(done.modeRecap.stats.points, expectPresent(done.score).total - opening.total + opening.current.points);
    }
  }
  assert.equal(done.modeRecap, undefined);
  assert.equal(done.question, null);
  const result = expectPresent(done.result);
  assert.equal(result.reason, 'complete');
  assert.equal(result.time, SIDE_SECONDS * 5);
  assert.ok(result.kills > 0);
  const { waypoints, score, damageDealt, damageTaken } = expectPresent(result.report);
  assert.equal(score.completed, 5);
  assert.equal(score.roomCount, 5);
  assert.equal(new Set(score.rooms.map(room => room.id)).size, 5);
  assert.ok(damageDealt > 0);
  const damage = score.rooms.map(room => {
    assert.equal(room.mode, 'side-shooter');
    assert.equal(room.cleared, true);
    assert.equal(room.points, roomPoints(room.basis, room.grade));
    assert.equal(room.basis.kind, 'damage');
    return room.basis;
  });
  assert.equal(damage.reduce((total, room) => total + room.dealt, 0), damageDealt);
  assert.equal(damage.reduce((total, room) => total + room.taken, 0), damageTaken);
  assert.equal(score.total, score.rooms.reduce((total, room) => total + room.points, 0));
  assert.deepEqual(waypoints.flatMap(waypoint => waypoint.kind === 'mode' ? [waypoint.grade] : []), [1, 2, 3, 4, 5]);
  assert.deepEqual(done.track.sideGalleries?.map(room => room.station),
    [0, 1, 2, 3, 4].map(index => index * SIDE_SECONDS * FORWARD_SPEED));
  assert.ok(waypoints.some(waypoint => waypoint.kind === 'boss' && waypoint.boss === 'repo-tug'));
  game.command(pilot, { type: 'lobby' });
  assert.deepEqual(game.snapshot(pilot).contract, { format: 'side-shooter' });
  assert.equal(game.command(pilot, { type: 'start' }), undefined);
  const restarted = game.snapshot(pilot);
  assert.equal(restarted.sideShooter?.kills, 0);
  assert.equal(restarted.score?.current?.grade, 1);
  assert.equal(restarted.track.sideGalleries?.length, 1);
});

void test('the opening Gallery patrol can still be hit after the pilot takes time to line up', () => {
  const [pilot] = crew;
  const game = start(4, 517, 'side-shooter');
  const entry = until(game, state => Boolean(state.sideShooter?.enemies.length));
  const openingPatrol = expectPresent(entry.sideShooter?.enemies[0]);

  game.tick(3.4);
  const before = game.snapshot(pilot);
  const target = expectPresent(before.sideShooter?.enemies.find(enemy => enemy.id === openingPatrol.id));
  assert.ok(target.station > trackDistance(before.time, before.track));

  game.command(pilot, { type: 'blaster', firing: true });
  game.command(pilot, { type: 'blaster', firing: false });
  game.tick(0.35);
  assert.ok(game.snapshot(pilot).events.some(event => event.type === 'destroy' && event.enemyId === openingPatrol.id));
});

void test('Race regroups through five connected rooms with a shared score for each finish', () => {
  const game = start(2, 517, 'race');
  const [host, guest] = crew;
  let entry = game.snapshot(host);
  const points = [];
  for (const grade of [1, 2, 3, 4, 5]) {
    assert.equal(entry.flightMode, 'magnetic-sprint');
    assert.equal(entry.magneticRace?.phase, 'entry');
    const section = expectPresent(entry.track.magneticSections?.at(-1));
    assert.equal(section.grade, grade);
    assert.deepEqual(section.connections, { fromPrevious: grade > 1, toNext: grade < 5 });
    const preview = entry.track.magneticPreview;
    assert.equal(preview?.station, grade < 5 ? section.station + MAGNETIC_LENGTH : undefined);
    assert.equal(preview?.grade, grade < 5 ? grade + 1 : undefined);
    assert.equal(entry.score?.current?.number, grade);
    assert.equal(entry.score.current.grade, grade);
    assert.equal(entry.result, null);
    assert.ok(Math.abs(section.station - (grade - 1) * MAGNETIC_LENGTH) < 1e-8);
    assert.equal(section.obstacles.some(obstacle => obstacle.kind === 'mine'), grade === 5);
    if (grade === 5) assert.ok(section.obstacles.some(obstacle => obstacle.slotHalfArc !== undefined));
    assert.equal(section.mathGates.length, 3);
    const regroup = until(game, state => state.magneticRace?.phase === 'regroup', { size: 2, avoidSprintMines: true });
    assert.equal(regroup.question, null);
    const { standings, elapsed } = expectPresent(regroup.magneticRace);
    const liveScore = expectPresent(regroup.score);
    const sprint = expectPresent(liveScore.current);
    assert.deepEqual(sprint.basis, { kind: 'sprint', firstFinishSeconds: elapsed });
    assert.equal(sprint.points, roomPoints(sprint.basis, section.grade));
    assert.ok(sprint.points > 0 && elapsed < regroup.time - section.startAt);
    points.push(sprint.points);
    assert.deepEqual(game.snapshot(guest).score, liveScore);
    assert.equal(standings.at(0)?.place, 1);
    assert.deepEqual(game.snapshot(guest).magneticRace?.standings, standings);
    game.tick(MAGNETIC_RESULTS_SECONDS / 2);
    assert.deepEqual(game.snapshot(host).score, liveScore);
    entry = until(game, state => state.phase === 'won' || (state.score?.completed ?? 0) >= grade, { size: 2 });
    if (preview) {
      const { startAt, exitAt, ...layout } = expectPresent(entry.track.magneticSections?.at(-1));
      assert.deepEqual(layout, preview);
      assert.equal(exitAt, null);
      assert.equal(startAt, entry.track.magneticSections?.at(-2)?.exitAt);
    }
  }
  const result = expectPresent(entry.result);
  assert.equal(result.reason, 'complete');
  assert.deepEqual(game.snapshot(guest).result, result);
  const { waypoints, score } = expectPresent(result.report);
  assert.equal(score.completed, 5);
  assert.equal(score.roomCount, 5);
  assert.deepEqual(score.rooms.map(room => room.points), points);
  assert.equal(score.total, points.reduce((total, value) => total + value, 0));
  assert.deepEqual(waypoints.flatMap(waypoint => waypoint.kind === 'mode' ? [waypoint.grade] : []), [1, 2, 3, 4, 5]);
  assert.ok(waypoints.some(waypoint =>
    waypoint.kind === 'boss' && waypoint.boss === 'spider' && waypoint.resolution?.outcome === 'passed'));
  assert.equal(entry.track.magneticSections?.length, 5);
  assert.ok(Math.abs(trackDistance(result.time, entry.track) - MAGNETIC_LENGTH * 5) < 1e-8);
});

void test('room counts ignore the seeded position of dialogue and room points scale across all five grades', () => {
  for (const seed of [1, 3, 517, 5509]) {
    assert.equal(countRooms(planContract(seed)), 12);
    assert.equal(countRooms(planContract(seed, 'math-challenges')), 11);
    assert.equal(countRooms(planContract(seed, 'race')), 5);
    assert.equal(countRooms(planContract(seed, 'side-shooter')), 5);
  }
  assert.deepEqual(([1, 2, 3, 4, 5] as const).map(scoreMultiplier), [1, 1.25, 1.5, 1.75, 2]);
  assert.equal(roomPoints({ kind: 'damage', dealt: 4, taken: 5 }, 3), -2);
  assert.equal(roomPoints({ kind: 'damage', dealt: 4, taken: 4.1 }, 3), 0);
  assert.equal(roomPoints({ kind: 'sprint', firstFinishSeconds: null }, 5), 0);
  assert.ok(roomPoints({ kind: 'sprint', firstFinishSeconds: 6 }, 2) >
    roomPoints({ kind: 'sprint', firstFinishSeconds: 8 }, 2));
});

void test('Normal deals both flight modes before the midpoint and shares their layouts with practice', () => {
  const seenSprint = new Set<string>();
  const seenGallery = new Set<string>();
  for (let seed = 1; seed <= 32; seed++) {
    const steps = planContract(seed);
    const sprints = steps.filter(step => step.kind === 'magnetic');
    const galleries = steps.filter(step => step.kind === 'side');
    assert.equal(sprints.length, 1);
    assert.equal(galleries.length, 1);
    const sprint = expectPresent(sprints.at(0));
    const gallery = expectPresent(galleries.at(0));
    assert.deepEqual([sprint.campaign?.number, gallery.campaign?.number].sort(), [4, 6]);
    assert.equal(sprint.campaign?.baseGrade, sprint.campaign?.number === 4 ? 1 : 2);
    assert.equal(gallery.campaign?.baseGrade, gallery.campaign?.number === 4 ? 1 : 2);
    seenSprint.add(sprint.layout);
    seenGallery.add(gallery.layout);
    for (const mode of ['race', 'side-shooter'] as const) {
      const standalone = planContract(seed, mode).flatMap(step => 'layout' in step ? [step.layout] : []);
      assert.equal(standalone[0], mode === 'race' ? sprint.layout : gallery.layout);
      assert.equal(new Set(standalone).size, 5);
    }

    const game = start(4, seed);
    const options = { size: 4, pose: (state: Snapshot) => flyHardRoutes(state, 'LLLL') };
    for (const room of [4, 6]) {
      const state = until(game, snap => snap.score?.current?.number === room, options);
      assert.equal(state.stage?.label, sprint.campaign.number === room ? sprint.label : gallery.label);
      assert.ok(state.magneticRace ?? state.sideShooter);
      assert.equal(state.question, null);
    }
  }
  assert.deepEqual(seenSprint, new Set(SPRINT_VARIANTS));
  assert.deepEqual(seenGallery, new Set(GALLERY_VARIANTS));
});

void test('Math Challenges keep all four junctions and reach the original final boss', () => {
  const game = start(1, 517, 'math-challenges');
  const mathOnly = (matches: (state: Snapshot) => boolean) => until(game, state => {
    assert.equal(state.flightMode, 'math-tunnel');
    assert.equal(state.sideShooter, null);
    assert.equal(state.magneticRace, null);
    return matches(state);
  });
  const compound = mathOnly(state => state.bossIntro?.kind === 'compound');
  const intact = compound.players.filter(player => player.shield > 0).length;
  assert.equal(compound.enemies[0].maxShield, 2 * Math.round(ENEMIES.compound.shield * DIFFICULTIES[1].combat.shield * intact));
  game.tick(0.5);
  const approach = game.snapshot(crew[0]);
  assert.ok(Math.abs(approach.time - compound.time - 0.5) < 1e-8);
  assert.equal(approach.bossIntro?.kind, 'compound');
  assert.equal(approach.question, null);
  const moon = mathOnly(state => state.bossIntro?.kind === 'moon');
  game.tick(0.5);
  const reveal = game.snapshot(crew[0]);
  assert.equal(reveal.time, moon.time);
  assert.ok(expectPresent(reveal.bossIntro).age > expectPresent(moon.bossIntro).age);
  const end = mathOnly(state => state.result !== null);
  const result = expectPresent(end.result);
  const { score, waypoints } = expectPresent(result.report);
  assert.equal(score.roomCount, 11);
  assert.equal(score.completed, 11);
  assert.ok(score.rooms.every(room => room.mode === 'math-tunnel'));
  assert.equal(result.reason, 'complete');
  assert.deepEqual(waypoints.flatMap(waypoint => waypoint.kind === 'boss' ? [waypoint.boss] : []),
    ['warden', 'compound', 'moon']);
  assert.equal(waypoints.filter(waypoint => waypoint.kind === 'junction').length, 4);
  assert.deepEqual(waypoints.at(0), { kind: 'mode', mode: 'math-tunnel', at: 0, grade: 1 });
});

void test('leaving releases the seat immediately in the bay and after an active run', () => {
  const game = new GameSession({ code: 'ABC234', seed: () => 517 });
  for (const id of crew) assert.ok(game.addPlayer(id));
  assert.equal(game.addPlayer('replacement'), false);

  game.leavePlayer(crew[3]);
  assert.ok(game.addPlayer('replacement'));
  game.command(crew[0], { type: 'contract-format', format: 'side-shooter' });
  for (const id of [...crew.slice(1, 3), 'replacement']) game.command(id, { type: 'ready' });
  assert.equal(game.command(crew[0], { type: 'start' }), undefined);
  game.leavePlayer('replacement');
  assert.ok(game.snapshot(crew[0]).players.some(player => player.id === 'replacement' && !player.connected));
  assert.equal(game.setConnected('replacement', true), false);
  assert.equal(game.addPlayer('next'), false);

  game.setConnected(crew[2], false);
  const done = until(game, snap => snap.result !== null);
  assert.equal(done.result?.crewSize, 4);
  assert.ok(done.result.report?.pilots.some(pilot => pilot.id === 'replacement'));
  game.command(crew[0], { type: 'lobby' });
  assert.ok(game.addPlayer('next'));
  assert.equal(game.setConnected(crew[2], true), true);
  assert.deepEqual(game.snapshot(crew[0]).players.map(player => player.id), [...crew.slice(0, 3), 'next']);
});

void test('seats rotate through their checked types and rank changes never upgrade an open answer', () => {
  const [pilot, wing] = crew;
  const game = new GameSession({ seed: () => 517 });
  for (const id of crew) assert.ok(game.addPlayer(id));
  game.command(pilot, { type: 'math-loadout', families: ['subtraction', 'division'], rank: 2 });
  game.command(wing, { type: 'math-loadout', families: ['multiplication'], rank: 1 });
  for (const id of crew.slice(1)) game.command(id, { type: 'ready' });
  assert.equal(game.command(pilot, { type: 'start' }), undefined);

  const first = until(game, state => Boolean(state.question), { size: 4, answer: false });
  const question = expectPresent(first.question);
  const guest = expectPresent(game.snapshot(wing).question);
  assert.deepEqual(question.weapon, { kind: 'subtraction', level: 2 });
  assert.deepEqual(guest.weapon, { kind: 'multiplication', level: 1 });
  game.command(pilot, { type: 'weapon-rank', step: 1 });
  assert.deepEqual(game.snapshot(pilot).question, question);
  assert.deepEqual(game.snapshot(wing).question, guest);
  game.command(pilot, { type: 'answer', question: question.id, values: solvePrompt(question) });
  const fired = expectPresent(game.snapshot(pilot).events.findLast(event => event.type === 'shot'));
  assert.equal(fired.fire?.rank, 2);

  const next = until(game, state => Boolean(state.question), { size: 4, answer: false });
  const harder = expectPresent(next.question);
  assert.deepEqual(harder.weapon, { kind: 'division', level: 3 });
  game.command(pilot, { type: 'weapon-rank', step: -1 });
  game.command(pilot, { type: 'weapon-rank', step: 1 });
  game.command(pilot, { type: 'answer', question: harder.id, values: solvePrompt(harder) });
  assert.equal(game.snapshot(pilot).question, null);
  const lowered = until(game, state => Boolean(state.question), { size: 4, answer: false });
  assert.ok(lowered.time > next.time);
  assert.deepEqual(lowered.question?.weapon, { kind: 'division', level: 2 });
  assert.deepEqual(game.snapshot(wing).question, guest);
  assert.equal(pilotIn(lowered, pilot).weapons.rank, 3);

  game.setConnected(pilot, false);
  game.setConnected(pilot, true);
  assert.deepEqual(game.snapshot(pilot).question, lowered.question);
  assert.deepEqual(pilotIn(game.snapshot(pilot), pilot).weapons, { families: ['subtraction', 'division'], rank: 3 });
});

void test('the Warden reveal moves the shared rail, then the crew repairs on the live rail', () => {
  const game = start(2);
  const [pilot, wing] = crew;
  const intro = until(game, state => state.bossIntro?.kind === 'warden', { size: 2, pose: followBypass });
  assert.deepEqual(intro.bossIntro, game.snapshot(wing).bossIntro);
  assert.equal(intro.question, null);
  const ships = intro.players.filter(player => player.shield > 0).length;
  assert.equal(intro.enemies[0].maxShield, 2 * Math.round(ENEMIES.warden.shield * DIFFICULTIES[2].combat.shield * ships));
  game.command(pilot, { type: 'drive', x: 0, y: 0.25 });
  game.tick(0.7);
  const playing = game.snapshot(pilot);
  const animated = expectPresent(playing.bossIntro);
  assert.ok(Math.abs(playing.time - intro.time - 0.7) < 1e-8);
  assert.ok(Math.abs(animated.age - expectPresent(intro.bossIntro).age - 0.7) < 1e-8);
  assert.ok(trackDistance(playing.time, playing.track) > trackDistance(intro.time, intro.track) + 7);
  assert.ok(playing.players[0].y > intro.players[0].y);
  assert.equal(playing.question, null);
  assert.equal(game.snapshot(wing).question, null);
  assert.equal(game.snapshot(wing).time, playing.time);
  assert.deepEqual(game.snapshot(wing).bossIntro, animated);
  assert.deepEqual(playing.events, intro.events);
  game.command(pilot, { type: 'set-paused', paused: true });
  const held = game.snapshot(pilot);
  game.tick(8);
  assert.deepEqual(game.snapshot(pilot), held);
  game.command(pilot, { type: 'set-paused', paused: false });
  game.tick(animated.duration - animated.age + 0.05);
  const armed = game.snapshot(pilot);
  assert.equal(armed.bossIntro, undefined);
  assert.equal(armed.question, null);
  const duration = ENEMIES.warden.first * DIFFICULTIES[2].combat.interval * 1.35;
  assert.ok(Math.abs(expectPresent(armed.enemies.at(0)).attackingIn - (duration - 0.05)) < 1e-8);
  const live = until(game, state => state.stage?.id === 'canteen' && state.players[0].shield < 100,
    { size: 2, answer: false });
  assert.equal(live.bossIntro, undefined);
  const vent = until(game, state => state.events.some(event => event.type === 'boss-phase' && event.boss === 'warden'),
    { size: 2 });
  assert.equal(vent.stage?.kind, 'combat');
  const approach = until(game, state => state.stage?.id === 'repair-canteen', { size: 2, pose: followBypass });
  const gate = expectPresent(approach.stage?.repairAt);
  game.command(pilot, { type: 'drive', x: 0, y: 0.1 });
  game.tick(gate - approach.time + 0.13);
  const after = game.snapshot(pilot);
  const repair = expectPresent(after.events.findLast(event => event.repair)?.repair);
  assert.equal(repair.at, gate);
  assert.ok(after.time > gate);
  assert.ok(after.players.every(member => member.shield === MAX_SHIELD));
  assert.deepEqual(game.snapshot(wing).events.findLast(event => event.repair)?.repair, repair);

});

void test('a missed shot puts only its pilot in review, including when that pilot rejoins', () => {
  const game = start(2);
  const first = until(game, snap => snap.question !== null, { size: 2, answer: false });
  const firstQuestion = expectPresent(first.question);
  const other = expectPresent(game.snapshot(crew[1]).question);
  game.command(crew[0], { type: 'answer', question: firstQuestion.id, values: firstQuestion.expressions.map(solve) });
  game.command(crew[1], { type: 'answer', question: other.id, values: ['-999'] });
  game.tick(1.1);
  const next = game.snapshot(crew[0]);
  const reviewing = game.snapshot(crew[1]);
  assert.ok(next.question);
  assert.match(next.question.expressions[0], / \+ /u);
  assert.equal(next.mathReview, null);
  assert.equal(reviewing.question, null);
  assert.equal(reviewing.mathReview?.questionId, other.id);
  assert.deepEqual(next.events, reviewing.events);
  assert.ok(reviewing.players.every(player => !Object.hasOwn(player, 'weaponCycle') &&
    !Object.hasOwn(player, 'practice') && !Object.hasOwn(player, 'questions')));
  game.setConnected(crew[1], false);
  game.setConnected(crew[1], true);
  assert.deepEqual(game.snapshot(crew[1]).mathReview, reviewing.mathReview);

  game.command(crew[1], { type: 'continue-math-review', question: firstQuestion.id });
  assert.deepEqual(game.snapshot(crew[1]).mathReview, reviewing.mathReview);
  game.command(crew[1], { type: 'continue-math-review', question: other.id });
  game.tick(0.1);
  const retry = game.snapshot(crew[1]);
  assert.equal(retry.mathReview, null);
  assert.ok(retry.question);
  assert.match(retry.question.expressions[0], / \+ /u);
  assert.equal(next.question.lesson?.skill, 'addition');
  assert.equal(retry.question.lesson?.skill, 'addition');
  assert.notEqual(retry.question.id, other.id);
  game.command(crew[1], { type: 'continue-math-review', question: other.id });
  assert.equal(game.snapshot(crew[1]).question?.id, retry.question.id);
});

void test('a pilot can keep reviewing while their teammate clears the wave and flies into the next fight', () => {
  const game = start(2);
  until(game, snap => snap.question !== null, { size: 2, answer: false });
  const missed = expectPresent(game.snapshot(crew[1]).question);
  game.command(crew[1], { type: 'answer', question: missed.id, values: ['-999'] });
  const review = game.snapshot(crew[1]).mathReview;
  assert.ok(review);
  const nextFight = until(game, snap => snap.stage?.id === 'canteen' && snap.question !== null, { size: 2 });
  assert.equal(nextFight.mathReview, null);
  assert.equal(game.snapshot(crew[1]).question, null);
  assert.deepEqual(game.snapshot(crew[1]).mathReview, review);
  game.command(crew[1], { type: 'continue-math-review', question: missed.id });
  game.tick(0.1);
  assert.equal(game.snapshot(crew[1]).question?.lesson?.skill, missed.lesson?.skill);
});

void test('the Level 1 portrait briefing holds the clock while the crew steers and opens an unspent intake', () => {
  const game = start(4);
  const before = game.snapshot(crew[0]);
  const first = before.dialogue;
  assert.ok(first);
  assert.ok(first.length > 1);
  for (const id of crew) assert.equal(game.snapshot(id).dialogue?.text, first.text);
  game.command(crew[0], { type: 'advance', dialogue: first.id });
  game.command(crew[0], { type: 'drive', x: 1, y: 1 });
  game.command(crew[1], { type: 'drive', x: -1, y: -1 });
  game.tick(0.5);
  const talking = game.snapshot(crew[1]);
  assert.equal(talking.time, 0);
  assert.equal(talking.stage, null);
  assert.deepEqual(talking.track, before.track);
  assert.deepEqual(talking.events, before.events);
  assert.ok(talking.players[0].x > before.players[0].x && talking.players[0].y > before.players[0].y);
  assert.ok(talking.players[1].x < before.players[1].x && talking.players[1].y < before.players[1].y);
  assert.deepEqual(talking.players, game.snapshot(crew[0]).players);
  assert.equal(talking.dialogue?.id, first.id);
  for (const id of crew.slice(1)) game.command(id, { type: 'advance', dialogue: first.id });
  assert.notEqual(game.snapshot(crew[0]).dialogue?.id, first.id);
  clearDialogue(game, 4);
  const intake = game.snapshot(crew[0]);
  assert.equal(intake.stage?.id, 'intake');
  assert.equal(intake.time, 0);
  assert.equal(intake.score?.completed, 0);
  game.tick(0.5);
  const flying = game.snapshot(crew[0]);
  assert.equal(flying.time, 0.5);
  assert.ok(flying.players[0].x > talking.players[0].x);
  const different = new Set([11, 42, 289, 561, 5509].map(seed => start(1, seed).snapshot(crew[0]).dialogue?.text));
  assert.ok(different.size >= 3);
});

void test('Salvage Run shares the midpoint evidence and the same cargo returns on the Moon reveal', () => {
  const [host, guest] = crew;
  const game = start(2, 28);
  const briefing = expectPresent(game.snapshot(host).dialogue);
  const job = expectPresent(JOBS.find(candidate => briefing.text.includes(candidate.cargo)));
  const controls = { size: 2, pose: (state: Snapshot) => flyHardRoutes(state, 'LLLL') };
  const intake = until(game, state => Boolean(state.radio), controls);
  assert.equal(intake.stage?.id, 'intake');
  assert.equal(intake.phase, 'flying');
  assert.equal(intake.dialogue, null);
  assert.equal(intake.stage.repairAt, undefined);
  assert.deepEqual(intake.radio, game.snapshot(guest).radio);
  game.tick(0.35);
  assert.ok(game.snapshot(guest).time > intake.time);
  assert.deepEqual(game.snapshot(guest).radio, intake.radio);
  const midpoint = until(game, state => Boolean(state.dialogue), controls);
  assert.equal(midpoint.stage?.id, 'repair-arbitration');
  assert.equal(midpoint.score?.completed, 7);
  assert.equal(midpoint.radio, undefined);
  const cards = expectPresent(midpoint.dialogue).length;
  assert.ok(cards >= 2 && cards <= 3);
  const lines: string[] = [];
  const french: string[] = [];
  for (let index = 0; index < cards; index++) {
    const card = expectPresent(game.snapshot(host).dialogue);
    assert.deepEqual(card, game.snapshot(guest).dialogue);
    lines.push(card.text);
    french.push(expectPresent(card.textFr));
    game.command(host, { type: 'advance', dialogue: card.id });
    game.tick(0.35);
    assert.equal(game.snapshot(guest).dialogue?.id, card.id);
    assert.equal(game.snapshot(guest).time, midpoint.time);
    game.command(guest, { type: 'advance', dialogue: card.id });
  }
  assert.ok(lines.some(line => line.includes(job.fraud)));
  assert.ok(french.some(line => line.includes(job.fr.fraud)));
  assert.ok(lines.every(line => !line.includes('food court')));
  const finale = until(game, state => state.bossIntro?.kind === 'moon', controls);
  assert.equal(finale.score?.current?.number, 12);
  assert.equal(finale.dialogue, null);
  assert.deepEqual(finale.bossIntro, game.snapshot(guest).bossIntro);
  assert.ok(finale.bossIntro?.line.text.includes(job.cargo));
  assert.ok(finale.bossIntro?.line.textFr.includes(job.fr.cargo));
});

void test('Math Challenges shares a complete seeded bilingual aside on the comms clock', () => {
  const [host, guest] = crew;
  const game = start(2, 11, 'math-challenges');
  const lines = getEasterEgg(randomFor(11, 'easter-egg:impound'));
  const aside = until(game, state => state.dialogue !== null && state.stage?.id === 'salvage-junction-bypass', { size: 2, x: 0 });
  assert.equal(aside.phase, 'dialogue');
  assert.equal(aside.enemies.length, 0);
  assert.equal(aside.dialogue?.length, lines.length);

  for (const [index, line] of lines.entries()) {
    const dialogue = expectPresent(game.snapshot(host).dialogue);
    assert.deepEqual(game.snapshot(guest).dialogue, dialogue);
    assert.deepEqual({ speaker: dialogue.speaker, text: dialogue.text, textFr: dialogue.textFr }, line);
    assert.equal(dialogue.index, index);
    game.command(host, { type: 'advance', dialogue: dialogue.id });
    game.tick(0.35);
    assert.equal(game.snapshot(guest).dialogue?.id, dialogue.id);
    assert.equal(game.snapshot(guest).time, aside.time);
    game.command(guest, { type: 'advance', dialogue: dialogue.id });
  }

  const resumed = game.snapshot(host);
  assert.equal(resumed.stage?.id, 'impound');
  assert.equal(resumed.phase, 'flying');
  assert.equal(resumed.time, aside.time);
});

void test('reconnecting to the same dialogue card keeps Continue and an offline pilot can catch up', () => {
  const [host, guest] = crew;
  const game = start(2, 517, 'math-challenges');
  const aside = until(game, state => state.stage?.id === 'intake' && state.phase === 'dialogue', { size: 2 });
  const first = expectPresent(aside.dialogue);
  game.command(guest, { type: 'advance', dialogue: first.id });
  assert.ok(game.snapshot(guest).dialogue?.advanced);

  game.setConnected(guest, false);
  game.tick(0.25);
  assert.equal(game.snapshot(host).dialogue?.total, 1);
  assert.equal(game.snapshot(host).dialogue?.ready, 0);
  game.setConnected(guest, true);
  assert.equal(game.snapshot(guest).dialogue?.id, first.id);
  assert.equal(game.snapshot(guest).dialogue?.advanced, true);
  assert.equal(game.snapshot(host).dialogue?.ready, 1);

  game.command(host, { type: 'advance', dialogue: first.id });
  const second = expectPresent(game.snapshot(host).dialogue);
  assert.equal(second.index, 1);
  game.command(guest, { type: 'advance', dialogue: first.id });
  assert.equal(game.snapshot(guest).dialogue?.ready, 0);

  game.command(host, { type: 'advance', dialogue: second.id });
  game.setConnected(guest, false);
  game.tick(0.05);
  const third = expectPresent(game.snapshot(host).dialogue);
  assert.equal(third.index, 2);
  game.setConnected(guest, true);
  assert.equal(third.ready, 0);
  assert.equal(third.advanced, false);
  assert.deepEqual(game.snapshot(guest).dialogue, { ...third, total: 2 });

  game.tick(17.9);
  assert.equal(game.snapshot(guest).dialogue?.id, third.id);
  assert.equal(game.snapshot(guest).time, aside.time);
  game.tick(0.11);
  for (const id of [host, guest]) {
    const resumed = game.snapshot(id);
    assert.equal(resumed.dialogue, null);
    assert.equal(resumed.stage?.id, 'inspection');
    assert.ok(Math.abs(resumed.time - expectPresent(resumed.stage).age - aside.time) < 1e-8);
  }
});

void test('dialogue steering respects the walls and wall damage resumes with the race', () => {
  const game = start(1);
  game.command(crew[0], { type: 'drive', x: 1, y: 0 });
  game.tick(2);
  const talking = game.snapshot(crew[0]);
  assert.equal(talking.phase, 'dialogue');
  assert.equal(talking.time, 0);
  assert.ok(talking.players[0].x > 4 && talking.players[0].x < 9.6);
  assert.equal(talking.players[0].shield, 100);
  assert.equal(talking.events.some(event => event.type === 'impact'), false);

  clearDialogue(game, 1);
  game.tick(0.15);
  const resumed = game.snapshot(crew[0]);
  assert.equal(resumed.players[0].x, talking.players[0].x);
  assert.equal(resumed.players[0].shield, 100 - WALL_DAMAGE);
  assert.ok(resumed.events.some(event => event.source === 'wall'));
});

void test('both steering axes move during the same live prompt and altitude stays bounded', () => {
  const game = start(1);
  const before = until(game, snap => snap.question !== null, { answer: false });
  game.command(crew[0], { type: 'drive', x: 1, y: 1 });
  game.tick(1.7);
  const up = game.snapshot(crew[0]);
  assert.ok(up.players[0].x > before.players[0].x);
  assert.ok(up.players[0].y > 2);
  assert.ok(up.players[0].y < 6.1);
  assert.ok(up.events.some(event => event.source === 'wall'));
  assert.equal(up.question?.id, before.question?.id);
  game.command(crew[0], { type: 'drive', x: -1, y: -1 });
  game.tick(2.2);
  const down = game.snapshot(crew[0]);
  assert.ok(down.players[0].x < up.players[0].x);
  assert.ok(down.players[0].y < 0);
  assert.ok(down.players[0].y > -2.95);
  assert.equal(down.question?.id, before.question?.id);
  assert.ok(down.time > before.time);
});

void test('a wrong shot spends the chance to fire, and the next correct shot leaves shield unchanged', () => {
  const game = start(1);
  const damaged = until(game, snap => snap.question !== null && snap.players[0].shield < 100, { answer: false });
  const { id: questionId, expressions: [expression], lesson } = expectPresent(damaged.question);
  game.command(crew[0], { type: 'answer', question: questionId, values: ['-999'] });
  const missed = game.snapshot(crew[0]);
  assert.equal(missed.question, null);
  assert.equal(missed.players[0].shield, damaged.players[0].shield);
  assert.deepEqual(missed.enemies, damaged.enemies);
  assert.deepEqual(missed.score, damaged.score);
  const last = missed.events.length - 1;
  assert.equal(missed.events[last].type, 'misfire');
  assert.deepEqual(missed.events[last].failure, { reason: 'wrong-answer', at: damaged.time });
  const review = expectPresent(missed.mathReview, 'Expected a worked answer after missing');
  assert.equal(review.reason, 'wrong-answer');
  assert.equal(review.problems[0].submitted, -999);
  assert.equal(review.problems[0].solution.expression, expression);
  assert.equal(review.problems[0].solution.answer, Number(solve(expression)));

  game.command(crew[0], { type: 'continue-math-review', question: questionId });
  game.tick(0.9);
  assert.equal(game.snapshot(crew[0]).question, null);
  game.tick(0.2);
  const next = game.snapshot(crew[0]).question;
  assert.ok(next && next.id !== questionId);
  assert.equal(next.lesson?.skill, lesson?.skill);
  game.command(crew[0], { type: 'answer', question: next.id, values: next.expressions.map(solve) });
  const fired = game.snapshot(crew[0]);
  assert.equal(fired.players[0].shield, missed.players[0].shield);
  assert.ok(fired.events.some(event => event.type === 'shot' && event.actorId === crew[0] && event.enemyId === next.targetId));
});

void test('answering quickly clears an encounter before it can fire', () => {
  const fast = until(start(1, 517, 'math-challenges'), snap => snap.stage?.kind === 'fork');
  assert.equal(fast.players[0].shield, 100);
  assert.ok(!fast.events.some(event => event.source === 'enemy'));

  const slow = start(1, 517, 'math-challenges');
  const hit = until(slow, snap => snap.events.some(event => event.source === 'enemy'), { answer: false });
  const cleared = until(slow, snap => snap.stage?.kind === 'fork');
  assert.ok(hit.players[0].shield < fast.players[0].shield);
  assert.equal(cleared.players[0].shield, MAX_SHIELD);
  assert.ok(cleared.events.some(event => event.repair?.pilots.some(pilot => pilot.id === crew[0] && pilot.restored > 0)));
  assert.ok(cleared.time > fast.time);
});

void test('an expired shot reports its own outcome while enemies keep damaging shields', () => {
  const game = start(4);
  const first = until(game, snap => snap.question !== null, { size: 4, answer: false });
  const expired = until(game, snap => snap.events.some(event => event.type === 'timeout' && event.actorId === crew[0]), { size: 4, answer: false });
  const question = expectPresent(first.question);
  assert.ok(expired.time >= question.deadline);
  assert.equal(expired.question, null);
  assert.equal(expired.enemies[0].shield, first.enemies[0].shield);
  const impacts = expired.events.filter(event => event.type === 'impact' && event.targetId === crew[0]);
  assert.ok(impacts.length > 0);
  assert.ok(impacts.every(event => event.source === 'enemy'));
  const damage = impacts.reduce((total, event) => total + expectPresent(event.amount, 'Expected an impact amount'), 0);
  assert.equal(expired.players[0].shield, first.players[0].shield - damage);
  const review = expectPresent(expired.mathReview, 'Expected a worked answer after timing out');
  assert.equal(review.questionId, question.id);
  assert.equal(review.reason, 'timeout');
  assert.equal(review.problems[0].submitted, null);
  const whileReviewing = until(game, snap => snap.players[0].shield < expired.players[0].shield, { size: 4, answer: false });
  assert.deepEqual(whileReviewing.mathReview, expired.mathReview);
  assert.equal(whileReviewing.question, null);
});

void test('a human wall scrape is charged once until the pilot separates', () => {
  const game = start(2);
  clearDialogue(game, 2);
  game.command(crew[0], { type: 'drive', x: -1, y: 0 });
  for (let i = 0; i < 20; i++) game.tick(0.1);
  const first = game.snapshot(crew[0]);
  assert.ok(first.debris.some(item => item.kind === 'scrap'));
  assert.equal(first.players[0].shield, 100 - WALL_DAMAGE);
  assert.equal(first.players[1].shield, 100);
  assert.equal(first.events.filter(event => event.source === 'wall').length, 1);
  game.command(crew[0], { type: 'drive', x: 1, y: 0 });
  game.tick(0.22);
  game.command(crew[0], { type: 'drive', x: -1, y: 0 });
  game.tick(0.8);
  assert.equal(game.snapshot(crew[0]).players[0].shield, 100 - WALL_DAMAGE * 2);
});

void test('scrap shatters once for the room and damages every pilot who hits it on that step', () => {
  const game = start(4, 517, 'math-challenges');
  const approach = until(game, snap => snap.stage?.id === 'junction-pressure', { size: 4, x: 1.45 });
  const [obstacle] = approach.debris;
  assert.ok(obstacle);
  while (game.snapshot(crew[0]).time < obstacle.at + 0.3) {
    for (const id of crew) steer(game, id, obstacle.x, id === crew[2] ? 2.8 : obstacle.y);
    game.tick(0.05);
  }
  const passed = game.snapshot(crew[0]);
  const hits = passed.events.filter(event => event.debrisImpact?.obstacle.id === obstacle.id);
  assert.deepEqual(hits.map(event => event.targetId), [crew[0], crew[1], crew[3]]);
  const impacts = hits.map(event => expectPresent(event.debrisImpact));
  assert.deepEqual(impacts.map(impact => impact.obstacle.id), hits.map(() => obstacle.id));
  assert.equal(new Set(impacts.map(impact => impact.at)).size, 1);
  assert.deepEqual(impacts.map(impact => impact.shatters), [true, false, false]);
  assert.ok(!passed.debris.some(item => item.id === obstacle.id));
  assert.deepEqual(game.snapshot(crew[2]).events, passed.events);
  const charges = passed.players.map((player, index) => approach.players[index].shield - player.shield);
  assert.deepEqual(charges, [DEBRIS_DAMAGE, DEBRIS_DAMAGE, 0, DEBRIS_DAMAGE]);
});

void test('the first pack scales to four targets and enemies fire while math is open', () => {
  const game = start(4);
  const active = until(game, snap => snap.question !== null, { size: 4, answer: false });
  assert.equal(active.enemies.length, 4);
  assert.equal(new Set(active.enemies.flatMap(enemy => enemy.targetIds)).size, 4);
  assert.ok(!Object.hasOwn(expectPresent(active.question), 'answers'));
  const underFire = until(game, snap => snap.players.every(player => snap.events.some(event =>
    event.source === 'enemy' && event.targetId === player.id)), { size: 4, answer: false });
  assert.ok(underFire.time > active.time);
  assert.equal(underFire.question?.id, active.question?.id);
  assert.ok(underFire.players.every((player, index) => player.shield === active.players[index].shield - INTAKE_HIT));
});

void test('only the current route leader can hold the room, including a live shot, or resume after a handoff', () => {
  const game = new GameSession({ code: 'ABC234', seed: () => 517 });
  game.addPlayer(crew[0]);
  game.command(crew[0], { type: 'pilot', pilot: 'molt' });
  game.addPlayer(crew[1]);
  game.command(crew[1], { type: 'ready' });
  assert.ok(game.command(crew[0], { type: 'set-paused', paused: true }));
  game.command(crew[0], { type: 'start' });
  const comms = game.snapshot(crew[0]);
  assert.equal(comms.hostId, crew[0]);
  assert.equal(comms.leaderId, crew[1]);
  assert.ok(game.command(crew[0], { type: 'set-paused', paused: true }));
  assert.equal(game.snapshot(crew[0]).paused, false);

  game.command(crew[1], { type: 'set-paused', paused: true });
  const heldComms = game.snapshot(crew[0]);
  assert.equal(heldComms.paused, true);
  const dialogue = expectPresent(comms.dialogue);
  for (const id of crew.slice(0, 2)) game.command(id, { type: 'advance', dialogue: dialogue.id });
  game.tick(30);
  assert.deepEqual(game.snapshot(crew[0]), heldComms);
  game.command(crew[1], { type: 'set-paused', paused: false });

  const combat = until(game, snap => snap.question !== null, { size: 2, answer: false });
  const question = expectPresent(combat.question);
  game.command(crew[0], { type: 'drive', x: 1, y: 1, roll: -1 });
  game.tick(0.13);
  game.command(crew[1], { type: 'set-paused', paused: true });
  const heldShot = game.snapshot(crew[0]);
  assert.ok(pilotIn(heldShot, crew[0]).roll > 1);
  assert.ok(game.command(crew[0], { type: 'set-paused', paused: false }));
  game.command(crew[0], { type: 'answer', question: question.id, values: question.expressions.map(solve) });
  game.command(crew[0], { type: 'drive', x: -1, y: -1, roll: 1 });
  game.tick(310);
  assert.deepEqual(game.snapshot(crew[0]), heldShot);
  assert.equal(game.snapshot(crew[1]).paused, true);

  game.setConnected(crew[1], false);
  assert.equal(game.snapshot(crew[0]).leaderId, crew[0]);
  assert.equal(game.snapshot(crew[0]).paused, true);
  game.command(crew[0], { type: 'set-paused', paused: false });
  game.tick(0.2);
  const resumed = game.snapshot(crew[0]);
  assert.equal(resumed.paused, false);
  assert.equal(resumed.question?.id, question.id);
  assert.equal(pilotIn(resumed, crew[0]).x, pilotIn(heldShot, crew[0]).x);
  assert.equal(pilotIn(resumed, crew[0]).y, pilotIn(heldShot, crew[0]).y);
  assert.equal(pilotIn(resumed, crew[0]).roll, 0);
  game.command(crew[0], { type: 'answer', question: question.id, values: question.expressions.map(solve) });
  assert.ok(game.snapshot(crew[0]).events.some(event => event.type === 'shot' && event.actorId === crew[0]));
});

void test('the live fork passes from combat to Vesper’s shared route without a dialogue pause', () => {
  const game = new GameSession({ code: 'ABC234', seed: () => 517 });
  game.addPlayer(crew[0]);
  game.command(crew[0], { type: 'pilot', pilot: 'molt' });
  game.addPlayer(crew[1]);
  game.command(crew[1], { type: 'ready' });
  game.command(crew[0], { type: 'start' });
  until(game, snap => snap.stage?.id === 'inspection', { size: 2 });
  const recovery = until(game, snap => snap.stage?.id === 'repair-inspection', { size: 2 });
  assert.equal(recovery.dialogue, null);
  assert.deepEqual(recovery.track.junctions, []);
  const fork = until(game, snap => snap.stage?.kind === 'fork' || snap.phase === 'dialogue', { size: 2 });
  assert.equal(fork.phase, 'flying');
  assert.equal(fork.dialogue, null);
  assert.equal(fork.leaderId, crew[1]);
  assert.ok(fork.stage?.kind === 'fork');
  assert.equal(fork.stage.duration, JUNCTION_SECONDS);
  const forkStarted = fork.time - fork.stage.age;
  assert.ok(Math.abs(forkStarted - (recovery.time - expectPresent(recovery.stage).age + expectPresent(recovery.stage).duration)) < 1e-8);
  const [junction] = fork.track.junctions;
  assert.ok(Math.abs(junction.splitAt - forkStarted - JUNCTION_SECONDS - PORTAL_AFTER_DECISION) < 1e-8);
  assert.ok(junction.mergeAt - junction.splitAt < BRANCH_SECONDS);
  assert.ok(junction.passages.pressure.mouthWidth < junction.passages.bypass.mouthWidth);

  game.command(crew[0], { type: 'drive', x: -1, y: 0 });
  game.command(crew[1], { type: 'drive', x: 1, y: 0 });
  game.tick(0.75);
  game.command(crew[0], { type: 'drive', x: 0, y: 0 });
  game.command(crew[1], { type: 'drive', x: 0, y: 0 });
  const steering = game.snapshot(crew[0]);
  assert.ok(pilotIn(steering, crew[0]).x < 0 && pilotIn(steering, crew[1]).x > 0);
  assert.equal(steering.route, null);

  const locked = until(game, snap => snap.route !== null, { size: 2 });
  assert.equal(locked.route, 'pressure');
  assert.equal(game.snapshot(crew[1]).route, 'pressure');
  assert.deepEqual(locked.track, game.snapshot(crew[1]).track);
  const forkRoom = expectPresent(fork.score?.current);
  const branchRoom = expectPresent(locked.score?.current);
  assert.equal(branchRoom.number, forkRoom.number);
  assert.equal(branchRoom.id, forkRoom.id);
  assert.equal(forkRoom.grade, 1);
  assert.equal(branchRoom.grade, 2);
  assert.equal(branchRoom.route, 'pressure');
  assert.ok(Math.abs(locked.time - expectPresent(locked.stage).age - forkStarted - fork.stage.duration) < 1e-8);
  assert.ok(locked.time < junction.splitAt);
  // The shared rail follows Vesper's choice, but each pilot still has to fit.
  game.command(crew[0], { type: 'drive', x: -1, y: 0 });
  game.tick(junction.splitAt - locked.time - 0.025);
  game.command(crew[0], { type: 'drive', x: 0, y: 0 });
  const beforeMouth = pilotIn(game.snapshot(crew[0]), crew[0]);
  const passed = until(game, snap => snap.time > junction.splitAt, { size: 2 });
  assert.equal(pilotIn(passed, crew[0]).shield, beforeMouth.shield - WALL_DAMAGE);
  assert.equal(pilotIn(passed, crew[1]).shield, 100);
  assert.equal(passed.stage?.id, 'junction-pressure');
  assert.equal(passed.dialogue, null);
  assert.equal(passed.events.filter(event => event.type === 'route').length, 1);
  const impactRoom = expectPresent(passed.score?.current);
  assert.deepEqual(impactRoom.basis, { kind: 'damage', dealt: 0, taken: WALL_DAMAGE });
  assert.equal(impactRoom.points, -Math.round(WALL_DAMAGE * 1.25));

  const atMerge = until(game, snap => snap.time >= junction.mergeAt, { size: 2, x: 0 });
  assert.equal(atMerge.stage?.id, 'junction-pressure');
  const gallery = until(game, snap => snap.stage?.id === 'seizure-gallery', { size: 2, x: 0 });
  assert.ok(Math.abs(gallery.time - expectPresent(gallery.stage).age - junction.mergeAt - MERGE_EXIT_SECONDS) < 1e-8);
  assert.equal(gallery.score?.current?.grade, 2);
});

void test('humans hold their heading through a tunnel bend while autopilot follows the rail', () => {
  const game = start(2);
  const [pilot, guest] = crew;
  until(game, state => state.stage?.id === 'junction', { size: 2 });
  game.command(pilot, { type: 'drive', x: 1, y: 0 });
  game.tick(0.76);
  game.command(pilot, { type: 'drive', x: 0, y: 0 });
  const entry = until(game, state => state.stage?.id === 'junction-pressure', { size: 2 });
  const bot = expectPresent(entry.players.find(member => member.autopilot !== undefined)).id;
  const rail = (state: Snapshot) => railX(trackDistance(state.time, state.track), trackLandmarks(state.track));
  const worldX = (state: Snapshot, id: string) => pilotIn(state, id).x + rail(state);

  game.tick(0.32);
  const bending = game.snapshot(pilot);
  assert.ok(rail(bending) - rail(entry) > 1);
  assert.ok(Math.abs(worldX(bending, pilot) - worldX(entry, pilot)) < 1e-8);
  assert.ok(Math.abs(worldX(bending, guest) - worldX(entry, guest)) < 1e-8);
  assert.ok(worldX(bending, bot) - worldX(entry, bot) > 1);

  game.command(pilot, { type: 'drive', x: 1, y: 0 });
  game.tick(0.15);
  const steered = game.snapshot(pilot);
  assert.ok(Math.abs(worldX(steered, pilot) - worldX(bending, pilot) - 0.15 * LATERAL_SPEED) < 1e-8);
  game.command(pilot, { type: 'drive', x: 0, y: 0 });
  const junction = expectPresent(entry.track.junctions.at(-1));
  const passed = until(game, state => state.time > junction.splitAt + 0.1, { size: 2 });
  assert.equal(pilotIn(passed, pilot).shield, pilotIn(entry, pilot).shield);
  assert.equal(pilotIn(passed, guest).shield, pilotIn(entry, guest).shield - WALL_DAMAGE);
  assert.deepEqual(game.snapshot(guest).players, passed.players);

  const inside = until(game, state => state.time >= junction.splitAt + 1.4,
    { size: 2, pose: () => ({ x: 0, y: 2.2 }) });
  game.command(pilot, { type: 'drive', x: 0, y: 0 });
  game.tick(0.4);
  const coasting = game.snapshot(pilot);
  assert.ok(Math.abs(rail(coasting) - rail(inside)) > 0.1);
  assert.ok(Math.abs(worldX(coasting, pilot) - worldX(inside, pilot)) < 1e-8);
});

void test('a late passage barrier stays at its boosted world station and still hits at crossing', () => {
  const game = start(1);
  const arrival = until(game, snap => snap.stage?.id === 'property-junction-pressure', { pose: flyHardRoutes });
  const obstacle = arrival.debris.find(debris => debris.kind === 'beam');
  assert.ok(obstacle);
  const junction = expectPresent(arrival.track.junctions.at(-1));
  assert.ok(obstacle.at > junction.splitAt + BRANCH_SECONDS * 0.75 && obstacle.at < junction.mergeAt);
  assert.equal(obstacle.station, trackDistance(obstacle.at, arrival.track));
  assert.ok(trackSpeed(obstacle.at, arrival.track) > FORWARD_SPEED);
  const approach = until(game, snap => snap.time > obstacle.at - 0.5, { pose: flyHardRoutes });
  const passed = until(game, snap => snap.time > obstacle.at + 0.2, { pose: () => ({ x: 0, y: 0 }) });
  assert.equal(passed.players[0].shield, approach.players[0].shield - DEBRIS_DAMAGE);
  const hit = passed.events.find(event => event.debrisImpact?.obstacle.id === obstacle.id);
  assert.equal(hit?.debrisImpact?.shatters, false);
  assert.ok(passed.debris.some(item => item.id === obstacle.id));
});

void test('a crew with only spacesuits can clear a fight and rebuild at a live checkpoint', () => {
  const [host, guest] = crew;
  const game = start(4);
  const ejected = until(game, state => state.players.every(player => player.inSpacesuit && player.shield > 0),
    { size: 4, answer: false });
  assert.equal(ejected.phase, 'flying');
  assert.equal(ejected.stage?.id, 'inspection');
  assert.ok(ejected.players.every(player => player.shield <= SPACESUIT_MAX_SHIELD));

  // The launch charge and ordinary shots can still clear a wave with four suits.
  game.command(host, { type: 'deploy-bomb' });
  const bomb = expectPresent(game.snapshot(host).question);
  assert.equal(bomb.weapon, 'bomb');
  game.command(host, { type: 'answer', question: bomb.id, values: solvePrompt(bomb) });
  const blast = expectPresent(game.snapshot(host).events.find(event => event.type === 'bomb')?.bombBlast);
  assert.deepEqual(blast.hits.map(hit => [hit.id, hit.damage]),
    ejected.enemies.map(enemy => [enemy.id, Math.min(enemy.shield, BOMB.damage * SPACESUIT_DAMAGE_SCALE)]));
  game.command(guest, { type: 'weapon-rank', step: 1 });
  for (const id of crew) {
    const review = game.snapshot(id).mathReview;
    if (review) game.command(id, { type: 'continue-math-review', question: review.questionId });
  }
  const approach = until(game, state => state.stage?.id === 'repair-inspection', { size: 4 });
  const crossing = expectPresent(approach.stage?.repairAt);
  assert.ok(approach.players.filter(player => player.shield > 0).every(player => player.inSpacesuit));
  assert.ok(pilotIn(approach, host).shield > 0);
  game.setConnected(guest, false);
  game.command(host, { type: 'drive', x: 0, y: 0.15 });
  game.tick(crossing - approach.time + 0.15);
  game.setConnected(guest, true);
  const after = game.snapshot(guest);
  assert.ok(after.time > crossing);
  assert.equal(after.paused, false);
  assert.ok(pilotIn(after, host).y > pilotIn(approach, host).y);
  assert.ok(after.players.every(player => player.shield === MAX_SHIELD && !player.inSpacesuit));
  assert.equal(pilotIn(after, guest).weapons.rank, 2);
  const repairs = after.events.filter(event => event.repair?.at === crossing);
  assert.equal(repairs.length, 1);
  const repair = expectPresent(repairs[0].repair);
  assert.equal(repair.pilots.filter(player => player.rebuilt).length, 4);
  assert.deepEqual(repair.pilots.map(pilot => [pilot.id, pilot.restored]),
    approach.players.map(pilot => [pilot.id, MAX_SHIELD - pilot.shield]));
});

void test('a live bomb only replaces its owner’s question and a miss only spends the charge', () => {
  const [host, guest] = crew;
  const game = start(2);
  const fight = until(game, state => state.stage?.id === 'inspection' && state.question !== null, { size: 2, answer: false });
  assert.equal(fight.canDeployBomb, true);
  assert.equal(game.snapshot(guest).canDeployBomb, false);
  const original = expectPresent(fight.question);
  const guestShot = expectPresent(game.snapshot(guest).question);
  game.command(host, { type: 'deploy-bomb' });
  const opened = game.snapshot(host);
  const armed = expectPresent(opened.question);
  assert.equal(armed.weapon, 'bomb');
  assert.equal(armed.expressions.length, 2);
  assert.notEqual(armed.id, original.id);
  assert.equal(pilotIn(opened, host).bomb, false);
  assert.deepEqual(game.snapshot(guest).question, guestShot);

  // The host's old answer and another pilot's copy of the bomb ID are stale.
  game.command(host, { type: 'answer', question: original.id, values: solvePrompt(original) });
  game.command(guest, { type: 'answer', question: armed.id, values: solvePrompt(armed) });
  game.command(host, { type: 'drive', x: 0, y: 0.25 });
  game.tick(0.35);
  const stillArmed = game.snapshot(host);
  assert.ok(stillArmed.time > opened.time);
  assert.ok(pilotIn(stillArmed, host).y > pilotIn(opened, host).y);
  assert.ok(stillArmed.enemies[0].attackingIn < opened.enemies[0].attackingIn);
  assert.deepEqual(stillArmed.question, armed);
  assert.deepEqual(game.snapshot(guest).question, guestShot);
  game.command(guest, { type: 'answer', question: guestShot.id, values: solvePrompt(guestShot) });
  const beforeMiss = game.snapshot(guest);
  assert.ok(beforeMiss.events.some(event => event.type === 'shot' && event.actorId === guest));
  assert.equal(beforeMiss.question, null);
  assert.deepEqual(game.snapshot(host).question, armed);

  const solutions = solvePrompt(armed);
  const submissions = [solutions[0], '-999'];
  game.command(host, { type: 'answer', question: armed.id, values: submissions });
  game.command(host, { type: 'answer', question: armed.id, values: solutions });
  const after = game.snapshot(guest);
  assert.deepEqual(after.players.map(pilot => pilot.shield), beforeMiss.players.map(pilot => pilot.shield));
  assert.deepEqual(after.events, beforeMiss.events);
  assert.equal(after.mathReview, null);
  const owner = game.snapshot(host);
  assert.equal(owner.question, null);
  assert.equal(pilotIn(owner, host).bomb, false);
  const review = expectPresent(owner.mathReview);
  assert.equal(review.weapon, 'bomb');
  assert.equal(review.shieldLost, 0);
  assert.deepEqual(review.problems.map(problem => problem.submitted), submissions.map(Number));
  assert.deepEqual(review.problems.map(problem => problem.solution.answer), solutions.map(Number));
});

void test('the fuse follows the live deadline through reconnect and expires without a blast', () => {
  const [host, guest] = crew;
  const game = start(4);
  until(game, state => state.stage?.id === 'inspection' && state.question !== null, { size: 4, answer: false });
  const guestShot = expectPresent(game.snapshot(guest).question);
  game.command(host, { type: 'deploy-bomb' });
  const opened = game.snapshot(host);
  const question = expectPresent(opened.question);
  assert.equal(question.weapon, 'bomb');
  game.setConnected(host, false);
  game.tick(BOMB.time - 0.4);
  game.setConnected(host, true);
  const resumed = game.snapshot(host);
  assert.deepEqual(resumed.question, question);
  assert.ok(question.deadline - resumed.time < 0.401);
  assert.ok(resumed.events.some(event => event.type === 'impact' && event.source === 'enemy'));
  assert.deepEqual(game.snapshot(guest).question, guestShot);

  game.command(host, { type: 'set-paused', paused: true });
  const paused = game.snapshot(host);
  game.tick(1);
  assert.deepEqual(game.snapshot(host), paused);
  game.command(host, { type: 'set-paused', paused: false });
  game.tick(0.45);
  const expired = game.snapshot(host);
  assert.ok(expired.time >= question.deadline);
  assert.equal(expired.question, null);
  assert.ok(!expired.events.some(event => event.type === 'bomb' || event.source === 'bomb'));
  assert.deepEqual(expired.players.map(pilot => pilot.shield), resumed.players.map(pilot => pilot.shield));
  assert.equal(pilotIn(expired, host).bomb, false);
  const review = expectPresent(expired.mathReview);
  assert.equal(review.reason, 'timeout');
  assert.equal(review.shieldLost, 0);
  assert.deepEqual(review.problems.map(problem => problem.solution.expression), question.expressions);
  assert.ok(review.problems.every(problem => problem.submitted === null));
  assert.equal(game.snapshot(guest).mathReview, null);
});

void test('a successful Math Bomb damages a tunnel boss and scores the damage once', () => {
  const game = start(1);
  const fight = until(game, state => state.stage?.id === 'canteen' && state.question !== null,
    { pose: () => ({ x: 0, y: 0 }) });
  const boss = expectPresent(fight.enemies.find(enemy => enemy.kind === 'warden'));
  const before = expectPresent(fight.score?.current);
  game.command(crew[0], { type: 'deploy-bomb' });
  const prompt = expectPresent(game.snapshot(crew[0]).question);
  game.command(crew[0], { type: 'answer', question: prompt.id, values: prompt.expressions.map(solve) });
  const after = game.snapshot(crew[0]);
  const blast = expectPresent(after.events.find(event => event.type === 'bomb'));
  const hit = expectPresent(blast.bombBlast?.hits[0]);
  assert.equal(hit.id, boss.id);
  assert.equal(hit.damage, BOMB.damage);
  assert.equal(hit.destroyed, false);
  assert.ok(blast.reaction?.line.textFr);
  assert.equal(after.enemies[0].shield, boss.shield - BOMB.damage);
  assert.equal(after.players[0].shield, fight.players[0].shield);
  assert.equal(expectPresent(after.score?.current).points - before.points, Math.round(BOMB.damage * scoreMultiplier(before.grade)));
  assert.ok(after.players.every(pilot => !pilot.bomb));
});

void test('the Gallery keeps the guest blaster live and the bomb damages current enemies exactly once', () => {
  const [host, guest] = crew;
  const game = start(4, 517, 'side-shooter');
  const fight = until(game, state => state.canDeployBomb &&
    Boolean(state.sideShooter?.enemies.some(enemy => enemy.kind === 'repo-tug')) &&
    (state.sideShooter?.enemies.length ?? 0) > 1, { size: 4, pose: () => ({ x: 0, y: 0 }) });
  game.command(host, { type: 'blaster', firing: true });
  game.command(guest, { type: 'blaster', firing: true });
  game.command(host, { type: 'deploy-bomb' });
  const prompt = expectPresent(game.snapshot(host).question);
  const afterArm = game.snapshot(host);
  game.command(host, { type: 'blaster', firing: true });
  game.tick(0.7);
  const ready = game.snapshot(host);
  const recentShots = ready.events.filter(event => event.type === 'blaster' && (event.fire?.at ?? -1) > afterArm.time);
  assert.ok(ready.time > fight.time);
  assert.ok(recentShots.some(event => event.actorId === guest));
  assert.ok(!recentShots.some(event => event.actorId === host));
  assert.equal(game.snapshot(guest).question, null);
  game.command(host, { type: 'answer', question: prompt.id, values: solvePrompt(prompt) });
  game.command(host, { type: 'answer', question: prompt.id, values: solvePrompt(prompt) });
  const after = game.snapshot(host);
  const blasts = after.events.filter(event => event.type === 'bomb');
  assert.equal(blasts.length, 1);
  const hit = expectPresent(blasts[0].bombBlast);
  assert.deepEqual(hit.hits.map(enemy => [enemy.id, enemy.damage]),
    expectPresent(ready.sideShooter).enemies.map(enemy => [enemy.id, Math.min(enemy.shield, BOMB.damage)]));
  const boss = expectPresent(hit.hits.find(enemy => enemy.kind === 'repo-tug'));
  assert.ok(boss.damage > 0 && !boss.destroyed);
  assert.ok(hit.hits.some(enemy => enemy.destroyed));
  assert.equal(after.sideShooter?.kills,
    expectPresent(ready.sideShooter).kills + hit.hits.filter(enemy => enemy.destroyed).length);
  assert.equal(expectPresent(after.score?.current).points - expectPresent(ready.score?.current).points,
    hit.hits.reduce((points, enemy) => points + enemy.damage, 0));
});

void test('the leader gets one bomb at launch and a repair gate leaves it spent', () => {
  const [host, guest] = crew;
  const game = start(2);
  clearDialogue(game, 2);
  assert.deepEqual(game.snapshot(host).players.filter(player => player.bomb).map(player => player.id), [host]);
  game.setConnected(guest, false);
  assert.equal(game.command(guest, { type: 'deploy-bomb' }), 'room.error.pilotDisconnected');
  game.command(host, { type: 'deploy-bomb' });
  assert.equal(pilotIn(game.snapshot(host), host).bomb, true, 'Intake is outside a fight.');
  until(game, state => state.canDeployBomb, { size: 1 });
  game.command(host, { type: 'deploy-bomb' });
  const question = expectPresent(game.snapshot(host).question);
  assert.equal(question.weapon, 'bomb');
  game.command(host, { type: 'answer', question: question.id, values: solvePrompt(question) });
  const repaired = until(game, state => state.events.some(event => event.type === 'repair'), { size: 1 });
  assert.ok(repaired.players.every(player => !player.bomb));
});

void test('a cleared wave cancels the fuse before the next fight can accept a late answer', () => {
  const [host, ...wingmates] = crew;
  const game = start(4);
  until(game, state => state.stage?.id === 'inspection' && state.question !== null, { size: 4, answer: false });
  game.command(host, { type: 'deploy-bomb' });
  const prompt = expectPresent(game.snapshot(host).question);
  assert.equal(prompt.weapon, 'bomb');
  for (let step = 0; step < 80 && game.snapshot(host).stage?.id === 'inspection'; step++) {
    for (const id of wingmates) {
      const shot = game.snapshot(id).question;
      if (shot) game.command(id, { type: 'answer', question: shot.id, values: solvePrompt(shot) });
    }
    game.tick(0.05);
  }
  const repair = game.snapshot(host);
  assert.equal(repair.stage?.id, 'repair-inspection');
  assert.ok(repair.time < prompt.deadline);
  assert.equal(repair.question, null);
  assert.equal(repair.mathReview, null);
  assert.equal(pilotIn(repair, host).bomb, false);

  const nextFight = until(game, state => state.stage?.kind === 'combat' && state.question !== null, { size: 4 });
  assert.notEqual(nextFight.stage?.id, 'inspection');
  assert.ok(nextFight.time > repair.time);
  game.command(host, { type: 'answer', question: prompt.id, values: solvePrompt(prompt) });
  const after = game.snapshot(host);
  assert.deepEqual(after.enemies, nextFight.enemies);
  assert.deepEqual(after.question, nextFight.question);
  assert.ok(!after.events.some(event => event.type === 'bomb'));
});

void test('the Gallery firing window cancels an open fuse before the linked room', () => {
  const [host] = crew;
  const game = start(4, 517, 'side-shooter');
  const opening = until(game, state => state.canDeployBomb && (state.stage?.age ?? 0) >= 13, { size: 4, answer: false });
  game.command(host, { type: 'deploy-bomb' });
  const prompt = expectPresent(game.snapshot(host).question);
  assert.equal(prompt.weapon, 'bomb');
  const throughWindow = SIDE_SECONDS - SIDE_TURN_SECONDS - expectPresent(opening.stage).age + 0.05;
  game.tick(throughWindow);
  const ended = game.snapshot(host);
  assert.equal(ended.stage?.id, opening.stage?.id);
  assert.ok(ended.time < prompt.deadline);
  assert.equal(ended.question, null);
  assert.equal(ended.mathReview, null);
  const next = until(game, state => state.stage?.id !== ended.stage?.id, { size: 4 });
  game.command(host, { type: 'answer', question: prompt.id, values: solvePrompt(prompt) });
  assert.deepEqual(game.snapshot(host).sideShooter, next.sideShooter);
  assert.ok(!game.snapshot(host).events.some(event => event.type === 'bomb'));
});

void test('a solo and four-pilot crew can finish a full course and reset run gear', () => {
  for (const size of [1, 4]) {
    const game = start(size);
    const options = { size, pose: flyHardRoutes, avoidSprintMines: true } as const;
    const galleryEntry = until(game, snap => Boolean(snap.sideShooter), options);
    const opening = expectPresent(galleryEntry.modeRecap);
    assert.equal(opening.mode, 'math-tunnel');
    assert.ok(opening.stats.attempted > 0);
    assert.equal(galleryEntry.track.sideGalleries?.at(-1)?.startAt, opening.endedAt);
    for (const id of crew.slice(1, size)) assert.deepEqual(game.snapshot(id).modeRecap, opening);

    assert.equal(galleryEntry.flightMode, 'side-shooter');
    assert.equal(galleryEntry.question, null);
    assert.equal(galleryEntry.magneticRace, null);
    const junction = until(game, snap => snap.stage?.id === 'salvage-junction', options);
    const gallery = expectPresent(junction.modeRecap);
    assert.equal(gallery.mode, 'side-shooter');
    assert.equal(junction.flightMode, 'math-tunnel');
    assert.equal(junction.sideShooter, null);
    assert.equal(gallery.stats.attempted, 0);
    assert.ok(Math.abs(gallery.stats.seconds - SIDE_SECONDS) < 1e-8);
    assert.ok(junction.time - gallery.endedAt < 0.051);

    const sprintEntry = until(game, snap => snap.magneticRace?.phase === 'entry', options);
    assert.equal(sprintEntry.score?.current?.number, 6);
    assert.equal(sprintEntry.question, null);
    assert.equal(sprintEntry.sideShooter, null);

    const comms = until(game, snap => snap.stage?.id === 'repair-canteen' && snap.phase === 'dialogue', options);
    const heldScore = expectPresent(comms.score);
    assert.equal(heldScore.completed, 7);
    assert.equal(heldScore.current, null);
    assert.ok(heldScore.total > 0);
    game.tick(0.35);
    const duringComms = game.snapshot(crew[0]);
    assert.equal(duringComms.time, comms.time);
    assert.deepEqual(duringComms.score, heldScore);
    const boss = until(game, snap => snap.stage?.id === 'joint-property' && snap.enemies.length > 0,
      options);
    assert.equal(boss.enemies.length, 1);
    const intact = boss.players.filter(player => player.shield > 0).length;
    assert.equal(boss.enemies[0].maxShield, 2 * Math.round(ENEMIES.moon.shield * DIFFICULTIES[3].combat.shield * intact));
    assert.deepEqual(boss.track.junctions.map(junction => junction.passages.pressure.mouthWidth),
      ([2, 3, 3, 4] as const).map(level => DIFFICULTIES[level].mouthWidth));
    const done = until(game, snap => snap.phase === 'won', options);
    assert.equal(done.modeRecap, undefined);
    const result = expectPresent(done.result);
    assert.equal(result.crewSize, 4);
    assert.equal(result.route, 'pressure');
    assert.ok(result.time > 35 && result.time < 180, `${size} human pilots finished in ${result.time}s`);
    assert.ok(result.kills >= 15);
    assert.ok(result.kills > gallery.stats.kills);
    assert.ok(result.attempted >= result.correct && result.correct > 0);
    const { waypoints, pilots, score, damageDealt, damageTaken } = expectPresent(result.report);
    assert.equal(score.completed, 12);
    assert.equal(score.roomCount, 12);
    assert.equal(score.total, score.rooms.reduce((total, room) => total + room.points, 0));
    assert.deepEqual(score.rooms.map(room => [room.id, room.grade]), [
      ['intake', 1], ['inspection', 1], ['junction', 2], ['seizure-gallery', 2], ['salvage-junction', 3], ['magnetic-sprint', 3],
      ['canteen', 2], ['maintenance-junction', 3], ['fast-math-burst', 3], ['impound', 2], ['property-junction', 4],
      ['joint-property', 4],
    ]);
    assert.equal(opening.stats.points, score.rooms.slice(0, 3).reduce((total, room) => total + room.points, 0));
    assert.equal(gallery.stats.points, score.rooms[3].points);
    assert.equal(damageDealt, pilots.reduce((total, pilot) => total + pilot.damageDealt, 0));
    assert.equal(damageTaken, pilots.reduce((total, pilot) => total + pilot.damageTaken, 0));
    assert.equal(pilots.length, 4);
    assert.equal(pilots.reduce((total, pilot) => total + pilot.correct, 0), result.correct);
    assert.equal(pilots.reduce((total, pilot) => total + pilot.kills, 0), result.kills);
    assert.ok(pilots.every(pilot => pilot.sprint));
    assert.deepEqual(waypoints.filter(point => point.kind === 'mode').map(({ mode, grade }) => [mode, grade]),
      [['math-tunnel', 1], ['side-shooter', 2], ['math-tunnel', 2], ['magnetic-sprint', 3],
        ['math-tunnel', 2], ['fast-math', 3], ['math-tunnel', 2]]);
    assert.deepEqual(waypoints.filter(point => point.kind === 'junction').map(({ choice, grade }) => [choice, grade]),
      [['pressure', 2], ['pressure', 3], ['pressure', 3], ['pressure', 4]]);
    const encounters = waypoints.filter(point => point.kind === 'boss');
    assert.deepEqual(encounters.map(({ boss }) => boss), ['repo-tug', 'spider', 'warden', 'moon']);
    assert.ok(encounters[0].resolution);
    assert.deepEqual(encounters.slice(1).map(({ resolution }) => resolution?.outcome), ['passed', 'defeated', 'defeated']);
    const sprintStart = expectPresent(waypoints.find(point => point.kind === 'mode' && point.mode === 'magnetic-sprint'));
    const spider = expectPresent(encounters.find(point => point.boss === 'spider'));
    assert.ok(spider.at > sprintStart.at && expectPresent(spider.resolution).at < boss.time);
    assert.ok(waypoints.every((point, index) => point.at >= (waypoints[index - 1]?.at ?? 0) && point.at <= result.time));
    for (const id of crew.slice(1, size)) assert.deepEqual(game.snapshot(id).result, result);
    game.command(crew[0], { type: 'lobby' });
    const reset = game.snapshot(crew[0]);
    assert.equal(reset.phase, 'lobby');
    assert.equal(reset.time, 0);
    assert.deepEqual(reset.players.map(player => player.weapons), Array.from({ length: size }, () => STARTING_LOADOUT));
    assert.ok(reset.players.every(player => !player.bomb));
  }
});

void test('the crew sprints independently, locks the same standings, and rolls out at one station', () => {
  const game = start(2);
  const approach = until(game, snap => snap.stage?.kind === 'travel' && Boolean(snap.track.magneticSections?.length), { size: 2 });
  const section = expectPresent(approach.track.magneticSections?.at(-1));
  assert.ok(section.station > trackDistance(approach.time, approach.track));
  assert.equal(section.obstacles.length, 6);
  const entry = until(game, snap => snap.magneticRace?.phase === 'entry', { size: 2 });
  assert.equal(entry.track.magneticSections?.at(-1), section);
  assert.ok(Math.abs(trackDistance(section.startAt, entry.track) - section.station) < 1e-9);
  assert.equal(entry.question, null);
  const launched = until(game, snap => snap.magneticRace?.phase === 'racing', { size: 2 });
  game.command(crew[0], { type: 'set-paused', paused: true });
  const held = game.snapshot(crew[1]);
  game.command(crew[1], { type: 'race-drive', turn: -1 });
  game.tick(10);
  assert.deepEqual(game.snapshot(crew[1]), held);
  game.command(crew[0], { type: 'set-paused', paused: false });
  game.command(crew[1], { type: 'race-drive', turn: -1 });
  game.tick(0.26);
  const [leader, guest] = expectPresent(game.snapshot(crew[0]).magneticRace).racers;
  assert.equal(guest.distance, leader.distance);
  assert.equal(guest.speed, MAGNETIC_CRUISE_SPEED);
  assert.equal(leader.speed, MAGNETIC_CRUISE_SPEED);
  assert.ok(guest.angle < expectPresent(launched.magneticRace).racers[1].angle);
  game.setConnected(crew[1], false);
  game.tick(0.1);
  const assisted = expectPresent(game.snapshot(crew[0]).magneticRace).racers[1];
  assert.ok(assisted.distance > guest.distance);
  game.setConnected(crew[1], true);
  assert.deepEqual(expectPresent(game.snapshot(crew[0]).magneticRace).racers[1], assisted);
  game.command(crew[1], { type: 'race-drive', turn: 0 });
  const result = until(game, snap => snap.magneticRace?.phase === 'regroup', { size: 2 });
  const race = expectPresent(result.magneticRace);
  assert.ok(race.phaseAge < 0.05);
  assert.equal(race.standings.length, 4);
  const guestAtFinish = expectPresent(race.standings.find(row => row.id === crew[1]));
  assert.ok(Math.abs(race.standings[0].distance - MAGNETIC_FINISH) < 1e-8);
  assert.deepEqual(game.snapshot(crew[1]).magneticRace, race);
  for (const player of result.players) assert.equal(player.shield, pilotIn(entry, player.id).shield);
  game.tick(MAGNETIC_RESULTS_SECONDS / 2);
  const reforming = expectPresent(game.snapshot(crew[0]).magneticRace);
  assert.deepEqual(reforming.standings, race.standings);
  assert.ok(reforming.racers[1].distance > guestAtFinish.distance);
  const next = until(game, snap => snap.score?.current?.number === 7, { size: 2 });
  assert.equal(next.magneticRace, null);
  assert.equal(next.flightMode, 'math-tunnel');
  const exit = expectPresent(next.track.magneticSections?.at(-1)?.exitAt);
  assert.ok(Math.abs(trackDistance(exit, next.track) - (section.station + MAGNETIC_LENGTH)) < 1e-8);
  assert.equal(trackSpeed(exit, next.track), FORWARD_SPEED);
});

void test('mines destroy one craft per contact and can down the same pilot’s suit in every flight mode', () => {
  const [pilot, wing] = crew;
  for (const mode of ['math-tunnel', 'side-shooter', 'magnetic-sprint'] as const) {
    const format = mode === 'math-tunnel' ? 'math-challenges' : mode === 'magnetic-sprint' ? 'race' : 'side-shooter';
    const game = start(2, 517, format);
    const entry = until(game, state => mode === 'math-tunnel' ? state.stage?.id === 'property-junction-pressure' :
      state.score?.current?.grade === 5, { size: 2, pose: flyHardRoutes, avoidSprintMines: true });
    const mines = mode === 'magnetic-sprint' ?
      expectPresent(entry.track.magneticSections?.at(-1)).obstacles.filter(obstacle => obstacle.kind === 'mine') :
      entry.debris.filter(obstacle => obstacle.kind === 'mine');
    const first = expectPresent(mines[0]);
    const second = expectPresent(mines[1]);

    const flyAtMine = (mine: typeof first) => {
      for (let frame = 0; frame < 180; frame++) {
        const before = game.snapshot(pilot);
        if ('angle' in mine) {
          for (const racer of expectPresent(before.magneticRace).racers) {
            const target = racer.id === pilot ? mine.angle : mine.angle + Math.PI;
            game.command(racer.id, { type: 'race-drive', turn: clamp(angleBetween(racer.angle, target) * 8, -1, 1) });
          }
        } else {
          steer(game, pilot, mine.x, mine.y);
          steer(game, wing, 0, mine.y > 0.3 ? 0 : 2.2);
        }
        game.tick(0.05);
        const after = game.snapshot(pilot);
        if (after.events.some(event => event.id > (before.events.at(-1)?.id ?? 0) &&
            event.type === 'impact' && event.source === 'mine' && event.targetId === pilot)) return { before, after };
      }
      return assert.fail('Expected mine contact in ' + mode);
    };

    const { before, after: ejected } = flyAtMine(first);
    assert.equal(ejected.phase, 'flying', mode);
    assert.equal(pilotIn(ejected, pilot).shield, SPACESUIT_MAX_SHIELD, mode);
    assert.ok(pilotIn(ejected, pilot).inSpacesuit, mode);
    assert.ok(pilotIn(ejected, wing).shield > 0, mode);
    const down = expectPresent(ejected.events.find(event => event.type === 'down' && event.targetId === pilot));
    const impact = expectPresent(ejected.events.find(event => event.id < down.id && event.type === 'impact' &&
      event.source === 'mine' && event.targetId === pilot));
    assert.equal(impact.amount, pilotIn(before, pilot).shield, mode);
    const { line } = expectPresent(down.reaction);
    assert.ok(EJECTION_REACTIONS.includes(line));
    assert.notEqual(line.text, line.textFr);
    assert.deepEqual(game.snapshot(wing).events.find(event => event.id === down.id), down);
    assert.deepEqual(newShipLosses(before, ejected).find(loss => loss.id === pilot),
      { id: pilot, seed: down.id, inSpacesuit: false });

    if (mode === 'magnetic-sprint') {
      const racer = expectPresent(ejected.magneticRace?.racers[0]);
      game.command(pilot, { type: 'race-drive', turn: -1 });
      game.tick(0.12);
      const moving = expectPresent(game.snapshot(pilot).magneticRace?.racers[0]);
      assert.ok(moving.distance > racer.distance);
      assert.ok(moving.angle < racer.angle);
    } else {
      game.command(pilot, { type: 'drive', x: 0, y: 1 });
      if (mode === 'side-shooter') game.command(pilot, { type: 'blaster', firing: true });
      game.tick(0.12);
      const moving = game.snapshot(wing);
      assert.ok(pilotIn(moving, pilot).y > pilotIn(ejected, pilot).y, mode);
      if (mode === 'side-shooter') assert.ok(moving.events.some(event =>
        event.type === 'blaster' && event.actorId === pilot && event.fire?.platform === 'spacesuit'));
    }

    const { before: suit, after: grounded } = flyAtMine(second);
    assert.ok(pilotIn(suit, pilot).inSpacesuit, mode);
    assert.equal(pilotIn(grounded, pilot).shield, 0, mode);
    assert.equal(pilotIn(grounded, pilot).inSpacesuit, false, mode);
    assert.equal(grounded.phase, 'flying', mode);
    const suitLoss = expectPresent(grounded.events.find(event => event.type === 'spacesuit-down' && event.targetId === pilot));
    assert.equal(suitLoss.source, 'mine', mode);
    assert.deepEqual(newShipLosses(suit, grounded).find(loss => loss.id === pilot),
      { id: pilot, seed: suitLoss.id, inSpacesuit: true });
    assert.ok(game.snapshot(wing).time > ejected.time, mode);
  }
});

void test('a math pilot keeps the live question through ejection and reconnect and fires for exactly a quarter of its damage', () => {
  const [pilot, wing] = crew;
  const game = start(4);
  const options = { size: 4, answer: false };
  until(game, () => crew.slice(1).every(id => game.snapshot(id).question), options);
  for (const id of crew.slice(1)) {
    const question = expectPresent(game.snapshot(id).question);
    game.command(id, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
  }
  const fragile = until(game, state => state.players[0].shield <= INTAKE_HIT, options);
  assert.ok(fragile.players[0].shield > 0);
  if (fragile.question) game.command(pilot, { type: 'answer', question: fragile.question.id, values: ['-999'] });
  const review = expectPresent(game.snapshot(pilot).mathReview);
  game.command(pilot, { type: 'continue-math-review', question: review.questionId });
  const open = until(game, state => state.question !== null, options);
  const question = expectPresent(open.question);
  const lost = until(game, state => state.players[0].inSpacesuit, options);
  assert.equal(lost.question?.id, question.id);
  assert.equal(lost.players[0].shield, SPACESUIT_MAX_SHIELD);
  assert.equal(lost.leaderId, pilot);
  assert.equal(game.setConnected(pilot, false), true);
  assert.equal(game.setConnected(pilot, true), true);
  assert.equal(game.snapshot(pilot).question?.id, question.id);
  assert.equal(game.snapshot(pilot).players[0].inSpacesuit, true);

  const shield = lost.enemies[0].shield;
  game.command(pilot, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
  const fired = game.snapshot(wing);
  assert.equal(shield - fired.enemies[0].shield, weaponDamage(STARTING_WEAPON.level) * SPACESUIT_DAMAGE_SCALE);
  const lastShot = expectPresent(fired.events.findLast(event => event.type === 'shot'));
  assert.deepEqual(lastShot.fire, { platform: 'spacesuit', at: lost.time, rank: 1, weapon: 'addition' });
  game.command(pilot, { type: 'drive', x: 1, y: 0, roll: 1 });
  game.tick(1.3);
  const flying = game.snapshot(pilot);
  assert.ok(flying.players[0].x > lost.players[0].x);
  assert.ok(flying.players[0].inSpacesuit);
  assert.ok(flying.events.some(event => event.id > lastShot.id && event.targetId === pilot &&
    event.type === 'impact' && event.source === 'wall' && event.amount === WALL_DAMAGE));
  assert.equal(pilotIn(flying, pilot).shield, SPACESUIT_MAX_SHIELD - WALL_DAMAGE);
  assert.ok(flying.enemies.some(enemy => enemy.targetIds.includes(pilot)));
  game.setConnected(wing, false);
  const takeover = game.snapshot(pilot);
  assert.equal(takeover.result, null);
  assert.equal(takeover.players[0].inSpacesuit, true);
  assert.equal(pilotIn(takeover, wing).shield, pilotIn(flying, wing).shield);
  assert.ok(pilotIn(takeover, wing).autopilot);
  game.setConnected(wing, true);
  game.command(pilot, { type: 'drive', x: 0, y: 0 });
  const struck = until(game, state => state.events.some(event => event.id > lastShot.id &&
    event.type === 'impact' && event.source === 'enemy' && event.targetId === pilot), options);
  assert.equal(pilotIn(struck, pilot).shield, SPACESUIT_MAX_SHIELD - WALL_DAMAGE - INTAKE_HIT);
});

void test('a short blaster tap shared over the gallery clears a patrol and the crew continues to the next room', () => {
  const game = start(4);
  const [host, guest] = crew;
  const intake = until(game, state => state.stage?.id === 'intake', { size: 4 });
  const scrap = expectPresent(intake.debris.at(0));
  const entry = until(game, state => state.flightMode === 'side-shooter', { size: 4, avoidSprintMines: true,
    pose: state => state.time < scrap.at + 0.1 ? scrap : { x: 0, y: 0 } });
  assert.ok(entry.players.slice(0, 2).every(player => player.shield < 100));
  assert.equal(entry.question, null);
  assert.equal(entry.stage?.duration, SIDE_SECONDS);
  const entryTime = entry.time - entry.stage.age;
  for (const id of crew.slice(2)) game.command(id, { type: 'drive', x: 0, y: 1 });

  until(game, state => Boolean(state.sideShooter?.enemies.length), { size: 4 });
  for (const id of crew.slice(2)) game.command(id, { type: 'drive', x: 0, y: 0 });
  const tap = () => {
    game.command(host, { type: 'blaster', firing: true });
    game.command(host, { type: 'blaster', firing: false });
  };
  tap();
  game.command(host, { type: 'set-paused', paused: true });
  const paused = game.snapshot(host);
  game.tick(0.9);
  assert.deepEqual(game.snapshot(host).sideShooter, paused.sideShooter);
  assert.equal(game.snapshot(guest).time, paused.time);
  game.command(host, { type: 'set-paused', paused: false });
  game.tick(0.13);
  assert.equal(game.snapshot(host).events.some(event => event.type === 'blaster'), false);

  for (const id of [host, guest]) game.command(id, { type: 'drive', x: 0, y: 1 });
  game.tick(0.10);
  for (const id of [host, guest]) game.command(id, { type: 'drive', x: 0, y: 0 });
  tap();
  const hit = until(game, state => state.sideShooter?.kills === 1 ||
    !state.sideShooter, { size: 4 });
  assert.equal(hit.sideShooter?.kills, 1, 'Expected the opening patrol to fall to one tap.');
  assert.equal(hit.events.filter(event => event.type === 'blaster').length, 1);
  const wreck = expectPresent(hit.events.find(event => event.wreckPosition));
  assert.equal(wreck.actorId, host);
  assert.deepEqual(game.snapshot(guest).events.find(event => event.id === wreck.id), wreck);
  const next = until(game, state => state.stage?.id === 'salvage-junction', { size: 4 });
  const recap = expectPresent(next.modeRecap);
  assert.equal(recap.mode, 'side-shooter');
  assert.equal(recap.stats.kills, 1);
  assert.equal(recap.stats.pilots.find(pilot => pilot.id === host)?.kills, 1);
  assert.equal(recap.stats.shieldRestored, 0);
  assert.ok(Math.abs((next.time - expectPresent(next.stage).age) - (entryTime + SIDE_SECONDS)) < 1e-8);
  assert.equal(next.flightMode, 'math-tunnel');
  assert.equal(next.sideShooter, null);
  assert.deepEqual(game.snapshot(guest).modeRecap, recap);
  game.command(host, { type: 'drive', x: 0, y: 1 });
  game.tick(0.15);
  const turned = game.snapshot(host);
  assert.deepEqual(turned.modeRecap, recap);
  assert.ok(turned.players[0].y > next.players[0].y);
  game.tick(MODE_RECAP_SECONDS);
  assert.equal(game.snapshot(host).modeRecap, undefined);
});

void test('Gallery shots keep the damage and platform they had at launch', () => {
  let serial = 0;
  const [pilot] = crew;
  const shipDamage = 18;
  const gallery = new SideShooter(0, [{ id: pilot, x: 0 }], 1, {
    patrols: [{ at: 1.65, kind: 'printer', y: 0 }], debris: [],
  }, () => ++serial);
  const callbacks = {
    fire: () => undefined,
    patrolFire: () => undefined,
    hit: () => undefined,
    damageDealt: () => undefined,
    impact: () => undefined,
    destroy: () => assert.fail('The printer should survive both test shots.'),
  };
  let age = 0;
  const flyTo = (end: number, inSpacesuit: boolean) => {
    while (age < end) {
      const step = Math.min(end, age + 1 / 30);
      gallery.advance(step, new Map([[pilot, {
        inSpacesuit, from: { x: 0, y: 0.22, distance: age * FORWARD_SPEED },
        to: { x: 0, y: 0.22, distance: step * FORWARD_SPEED },
      }]]), callbacks);
      age = step;
    }
  };
  const tap = () => {
    gallery.setFiring(pilot, true);
    gallery.setFiring(pilot, false);
  };
  flyTo(1.7, false);
  tap();
  flyTo(1.74, false);
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.platform, 'ship');
  flyTo(1.93, true);
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.platform, 'ship');
  flyTo(2.4, true);
  assert.equal(gallery.view().enemies[0].shield, ENEMIES.printer.shield - shipDamage);
  tap();
  flyTo(2.48, true);
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.platform, 'spacesuit');
  flyTo(3.35, true);
  assert.equal(gallery.view().enemies[0].shield, ENEMIES.printer.shield - shipDamage - shipDamage * SPACESUIT_DAMAGE_SCALE);
});

void test('gallery bolts damage a pilot in their lane and higher-grade debris uses the shared shatter', () => {
  const game = start(4, 517, 'side-shooter');
  const thirdRoom = (state: Snapshot) => state.score?.current?.grade === 3;
  const opening = until(game, thirdRoom);
  const [pilot] = crew;
  const armed = until(game, state => Boolean(state.sideShooter?.bolts.some(bolt => bolt.platform === 'enemy')));
  const bolt = expectPresent(armed.sideShooter?.bolts.find(projectile => projectile.platform === 'enemy'));
  const fire = expectPresent(armed.events.find(event => event.type === 'patrol-fire' && event.id === bolt.id)?.fire);
  assert.equal(fire.platform, 'enemy');
  assert.ok(fire.origin);
  const hitByBolt = (state: Snapshot) => state.events.find(event => event.type === 'impact' &&
    event.source === 'enemy' && event.targetId === pilot && (event.fire?.at ?? 0) > opening.time);
  const underFire = until(game, state => Boolean(hitByBolt(state)), { pose: () => ({ x: 0, y: bolt.y }) });
  const hit = expectPresent(hitByBolt(underFire));
  assert.ok(expectPresent(hit.amount) > 0);
  assert.equal(hit.fire?.platform, 'enemy');
  assert.ok(hit.hitPosition);
  const taken = underFire.players.reduce((total, member) => total + pilotIn(opening, member.id).shield - member.shield, 0);
  const galleryRoom = expectPresent(underFire.score?.current);
  assert.deepEqual(galleryRoom.basis, { kind: 'damage', dealt: 0, taken });
  assert.equal(galleryRoom.points, -Math.round(taken * 1.5));

  const debrisRun = start(4, 517, 'side-shooter');
  const debrisOpening = until(debrisRun, thirdRoom);
  const scrap = expectPresent(debrisOpening.debris.find(obstacle => obstacle.kind === 'scrap'));
  const debrisHit = until(debrisRun, state => state.events.some(event => event.debrisImpact?.obstacle.id === scrap.id),
    { pose: () => ({ x: 0, y: scrap.y }) });
  assert.equal(debrisHit.events.find(event => event.debrisImpact?.obstacle.id === scrap.id)?.amount, DEBRIS_DAMAGE);
  assert.equal(debrisHit.events.find(event => event.debrisImpact?.obstacle.id === scrap.id)?.debrisImpact?.shatters, true);
  assert.ok(!debrisHit.debris.some(obstacle => obstacle.id === scrap.id));
});

void test('all six gallery layouts can be drawn and keep their patrol and obstacle budgets', () => {
  const openingPatterns = new Set<string>();
  const seed = 517;
  for (const variant of GALLERY_VARIANTS) {
    const plan = (grade: 1 | 2 | 3 | 4 | 5, crewSize: number) =>
      planGallery(grade, crewSize, randomFor(seed, 'seizure-gallery'), variant);
    const harder = plan(3, 4);
    assert.deepEqual(harder, plan(3, 4));
    assert.equal(harder.patrols.length, 14);
    assert.equal(harder.debris.length, 2);
    assert.ok(harder.patrols.some(row => row.maneuver === 'climb'));
    assert.ok(harder.patrols.some(row => row.maneuver === 'dive'));
    const easier = plan(1, 1);
    assert.deepEqual(easier.debris, []);
    assert.equal(easier.patrols.length, 7);
    assert.equal(easier.patrols.filter(row => row.kind === 'repo-tug').length, 1);
    openingPatterns.add(JSON.stringify(easier.patrols));
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const { debris } = plan(grade, 1);
      const mines = debris.filter(item => item.kind === 'mine');
      assert.equal(mines.length, grade === 5 ? 3 : 0);
    }
  }
  assert.equal(openingPatterns.size, 6);
});

void test('a crew shares its seeded layouts and a missed shot cannot reroll the rest of the course', () => {
  function survey(seed: number, miss: boolean) {
    const game = start(2, seed);
    let missed = false;
    const layouts = new Map<string, unknown>();
    const entry = until(game, snap => {
      const stage = snap.stage;
      if (miss && !missed && stage?.id === 'inspection') {
        const question = game.snapshot(crew[1]).question;
        if (question) {
          game.command(crew[1], { type: 'answer', question: question.id, values: ['-999'] });
          game.command(crew[1], { type: 'continue-math-review', question: question.id });
          missed = true;
        }
      }
      if (!stage || layouts.has(stage.id)) return false;
      if (stage.id === 'seizure-gallery' && snap.sideShooter?.enemies.some(enemy => enemy.kind !== 'cutlet')) {
        const gallery = snap.sideShooter;
        const station = expectPresent(snap.track.sideGalleries?.at(-1)).station;
        assert.deepEqual(game.snapshot(crew[1]).sideShooter, gallery);
        layouts.set(stage.id, { label: stage.label, enemies: gallery.enemies.map(enemy => ({
          kind: enemy.kind, y: Number(enemy.y.toFixed(6)), offset: Math.round((enemy.station - station) * 1000) / 1000, shield: enemy.maxShield,
        })) });
      }
      if (stage.id === 'junction-pressure') {
        const peer = game.snapshot(crew[1]);
        assert.deepEqual(peer.track, snap.track);
        assert.deepEqual(peer.debris, snap.debris);
        const start = snap.time - stage.age;
        const debris = snap.debris.map(obstacle => ({
          ...obstacle, id: 0, station: 0, at: Number((obstacle.at - start).toFixed(6)),
        }));
        layouts.set(stage.id, debris);
      }
      if (stage.id === 'impound' && snap.enemies.length) {
        layouts.set(stage.id, snap.enemies.map(({ kind, x, depth }) => ({ kind, x, depth })));
        assert.deepEqual(game.snapshot(crew[1]).enemies, snap.enemies);
      }
      return layouts.has('impound');
    }, { size: 2, pose: snap => flyHardRoutes(snap, 'RRLR') });
    assert.equal(missed, miss);
    const { bends, obstacles: sprint } = expectPresent(entry.track.magneticSections?.at(-1));
    assert.deepEqual(game.snapshot(crew[1]).track.magneticSections, entry.track.magneticSections);
    assert.ok(bends.length > 0);
    return { tunnel: layouts.get('junction-pressure'), wave: layouts.get('impound'), gallery: layouts.get('seizure-gallery'), sprint };
  }

  const first = survey(517, false);
  assert.ok(first.tunnel && first.wave && first.gallery);
  assert.deepEqual(survey(517, true), first);
  const other = survey(9, false);
  for (const key of ['tunnel', 'wave', 'gallery', 'sprint'] as const) assert.notDeepEqual(other[key], first[key], key);
});

void test('the gentlest routes have scrap and leave enough shield to finish when the pilot follows the bends', () => {
  const encounteredScrap = new Set<number>();
  for (const seed of [517, 3, 1]) {
    const playtest = new SessionPlaytest({ mode: 'normal', seed, humanCount: 1, route: 'bypass' });
    playtest.go('stage:intake');
    if (playtest.status().debris.some(item => item.kind === 'scrap')) encounteredScrap.add(seed);
    playtest.go('result');
    const done = playtest.status();
    assert.equal(done.phase, 'won');
    assert.equal(done.result?.report?.score.rooms.length, 12);
    assert.ok(done.players.some(pilot => pilot.shield > 0));
    assert.deepEqual(done.track.junctions.map(junction => [junction.route, junction.passages.bypass.mouthWidth]),
      ([1, 2, 2, 3] as const).map(grade => ['bypass', DIFFICULTIES[grade].mouthWidth]));
    assert.ok(!JSON.stringify(done).includes('"difficulty"'));
  }
  assert.equal(encounteredScrap.size, 3);
});

void test('the next left passage uses its own grade after two pressure choices', () => {
  const game = start(1);
  const passages = new Map<string, number>();
  const done = until(game, snap => {
    if (snap.stage?.kind === 'travel' && /junction-(bypass|pressure)$/.test(snap.stage.id) && !passages.has(snap.stage.id)) {
      passages.set(snap.stage.id, snap.debris.length);
    }
    return snap.phase === 'won';
  }, { pose: snap => flyHardRoutes(snap, 'RRLL') });
  assert.deepEqual([...passages.values()], [6, 7, 6, 7]);
  assert.deepEqual(done.track.junctions.map(junction => junction.route && junction.passages[junction.route].mouthWidth),
    [DIFFICULTIES[2].mouthWidth, DIFFICULTIES[3].mouthWidth, DIFFICULTIES[2].mouthWidth, DIFFICULTIES[3].mouthWidth]);
});

void test('the crew can pass every campaign or Math Challenges gate and keep the starter weapon', () => {
  for (const format of ['mixed', 'math-challenges'] as const) {
    const game = start(1, 517, format);
    const stops = new Set<string>();
    const done = until(game, state => {
      if (state.stage?.repairAt !== undefined) stops.add(state.stage.id);
      if (state.phase !== 'lobby') assert.deepEqual(pilotIn(state, crew[0]).weapons, STARTING_LOADOUT);
      return state.phase === 'won';
    }, { pose: state => flyHardRoutes(state, 'LLLL') });
    assert.deepEqual([...stops], format === 'mixed' ?
      ['repair-inspection', 'salvage-junction-bypass', 'repair-canteen', 'property-junction-bypass'] :
      ['repair-inspection', 'repair-canteen', 'repair-arbitration']);
    assert.equal(done.result?.route, 'bypass');
  }
});

void test('campaign Fast Math holds the shared run, banks private board points and resumes at timeout', () => {
  const game = start(4);
  const [pilot, wing] = crew;
  const entered = until(game, state => state.stage?.kind === 'fast-math', { size: 4, pose: flyHardRoutes });
  const board = expectPresent(entered.fastMath);
  const room = expectPresent(entered.score?.current);
  const target = expectPresent(entered.question);
  const other = expectPresent(game.snapshot(wing).question);
  assert.equal(room.number, 9);
  assert.equal(room.grade, 3);
  assert.equal(board.targetCount, 6);
  assert.ok(Math.abs(board.endsAt - entered.time + expectPresent(entered.stage).age - 20) < 1e-8);
  assert.ok(Math.abs(target.deadline - target.openedAt - 8) < 1e-8);
  game.command(wing, { type: 'answer', question: other.id, values: ['-999'] });
  game.command(pilot, { type: 'answer', question: target.id, values: solvePrompt(target) });
  const scored = game.snapshot(pilot);
  assert.deepEqual(scored.players.map(member => [member.shield, member.weapons]),
    entered.players.map(member => [member.shield, member.weapons]));
  assert.equal(scored.score?.current?.points, 18);
  assert.equal(scored.fastMath?.miss, null);
  assert.equal(game.snapshot(wing).fastMath?.miss?.shieldLost, 25);
  assert.equal(game.snapshot(wing).events.some(event => event.enemyId === target.targetId), false);

  game.command(pilot, { type: 'set-paused', paused: true });
  game.tick(23);
  assert.equal(game.snapshot(wing).time, entered.time);
  game.command(pilot, { type: 'set-paused', paused: false });
  game.tick(20);
  const resumed = game.snapshot(pilot);
  assert.equal(resumed.stage?.id, 'impound');
  assert.equal(resumed.fastMath, null);
  assert.equal(resumed.result, null);
  assert.equal(resumed.score?.completed, 9);
  assert.equal(resumed.score.current?.grade, 2);
  assert.equal(resumed.modeRecap?.mode, 'fast-math');
  assert.equal(resumed.modeRecap.stats.points, 18);
  assert.deepEqual(resumed.players.map(member => [member.shield, member.weapons]),
    entered.players.map(member => [member.shield, member.weapons]));
  assert.equal(game.snapshot(wing).events.some(event => event.enemyId === target.targetId), false);
});

void test('idle ticks do not produce new lobby or results snapshots', () => {
  const game = new GameSession();
  game.addPlayer(crew[0]);
  const bay = game.snapshot(crew[0]);
  game.tick(1);
  assert.deepEqual(game.snapshot(crew[0]), bay);

  game.command(crew[0], { type: 'start' });
  const briefing = game.snapshot(crew[0]);
  game.tick(0.1);
  assert.ok(game.snapshot(crew[0]).revision > briefing.revision);
  const results = until(game, snap => snap.phase === 'won');
  game.tick(5);
  assert.deepEqual(game.snapshot(crew[0]), results);
});

void test('shield loss can wipe the crew, and the five-minute active clock is a hard cutoff', () => {
  const game = start(4, 517, 'math-challenges');
  const suits = until(game, snap => snap.players.every(pilot => pilot.inSpacesuit), { size: 4, answer: false });
  assert.equal(suits.phase, 'flying');
  assert.ok(suits.players.every(pilot => pilot.shield > 0 && pilot.shield <= SPACESUIT_MAX_SHIELD));
  const lost = until(game, snap => snap.phase === 'lost', { size: 4, answer: false });
  assert.equal(lost.result?.reason, 'wipe');
  assert.ok(lost.players.every(player => player.shield === 0 && !player.inSpacesuit));
  const wipe = expectPresent(lost.result.report);
  assert.equal(wipe.shipsLost, 4);
  assert.ok(wipe.pilots.every(pilot => pilot.shipsLost === 1));
  assert.equal(wipe.shieldRestored, 0);
  assert.deepEqual(wipe.waypoints, [{ kind: 'mode', mode: 'math-tunnel', at: 0, grade: 1 }]);
  assert.equal(wipe.score.completed, 1);
  const interrupted = expectPresent(wipe.score.rooms.at(-1));
  assert.equal(interrupted.cleared, false);
  const capacity = (MAX_SHIELD + SPACESUIT_MAX_SHIELD) * 4;
  assert.deepEqual(interrupted.basis, { kind: 'damage', dealt: 0, taken: capacity + wipe.score.rooms[0].points });
  assert.equal(wipe.score.total, -capacity);

  const stalled = start(4, 517, 'math-challenges');
  const soleTarget = until(stalled, snap => snap.stage?.id === 'inspection' && snap.enemies.length > 0, { size: 4 });
  assert.equal(soleTarget.enemies.length, 4);
  // Keep the crew in the early wave and clear enough enemies to survive the cutoff.
  for (let remaining = 4; remaining > 1; remaining--) {
    const ship = crew[remaining - 1];
    until(stalled, () => stalled.snapshot(ship).question !== null, { size: 4, answer: false });
    const q = expectPresent(stalled.snapshot(ship).question);
    stalled.command(ship, { type: 'answer', question: q.id, values: q.expressions.map(solve) });
  }
  stalled.tick(301);
  const cutoff = stalled.snapshot(crew[0]);
  assert.equal(cutoff.result?.reason, 'limit');
  assert.equal(cutoff.time, 300);
  assert.ok((cutoff.result.report?.shipsLost ?? 4) < 4);
  assert.deepEqual(cutoff.result.report?.waypoints, wipe.waypoints);
});
