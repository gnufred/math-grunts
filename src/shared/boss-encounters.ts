import type { StoryLine } from './model.ts';

export const BOSS_NAMES = {
  warden: 'Write-Off Warden',
  compound: 'Compounding Error',
  moon: 'The Divorced Moon',
  'repo-tug': 'Foreclosure Tug',
  spider: 'Lien Spider',
} as const;

export type BossId = keyof typeof BOSS_NAMES;
export type MathBossKind = 'warden' | 'compound' | 'moon';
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
  return kind === 'warden' || kind === 'compound' || kind === 'moon';
}

export function bossPhase(shield: number, maxShield: number): BossPhase {
  if (shield <= maxShield / 3) return 3;
  return shield <= maxShield * 2 / 3 ? 2 : 1;
}
