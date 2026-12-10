import type { StoryLine } from './model.ts';

const GALLERY_BOSS_NAMES = {
  'repo-tug': 'boss.name.repoTug',
  'recall-relay': 'boss.name.recallRelay',
} as const;

export type GalleryBossKind = keyof typeof GALLERY_BOSS_NAMES;

const SPRINT_BOSS_NAMES = {
  spider: 'boss.name.spider',
  'gate-snake': 'boss.name.gateSnake',
} as const;

export type SprintBossKind = keyof typeof SPRINT_BOSS_NAMES;

export const BOSS_NAME_KEYS = {
  warden: 'boss.name.warden',
  compound: 'boss.name.compound',
  moon: 'boss.name.moon',
  ...GALLERY_BOSS_NAMES,
  ...SPRINT_BOSS_NAMES,
  'number-nerd': 'boss.name.numberNerd',
  'array-marshal': 'boss.name.arrayMarshal',
  elon: 'boss.name.elon',
} as const;

export type BossId = keyof typeof BOSS_NAME_KEYS;
export type MathBossKind = Exclude<BossId, GalleryBossKind | SprintBossKind>;
export type BossPhase = 1 | 2 | 3;
export const BOSS_INTRO_SECONDS = 2.45;

export interface BossIntro {
  enemyId: number;
  kind: MathBossKind;
  age: number;
  duration: number;
  line: StoryLine;
}

export function isGalleryBoss(kind: string): kind is GalleryBossKind {
  return Object.hasOwn(GALLERY_BOSS_NAMES, kind);
}

export function isMathBoss(kind: string): kind is MathBossKind {
  return !isGalleryBoss(kind) && !Object.hasOwn(SPRINT_BOSS_NAMES, kind) && Object.hasOwn(BOSS_NAME_KEYS, kind);
}

export function bossIntroHoldsRail(kind: MathBossKind | undefined): boolean {
  return kind === 'moon' || kind === 'elon';
}

export function bossPhase(shield: number, maxShield: number): BossPhase {
  if (shield <= maxShield / 3) return 3;
  return shield <= maxShield * 2 / 3 ? 2 : 1;
}
