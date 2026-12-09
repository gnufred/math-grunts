import type { PilotId } from '../shared/model.ts';

export const SITE_BASE = import.meta.env.BASE_URL;
export const CREW_ROOMS_AVAILABLE = import.meta.env.MODE !== 'pages';

export function portraitUrl(pilot: PilotId): string {
  return `${SITE_BASE}portraits/${pilot}.webp`;
}

export function dossierArtUrl(pilot: PilotId): string {
  return `${SITE_BASE}dossiers/${pilot}.webp`;
}
