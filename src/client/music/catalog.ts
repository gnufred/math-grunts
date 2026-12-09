import type { PlainMessageKey } from '../../shared/i18n/translate.ts';
import type { MusicId } from './score-cues.ts';

export const MUSIC = {
  bay: { title: 'music.bay', mode: 'launch.title', url: new URL('../../../music/tracks/bay.mid', import.meta.url).href },
  tunnel: { title: 'music.tunnel', mode: 'mode.mathTunnel', url: new URL('../../../music/tracks/tunnel.mid', import.meta.url).href },
  gallery: { title: 'music.gallery', mode: 'mode.sideShooter', url: new URL('../../../music/tracks/gallery.mid', import.meta.url).href },
  sprint: { title: 'music.sprint', mode: 'mode.magneticSprint', url: new URL('../../../music/tracks/sprint.mid', import.meta.url).href },
  fast: { title: 'music.fast', mode: 'mode.fastMath', url: new URL('../../../music/tracks/fast.mid', import.meta.url).href },
  boss: { title: 'music.boss', mode: 'music.bossMode', url: new URL('../../../music/tracks/boss.mid', import.meta.url).href },
  victory: { title: 'music.victory', mode: 'music.victoryMode', url: new URL('../../../music/tracks/victory.mid', import.meta.url).href },
  debrief: { title: 'music.debrief', mode: 'music.debriefMode', url: new URL('../../../music/tracks/debrief.mid', import.meta.url).href },
} satisfies Record<MusicId, { title: PlainMessageKey; mode: PlainMessageKey; url: string }>;
