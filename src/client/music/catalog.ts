import { LEVEL_ONE, LEVEL_TWO } from '../../shared/campaign.ts';
import type { CAMPAIGN_LEVELS } from '../../shared/campaign.ts';
import type { PlainMessageKey } from '../../shared/i18n/translate.ts';

type MusicCollection = Extract<typeof CAMPAIGN_LEVELS[number], { title: PlainMessageKey }>['number'] | 'shared';
interface MusicTrack { title: PlainMessageKey; mode: PlainMessageKey; collection: MusicCollection; url: string }

export const MUSIC = {
  bay: { title: 'music.bay', mode: 'launch.title', collection: 'shared',
    url: new URL('../../../music/tracks/bay.mid', import.meta.url).href },
  tunnel: { title: 'music.tunnel', mode: 'mode.mathTunnel', collection: LEVEL_ONE.number,
    url: new URL('../../../music/tracks/tunnel.mid', import.meta.url).href },
  gallery: { title: 'music.gallery', mode: 'mode.sideShooter', collection: LEVEL_ONE.number,
    url: new URL('../../../music/tracks/gallery.mid', import.meta.url).href },
  sprint: { title: 'music.sprint', mode: 'mode.magneticSprint', collection: LEVEL_ONE.number,
    url: new URL('../../../music/tracks/sprint.mid', import.meta.url).href },
  boss: { title: 'music.boss', mode: 'music.bossMode', collection: LEVEL_ONE.number,
    url: new URL('../../../music/tracks/boss.mid', import.meta.url).href },
  debrief: { title: 'music.debrief', mode: 'music.debriefMode', collection: LEVEL_ONE.number,
    url: new URL('../../../music/tracks/debrief.mid', import.meta.url).href },
  'orbit-tunnel': { title: 'music.orbitTunnel', mode: 'mode.mathTunnel', collection: LEVEL_TWO.number,
    url: new URL('../../../music/tracks/orbit-tunnel.mid', import.meta.url).href },
  'orbit-gallery': { title: 'music.orbitGallery', mode: 'orbit.stage.crossfire', collection: LEVEL_TWO.number,
    url: new URL('../../../music/tracks/orbit-gallery.mid', import.meta.url).href },
  'orbit-sprint': { title: 'music.orbitSprint', mode: 'orbit.stage.air', collection: LEVEL_TWO.number,
    url: new URL('../../../music/tracks/orbit-sprint.mid', import.meta.url).href },
  'orbit-boss': { title: 'music.orbitBoss', mode: 'music.bossMode', collection: LEVEL_TWO.number,
    url: new URL('../../../music/tracks/orbit-boss.mid', import.meta.url).href },
  victory: { title: 'music.victory', mode: 'music.victoryMode', collection: LEVEL_TWO.number,
    url: new URL('../../../music/tracks/victory.mid', import.meta.url).href },
  'orbit-debrief': { title: 'music.orbitDebrief', mode: 'music.debriefMode', collection: LEVEL_TWO.number,
    url: new URL('../../../music/tracks/orbit-debrief.mid', import.meta.url).href },
  fast: { title: 'music.fast', mode: 'mode.fastMath', collection: 'shared',
    url: new URL('../../../music/tracks/fast.mid', import.meta.url).href },
} as const satisfies Record<string, MusicTrack>;

export type MusicId = keyof typeof MUSIC;
export const MUSIC_IDS = Object.keys(MUSIC) as MusicId[];
