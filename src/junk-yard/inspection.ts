import { PLAYABLE_LEVELS } from '../shared/campaign.ts';
import type { CampaignLevelNumber } from '../shared/campaign.ts';
import { isLanguage } from '../shared/language.ts';
import { EXHIBITS, exhibitsForLevel, selectExhibit } from './catalog.ts';

export const VIEWS = {
  quarter: { label: 'junkYard.view.quarter', camera: [6.8, 4.65, -8.7] },
  front: { label: 'junkYard.view.front', camera: [0, 0, -11] },
  side: { label: 'junkYard.view.side', camera: [11, 0, 0] },
  rear: { label: 'junkYard.view.rear', camera: [0, 0, 11] },
  top: { label: 'junkYard.view.top', camera: [0, 11, -0.02] },
} as const;

export type View = keyof typeof VIEWS;

export function readExhibitLevel(value: string | null): CampaignLevelNumber | undefined {
  return PLAYABLE_LEVELS.find(level => String(level.number) === value)?.number;
}

export function readInspection(params: URLSearchParams) {
  const level = readExhibitLevel(params.get('level'));
  const requested = params.get('model') ?? params.get('pilot');
  const id = requested === 'flying-cat' ? 'repo-clamp' : requested;
  // Previously shared spacesuit links open the corresponding pilot's ship.
  const preferred = EXHIBITS.find(item => item.id === id || (item.group === 'ships' && `${item.id}-suit` === id));
  const group = preferred?.group ?? (level === undefined ? 'ships' : 'enemies');
  const exhibit = selectExhibit(exhibitsForLevel(level), group, preferred);
  const view = (Object.keys(VIEWS) as View[]).find(angle => angle === params.get('view')) ?? 'quarter';
  return { exhibit, view, level };
}

export function inspectionParams(id: string, view: View, lang: string | null, level?: CampaignLevelNumber): URLSearchParams {
  const params = new URLSearchParams({ model: id });
  if (view !== 'quarter') params.set('view', view);
  if (level !== undefined) params.set('level', String(level));
  if (isLanguage(lang)) params.set('lang', lang);
  return params;
}
