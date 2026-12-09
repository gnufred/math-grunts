import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameSession } from '../src/game/session.ts';
import { countRooms, planContract } from '../src/game/course.ts';
import type { ContractFormat } from '../src/shared/contract-format.ts';
import { LEVEL_ONE_OPENING_SECONDS } from '../src/shared/campaign.ts';
import { STARTING_LOADOUT, STARTING_WEAPON, weaponDamage, withUpgrade } from '../src/shared/weapons.ts';
import { WEAPON_GATE_REACH } from '../src/game/pickups.ts';
import { BOMB } from '../src/shared/math-bomb.ts';
import { bombPodContact } from '../src/game/math-bomb.ts';
import { flightPoint } from '../src/game/collision.ts';
import { railOffsetAt, railX, trackLandmarks } from '../src/shared/track-layout.ts';
import { DIFFICULTIES } from '../src/game/difficulty.ts';
import { ENEMIES } from '../src/game/encounter.ts';
import { LATERAL_SPEED } from '../src/game/math-tunnel.ts';
import { GALLERY_VARIANTS } from '../src/game/gallery-layouts.ts';
import { planGallery, SideShooter } from '../src/game/side-shooter.ts';
import { planGalleryMath, sweepGalleryMath } from '../src/game/gallery-math.ts';
import { randomFor } from '../src/game/random.ts';
import { SPRINT_VARIANTS } from '../src/game/sprint-layouts.ts';
import { getEasterEgg } from '../src/game/story/easter-eggs.ts';
import { MAX_SHIELD, REPO_CLAMP_KIND, SPACESUIT_DAMAGE_SCALE, clamp } from '../src/shared/model.ts';
import type { ShieldOrb, Snapshot, Steering } from '../src/shared/model.ts';
import { DEBRIS_DAMAGE, EASY_TUNNEL_DEBRIS_DAMAGE, WALL_DAMAGE } from '../src/game/collision.ts';
import { BRANCH_SECONDS, FORWARD_SPEED, JUNCTION_SECONDS, MERGE_EXIT_SECONDS, PORTAL_AFTER_DECISION, trackDistance, trackSpeed } from '../src/shared/flight-path.ts';
import { galleryMathStation, GALLERY_MATH_REACH, GALLERY_POWER_DAMAGE } from '../src/shared/gallery-math.ts';
import type { GalleryMathRow } from '../src/shared/gallery-math.ts';
import { roomPoints, scoreMultiplier } from '../src/shared/course-score.ts';
import { angleBetween, MAGNETIC_FINISH, MAGNETIC_LENGTH, MAGNETIC_RESULTS_SECONDS } from '../src/shared/magnetic-track.ts';
import { ORBS_PER_PILOT, RECOVERY_SECONDS, SHIELD_PER_ORB, shieldOrbPosition } from '../src/shared/shield-orbs.ts';
import { SIDE_LEAD_LIMITS, SIDE_SECONDS } from '../src/shared/side-shooter.ts';
import { MODE_RECAP_SECONDS } from '../src/shared/mode-recap.ts';
import { bombBackblastFor } from '../src/client/weapon-feedback.ts';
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
  for (let round = 0; round < 8; round++) {
    const dialogue = game.snapshot(crew[0]).dialogue;
    if (!dialogue) return;
    for (const id of crew.slice(0, size)) game.command(id, { type: 'advance', dialogue: dialogue.id });
  }
  assert.fail('Shared conversation did not finish.');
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
          game.command(id, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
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
        game.command(racer.id, { type: 'race-drive', turn: clamp(angleBetween(racer.angle, lane) * 8, -1, 1), throttle: 1 });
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
  const loadout = state.players[0].weapons;
  const gear = stage?.pickups.reduce<typeof stage.pickups[number] | undefined>((best, gate) => {
    if (!gate.item) return best;
    return !best?.item || weaponDamage(gate.item, withUpgrade(loadout, gate.item)) >
      weaponDamage(best.item, withUpgrade(loadout, best.item)) ? gate : best;
  }, undefined);
  if (stage && gear && gear.at - stage.age <= 1.45) return { x: gear.x, y: 0 };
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
  assert.deepEqual(expectPresent(gallery.sideShooter).mathRows, game.snapshot(guest).sideShooter?.mathRows);
  assert.equal(gallery.score?.current?.grade, 1);
  assert.equal(gallery.score.roomCount, 5);
  assert.ok(!gallery.debris.some(item => item.kind === 'mine'));

  const mixed = start(2);
  const approach = until(mixed, state => Boolean(state.sideShooter), { size: 2 });
  assert.equal(approach.score?.current?.grade, 1);
  assert.equal(approach.stage?.label, gallery.stage.label);
  const normalize = (state: Snapshot) => {
    const station = expectPresent(state.track.sideGalleries?.at(-1)).station;
    return expectPresent(state.sideShooter).mathRows.map(row => ({
      distance: Math.round(row.station - station),
      cells: row.cells.map(({ y, text }) => ({ y, text })),
    }));
  };
  assert.deepEqual(normalize(gallery), normalize(approach));
  assert.deepEqual(gallery.debris.map(item => item.kind), approach.debris.map(item => item.kind));
  mixed.command(host, { type: 'blaster', firing: true });
  const fired = until(mixed, state => state.events.some(event => event.type === 'blaster' && event.actorId === host),
    { size: 2 });
  assert.equal(fired.flightMode, 'side-shooter');
  assert.equal(fired.modeRecap, undefined);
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
    assert.equal(countRooms(planContract(seed)), 13);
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

void test('Normal reaches both opening minigames without flight or math input and rotates their layouts', () => {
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
    assert.equal(sprint.grade, 1);
    assert.equal(gallery.grade, 1);
    seenSprint.add(sprint.layout);
    seenGallery.add(gallery.layout);
    for (const mode of ['race', 'side-shooter'] as const) {
      const standalone = planContract(seed, mode).flatMap(step => 'layout' in step ? [step.layout] : []);
      assert.equal(standalone[0], mode === 'race' ? sprint.layout : gallery.layout);
      assert.equal(new Set(standalone).size, 5);
    }

    const game = start(4, seed);
    const options = { size: 4, answer: false };
    const sprintEntry = until(game, state => Boolean(state.magneticRace), options);
    assert.equal(sprintEntry.stage?.label, sprint.label);
    assert.equal(sprintEntry.score?.current?.number, 2);
    assert.ok(sprintEntry.time < 5);
    const galleryEntry = until(game, state => Boolean(state.sideShooter), options);
    assert.equal(galleryEntry.stage?.label, gallery.label);
    assert.equal(galleryEntry.score?.current?.number, 3);
    assert.equal(galleryEntry.question, null);
    assert.ok(galleryEntry.time < 25);
    assert.ok(galleryEntry.players.every(pilot => pilot.shield > 0));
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

void test('collecting Division three times keeps Addition and strengthens only the Division shots', () => {
  const pilot = crew[0];
  const game = start(1, 42, 'math-challenges');
  function flyToDivision(state: Snapshot): FlightPose {
    const gate = state.stage?.pickups.find(offer => offer.item?.kind === 'division');
    return gate ? { x: gate.x, y: 0 } : followBypass(state);
  }

  for (const [level, stageId] of [[1, 'intake'], [2, 'recovery-canteen'], [3, 'recovery-arbitration']] as const) {
    const collected = until(game, state => pilotIn(state, pilot).weapons.division === level, { pose: flyToDivision });
    assert.equal(collected.stage?.id, stageId);
    assert.deepEqual(pilotIn(collected, pilot).weapons, { addition: 1, division: level });
    const division = until(game, state => state.question !== null, { pose: followBypass, answer: false });
    const question = expectPresent(division.question);
    assert.deepEqual(question.weapon, { kind: 'division', level });
    assert.match(question.expressions[0], level === 3 ? /^\d+ ÷ \d{2}$/u : /^\d+ ÷ \d$/u);
    game.command(pilot, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
    const shot = expectPresent(game.snapshot(pilot).events.findLast(event => event.type === 'shot' && event.actorId === pilot));
    const target = expectPresent(division.enemies.find(enemy => enemy.id === shot.enemyId));
    assert.equal(shot.amount, Math.min(weaponDamage({ kind: 'division', level }, pilotIn(division, pilot).weapons), target.shield));
    assert.deepEqual(shot.fire, { platform: 'ship', at: division.time, rank: level, weapon: 'division' });
    const next = until(game, state => state.question !== null, { pose: followBypass, answer: false });
    assert.deepEqual(next.question?.weapon, STARTING_WEAPON);
    game.command(pilot, { type: 'answer', question: expectPresent(next.question).id,
      values: expectPresent(next.question).expressions.map(solve) });
  }
});
void test('the Warden reveal moves the shared rail, then live shield cells repair each pilot once', () => {
  const game = start(2);
  const [pilot, wing] = crew;
  const intro = until(game, state => state.bossIntro?.kind === 'warden', { size: 2, pose: followBypass });
  assert.deepEqual(intro.bossIntro, game.snapshot(wing).bossIntro);
  assert.equal(intro.question, null);
  const ships = intro.players.filter(player => player.shield > 0).length;
  assert.equal(intro.enemies[0].maxShield, 2 * Math.round(ENEMIES.warden.shield * DIFFICULTIES[1].combat.shield * ships));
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
  const duration = ENEMIES.warden.first * DIFFICULTIES[1].combat.interval;
  assert.ok(Math.abs(expectPresent(armed.enemies.at(0)).attackingIn - (duration - 0.05)) < 1e-8);
  const live = until(game, state => state.stage?.id === 'canteen' && state.players[0].shield < 100,
    { size: 2, answer: false });
  assert.equal(live.bossIntro, undefined);
  const vent = until(game, state => state.events.some(event => event.type === 'boss-phase' && event.boss === 'warden'),
    { size: 2 });
  const cell = expectPresent(vent.shieldOrbs.find(orb => orb.anchor !== undefined));
  assert.equal(vent.stage?.kind, 'combat');
  assert.ok(game.snapshot(wing).shieldOrbs.some(orb => orb.id === cell.id));
  const humanPicks = (state: Snapshot) => state.events.filter(event => event.shieldPickup?.orbId === cell.id &&
    (event.actorId === pilot || event.actorId === wing));
  const caught = until(game, state => humanPicks(state).length === 2,
    { size: 2, answer: false, pose: () => ({ x: cell.landing.x, y: cell.landing.y }) });
  assert.equal(caught.stage?.kind, 'combat');
  const picks = humanPicks(caught);
  assert.deepEqual(new Set(picks.map(event => event.actorId)), new Set([pilot, wing]));
  assert.ok(picks.every(event => (event.shieldPickup?.restored ?? 0) > 0));
  assert.equal(game.snapshot(wing).shieldOrbs.some(orb => orb.id === cell.id), false);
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

void test('the Level 1 briefing is shared, fixed across seeds, and opens an unspent intake', () => {
  const [host, wing] = crew;
  const game = start(2);
  const opening = game.snapshot(host);
  const line = expectPresent(opening.dialogue);
  assert.equal(line.length, 1);
  assert.deepEqual(line.opening, { level: 1, duration: LEVEL_ONE_OPENING_SECONDS, age: 0 });
  assert.deepEqual(game.snapshot(wing).dialogue, line);
  const differentSeed = expectPresent(start(1, 42).snapshot(host).dialogue);
  assert.equal(differentSeed.text, line.text);
  assert.equal(differentSeed.textFr, line.textFr);
  game.command(host, { type: 'advance', dialogue: line.id });
  game.command(host, { type: 'drive', x: 1, y: 1 });
  game.tick(2);
  const waiting = game.snapshot(wing);
  assert.equal(waiting.time, 0);
  assert.equal(waiting.stage, null);
  assert.deepEqual(waiting.players, opening.players);
  const sharedBriefing = expectPresent(waiting.dialogue);
  assert.ok(Math.abs(expectPresent(sharedBriefing.opening).age - 2) < 1e-8);
  assert.equal(sharedBriefing.ready, 1);
  assert.equal(sharedBriefing.advanced, false);
  game.command(wing, { type: 'advance', dialogue: line.id });
  const intake = game.snapshot(host);
  assert.equal(intake.phase, 'flying');
  assert.equal(intake.stage?.id, 'intake');
  assert.equal(intake.time, 0);
  assert.equal(intake.dialogue, null);
  assert.equal(intake.score?.completed, 0);
  assert.deepEqual(game.snapshot(wing).stage, intake.stage);

  const unskipped = start(1);
  unskipped.tick(LEVEL_ONE_OPENING_SECONDS - 0.05);
  assert.equal(unskipped.snapshot(host).phase, 'dialogue');
  unskipped.tick(0.05);
  assert.equal(unskipped.snapshot(host).stage?.id, 'intake');
  assert.ok(unskipped.snapshot(host).time < 1e-8);
});

void test('one synced conversation holds course time while the crew steers on both axes', () => {
  const game = start(4, 517, 'math-challenges');
  const before = game.snapshot(crew[0]);
  const first = before.dialogue;
  assert.ok(first);
  for (const id of crew) assert.equal(game.snapshot(id).dialogue?.text, first.text);
  game.command(crew[0], { type: 'advance', dialogue: first.id });
  game.command(crew[0], { type: 'drive', x: 1, y: 1 });
  game.command(crew[1], { type: 'drive', x: -1, y: -1 });
  game.tick(0.5);
  const talking = game.snapshot(crew[1]);
  assert.equal(talking.time, 0);
  assert.deepEqual(talking.track, before.track);
  assert.deepEqual(talking.events, before.events);
  assert.ok(talking.players[0].x > before.players[0].x && talking.players[0].y > before.players[0].y);
  assert.ok(talking.players[1].x < before.players[1].x && talking.players[1].y < before.players[1].y);
  assert.deepEqual(talking.players, game.snapshot(crew[0]).players);
  assert.equal(talking.dialogue?.id, first.id);
  for (const id of crew.slice(1)) game.command(id, { type: 'advance', dialogue: first.id });
  assert.notEqual(game.snapshot(crew[0]).dialogue?.id, first.id);
  clearDialogue(game, 4);
  game.tick(0.5);
  const flying = game.snapshot(crew[0]);
  assert.equal(flying.time, 0.5);
  assert.ok(flying.players[0].x > talking.players[0].x);
  const different = new Set([11, 42, 289, 561, 5509].map(seed => start(1, seed, 'math-challenges').snapshot(crew[0]).dialogue?.text));
  assert.ok(different.size >= 3);
});

void test('both easter egg moments play a seeded bilingual exchange on the shared comms clock', () => {
  const [host, guest] = crew;
  const cases = [
    { seed: 517, moment: 'intake', before: 'seizure-gallery', after: 'inspection', format: 'mixed' },
    { seed: 11, moment: 'impound', before: 'salvage-junction-bypass', after: 'impound', format: 'math-challenges' },
  ] as const;
  for (const { seed, moment, before, after, format } of cases) {
    const game = start(2, seed, format);
    const lines = getEasterEgg(randomFor(seed, `easter-egg:${moment}`));
    const aside = until(game, state => state.dialogue?.text === lines[0].text, { size: 2, x: 0 });
    assert.equal(aside.phase, 'dialogue');
    assert.equal(aside.stage?.id, before);
    assert.equal(aside.enemies.length, 0);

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
    assert.equal(resumed.stage?.id, after);
    assert.equal(resumed.phase, 'flying');
    assert.equal(resumed.time, aside.time);
  }
});

void test('reconnecting to the same dialogue card keeps Continue and an offline pilot can catch up', () => {
  const [host, guest] = crew;
  const game = start(2);
  const aside = until(game, state => state.stage?.id === 'seizure-gallery' && state.phase === 'dialogue', { size: 2 });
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
  const game = start(1, 517, 'math-challenges');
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
  assert.ok(fired.enemies[0].shield < missed.enemies[0].shield);
});

void test('answering quickly clears an encounter before it can fire', () => {
  const fast = until(start(1, 517, 'math-challenges'), snap => snap.stage?.kind === 'fork');
  assert.equal(fast.players[0].shield, 100);
  assert.ok(!fast.events.some(event => event.source === 'enemy'));

  const slow = start(1, 517, 'math-challenges');
  const hit = until(slow, snap => snap.events.some(event => event.source === 'enemy'), { answer: false });
  const cleared = until(slow, snap => snap.stage?.kind === 'fork');
  assert.equal(cleared.players[0].shield, hit.players[0].shield);
  assert.ok(cleared.players[0].shield < fast.players[0].shield);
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
  for (let i = 0; i < 21; i++) game.tick(0.1);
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
  const recovery = until(game, snap => snap.stage?.kind === 'recovery', { size: 2 });
  assert.equal(recovery.dialogue, null);
  assert.deepEqual(recovery.track.junctions, []);
  const fork = until(game, snap => snap.stage?.kind === 'fork' || snap.phase === 'dialogue', { size: 2 });
  assert.equal(fork.phase, 'flying');
  assert.equal(fork.dialogue, null);
  assert.equal(fork.leaderId, crew[1]);
  assert.ok(fork.stage?.kind === 'fork');
  assert.equal(fork.stage.duration, JUNCTION_SECONDS);
  const forkStarted = fork.time - fork.stage.age;
  assert.ok(Math.abs(forkStarted - (recovery.time - expectPresent(recovery.stage).age + RECOVERY_SECONDS)) < 1e-8);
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
  const canteen = until(game, snap => snap.stage?.id === 'canteen', { size: 2, x: 0 });
  assert.ok(Math.abs(canteen.time - expectPresent(canteen.stage).age - junction.mergeAt - MERGE_EXIT_SECONDS) < 1e-8);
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
  const arrival = until(game, snap => snap.stage?.id === 'maintenance-junction-pressure', { pose: flyHardRoutes });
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

void test('two pilots can take different opening upgrades while a third takes the center', () => {
  const game = start(3);
  clearDialogue(game, 3);
  const entry = game.snapshot(crew[0]);
  const [left, center, right] = expectPresent(entry.stage).pickups;
  assert.equal(center.item, null);
  assert.ok(center.at <= 2.1);
  const lanes = [left, center, right];
  const expected = lanes.map(gate => gate.item ?
    { ...STARTING_LOADOUT, [gate.item.kind]: gate.item.level } : STARTING_LOADOUT);
  const after = until(game, state => {
    if (state.time > center.at) return true;
    for (const [index, id] of crew.slice(0, 3).entries()) steer(game, id, lanes[index].x);
    return false;
  }, { size: 3 });

  const pickups = after.events.filter(event => event.type === 'pickup');
  assert.deepEqual(after.players.slice(0, 3).map(player => player.weapons), expected);
  const humanPickups = pickups.filter(event => crew.slice(0, 3).includes(event.actorId ?? ''));
  assert.deepEqual(humanPickups.map(event => [event.actorId, event.pickup]), [
    [crew[0], { stageId: 'intake', at: left.at, gate: left }],
    [crew[2], { stageId: 'intake', at: right.at, gate: right }],
  ]);
  assert.deepEqual(after.stage?.pickups, []);
  game.tick(0.2);
  assert.deepEqual(game.snapshot(crew[0]).events.filter(event => event.type === 'pickup'), pickups);
});

void test('gate eligibility uses the lane at crossing rather than the end of the tick', () => {
  const game = start(2);
  clearDialogue(game, 2);
  const gate = expectPresent(game.snapshot(crew[0]).stage?.pickups[0]);
  const side = Math.sign(gate.x);
  const edge = Math.abs(gate.x) - WEAPON_GATE_REACH;
  // Both positions cross the threshold during the last tick, after the gate.
  const [first, second] = game.snapshot(crew[0]).players;
  const placeFirst = side * (edge + 0.30) - first.x;
  game.command(crew[0], { type: 'drive', x: Math.sign(placeFirst), y: 0 });
  game.tick(Math.abs(placeFirst) / 8.5);
  game.command(crew[0], { type: 'drive', x: 0, y: 0 });
  const placeSecond = side * (edge - 0.27) - second.x;
  game.command(crew[1], { type: 'drive', x: Math.sign(placeSecond), y: 0 });
  game.tick(Math.abs(placeSecond) / 8.5);
  game.command(crew[1], { type: 'drive', x: 0, y: 0 });
  game.tick(gate.at - 0.025 - game.snapshot(crew[0]).time);
  game.command(crew[0], { type: 'drive', x: -side, y: 0 });
  game.command(crew[1], { type: 'drive', x: side, y: 0 });
  game.tick(0.05);

  const after = game.snapshot(crew[0]);
  assert.ok(after.players[0].x * side < edge && after.players[1].x * side > edge);
  const item = expectPresent(gate.item);
  assert.deepEqual(after.players.slice(0, 2).map(player => player.weapons),
    [{ ...STARTING_LOADOUT, [item.kind]: item.level }, STARTING_LOADOUT]);
  assert.deepEqual(after.events.filter(event => event.type === 'pickup' && crew.slice(0, 2).includes(event.actorId ?? ''))
    .map(event => event.actorId), [crew[0]]);
});

void test('upgrades during Warden recovery account for each cockpit’s previous choice', () => {
  const game = start(4, 42, 'math-challenges');
  clearDialogue(game, 4);
  const [left, , right] = expectPresent(game.snapshot(crew[0]).stage).pickups;
  const firstLanes = [right.x, 0, left.x, 0];
  const equipped = until(game, state => {
    if (state.time > right.at) return true;
    for (const [index, id] of crew.entries()) steer(game, id, firstLanes[index]);
    return false;
  }, { size: 4 });
  assert.deepEqual(equipped.players.map(player => player.weapons),
    [{ addition: 1, division: 1 }, STARTING_LOADOUT, { addition: 2 }, STARTING_LOADOUT]);

  const recovery = until(game, state => state.stage?.id === 'recovery-canteen', { size: 4, pose: followBypass });
  assert.equal(recovery.stage?.duration, RECOVERY_SECONDS);
  assert.ok(recovery.shieldOrbs.length > 0);
  const choices = crew.map(id => expectPresent(game.snapshot(id).stage).pickups);
  assert.deepEqual(choices[0][2].item, { kind: 'division', level: 2 });
  assert.deepEqual(choices[1][2].item, { kind: 'division', level: 1 });
  const gates = [choices[0][2], choices[1][2], choices[2][0], choices[3][1]];
  const next = until(game, state => {
    if ((state.stage?.age ?? 0) >= gates[0].at) return true;
    for (const [index, id] of crew.entries()) steer(game, id, gates[index].x);
    return false;
  }, { size: 4 });
  assert.equal(next.stage?.id, 'recovery-canteen');
  assert.deepEqual(next.players.map(player => player.weapons),
    [{ addition: 1, division: 2 }, { addition: 1, division: 1 }, { addition: 2, priority: 1 }, STARTING_LOADOUT]);
  const receipts = next.events.filter(event => event.pickup?.stageId === 'recovery-canteen');
  assert.deepEqual(receipts.map(event => [event.actorId, event.pickup?.gate]), [
    [crew[0], gates[0]], [crew[1], gates[1]], [crew[2], gates[2]],
  ]);
});

function recoverBomb(game: GameSession, size: number, stocked = (state: Snapshot) => state.players[0].bomb): Snapshot {
  const drop = expectPresent(until(game, state => state.bombDrop !== null, { size }).bombDrop);
  return until(game, state => {
    if (stocked(state)) return true;
    steer(game, crew[0], drop.landing.x, drop.landing.y);
    return false;
  }, { size });
}

void test('the shared bomb interrupts regular math and a wrong answer backfires once', () => {
  const game = start(4);
  const stocked = recoverBomb(game, 4);
  assert.equal(stocked.bombDrop, null);
  assert.equal(stocked.events.filter(event => event.bombPickup).length, 1);
  assert.deepEqual(stocked.players.filter(player => player.bomb).map(player => player.id), [crew[0]]);
  const fight = until(game, state => state.stage?.id === 'canteen' && state.question !== null, { size: 4, pose: () => ({ x: 0, y: 0 }) });
  const original = expectPresent(fight.question);
  const guest = expectPresent(game.snapshot(crew[2]).question);
  game.command(crew[0], { type: 'deploy-bomb' });
  const opened = game.snapshot(crew[0]);
  const armed = expectPresent(opened.question);
  assert.equal(armed.weapon, 'bomb');
  assert.equal(armed.expressions.length, 3);
  assert.notEqual(armed.id, original.id);
  assert.equal(opened.players[0].bomb, false);
  assert.deepEqual(game.snapshot(crew[2]).bombChallenge, opened.bombChallenge);
  game.command(crew[2], { type: 'answer', question: guest.id, values: guest.expressions.map(solve) });
  game.command(crew[0], { type: 'answer', question: original.id, values: original.expressions.map(solve) });
  game.command(crew[0], { type: 'drive', x: -0.75, y: 0 });
  game.tick(1);
  const held = game.snapshot(crew[0]);
  assert.equal(held.time, opened.time);
  assert.deepEqual(held.enemies, opened.enemies);
  assert.deepEqual(held.score, opened.score);
  assert.ok(held.players[0].x < opened.players[0].x);
  assert.deepEqual(game.snapshot(crew[2]).question, guest);
  assert.ok(Math.abs(expectPresent(held.bombChallenge).remaining - (BOMB.time - 1)) < 1e-8);

  const solves = armed.expressions.map(solve);
  const submissions = [solves[0], '-999', solves[2]];
  const answer = { type: 'answer', question: armed.id, values: submissions } as const;
  game.command(crew[0], answer);
  game.command(crew[0], answer);
  const after = game.snapshot(crew[2]);
  const blasts = after.events.filter(event => event.type === 'bomb');
  assert.equal(blasts.length, 1);
  assert.equal(blasts[0].failure?.reason, 'wrong-answer');
  assert.deepEqual(blasts[0].bombBlast?.hits, []);
  assert.notEqual(expectPresent(blasts[0].reaction).line.speaker, 'vesper');
  assert.equal(after.bombChallenge, null);
  for (const [index, player] of after.players.entries()) assert.equal(player.shield, opened.players[index].shield - BOMB.backblast);
  assert.deepEqual(bombBackblastFor(after, after.events.indexOf(blasts[0])), {
    title: 'Math Bomb backblast', detail: 'Vesper’s bomb · Wrong answer',
    shieldLoss: BOMB.backblast,
  });
  assert.equal(after.mathReview, null);
  assert.deepEqual(after.question, guest);
  const review = expectPresent(game.snapshot(crew[0]).mathReview);
  assert.equal(review.weapon, 'bomb');
  assert.equal(review.shieldLost, BOMB.backblast);
  assert.deepEqual(review.problems.map(problem => problem.submitted), submissions.map(Number));
  assert.deepEqual(review.problems.map(problem => problem.solution.answer), solves.map(Number));
});

void test('the bomb fuse expires on its own clock and reconnect reuses its private prompt', () => {
  const game = start(4);
  recoverBomb(game, 4);
  game.command(crew[0], { type: 'deploy-bomb' });
  const opened = game.snapshot(crew[0]);
  const question = expectPresent(opened.question);
  assert.equal(question.weapon, 'bomb');
  assert.equal(game.snapshot(crew[1]).question, null);
  game.setConnected(crew[0], false);
  game.tick(BOMB.time - 0.5);
  game.setConnected(crew[0], true);
  const resumed = game.snapshot(crew[0]);
  assert.deepEqual(resumed.question, question);
  assert.equal(resumed.time, opened.time);
  assert.ok(expectPresent(resumed.bombChallenge).remaining < 0.501);
  game.command(crew[0], { type: 'set-paused', paused: true });
  const paused = game.snapshot(crew[0]);
  game.tick(1);
  assert.deepEqual(game.snapshot(crew[0]), paused);
  game.command(crew[0], { type: 'set-paused', paused: false });
  game.tick(0.5);
  const expired = game.snapshot(crew[0]);
  const index = expired.events.findIndex(event => event.type === 'bomb');
  assert.equal(expired.players[0].bomb, false);
  assert.equal(expired.question, null);
  assert.equal(expired.bombChallenge, null);
  assert.ok(Math.abs(expired.time - opened.time) < 1e-8);
  assert.deepEqual(expired.events[index].failure, { reason: 'timeout', at: opened.time });
  assert.deepEqual(bombBackblastFor(expired, index), {
    title: 'Math Bomb backblast', detail: 'Your bomb · Time expired',
    shieldLoss: Math.min(BOMB.backblast, opened.players[0].shield),
  });
  const review = expectPresent(expired.mathReview);
  assert.deepEqual(review.problems.map(problem => problem.solution.expression), question.expressions);
  assert.ok(review.problems.every(problem => problem.submitted === null));
});

void test('a successful Math Bomb damages a tunnel boss and scores the damage once', () => {
  const game = start(1);
  recoverBomb(game, 1);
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
  assert.equal(expectPresent(after.score?.current).points - before.points, BOMB.damage);
  assert.ok(after.players.every(pilot => !pilot.bomb));
});

void test('the standalone Gallery suspends blasters and applies the bomb to live patrols and its boss', () => {
  const game = start(4, 517, 'side-shooter');
  game.command(crew[0], { type: 'blaster', firing: true });
  const stocked = recoverBomb(game, 4, state => state.players.some(pilot => pilot.bomb));
  const [bomber] = stocked.players.filter(pilot => pilot.bomb);
  assert.equal(stocked.players.filter(pilot => pilot.bomb).length, 1);
  game.command(crew[0], { type: 'blaster', firing: false });
  const fight = until(game, state => Boolean(state.sideShooter?.enemies.some(enemy => enemy.kind === 'repo-tug')) &&
    (state.sideShooter?.enemies.length ?? 0) > 1, { size: 4, pose: () => ({ x: 0, y: 0 }) });
  game.command(bomber.id, { type: 'deploy-bomb' });
  const prompt = expectPresent(game.snapshot(bomber.id).question);
  const observer = expectPresent(crew.find(id => id !== bomber.id));
  game.command(observer, { type: 'blaster', firing: true });
  game.tick(0.7);
  const held = game.snapshot(crew[0]);
  assert.equal(held.time, fight.time);
  assert.deepEqual(held.sideShooter, fight.sideShooter);
  assert.equal(game.snapshot(observer).question, null);
  game.command(bomber.id, { type: 'answer', question: prompt.id, values: prompt.expressions.map(solve) });
  const after = game.snapshot(crew[0]);
  const hit = expectPresent(after.events.find(event => event.type === 'bomb')?.bombBlast);
  assert.deepEqual(hit.hits.map(enemy => [enemy.id, enemy.damage]),
    expectPresent(fight.sideShooter).enemies.map(enemy => [enemy.id, Math.min(enemy.shield, BOMB.damage)]));
  const boss = expectPresent(hit.hits.find(enemy => enemy.kind === 'repo-tug'));
  assert.ok(boss.damage > 0 && !boss.destroyed);
  assert.ok(hit.hits.some(enemy => enemy.destroyed));
  assert.equal(after.sideShooter?.kills,
    expectPresent(fight.sideShooter).kills + hit.hits.filter(enemy => enemy.destroyed).length);
  assert.equal(expectPresent(after.score?.current).points - expectPresent(fight.score?.current).points,
    hit.hits.reduce((points, enemy) => points + enemy.damage, 0));
  game.tick(0.25);
  assert.ok(game.snapshot(crew[0]).time > after.time);
});

void test('an autopilot crossing the dropped pod leaves it in play for humans', () => {
  const [host, guest] = crew;
  const game = start(2, 1, 'side-shooter');
  game.command(guest, { type: 'blaster', firing: true });
  let before = until(game, state => {
    if (state.bombDrop) return true;
    steer(game, host, 0, -2.15);
    return false;
  }, { size: 2 });
  game.command(guest, { type: 'blaster', firing: false });
  const pod = expectPresent(before.bombDrop);
  const marks = trackLandmarks(before.track);
  const point = (state: Snapshot, time = state.time) => {
    const lead = expectPresent(state.sideShooter?.pilots.find(pilot => pilot.id === guest)).lead;
    return flightPoint(pilotIn(state, guest), trackDistance(time, state.track) + lead, marks);
  };

  const tick = 0.03;
  for (let step = 0; step < 100; step++) {
    steer(game, host, 0, -2.15);
    const from = point(before);
    const pilot = pilotIn(before, guest);
    const near = before.time + tick * 2;
    const projected = { from, to: point(before, near), inSpacesuit: pilot.inSpacesuit };
    if (pilot.connected) {
      // Hand the cockpit to autopilot just before its next pass through the pod.
      if (bombPodContact(pod, projected, before.time, near, marks) !== null) assert.ok(game.setConnected(guest, false));
      else steer(game, guest, 0, pod.landing.y);
    }
    game.tick(tick);
    const after = game.snapshot(host);
    const sweep = { from, to: point(after), inSpacesuit: pilot.inSpacesuit };
    if (bombPodContact(pod, sweep, before.time, after.time, marks) !== null) {
      const bot = pilotIn(after, guest);
      assert.ok(bot.autopilot);
      assert.equal(bot.bomb, false);
      assert.equal(after.bombDrop?.id, pod.id);
      return;
    }
    before = after;
  }
  assert.fail('Expected the disconnected pilot to cross the pod in the Gallery.');
});

void test('a fatal backblast reports the actual shield loss and keeps the cause on the results screen', () => {
  const game = start(4);
  recoverBomb(game, 4);
  const low = until(game, snap => snap.stage?.kind === 'combat' && snap.players[0].shield > 0 &&
    snap.players.every(pilot => pilot.shield <= BOMB.backblast), { size: 4, answer: false });
  assert.ok(low.players[0].shield > 0 && low.players[0].shield < BOMB.backblast);
  game.command(crew[0], { type: 'deploy-bomb' });
  const beforeBlast = game.snapshot(crew[0]);
  const armed = beforeBlast.question;
  assert.equal(armed?.weapon, 'bomb');
  game.command(crew[0], { type: 'answer', question: armed.id, values: ['-999', '-999', '-999'] });
  const lost = game.snapshot(crew[0]);
  assert.equal(lost.phase, 'lost');
  assert.equal(lost.players[0].inSpacesuit, false);
  const result = expectPresent(lost.result);
  assert.equal(result.reason, 'wipe');
  assert.equal(result.bombFailure, 'wrong-answer');
  const index = lost.events.findIndex(event => event.type === 'bomb');
  assert.equal(bombBackblastFor(lost, index)?.shieldLoss, low.players[0].shield);
  const review = expectPresent(lost.mathReview);
  assert.equal(review.shieldLost, low.players[0].shield);
  assert.equal(review.questionId, armed.id);
  const down = expectPresent(lost.events.find(event => event.type === 'down' && event.targetId === crew[0]));
  const losses = newShipLosses(beforeBlast, lost);
  assert.deepEqual(losses.map(loss => loss.id), beforeBlast.players.filter(pilot => pilot.shield > 0).map(pilot => pilot.id));
  assert.deepEqual(losses.find(loss => loss.id === crew[0]), { id: crew[0], seed: down.id });
  assert.deepEqual(newShipLosses(lost, lost), []);
  assert.deepEqual(newShipLosses(null, lost), []);
  game.command(crew[0], { type: 'continue-math-review', question: armed.id });
  const afterReview = game.snapshot(crew[0]);
  assert.equal(afterReview.mathReview, null);
  assert.deepEqual(afterReview.result, lost.result);
});

void test('a solo and four-pilot crew can finish a full course and reset run gear', () => {
  for (const size of [1, 4]) {
    const game = start(size);
    const pose = (state: Snapshot): FlightPose => {
      const { stage, track, time } = state;
      if (stage?.kind === 'combat' || stage?.kind === 'recovery') {
        // Longer fights make reaching the vented cells part of a hard-route clear.
        const recoveryAt = stage.kind === 'recovery' ? time - stage.age : null;
        const station = trackDistance(time, track);
        const repair = state.shieldOrbs.find(orb => {
          const ahead = shieldOrbPosition(orb, time + 0.35, track, recoveryAt).station - station;
          return ahead > 0 && ahead < 24;
        });
        if (repair) return repair.landing;
      }
      return flyHardRoutes(state);
    };
    const options = { size, pose, avoidSprintMines: true };
    const sprintEntry = until(game, snap => snap.magneticRace?.phase === 'entry', options);
    const opening = expectPresent(sprintEntry.modeRecap);
    assert.equal(opening.mode, 'math-tunnel');
    assert.equal(opening.stats.attempted, 0);
    assert.equal(sprintEntry.question, null);
    assert.equal(sprintEntry.sideShooter, null);
    assert.equal(sprintEntry.track.magneticSections?.at(-1)?.startAt, opening.endedAt);
    for (const id of crew.slice(1, size)) assert.deepEqual(game.snapshot(id).modeRecap, opening);

    const galleryEntry = until(game, snap => Boolean(snap.sideShooter), options);
    assert.equal(galleryEntry.flightMode, 'side-shooter');
    assert.equal(galleryEntry.question, null);
    assert.equal(galleryEntry.magneticRace, null);
    const inspection = until(game, snap => snap.stage?.id === 'inspection', options);
    const gallery = expectPresent(inspection.modeRecap);
    assert.equal(gallery.mode, 'side-shooter');
    assert.equal(inspection.flightMode, 'math-tunnel');
    assert.equal(inspection.sideShooter, null);
    assert.equal(gallery.stats.attempted, 0);
    assert.ok(Math.abs(gallery.stats.seconds - SIDE_SECONDS) < 1e-8);
    assert.ok(inspection.time - gallery.endedAt < 0.051);

    const comms = until(game, snap => snap.stage?.id === 'recovery-canteen' && snap.phase === 'dialogue', options);
    const heldScore = expectPresent(comms.score);
    assert.equal(heldScore.completed, 6);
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
    assert.equal(boss.enemies[0].maxShield, 2 * Math.round(ENEMIES.moon.shield * DIFFICULTIES[5].combat.shield * intact));
    assert.deepEqual(boss.track.junctions.map(junction => junction.passages.pressure.mouthWidth),
      [2, 3, 4, 5].map(level => DIFFICULTIES[level as 2 | 3 | 4 | 5].mouthWidth));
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
    assert.equal(score.completed, 13);
    assert.equal(score.roomCount, 13);
    assert.equal(score.total, score.rooms.reduce((total, room) => total + room.points, 0));
    assert.deepEqual(score.rooms.map(room => [room.id, room.grade]), [
      ['intake', 1], ['magnetic-sprint', 1], ['seizure-gallery', 1], ['inspection', 1], ['junction', 2], ['canteen', 2],
      ['salvage-junction', 3], ['impound', 3], ['maintenance-junction', 4], ['arbitration', 4], ['property-junction', 5],
      ['joint-property', 5], ['egress', 5],
    ]);
    assert.equal(opening.stats.points, score.rooms[0].points);
    assert.equal(gallery.stats.points, score.rooms[2].points);
    assert.equal(damageDealt, pilots.reduce((total, pilot) => total + pilot.damageDealt, 0));
    assert.equal(damageTaken, pilots.reduce((total, pilot) => total + pilot.damageTaken, 0));
    assert.equal(pilots.length, 4);
    assert.equal(pilots.reduce((total, pilot) => total + pilot.correct, 0), result.correct);
    assert.equal(pilots.reduce((total, pilot) => total + pilot.kills, 0), result.kills);
    assert.ok(pilots.every(pilot => pilot.sprint));
    assert.deepEqual(waypoints.filter(point => point.kind === 'mode').map(({ mode, grade }) => [mode, grade]),
      [['math-tunnel', 1], ['magnetic-sprint', 1], ['side-shooter', 1], ['math-tunnel', 1]]);
    assert.deepEqual(waypoints.filter(point => point.kind === 'junction').map(({ choice, grade }) => [choice, grade]),
      [['pressure', 2], ['pressure', 3], ['pressure', 4], ['pressure', 5]]);
    const encounters = waypoints.filter(point => point.kind === 'boss');
    assert.deepEqual(encounters.map(({ boss, resolution }) => [boss, resolution?.outcome]),
      [['spider', 'passed'], ['repo-tug', size === 1 ? 'defeated' : 'passed'], ['warden', 'defeated'],
        ['compound', 'defeated'], ['moon', 'defeated']]);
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
  const approach = until(game, snap => snap.stage?.id === 'intake', { size: 2 });
  const section = expectPresent(approach.track.magneticSections?.at(-1));
  assert.ok(section.station > trackDistance(approach.time, approach.track));
  assert.equal(section.obstacles.length, 5);
  game.command(crew[0], { type: 'race-drive', turn: 0, throttle: -1 });
  const entry = until(game, snap => snap.magneticRace?.phase === 'entry', { size: 2 });
  assert.equal(entry.track.magneticSections?.at(-1), section);
  assert.ok(Math.abs(trackDistance(section.startAt, entry.track) - section.station) < 1e-9);
  assert.equal(entry.question, null);
  const launched = until(game, snap => snap.magneticRace?.phase === 'racing', { size: 2 });
  game.command(crew[0], { type: 'set-paused', paused: true });
  const held = game.snapshot(crew[1]);
  game.command(crew[1], { type: 'race-drive', turn: -1, throttle: 1 });
  game.tick(10);
  assert.deepEqual(game.snapshot(crew[1]), held);
  game.command(crew[0], { type: 'set-paused', paused: false });
  game.command(crew[0], { type: 'race-drive', turn: 0, throttle: -1 });
  game.command(crew[1], { type: 'race-drive', turn: -1, throttle: 1 });
  game.tick(0.26);
  const [leader, guest] = expectPresent(game.snapshot(crew[0]).magneticRace).racers;
  assert.ok(guest.distance > leader.distance && guest.speed > leader.speed);
  assert.ok(guest.angle < expectPresent(launched.magneticRace).racers[1].angle);
  game.setConnected(crew[1], false);
  game.tick(0.1);
  const assisted = expectPresent(game.snapshot(crew[0]).magneticRace).racers[1];
  assert.ok(assisted.distance > guest.distance);
  game.setConnected(crew[1], true);
  assert.deepEqual(expectPresent(game.snapshot(crew[0]).magneticRace).racers[1], assisted);
  game.command(crew[1], { type: 'race-drive', turn: 0, throttle: 1 });
  const result = until(game, snap => snap.magneticRace?.phase === 'regroup', { size: 2 });
  const race = expectPresent(result.magneticRace);
  assert.ok(race.phaseAge < 0.05);
  assert.equal(race.standings.length, 4);
  const leaderAtFinish = expectPresent(race.standings.find(row => row.id === crew[0]));
  const guestAtFinish = expectPresent(race.standings.find(row => row.id === crew[1]));
  assert.ok(guestAtFinish.distance > leaderAtFinish.distance);
  assert.ok(Math.abs(race.standings[0].distance - MAGNETIC_FINISH) < 1e-8);
  assert.ok(race.standings[1].distance < MAGNETIC_FINISH);
  assert.deepEqual(game.snapshot(crew[1]).magneticRace, race);
  for (const player of result.players) {
    const restored = result.events.filter(event => event.id > (entry.events.at(-1)?.id ?? 0) && event.actorId === player.id)
      .reduce((total, event) => total + (event.shieldPickup?.restored ?? 0), 0);
    assert.equal(player.shield, pilotIn(entry, player.id).shield + restored);
  }
  game.tick(MAGNETIC_RESULTS_SECONDS / 2);
  const reforming = expectPresent(game.snapshot(crew[0]).magneticRace);
  assert.deepEqual(reforming.standings, race.standings);
  assert.ok(reforming.racers[1].distance > MAGNETIC_FINISH);
  const surveyedGallery = expectPresent(result.track.sideGalleries?.at(-1));
  assert.equal(surveyedGallery.station, section.station + MAGNETIC_LENGTH);
  const gallery = until(game, snap => snap.stage?.id === 'seizure-gallery', { size: 2 });
  assert.equal(gallery.magneticRace, null);
  assert.equal(gallery.track.sideGalleries?.length, 1);
  assert.equal(gallery.track.sideGalleries.at(-1), surveyedGallery);
  const exit = expectPresent(gallery.track.magneticSections?.at(-1)?.exitAt);
  assert.ok(Math.abs(trackDistance(exit, gallery.track) - surveyedGallery.station) < 1e-8);
  assert.equal(trackSpeed(exit, gallery.track), FORWARD_SPEED);
});

void test('a mine ejects its pilot in all three modes and the crew shares the radio reaction', () => {
  const [pilot, wing] = crew;
  for (const mode of ['math-tunnel', 'side-shooter', 'magnetic-sprint'] as const) {
    const format = mode === 'math-tunnel' ? 'math-challenges' : mode === 'magnetic-sprint' ? 'race' : 'side-shooter';
    const game = start(2, 517, format);
    const entry = until(game, state => mode === 'math-tunnel' ? state.stage?.id === 'property-junction-pressure' :
      state.score?.current?.grade === 5, { size: 2, pose: flyHardRoutes, avoidSprintMines: true });
    const mine = mode === 'magnetic-sprint' ?
      expectPresent(entry.track.magneticSections?.at(-1)?.obstacles.find(obstacle => obstacle.kind === 'mine')) :
      expectPresent(entry.debris.find(obstacle => obstacle.kind === 'mine'));

    let before = entry;
    for (let frame = 0; frame < 180; frame++) {
      before = game.snapshot(pilot);
      if ('angle' in mine) {
        for (const racer of expectPresent(before.magneticRace).racers) {
          const target = racer.id === pilot ? mine.angle : mine.angle - 1.1;
          game.command(racer.id, { type: 'race-drive', turn: clamp(angleBetween(racer.angle, target) * 8, -1, 1), throttle: 1 });
        }
      } else {
        steer(game, pilot, mine.x, mine.y);
        steer(game, wing, 0, 2.2);
      }
      game.tick(0.05);
      if (game.snapshot(pilot).players[0].shield === 0) break;
    }

    const struck = game.snapshot(pilot);
    assert.equal(struck.phase, 'flying', mode);
    assert.equal(struck.players[0].shield, 0, mode);
    assert.ok(struck.players[0].inSpacesuit, mode);
    assert.ok(struck.players[1].shield > 0, mode);
    const impact = expectPresent(struck.events.find(event => event.type === 'impact' && event.source === 'mine'), mode);
    assert.equal(impact.amount, before.players[0].shield, mode);
    assert.equal(impact.targetId, pilot);
    const down = expectPresent(struck.events.find(event => event.type === 'down' && event.targetId === pilot));
    const { line } = expectPresent(down.reaction);
    assert.ok(struck.players.some(member => member.id !== pilot && member.pilot === line.speaker &&
      (member.shield > 0 || member.inSpacesuit)));
    assert.notEqual(line.text, line.textFr);
    assert.deepEqual(game.snapshot(wing).events.find(event => event.id === down.id), down);
    if (mode === 'magnetic-sprint') {
      const beforeTurn = expectPresent(struck.magneticRace?.racers[0]);
      game.command(pilot, { type: 'race-drive', turn: -1, throttle: 1 });
      game.tick(0.12);
      const afterTurn = expectPresent(game.snapshot(pilot).magneticRace?.racers[0]);
      assert.ok(afterTurn.distance > beforeTurn.distance);
      assert.ok(afterTurn.angle < beforeTurn.angle);
      const finish = until(game, state => state.magneticRace?.phase === 'regroup', { size: 2, avoidSprintMines: true });
      assert.ok(finish.magneticRace?.standings.every(row => row.place !== null));
      assert.equal(finish.players[0].inSpacesuit, true);
    } else {
      game.command(pilot, { type: 'drive', x: 0, y: 1 });
      if (mode === 'side-shooter') game.command(pilot, { type: 'blaster', firing: true });
      game.tick(0.12);
      const continuing = game.snapshot(wing);
      assert.ok(continuing.players[0].y > struck.players[0].y, mode);
      if (mode === 'side-shooter') {
        assert.ok(continuing.events.some(event => event.type === 'blaster' && event.actorId === pilot));
        assert.ok(continuing.players[0].inSpacesuit);
        const nextMine = expectPresent(continuing.debris.find(obstacle => obstacle.kind === 'mine' && obstacle.at > continuing.time + 1));
        for (let frame = 0; frame < 180 && game.snapshot(pilot).players[0].inSpacesuit; frame++) {
          steer(game, pilot, 0, nextMine.y);
          steer(game, wing, 0, nextMine.y > 0 ? 0 : 1.8);
          game.tick(0.05);
        }
        const grounded = game.snapshot(wing);
        assert.equal(grounded.players[0].inSpacesuit, false);
        assert.equal(grounded.events.filter(event => event.type === 'spacesuit-down' && event.targetId === pilot).length, 1);
        assert.equal(grounded.phase, 'flying');
      }
    }
    assert.ok(game.snapshot(wing).time > struck.time);
  }
});

void test('a math pilot keeps the live question through ejection and reconnect and fires for exactly a quarter of its damage', () => {
  const [pilot, wing] = crew;
  const game = start(4);
  const options = { size: 4, answer: false };
  for (let shot = 0; shot < 2; shot++) {
    until(game, () => crew.slice(1).every(id => game.snapshot(id).question), options);
    for (const id of crew.slice(1)) {
      const question = expectPresent(game.snapshot(id).question);
      game.command(id, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
    }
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
  assert.equal(lost.players[0].shield, 0);
  assert.equal(lost.leaderId, pilot);
  assert.equal(game.setConnected(pilot, false), true);
  assert.equal(game.setConnected(pilot, true), true);
  assert.equal(game.snapshot(pilot).question?.id, question.id);
  assert.equal(game.snapshot(pilot).players[0].inSpacesuit, true);

  const shield = lost.enemies[0].shield;
  game.command(pilot, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
  const fired = game.snapshot(wing);
  assert.equal(shield - fired.enemies[0].shield, weaponDamage(STARTING_WEAPON, STARTING_LOADOUT) * SPACESUIT_DAMAGE_SCALE);
  const lastShot = expectPresent(fired.events.findLast(event => event.type === 'shot'));
  assert.deepEqual(lastShot.fire, { platform: 'spacesuit', at: lost.time, rank: 1, weapon: 'addition' });
  game.command(pilot, { type: 'drive', x: 1, y: 0, roll: 1 });
  game.tick(1.3);
  const flying = game.snapshot(pilot);
  assert.ok(flying.players[0].x > lost.players[0].x);
  assert.ok(flying.players[0].inSpacesuit);
  assert.ok(!flying.events.some(event => event.id > lastShot.id && event.targetId === pilot));
  assert.ok(flying.enemies.every(enemy => !enemy.targetIds.includes(pilot)));
  game.setConnected(wing, false);
  const takeover = game.snapshot(pilot);
  assert.equal(takeover.result, null);
  assert.equal(takeover.players[0].inSpacesuit, true);
  assert.equal(pilotIn(takeover, wing).shield, pilotIn(flying, wing).shield);
  assert.ok(pilotIn(takeover, wing).autopilot);
});

void test('a short blaster tap shared over the gallery clears a patrol and both pilots can collect its drop', () => {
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

  until(game, state => Boolean(state.sideShooter?.enemies.length));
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

  tap();
  const hit = until(game, state => state.sideShooter?.kills === 1, { size: 2 });
  assert.equal(hit.events.filter(event => event.type === 'blaster').length, 1);
  const wreck = expectPresent(hit.events.find(event => event.wreckPosition));
  assert.equal(wreck.actorId, host);
  assert.equal(hit.shieldOrbs[0].anchor, wreck.wreckPosition?.station);
  assert.deepEqual(game.snapshot(guest).shieldOrbs, hit.shieldOrbs);
  const orbs = until(game, state => state.events.some(event => event.type === 'shield-pickup' &&
    event.actorId === guest && event.id > wreck.id), { size: 2 });
  let repaired = 0;
  for (const id of [host, guest]) {
    const pickups = orbs.events.filter(event => event.actorId === id && event.id > wreck.id && event.shieldPickup);
    assert.equal(pickups.length, 1);
    const pickup = expectPresent(pickups[0].shieldPickup);
    assert.ok(pickup.restored > 0);
    assert.equal(pickup.orbId, hit.shieldOrbs[0].id);
    repaired += pickup.restored;
  }
  const next = until(game, state => state.stage?.id === 'inspection', { size: 4 });
  const recap = expectPresent(next.modeRecap);
  assert.equal(recap.mode, 'side-shooter');
  assert.equal(recap.stats.kills, 1);
  assert.equal(recap.stats.pilots.find(pilot => pilot.id === host)?.kills, 1);
  assert.equal(recap.stats.shieldRestored, repaired);
  assert.equal(recap.stats.pilots.filter(pilot => pilot.shieldRestored > 0).length, 2);
  assert.ok(Math.abs((next.time - expectPresent(next.stage).age) - (entryTime + SIDE_SECONDS)) < 1e-8);
  assert.equal(next.flightMode, 'math-tunnel');
  assert.equal(next.sideShooter, null);
  assert.deepEqual(next.shieldOrbs, []);
  assert.deepEqual(game.snapshot(guest).modeRecap, recap);
  game.command(host, { type: 'drive', x: 0, y: 1 });
  game.tick(0.15);
  const turned = game.snapshot(host);
  assert.deepEqual(turned.modeRecap, recap);
  assert.ok(turned.players[0].y > next.players[0].y);
  game.tick(MODE_RECAP_SECONDS);
  assert.equal(game.snapshot(host).modeRecap, undefined);
});

void test('an equation approaches at three quarters of rail speed and its moving position is collectible', () => {
  const row: GalleryMathRow = { station: 44, cells: [
    { id: 1, y: 2, text: '1 + 1 = 2' },
    { id: 2, y: -2, text: '1 + 1 = 3' },
  ] };
  const initialGap = galleryMathStation(row.station, 22) - 22;
  const nextGap = galleryMathStation(row.station, 33) - 33;
  assert.equal(initialGap - nextGap, 0.75 * FORWARD_SPEED);
  assert.equal(galleryMathStation(row.station, row.station), row.station);

  const from = { x: 0, y: row.cells[0].y, distance: 41 };
  const to = { ...from, distance: 41.8 };
  assert.ok(row.station - to.distance > GALLERY_MATH_REACH.distance);
  const contact = expectPresent(sweepGalleryMath(row, from, to, from.distance, to.distance));
  assert.equal(contact.cell, row.cells[0]);
  assert.equal(contact.station, galleryMathStation(row.station, to.distance));
});

void test('Gallery pilots can make independent choices in the same equation rows', () => {
  const game = start(2);
  const [host, guest] = crew;
  const entry = until(game, state => state.flightMode === 'side-shooter', { size: 2, x: 0 });
  const rows = expectPresent(entry.sideShooter).mathRows;
  assert.equal(rows.length, 2);
  assert.deepEqual(game.snapshot(guest).sideShooter?.mathRows, rows);
  const weapons = entry.players.map(player => player.weapons);
  const pickup = (id: string, after: number) => game.snapshot(id).events.find(event =>
    event.id > after && event.actorId === id && event.galleryPickup);

  const flyThrough = (row: GalleryMathRow) => {
    const after = Math.max(...[host, guest].map(id => game.snapshot(id).events.at(-1)?.id ?? 0));
    const correct = expectPresent(row.cells.find(cell => {
      const [expression, result] = cell.text.split(' = ');
      return solve(expression) === result;
    }));
    const wrong = expectPresent(row.cells.find(cell => cell !== correct));
    for (let frame = 0; frame < 250 && !pickup(host, after); frame++) {
      steer(game, host, 0, correct.y);
      steer(game, guest, 0, wrong.y);
      game.tick(0.03);
    }
    const hostPickup = expectPresent(pickup(host, after)?.galleryPickup);
    assert.equal(hostPickup.equality, correct.text);
    assert.equal(hostPickup.upgrade, true);
    const rail = trackDistance(hostPickup.at, game.snapshot(host).track);
    assert.ok(Math.abs(hostPickup.station - galleryMathStation(row.station, rail)) < 0.1);
    assert.ok(game.snapshot(host).sideShooter?.mathRows.every(other => other.station !== row.station));
    assert.ok(game.snapshot(guest).sideShooter?.mathRows.some(other => other.station === row.station));
    for (let frame = 0; frame < 30 && !pickup(guest, after); frame++) game.tick(0.03);
    const guestPickup = expectPresent(pickup(guest, after)?.galleryPickup);
    assert.equal(guestPickup.upgrade, false);
    assert.equal(guestPickup.equality, correct.text);
    assert.ok(game.snapshot(guest).sideShooter?.mathRows.every(other => other.station !== row.station));
  };

  flyThrough(rows[0]);
  const powers = () => game.snapshot(host).sideShooter?.pilots.slice(0, 2).map(pilot => pilot.power);
  assert.deepEqual(powers(), [4, 2]);
  assert.ok(game.setConnected(guest, false));
  assert.ok(game.setConnected(guest, true));
  assert.deepEqual(powers(), [4, 2]);
  flyThrough(rows[1]);
  assert.deepEqual(powers(), [5, 1]);
  const inspection = until(game, state => state.stage?.id === 'inspection', { size: 2, x: 0 });
  assert.equal(inspection.sideShooter, null);
  assert.deepEqual(inspection.players.map(player => player.weapons), weapons);
});

void test('Gallery shots keep the power and body scale they had at launch', () => {
  let serial = 0;
  const [pilot] = crew;
  const correct = { id: ++serial, y: 0.22, text: '4 + 1 = 5' };
  const decoy = { id: ++serial, y: -1.3, text: '4 + 1 = 6' };
  const gallery = new SideShooter(0, [{ id: pilot, x: 0 }], 1, {
    patrols: [{ at: 1.65, kind: 'printer', y: 0 }], debris: [],
  }, () => ++serial, [{ row: { station: 22.1, cells: [correct, decoy] }, correct }]);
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
  assert.equal(gallery.view().pilots[0].power, 4);
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.platform, 'ship');
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.power, 3);
  flyTo(2.4, true);
  assert.equal(gallery.view().enemies[0].shield, ENEMIES.printer.shield - GALLERY_POWER_DAMAGE[3]);
  tap();
  flyTo(2.48, true);
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.platform, 'spacesuit');
  assert.equal(gallery.view().bolts.find(bolt => bolt.platform !== 'enemy')?.power, 4);
  flyTo(3.35, true);
  assert.equal(gallery.view().enemies[0].shield, ENEMIES.printer.shield - GALLERY_POWER_DAMAGE[3] - GALLERY_POWER_DAMAGE[4] * SPACESUIT_DAMAGE_SCALE);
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
      let serial = 0;
      const math = planGalleryMath(0, debris, randomFor(seed, 'gallery-math'), () => ++serial);
      for (const { row } of math) {
        assert.ok(row.cells.every(cell => Math.abs(cell.y) > GALLERY_MATH_REACH.y));
        for (const obstacle of debris) {
          const station = obstacle.at * FORWARD_SPEED;
          const direction = Math.sign(row.station - station);
          for (const lead of Object.values(SIDE_LEAD_LIMITS)) {
            const gap = galleryMathStation(row.station, station - lead) - station;
            assert.ok(gap * direction >= 3.8 - 1e-8,
              `Gallery row at ${row.station} is too close to ${obstacle.kind} at ${station} with lead ${lead}`);
          }
        }
      }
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
      if (stage.id === 'seizure-gallery') {
        assert.deepEqual(game.snapshot(crew[1]).sideShooter?.mathRows, snap.sideShooter?.mathRows);
        layouts.set(stage.id, { label: stage.label, math: snap.sideShooter?.mathRows.map(row => row.cells) });
      }
      if (stage.id === 'junction-pressure') {
        const peer = game.snapshot(crew[1]);
        assert.deepEqual(peer.track, snap.track);
        assert.deepEqual(peer.debris, snap.debris);
        const start = snap.time - stage.age;
        const debris = snap.debris.map(obstacle => ({
          ...obstacle, id: 0, station: 0, at: Number((obstacle.at - start).toFixed(6)),
        }));
        layouts.set(stage.id, { debris, gear: stage.pickups });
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
  const other = survey(1, false);
  for (const key of ['tunnel', 'wave', 'gallery', 'sprint'] as const) assert.notDeepEqual(other[key], first[key], key);
});

void test('the gentlest routes have scrap and leave enough shield to finish when the pilot follows the bends', () => {
  const encounteredScrap = new Set<number>();
  const hits = new Set<number>();
  for (const seed of [517, 3, 1]) {
    const game = start(1, seed);
    const done = until(game, snap => {
      if (snap.debris.some(item => item.kind === 'scrap')) encounteredScrap.add(seed);
      if (snap.events.some(event => event.targetId === crew[0] && event.source === 'debris' &&
        event.amount === EASY_TUNNEL_DEBRIS_DAMAGE)) hits.add(seed);
      assert.ok(!snap.events.some(event => event.type === 'impact' && event.targetId === crew[0] &&
        (event.source === 'wall' || event.source === 'mine')));
      return snap.phase === 'won';
    }, { pace: 2, pose: followBypass });
    assert.ok(done.players[0].shield > 0);
    assert.deepEqual(done.track.junctions.map(junction => [junction.route, junction.passages.bypass.mouthWidth]),
      Array.from({ length: 4 }, () => ['bypass', DIFFICULTIES[1].mouthWidth]));
    assert.ok(!JSON.stringify(done).includes('"difficulty"'));
  }
  assert.equal(encounteredScrap.size, 3);
  assert.ok(hits.size > 0);
});

void test('easier choices remove accumulated hazards one step at a time', () => {
  const game = start(1);
  const passages = new Map<string, number>();
  const done = until(game, snap => {
    if (snap.stage?.kind === 'travel' && /junction-(bypass|pressure)$/.test(snap.stage.id) && !passages.has(snap.stage.id)) {
      passages.set(snap.stage.id, snap.debris.length);
    }
    return snap.phase === 'won';
  }, { pose: snap => flyHardRoutes(snap, 'RRLL') });
  assert.deepEqual([...passages.values()], [6, 7, 6, 4]);
  assert.deepEqual(done.track.junctions.map(junction => junction.route && junction.passages[junction.route].mouthWidth),
    [DIFFICULTIES[2].mouthWidth, DIFFICULTIES[3].mouthWidth, DIFFICULTIES[2].mouthWidth, DIFFICULTIES[1].mouthWidth]);
});

void test('the center lane can skip all three upgrades in either Math Tunnel contract', () => {
  for (const format of ['mixed', 'math-challenges'] as const) {
    const game = start(1, 517, format);
    const stops = new Set<string>();
    const done = until(game, state => {
      if (state.stage?.pickups.length) stops.add(state.stage.id);
      if (state.phase !== 'lobby') assert.deepEqual(pilotIn(state, crew[0]).weapons, STARTING_LOADOUT);
      return state.phase === 'won';
    }, { pose: followBypass });
    assert.deepEqual([...stops], ['intake', 'recovery-canteen', 'recovery-arbitration']);
    assert.equal(done.result?.route, 'bypass');
  }
});

void test('shield orbs from an enemy wreck approach and can be collected while the wave is active', () => {
  const game = start(4);
  const [pilot, wing] = crew;
  until(game, snap => snap.players.every(member => member.shield < 100), { size: 4, answer: false });
  for (let shot = 0; shot < 2; shot++) {
    const state = until(game, snap => snap.question !== null, { size: 4, answer: false });
    const question = expectPresent(state.question);
    game.command(pilot, { type: 'answer', question: question.id, values: question.expressions.map(solve) });
  }
  const fighting = game.snapshot(pilot);
  const wreck = expectPresent(fighting.events.find(event => event.type === 'destroy'));
  assert.equal(fighting.enemies.length, 3);
  assert.equal(fighting.stage?.kind, 'combat');
  assert.equal(fighting.shieldOrbs.length, 1);
  assert.ok(fighting.shieldOrbs.every(orb =>
    orb.enemyId === wreck.enemyId && orb.anchor === trackDistance(orb.releasedAt, fighting.track)));
  const orb = expectPresent([...fighting.shieldOrbs].sort((a, b) => a.landing.depth - b.landing.depth).at(0));
  const gap = (time: number) => shieldOrbPosition(orb, time, fighting.track, null).station - trackDistance(time, fighting.track);
  assert.ok(gap(fighting.time + 0.8) < gap(fighting.time + 0.6));

  const caught = approachOrb(game, orb, [pilot]);
  assert.equal(caught.stage?.kind, 'combat');
  assert.equal(caught.enemies.length, 3);
  const pick = expectPresent(caught.events.find(event => event.shieldPickup?.orbId === orb.id));
  assert.equal(pick.actorId, pilot);
  assert.ok(pick.shieldPickup && pick.shieldPickup.restored > 0);
  assert.ok(!caught.shieldOrbs.some(candidate => candidate.id === orb.id));
  assert.ok(game.snapshot(wing).shieldOrbs.some(candidate => candidate.id === orb.id));

  const recovery = until(game, snap => snap.stage?.kind === 'recovery', { size: 4, pose: () => ({ x: 0, y: 0 }) });
  const began = recovery.time - expectPresent(recovery.stage).age;
  assert.equal(recovery.enemies.length, 0);
  assert.equal(recovery.question, null);
  assert.equal(recovery.stage?.kind === 'recovery' && recovery.stage.orbsCollected, 1);
  assert.equal(game.snapshot(wing).shieldOrbs.length, 4);
  assert.deepEqual(shieldOrbPosition(orb, began, recovery.track, null), shieldOrbPosition(orb, began, recovery.track, began));
});

function approachOrb(game: GameSession, orb: ShieldOrb, pilots: string[]): Snapshot {
  const stage = game.snapshot(pilots[0]).stage?.id;
  for (let tick = 0; tick < 140; tick++) {
    const state = game.snapshot(pilots[0]);
    const collected = state.events.filter(event => event.shieldPickup?.orbId === orb.id).map(event => event.actorId);
    if (pilots.every(pilot => collected.includes(pilot))) return state;
    if (state.stage?.id !== stage) break;
    for (const pilot of pilots) steer(game, pilot, orb.landing.x, orb.landing.y, 0, 0.025);
    game.tick(0.025);
  }
  assert.fail('The pilots passed the orb without gathering it in this stage.');
}

void test('co-op pilots can gather the same orb independently and an altitude miss leaves shield as-is', () => {
  const game = start(3);
  until(game, snap => snap.stage?.id === 'inspection' && snap.players.slice(0, 3).every(player => player.shield < 100),
    { size: 3, answer: false });
  const recovery = until(game, snap => snap.stage?.kind === 'recovery', { size: 3 });
  const orb = expectPresent([...recovery.shieldOrbs].sort((a, b) => a.landing.depth - b.landing.depth)[0]);
  const after = approachOrb(game, orb, crew.slice(0, 2));
  assert.deepEqual(after.players.slice(0, 3).map(player => player.shield), [
    Math.min(100, recovery.players[0].shield + SHIELD_PER_ORB), Math.min(100, recovery.players[1].shield + SHIELD_PER_ORB), recovery.players[2].shield,
  ]);
  assert.equal(after.shieldOrbs.some(candidate => candidate.id === orb.id), false);
  assert.equal(game.snapshot(crew[1]).shieldOrbs.some(candidate => candidate.id === orb.id), false);
  assert.equal(game.snapshot(crew[2]).shieldOrbs.some(candidate => candidate.id === orb.id), true);
  assert.ok(game.setConnected(crew[1], false));
  assert.ok(game.setConnected(crew[1], true));
  assert.equal(game.snapshot(crew[1]).shieldOrbs.some(candidate => candidate.id === orb.id), false);
  game.tick(0.28);
  assert.deepEqual(game.snapshot(crew[2]).events.filter(event => event.shieldPickup?.orbId === orb.id &&
    (event.actorId === crew[0] || event.actorId === crew[1])).map(event => event.actorId).sort(), crew.slice(0, 2));
});

void test('collecting a fourth orb is blocked and partial repairs cap the shield gauge at 100', () => {
  const game = start(4);
  until(game, snap => snap.players[0].shield === 100 - INTAKE_HIT, { size: 4, answer: false });
  const initial = until(game, snap => snap.stage?.kind === 'recovery', { size: 4 });
  assert.ok(initial.shieldOrbs.length > ORBS_PER_PILOT);
  const collected = () => {
    const stage = game.snapshot(crew[0]).stage;
    return stage?.kind === 'recovery' ? stage.orbsCollected : 0;
  };
  const orbs = [...initial.shieldOrbs].sort((a, b) => a.landing.depth - b.landing.depth);
  for (const orb of orbs) {
    if (collected() >= ORBS_PER_PILOT) break;
    approachOrb(game, orb, [crew[0]]);
  }
  const full = game.snapshot(crew[0]);
  assert.equal(full.players[0].shield, 100);
  assert.equal(full.stage?.kind === 'recovery' && full.stage.orbsCollected, ORBS_PER_PILOT);
  assert.deepEqual(full.events.flatMap(event =>
    event.actorId === crew[0] && event.shieldPickup ? [event.shieldPickup.restored] : []), [INTAKE_HIT, 0, 0]);
  assert.deepEqual(full.shieldOrbs, []);
});

void test('a neutral ship leaves all orbs behind when the route guide opens', () => {
  const game = start(1, 517, 'math-challenges');
  until(game, snap => snap.players[0].shield === 100 - INTAKE_HIT, { answer: false });
  const recovery = until(game, snap => snap.stage?.kind === 'recovery');
  const fork = until(game, snap => snap.stage?.kind === 'fork');
  assert.equal(fork.players[0].shield, recovery.players[0].shield);
  assert.deepEqual(fork.shieldOrbs, []);
  assert.ok(!fork.events.some(event => event.shieldPickup));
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
  assert.deepEqual(interrupted.basis, { kind: 'damage', dealt: 0, taken: MAX_SHIELD * 4 + wipe.score.rooms[0].points });
  assert.equal(wipe.score.total, -MAX_SHIELD * 4);

  const stalled = start(4, 517, 'math-challenges');
  const soleTarget = until(stalled, snap => snap.stage?.id === 'inspection' && snap.enemies.length > 0, { size: 4 });
  assert.equal(soleTarget.enemies.length, 4);
  // Keep the crew in the early wave and clear enough enemies to survive the cutoff.
  for (let remaining = 4; remaining > 1; remaining--) {
    const ship = crew[remaining - 1];
    for (let shot = 0; shot < 2; shot++) {
      until(stalled, () => stalled.snapshot(ship).question !== null, { size: 4, answer: false });
      const q = expectPresent(stalled.snapshot(ship).question);
      stalled.command(ship, { type: 'answer', question: q.id, values: q.expressions.map(solve) });
    }
  }
  stalled.tick(301);
  const cutoff = stalled.snapshot(crew[0]);
  assert.equal(cutoff.result?.reason, 'limit');
  assert.equal(cutoff.time, 300);
  assert.ok((cutoff.result.report?.shipsLost ?? 4) < 4);
  assert.deepEqual(cutoff.result.report?.waypoints, wipe.waypoints);
});
