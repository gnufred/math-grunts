import { PILOTS } from '../../shared/model.ts';
import type { PlainMessageKey } from '../../shared/i18n/translate.ts';
import type { PilotId } from '../../shared/model.ts';

export const SHIP_DESIGNS = {
  vesper: {
    name: 'Fine Print',
    classKey: 'ship.class.commandCutter',
    finish: 'Acid lime / graphite / ivory',
    briefKey: 'ship.brief.finePrint',
    color: PILOTS.vesper.color,
  },
  tali: {
    name: 'Exit Fee',
    classKey: 'ship.class.sprintInterceptor',
    finish: 'Vermilion / cream / charcoal',
    briefKey: 'ship.brief.exitFee',
    color: PILOTS.tali.color,
  },
  molt: {
    name: 'Patchwork',
    classKey: 'ship.class.recoveryTug',
    finish: 'Turquoise / copper / gunmetal',
    briefKey: 'ship.brief.patchwork',
    color: PILOTS.molt.color,
  },
  general: {
    name: 'Hard Reset',
    classKey: 'ship.class.systemsCorvette',
    finish: 'Ultraviolet / pearl / black',
    briefKey: 'ship.brief.hardReset',
    color: PILOTS.general.color,
  },
} as const satisfies Record<PilotId, { name: string; classKey: PlainMessageKey; finish: string; briefKey: PlainMessageKey; color: string }>;
