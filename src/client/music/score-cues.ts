import { isMathBoss } from '../../shared/boss-encounters.ts';
import type { Snapshot } from '../../shared/model.ts';

export const MUSIC_IDS = ['bay', 'tunnel', 'gallery', 'sprint', 'fast', 'boss', 'victory', 'debrief'] as const;
export type MusicId = typeof MUSIC_IDS[number];

type MusicView = Pick<Snapshot, 'phase' | 'flightMode' | 'bossIntro' | 'enemies' | 'earthVictory'>;

export function scoreCue(state: MusicView | null): MusicId {
  if (!state || state.phase === 'lobby') return 'bay';
  if (state.phase === 'won' || state.phase === 'lost') return 'debrief';
  if (state.earthVictory) return state.earthVictory.departureAt === undefined ? 'boss' : 'victory';
  if (state.flightMode === 'fast-math') return 'fast';
  if (state.flightMode === 'magnetic-sprint') return 'sprint';
  if (state.flightMode === 'side-shooter') return 'gallery';
  if (state.bossIntro || state.enemies.some(enemy => isMathBoss(enemy.kind))) return 'boss';
  return 'tunnel';
}

export function nextMusicBar(soon: number, anchor: number, barSeconds: number | null): number {
  return barSeconds ? anchor + Math.ceil((soon - anchor) / barSeconds) * barSeconds : soon;
}
