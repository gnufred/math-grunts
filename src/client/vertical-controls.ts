import type { FlightMode, Steering } from '../shared/model.ts';

export const INVERTIBLE_MODES = ['math-tunnel', 'side-shooter'] as const satisfies readonly FlightMode[];
type InvertibleMode = (typeof INVERTIBLE_MODES)[number];
type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;

function preferenceStorage(): PreferenceStorage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}

function storageKey(mode: InvertibleMode): string {
  return `math-grunts:invert-vertical:${mode}`;
}

export class VerticalControls {
  private readonly storage: PreferenceStorage | undefined;
  private readonly inverted = new Set<FlightMode>();

  constructor(storage = preferenceStorage()) {
    this.storage = storage;
    for (const mode of INVERTIBLE_MODES) {
      try {
        if (storage?.getItem(storageKey(mode)) === 'true') this.inverted.add(mode);
      } catch { /* An unavailable preference starts with standard controls. */ }
    }
  }

  isInverted(mode: FlightMode): boolean {
    return this.inverted.has(mode);
  }

  setInverted(mode: InvertibleMode, inverted: boolean): void {
    if (inverted) this.inverted.add(mode);
    else this.inverted.delete(mode);
    try { this.storage?.setItem(storageKey(mode), String(inverted)); } catch { /* Keep the choice for this tab. */ }
  }

  apply(mode: FlightMode, steering: Steering): Steering {
    return this.isInverted(mode) && steering.y !== 0 ? { x: steering.x, y: -steering.y } : steering;
  }
}
