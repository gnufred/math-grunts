import { PILOTS } from '../../shared/model.ts';
import type { PilotId } from '../../shared/model.ts';

export const SHIP_DESIGNS = {
  vesper: {
    name: 'Fine Print',
    className: 'Command cutter',
    finish: 'Acid lime / graphite / ivory',
    brief: 'A wide command cutter with armored shoulder pods and an ivory stripe down its graphite spine.',
    color: PILOTS.vesper.color,
  },
  tali: {
    name: 'Exit Fee',
    className: 'Sprint interceptor',
    finish: 'Vermilion / cream / charcoal',
    brief: 'A salvaged race interceptor with a needle nose, swept blades, and a single oversized drive.',
    color: PILOTS.tali.color,
  },
  molt: {
    name: 'Patchwork',
    className: 'Recovery tug',
    finish: 'Turquoise / copper / gunmetal',
    brief: 'A blunt recovery tug with open grabber jaws, exposed copper piping, and replaceable engine pods.',
    color: PILOTS.molt.color,
  },
  general: {
    name: 'Hard Reset',
    className: 'Systems corvette',
    finish: 'Ultraviolet / pearl / black',
    brief: 'A fused command craft with a split prow, high sensor fins, and a luminous core visible between its armored spines.',
    color: PILOTS.general.color,
  },
} as const satisfies Record<PilotId, { name: string; className: string; finish: string; brief: string; color: string }>;
