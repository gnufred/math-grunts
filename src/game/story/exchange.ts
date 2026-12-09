import type { PilotId, Route, StoryLine } from '../../shared/model.ts';

export type StoryBeat = 'launch' | 'salvage' | 'boss' | 'exit';

export interface Job {
  label: string;
  cargo: string;
  fraud: string;
  payoff: StoryLine;
  fr: { label: string; cargo: string; fraud: string };
}

export type Exchange = (job: Job, route: Route | null) => [StoryLine, StoryLine, ...StoryLine[]];

export const line = (speaker: PilotId, text: string, textFr: string): StoryLine => ({ speaker, text, textFr });
