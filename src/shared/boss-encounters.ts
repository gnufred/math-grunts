import type { StoryLine } from './model.ts';

export const BOSS_NAME_KEYS = {
  warden: 'boss.name.warden',
  compound: 'boss.name.compound',
  moon: 'boss.name.moon',
  'repo-tug': 'boss.name.repoTug',
  spider: 'boss.name.spider',
  'number-nerd': 'boss.name.numberNerd',
  'array-marshal': 'boss.name.arrayMarshal',
  elon: 'boss.name.elon',
} as const;

export type BossId = keyof typeof BOSS_NAME_KEYS;
export type MathBossKind = Exclude<BossId, 'repo-tug' | 'spider'>;
export type BossPhase = 1 | 2 | 3;
export const BOSS_INTRO_SECONDS = 2.45;

export interface BossIntro {
  enemyId: number;
  kind: MathBossKind;
  age: number;
  duration: number;
  line: StoryLine;
}

export function isMathBoss(kind: string): kind is MathBossKind {
  return kind !== 'repo-tug' && kind !== 'spider' && Object.hasOwn(BOSS_NAME_KEYS, kind);
}

export function bossIntroHoldsRail(kind: MathBossKind | undefined): boolean {
  return kind === 'moon' || kind === 'elon';
}

export function bossPhase(shield: number, maxShield: number): BossPhase {
  if (shield <= maxShield / 3) return 3;
  return shield <= maxShield * 2 / 3 ? 2 : 1;
}
