import type { Difficulty, EnemyKind, EnemyView } from '../shared/model.ts';
import { BOSS_NAME_KEYS, bossPhase, isGalleryBoss, isMathBoss } from '../shared/boss-encounters.ts';
import type { BossPhase } from '../shared/boss-encounters.ts';
import type { CombatStep } from './course.ts';
import { DIFFICULTIES } from './difficulty.ts';
import type { CombatTuning } from './difficulty.ts';
import { pick } from './random.ts';
import type { Random } from './random.ts';

export const ENEMIES = {
  auditor: { nameKey: 'enemy.name.auditor', shield: 27, interval: 5.4, first: 4.3, damage: 12, color: '#b8cc86' },
  printer: { nameKey: 'enemy.name.printer', shield: 39, interval: 6.2, first: 4.8, damage: 16, color: '#ed8b88' },
  goose: { nameKey: 'enemy.name.goose', shield: 24, interval: 4.1, first: 3.8, damage: 10, color: '#e8b080' },
  cutlet: { nameKey: 'enemy.name.cutlet', shield: 16, interval: 5.2, first: 4, damage: 7, color: '#efb699' },
  warden: { nameKey: BOSS_NAME_KEYS.warden, shield: 35, interval: 5.2, first: 5.2, damage: 10, color: '#ffc16e' },
  compound: { nameKey: BOSS_NAME_KEYS.compound, shield: 41, interval: 4.65, first: 5.4, damage: 11, color: '#77f4dd' },
  moon: { nameKey: BOSS_NAME_KEYS.moon, shield: 44, interval: 5.2, first: 5.6, damage: 13, color: '#cab2f5' },
  'sun-harvester': { nameKey: 'enemy.name.sunHarvester', shield: 33, interval: 4.6, first: 4.4, damage: 12, color: '#ffc16c' },
  'scrap-tug': { nameKey: 'enemy.name.scrapTug', shield: 40, interval: 5.1, first: 4.9, damage: 13, color: '#eb9480' },
  'grok-drone': { nameKey: 'enemy.name.grokDrone', shield: 18, interval: 6.35, first: 5.8, damage: 7, color: '#f37ad7' },
  'relay-skimmer': { nameKey: 'enemy.name.relaySkimmer', shield: 17, interval: 5.1, first: 4.1, damage: 8, color: '#95dcff' },
  'number-nerd': { nameKey: BOSS_NAME_KEYS['number-nerd'], shield: 39, interval: 5.0, first: 6.1, damage: 11, color: '#7eeddb' },
  'array-marshal': { nameKey: BOSS_NAME_KEYS['array-marshal'], shield: 34, interval: 6.05, first: 7.3, damage: 8, color: '#ffc675' },
  elon: { nameKey: BOSS_NAME_KEYS.elon, shield: 45, interval: 6.15, first: 7.2, damage: 10, color: '#ff9988' },
  'repo-tug': { nameKey: BOSS_NAME_KEYS['repo-tug'], shield: 96, interval: 2.28, first: 1.95, damage: 9, color: '#fc8e73' },
  'recall-relay': { nameKey: BOSS_NAME_KEYS['recall-relay'], shield: 114, interval: 2.58, first: 1.32, damage: 9, color: '#f6c074' },
} as const;

const BOSS_DEPTH = { warden: 20.5, compound: 23.2, moon: 27, 'number-nerd': 20, 'array-marshal': 24, elon: 23 } as const;
const BOSS_SHIELD_MULTIPLIER = 2;
const MATH_ATTACK_INTERVAL_SCALE = 1.35;
const FIRST_PATROL_ATTACK = 8.65;

export function startingEnemyShield(kind: EnemyKind, difficultyScale: number, crewScale: number): number {
  // Apply the boss multiplier after rounding so each grade and crew size gets exactly twice the shield.
  const scaledShield = Math.round(ENEMIES[kind].shield * difficultyScale * crewScale);
  return isMathBoss(kind) || isGalleryBoss(kind) ? scaledShield * BOSS_SHIELD_MULTIPLIER : scaledShield;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  depth: number;
  spawnedAt: number;
  shield: number;
  maxShield: number;
  attackAt: number;
  assignee: string | null;
  reinforcement?: EnemyKind;
  tuning: CombatTuning;
  formationSlot?: number;
}

export interface EnemyAttack {
  source: Enemy;
  targets: string[];
  damage: number;
}

interface Formation {
  lanes: readonly number[];
  lastShipLanes: readonly number[];
  depths: readonly number[];
  stagger: number;
}

const INSPECTION: Formation = {
  lanes: [-3.6, 3.6, -1.6, 1.6, 0, 4.7, -4.7, 0.5], lastShipLanes: [0], depths: [20, 27, 34], stagger: 0.32,
};
const FORMATIONS: readonly Formation[] = [
  { lanes: [-3.8, -1.1, 1.1, 3.8, 3.5, 1.3, -1.3, -3.5], lastShipLanes: [-2.7, 2.7], depths: [19, 24, 31, 26], stagger: 0.22 },
  { lanes: [1.4, -1.4, 4.3, -4.3, -2.9, 2.9, -1.2, 1.2], lastShipLanes: [1.5, -1.5], depths: [24, 29, 21, 33], stagger: 0.42 },
  { lanes: [-0.8, 2.1, -3.7, 4.4, 0.9, -2.4, 3.1, -4.3], lastShipLanes: [0.8, -2.9], depths: [17, 26, 34, 30], stagger: 0.52 },
];

function makeEnemy(id: number, kind: EnemyKind, slot: number, groupSize: number, now: number, assignee: string | null,
  tuning: CombatTuning, formation = INSPECTION): Enemy {
  const lanes = groupSize === 1 ? formation.lastShipLanes : formation.lanes;
  const info = ENEMIES[kind];
  const boss = isMathBoss(kind);
  const shield = startingEnemyShield(kind, tuning.shield, boss ? Math.max(1, groupSize) : 1);
  return {
    id, kind, shield, maxShield: shield,
    x: boss ? 0 : lanes[slot % lanes.length],
    depth: boss ? BOSS_DEPTH[kind] : formation.depths[slot % formation.depths.length],
    spawnedAt: now,
    attackAt: now + info.first * tuning.interval + (slot % 4) * formation.stagger,
    assignee: boss ? null : assignee, tuning,
    ...(kind === 'grok-drone' ? { formationSlot: slot } : {}),
  };
}

// Replicating the authored pack per pilot increases the number of targets
// without multiplying the damage from each attack. Bosses stay single targets
// and gain health for every flying pilot they can threaten.
export function makeWave(step: CombatStep, pilots: readonly string[], now: number, grade: Difficulty, nextId: () => number,
  random?: Random, baseGrade = grade): Enemy[] {
  const { enemy, escort } = step;
  const groups = [{ kind: enemy, reinforcement: undefined }, ...(escort && baseGrade >= escort.from ? [escort] : [])];
  // The chosen route changes the opening between attacks. The room's
  // planned grade sets the shield, damage and patrol budget.
  const tuning = { ...DIFFICULTIES[baseGrade].combat, interval: DIFFICULTIES[grade].combat.interval * MATH_ATTACK_INTERVAL_SCALE };
  const formation = random ? pick(random, FORMATIONS) : INSPECTION;
  const opening = step.campaign?.slot === 'opening-patrol' || step.id === 'inspection';
  return groups.flatMap(({ kind, reinforcement }, groupIndex) => {
    const copies = isMathBoss(kind) ? 1 : pilots.length;
    return Array.from({ length: copies }, (_, index) => {
      const enemy = makeEnemy(nextId(), kind, groupIndex * pilots.length + index, pilots.length, now, pilots[index] ?? null, tuning, formation);
      if (opening) enemy.attackAt = Math.max(enemy.attackAt, now + FIRST_PATROL_ATTACK + index * formation.stagger);
      return { ...enemy, reinforcement };
    });
  });
}

export function enemyPhase(enemy: Enemy): BossPhase {
  return isMathBoss(enemy.kind) ? bossPhase(enemy.shield, enemy.maxShield) : 1;
}

export function enemyTargets(enemy: Enemy, living: string[]): string[] {
  if (isMathBoss(enemy.kind)) return living;
  return enemy.assignee && living.includes(enemy.assignee) ? [enemy.assignee] : [];
}

export function viewEnemy(enemy: Enemy, living: string[], time: number): EnemyView {
  return {
    id: enemy.id, kind: enemy.kind, x: enemy.x, depth: enemy.depth, spawnedAt: enemy.spawnedAt,
    shield: enemy.shield, maxShield: enemy.maxShield, attackingIn: Math.max(0, enemy.attackAt - time),
    targetIds: enemyTargets(enemy, living), phase: enemyPhase(enemy),
    ...(enemy.formationSlot === undefined ? {} : { formationSlot: enemy.formationSlot }),
  };
}

export function hitEnemy(enemy: Pick<Enemy, 'shield'>, damage: number): number {
  const actual = Math.min(damage, enemy.shield);
  enemy.shield -= actual;
  return actual;
}

export function tickEnemies(enemies: Enemy[], living: string[], now: number, nextId: () => number): EnemyAttack[] {
  if (!living.length) return [];
  const attacks: EnemyAttack[] = [];
  const reinforcements: Enemy[] = [];
  for (const enemy of enemies) {
    if (enemy.shield <= 0) continue;
    if (!isMathBoss(enemy.kind) && !enemyTargets(enemy, living).length) {
      enemy.assignee = living[enemy.id % living.length];
    }
    if (enemy.reinforcement && enemy.shield < enemy.maxShield * 0.74) {
      const backup = makeEnemy(nextId(), enemy.reinforcement, 0, living.length, now, enemy.assignee, enemy.tuning);
      enemy.reinforcement = undefined;
      backup.x = enemy.x <= 0 ? enemy.x + 2.2 : enemy.x - 2.2;
      backup.depth = enemy.depth - 6;
      reinforcements.push(backup);
    }
    if (now < enemy.attackAt) continue;
    const info = ENEMIES[enemy.kind];
    const cracked = enemyPhase(enemy) - 1;
    enemy.attackAt = now + (info.interval - cracked * 0.52) * enemy.tuning.interval;
    const damage = Math.round((info.damage + cracked * 1.7) * enemy.tuning.damage);
    attacks.push({ source: enemy, targets: enemyTargets(enemy, living), damage });
  }
  enemies.push(...reinforcements);
  return attacks;
}
