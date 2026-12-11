import { isMathBoss } from '../../shared/boss-encounters.ts';
import type { Snapshot } from '../../shared/model.ts';
import type { MusicCue } from './catalog.ts';

type MusicView = Pick<Snapshot, 'phase' | 'flightMode' | 'bossIntro' | 'enemies' | 'earthVictory'>;

export function scoreCue(state: MusicView | null): MusicCue {
  if (!state || state.phase === 'lobby' || state.phase === 'won' || state.phase === 'lost') return 'debrief';
  if (state.earthVictory) return state.earthVictory.departureAt === undefined ? 'boss' : 'victory';
  if (state.flightMode === 'fast-math' || state.flightMode === 'magnetic-sprint') return 'race';
  if (state.flightMode === 'side-shooter') return 'shooter';
  if (state.bossIntro || state.enemies.some(enemy => isMathBoss(enemy.kind))) return 'boss';
  return 'flight';
}

export function nextMusicBar(soon: number, anchor: number, barSeconds: number | null): number {
  return barSeconds ? anchor + Math.ceil((soon - anchor) / barSeconds) * barSeconds : soon;
}
