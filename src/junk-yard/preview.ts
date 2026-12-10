import { Group } from 'three';
import { BossHull } from '../client/boss-meshes.ts';
import { GateSnakeMesh } from '../client/earth/gate-snake-mesh.ts';
import { RecallMissile } from '../client/earth/missile.ts';
import { OrbitalPatrol, stationModel } from '../client/earth/orbit-models.ts';
import { enemyMesh } from '../client/meshes.ts';
import { RepoClampMesh } from '../client/navigation-hazard-meshes.ts';
import { shipMesh } from '../client/ships/models.ts';
import { SprintPropulsion } from '../client/sprint-propulsion.ts';
import { SprintSpiderMesh } from '../client/sprint-spider-mesh.ts';
import { EnemyCharge } from '../client/weapon-effects.ts';
import { planGateSnake, planSprintSpider } from '../game/sprint-layouts.ts';
import { seededRandom } from '../game/random.ts';
import { enemyFlightOffset } from '../shared/enemy-flight.ts';
import { FORWARD_SPEED } from '../shared/flight-path.ts';
import { clamp } from '../shared/model.ts';
import type { EnemyKind, PilotId } from '../shared/model.ts';
import { hazardSweepProgress } from '../shared/obstacles.ts';
import {
  RECALL_MISSILE_SPEED, RECALL_MUZZLE_DEPTH, RECALL_PORTS, RECALL_WINDUP_SECONDS, recallMissileAltitude, recallSalvo,
} from '../shared/recall-relay.ts';
import { advanceRoll } from '../shared/ship-roll.ts';
import type { Animation, Exhibit } from './catalog.ts';

interface Preview {
  rig: Group;
  body: Group;
  draw(clip: Animation, elapsed: number, dt: number): void;
}

function shipPreview(pilot: PilotId): Preview {
  const hull = shipMesh(pilot);
  const drive = new SprintPropulsion(hull, false, false);
  const body = new Group().add(hull, drive);
  return {
    rig: body,
    body: hull,
    draw(clip, time, dt) {
      body.position.y = Math.sin(time * 2.0) * 0.17;
      body.rotation.y = Math.sin(time * 0.85) * 0.20;
      const beat = time % 4;
      if (clip === 'roll') {
        if (beat < 1.7) body.rotation.z = advanceRoll(0, -1, beat);
        else if (beat < 3.4) body.rotation.z = advanceRoll(Math.PI / 2, 1, beat - 1.7);
        else body.rotation.z = advanceRoll(-Math.PI / 2, 0, beat - 3.4);
      } else {
        body.rotation.z = Math.sin(time * 1.35) * 0.12;
      }
      if (clip === 'boost' || clip === 'brake') {
        if (time === 0) drive.hide();
        const burst = Math.sin(Math.PI * beat / 4) ** 2;
        drive.drawSprint(time, dt, false, clip === 'boost' ? burst : -burst);
      } else {
        drive.drawCruise(time, false, 0.65);
      }
    },
  };
}

class RecallBarrageDemo extends Group {
  private readonly missiles = RECALL_PORTS.map(() => new RecallMissile());

  constructor() {
    super();
    this.add(...this.missiles);
  }

  draw(elapsed: number, active: boolean): number {
    this.visible = active;
    if (!active) return 0;
    const cycle = 3.0;
    const beat = elapsed % cycle;
    const flight = beat - RECALL_WINDUP_SECONDS;
    const ports = recallSalvo(Math.floor(elapsed / cycle), true);
    for (const [index, missile] of this.missiles.entries()) {
      const port = ports.at(index);
      missile.visible = Boolean(port && flight >= 0 && flight <= 0.9);
      if (!port || !missile.visible) continue;
      // Shorten the spread's travel to keep the launch visible near the mounting rails.
      const path = { launchY: port.y, lane: (port.lane - 0.88) * 0.58 };
      missile.position.set(port.x, recallMissileAltitude(path, flight),
        RECALL_MUZZLE_DEPTH + (FORWARD_SPEED - RECALL_MISSILE_SPEED) * flight * 0.55);
      missile.faceLane(path, flight);
    }
    return flight < 0 ? beat / RECALL_WINDUP_SECONDS : 0;
  }
}

function enemyPreview(kind: EnemyKind): Preview {
  const hull = enemyMesh(kind);
  const charge = new EnemyCharge(kind);
  const body = new Group().add(hull, charge);
  const barrage = kind === 'recall-relay' ? new RecallBarrageDemo() : undefined;
  if (barrage) body.add(barrage);
  const rig = new Group().add(body);
  // Hostile muzzles face the camera in flight. Turn their mounts so all
  // exhibits look toward the same named "front" view.
  rig.rotation.y = Math.PI;
  const patrol = { kind, x: 0, depth: 0, spawnedAt: 0, yOffset: 0 };
  const restY = enemyFlightOffset(patrol, 1).y;
  return {
    rig,
    body: hull,
    draw(clip, time) {
      const windup = Math.sin(Math.PI * (time % 3.2) / 3.2) ** 6;
      const demoCharge = barrage?.draw(time, clip === 'barrage') ?? 0;
      const energy = clip === 'charge' ? windup : demoCharge;
      const { x, y } = enemyFlightOffset(patrol, 1 + time);
      body.position.set(x * 0.46, (y - restY) * 0.50, 0);
      body.rotation.z = Math.sin(time * 2.1) * (hull instanceof BossHull ? 0.055 : 0.16);
      body.rotation.y = Math.sin(time * 1.2) * 0.18;
      charge.draw(energy);
      if (hull instanceof BossHull) {
        const phase = clip === 'brace' ? (windup > 0.3 ? 2 : 1) :
          clip === 'split' || clip === 'rings' || clip === 'deploy' || clip === 'exam' || clip === 'barrage' ? 2 : 1;
        const hullEnergy = clip === 'shutters' || clip === 'split' || clip === 'deploy' || clip === 'exam' ? windup : energy;
        hull.draw(time, phase, hullEnergy, false);
      } else if (hull instanceof OrbitalPatrol) hull.draw(time, energy, false);
    },
  };
}

function spiderPreview(): Preview {
  const coursePose = planSprintSpider(4, seededRandom(42));
  // Bring the feet along the race corridor into frame together. Their arc
  // angles, movement, geometry, and shield recovery still come from the race.
  const displayStation = (distance: number) => coursePose.distance + (distance - coursePose.distance) * 0.25;
  const pose = {
    ...coursePose,
    legs: coursePose.legs.map(leg => ({ ...leg, distance: displayStation(leg.distance) })),
    cell: { ...coursePose.cell, distance: displayStation(coursePose.cell.distance) },
  };
  const hull = new SprintSpiderMesh(pose);
  const rig = new Group().add(hull);
  rig.rotation.y = Math.PI;
  return {
    rig,
    body: hull,
    draw(clip, time) {
      const showCell = clip === 'cell';
      hull.draw(pose.distance, showCell ? time % 3.2 : time, false, showCell);
    },
  };
}

function gateSnakePreview(): Preview {
  const plan = planGateSnake(2, seededRandom(42));
  const hull = new GateSnakeMesh({ ...plan, initialAngle: -0.31 });
  const rig = new Group().add(hull);
  rig.rotation.y = Math.PI;
  return {
    rig,
    body: hull.body,
    draw(clip, time) { hull.draw(plan.distance, time, false, { guidance: false, showCell: clip === 'gateOrb' }); },
  };
}

function repoClampPreview(): Preview {
  const hull = new RepoClampMesh('ginger');
  const rig = new Group().add(hull);
  rig.rotation.y = Math.PI;
  return {
    rig,
    body: hull,
    draw(_clip, time) {
      // The viewer fits the first pose. Start with the jaws fully deployed.
      const beat = (time + 1.5) % 3.4;
      const approach = clamp((beat - 0.60) / 0.78, 0, 1) * (1 - clamp((beat - 1.85) / 1.32, 0, 1));
      const reach = hazardSweepProgress(28 - approach * 23);
      hull.reach(reach, false);
      hull.position.set(0, (1 - reach) * 0.22, (reach - 1) * 0.40);
    },
  };
}

export function previewExhibit({ subject }: Exhibit): Preview {
  switch (subject.kind) {
    case 'ship': return shipPreview(subject.pilot);
    case 'patrol':
    case 'boss': return enemyPreview(subject.enemy);
    case 'spider': return spiderPreview();
    case 'gate-snake': return gateSnakePreview();
    case 'repo-clamp': return repoClampPreview();
    case 'iss': {
      const body = stationModel();
      return { rig: body, body, draw: (_clip, time) => { body.rotation.z = Math.sin(time * 0.79) * 0.072; } };
    }
  }
}
