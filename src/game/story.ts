import type { Route, StoryLine } from '../shared/model.ts';
import { pick } from './random.ts';
import type { Random } from './random.ts';
import { boss } from './story/boss.ts';
import type { Exchange, Job, StoryBeat } from './story/exchange.ts';
import { exit } from './story/exit.ts';
import { launch } from './story/launch.ts';
import { salvage } from './story/salvage.ts';

export { JOBS } from './story/contracts.ts';
export type { Job, StoryBeat } from './story/exchange.ts';

export const EXCHANGES: Record<StoryBeat, readonly Exchange[]> = { launch, salvage, boss, exit };

// Draw a complete conversation on the session's story stream. A room shares
// one sequence, and the same job carries its facts through every draw.
export function getExchange(beat: StoryBeat, job: Job, route: Route | null, random: Random): StoryLine[] {
  return pick(random, EXCHANGES[beat])(job, route);
}
