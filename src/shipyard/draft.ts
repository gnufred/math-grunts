import { clamp, isPilot } from '../shared/model.ts';
import type { PilotId } from '../shared/model.ts';
import { SHIP_DESIGNS } from '../client/ships/designs.ts';

export const VIEWS = {
  quarter: { labelKey: 'shipyard.view.quarter', camera: [6.8, 4.65, -8.7] },
  top: { labelKey: 'shipyard.view.top', camera: [0, 11, -0.02] },
  front: { labelKey: 'shipyard.view.front', camera: [0, 1.65, -10.6] },
  side: { labelKey: 'shipyard.view.side', camera: [10.6, 1.9, 0] },
  rear: { labelKey: 'shipyard.view.rear', camera: [0, 2.45, 10.1] },
} as const;

export type ViewId = keyof typeof VIEWS;
export const PROPORTIONS = ['span', 'height', 'length'] as const;
export type Proportion = typeof PROPORTIONS[number];
export const MIN_PROPORTION = 70;
export const MAX_PROPORTION = 130;

export interface Draft {
  pilot: PilotId;
  view: ViewId;
  paint: string;
  proportions: Record<Proportion, number>;
  grid: boolean;
  wire: boolean;
  spin: boolean;
}

export function newDraft(pilot: PilotId): Draft {
  return {
    pilot, view: 'quarter', paint: SHIP_DESIGNS[pilot].color,
    proportions: { span: 100, height: 100, length: 100 },
    grid: true, wire: false, spin: false,
  };
}

export function isView(value: string | null): value is ViewId {
  return value !== null && Object.hasOwn(VIEWS, value);
}

export function readDraft(params: URLSearchParams): Draft {
  const found = params.get('pilot');
  const draft = newDraft(isPilot(found) ? found : 'vesper');
  const view = params.get('view');
  if (isView(view)) draft.view = view;
  const paint = params.get('paint');
  if (paint && /^[\da-f]{6}$/i.test(paint)) draft.paint = `#${paint.toLowerCase()}`;
  for (const key of PROPORTIONS) {
    const value = params.get(key);
    if (value && /^\d{1,3}$/.test(value)) draft.proportions[key] = clamp(Number(value), MIN_PROPORTION, MAX_PROPORTION);
  }
  draft.grid = params.get('grid') !== '0';
  draft.wire = params.get('wire') === '1';
  draft.spin = params.get('spin') === '1';
  return draft;
}

// Named views keep review links reproducible. Free orbit stays local, while
// the PNG captures the exact current camera angle the reviewer sees.
export function draftParams(draft: Draft): URLSearchParams {
  const params = new URLSearchParams({ pilot: draft.pilot, view: draft.view });
  if (draft.paint !== SHIP_DESIGNS[draft.pilot].color) params.set('paint', draft.paint.slice(1));
  for (const key of PROPORTIONS) {
    if (draft.proportions[key] !== 100) params.set(key, String(draft.proportions[key]));
  }
  if (!draft.grid) params.set('grid', '0');
  if (draft.wire) params.set('wire', '1');
  if (draft.spin) params.set('spin', '1');
  return params;
}
