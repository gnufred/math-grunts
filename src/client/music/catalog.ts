import type { PlainMessageKey } from '../../shared/i18n/translate.ts';

export const MUSIC_CUE_LABELS = {
  flight: 'music.flightMode',
  shooter: 'music.shooterMode',
  race: 'mode.magneticSprint',
  boss: 'music.bossMode',
  victory: 'music.victoryMode',
  debrief: 'music.debriefMode',
} as const satisfies Record<string, PlainMessageKey>;

export type MusicCue = keyof typeof MUSIC_CUE_LABELS;
export const MUSIC_CUES = Object.keys(MUSIC_CUE_LABELS) as MusicCue[];

export interface Soundtrack {
  readonly id: string;
  readonly title: PlainMessageKey;
}

export const SOUNDTRACKS = [
  { id: 'black-box-funk', title: 'music.blackBoxFunk' },
  { id: 'horizon-driver', title: 'music.horizonDriver' },
  { id: 'cold-boot-duplex', title: 'music.coldBootDuplex' },
  { id: 'blue-hour-debris', title: 'music.blueHourDebris' },
  { id: 'orbital-collection', title: 'music.orbitalCollection' },
] as const satisfies readonly Soundtrack[];

export function soundtrackUrl(soundtrack: Soundtrack, cue: MusicCue): string {
  return new URL(`../../../music/soundtracks/${soundtrack.id}/${cue}.mid`, import.meta.url).href;
}
