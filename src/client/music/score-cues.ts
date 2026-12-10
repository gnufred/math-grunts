import { isMathBoss } from '../../shared/boss-encounters.ts';
import type { Snapshot } from '../../shared/model.ts';
import type { MusicId } from './catalog.ts';

const SALVAGE = { tunnel: 'tunnel', sprint: 'sprint', gallery: 'gallery', boss: 'boss', debrief: 'debrief' } as const;
const ORBIT = { tunnel: 'orbit-tunnel', sprint: 'orbit-sprint', gallery: 'orbit-gallery',
  boss: 'orbit-boss', debrief: 'orbit-debrief' } as const;

type MusicView = Pick<Snapshot, 'phase' | 'flightMode' | 'bossIntro' | 'enemies' | 'earthVictory'> &
  { track: Pick<Snapshot['track'], 'orbit'> };

export function scoreCue(state: MusicView | null): MusicId {
  if (!state || state.phase === 'lobby') return 'bay';
  const score = state.track.orbit ? ORBIT : SALVAGE;
  if (state.phase === 'won' || state.phase === 'lost') return score.debrief;
  if (state.earthVictory) return state.earthVictory.departureAt === undefined ? score.boss : 'victory';
  if (state.flightMode === 'fast-math') return 'fast';
  if (state.flightMode === 'magnetic-sprint') return score.sprint;
  if (state.flightMode === 'side-shooter') return score.gallery;
  if (state.bossIntro || state.enemies.some(enemy => isMathBoss(enemy.kind))) return score.boss;
  return score.tunnel;
}

export function nextMusicBar(soon: number, anchor: number, barSeconds: number | null): number {
  return barSeconds ? anchor + Math.ceil((soon - anchor) / barSeconds) * barSeconds : soon;
}
