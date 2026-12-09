import type { EnemyKind, EnemyView } from '../shared/model.ts';
import type { CombatTuning } from './difficulty.ts';

export const ENEMIES = {
  auditor: { name: 'Piss Auditor', shield: 34, interval: 5.4, first: 4.3, damage: 12, color: '#b8cc86' },
  printer: { name: 'Meat Printer', shield: 48, interval: 6.2, first: 4.8, damage: 16, color: '#ed8b88' },
  goose: { name: 'Sign Flipper', shield: 29, interval: 4.1, first: 3.8, damage: 10, color: '#e8b080' },
  cutlet: { name: 'Unlicensed Cutlet', shield: 16, interval: 5.2, first: 4, damage: 7, color: '#efb699' },
  moon: { name: 'The Divorced Moon', shield: 145, interval: 5.2, first: 5, damage: 13, color: '#cab2f5' },
} as const;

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
  printed: boolean;
  tuning: CombatTuning;
}

export interface EnemyAttack {
  source: Enemy;
  targets: string[];
  damage: number;
}

const lanes = [-3.6, 3.6, -1.6, 1.6, 0, 4.7, -4.7, 0.5];

function makeEnemy(id: number, kind: EnemyKind, slot: number, groupSize: number, now: number, assignee: string | null,
  tuning: CombatTuning): Enemy {
  const solo = groupSize === 1;
  const info = ENEMIES[kind];
  const shield = Math.round(info.shield * tuning.shield * (kind === 'moon' ? groupSize : 1));
  return {
    id, kind, shield, maxShield: shield,
    x: kind === 'moon' || solo ? 0 : lanes[slot % lanes.length],
    depth: kind === 'moon' ? 30 : 20 + (slot % 3) * 7,
    spawnedAt: now,
    attackAt: now + info.first * tuning.interval + (slot % 4) * 0.32,
    assignee, printed: false, tuning,
  };
}

// Replicating the authored pack per pilot increases the number of targets
// without multiplying the damage from each attack. The solo boss is a single
// target at any size, so scale its health and threaten each living ship instead.
export function makeWave(kinds: EnemyKind[], pilots: string[], now: number, tuning: CombatTuning, nextId: () => number): Enemy[] {
  return kinds.flatMap((kind, kindIndex) => {
    const copies = kind === 'moon' ? 1 : pilots.length;
    return Array.from({ length: copies }, (_, index) => {
      return makeEnemy(nextId(), kind, kindIndex * pilots.length + index, pilots.length, now, pilots[index] ?? null, tuning);
    });
  });
}

export function enemyPhase(enemy: Enemy): 1 | 2 {
  return enemy.kind === 'moon' && enemy.shield <= enemy.maxShield / 2 ? 2 : 1;
}

export function enemyTargets(enemy: Enemy, living: string[]): string[] {
  if (enemy.kind === 'moon') return living;
  return enemy.assignee && living.includes(enemy.assignee) ? [enemy.assignee] : [];
}

export function viewEnemy(enemy: Enemy, living: string[], time: number): EnemyView {
  return {
    id: enemy.id, kind: enemy.kind, x: enemy.x, depth: enemy.depth, spawnedAt: enemy.spawnedAt,
    shield: enemy.shield, maxShield: enemy.maxShield, attackingIn: Math.max(0, enemy.attackAt - time),
    targetIds: enemyTargets(enemy, living), phase: enemyPhase(enemy),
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
  const printed: Enemy[] = [];
  for (const enemy of enemies) {
    if (enemy.shield <= 0) continue;
    if (enemy.kind !== 'moon' && !enemyTargets(enemy, living).length) {
      enemy.assignee = living[enemy.id % living.length];
    }
    if (enemy.kind === 'printer' && !enemy.printed && enemy.shield < enemy.maxShield * 0.74) {
      enemy.printed = true;
      const cutlet = makeEnemy(nextId(), 'cutlet', enemy.id, living.length, now, enemy.assignee, enemy.tuning);
      cutlet.x = enemy.x <= 0 ? enemy.x + 2.2 : enemy.x - 2.2;
      cutlet.depth = enemy.depth - 6;
      printed.push(cutlet);
    }
    if (now < enemy.attackAt) continue;
    const info = ENEMIES[enemy.kind];
    const phaseTwo = enemyPhase(enemy) === 2;
    enemy.attackAt = now + (info.interval - (phaseTwo ? 0.9 : 0)) * enemy.tuning.interval;
    const damage = Math.round((info.damage + (phaseTwo ? 3 : 0)) * enemy.tuning.damage);
    attacks.push({ source: enemy, targets: enemyTargets(enemy, living), damage });
  }
  enemies.push(...printed);
  return attacks;
}
