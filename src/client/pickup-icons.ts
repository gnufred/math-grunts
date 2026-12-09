import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three';
import { PICKUP_DETAILS } from '../game/pickups.ts';
import type { PickupItem } from '../shared/model.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';

type PickupIcon = PickupItem | 'shield';

// Each silhouette is legible at HUD size. The cockpit and the WebGL gates
// draw from the same pixels so the lane preview matches the item in flight.
const SHAPES: Record<PickupIcon, readonly string[]> = {
  1: [
    '................',
    '................',
    '..####..........',
    '..########......',
    '..###########...',
    '...++++++++###..',
    '...##...........',
    '...##...........',
    '...#+...........',
    '...############.',
    '..#############.',
    '..+++++++++++++.',
    '................',
    '................',
  ],
  2: [
    '................',
    '......##........',
    '......##...####.',
    '...############.',
    '..######++++###.',
    '.########+++###.',
    '.########+++###.',
    '..#############.',
    '...###.##..####.',
    '....##.##.......',
    '....##+##.......',
    '....####........',
    '....++++........',
    '................',
  ],
  3: [
    '.......##.......',
    '......###.......',
    '.....####.......',
    '.....######.....',
    '......####......',
    '....###.........',
    '..###########...',
    '..#+++++++++#...',
    '..###########...',
    '...#########....',
    '...#+++++++#....',
    '...#########....',
    '.....#####......',
    '.....+++++......',
  ],
  bomb: [
    '.............#..',
    '...........#.#..',
    '..........##....',
    '.........##.....',
    '.......###......',
    '.....######.....',
    '....########....',
    '...##++######...',
    '...#+########...',
    '...##########...',
    '...##########...',
    '....########....',
    '.....++++++.....',
    '................',
  ],
  shield: [
    '................',
    '..############..',
    '..############..',
    '...##......##...',
    '...##..##..##...',
    '...##.####.##...',
    '...##.####.##...',
    '...##..##..##...',
    '....##....##....',
    '....##....##....',
    '.....##..##.....',
    '......####......',
    '.......##.......',
    '................',
  ],
};

const cache = new Map<PickupIcon, { url: string; texture: CanvasTexture }>();

function icon(item: PickupIcon): { url: string; texture: CanvasTexture } {
  const cached = cache.get(item);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Pickup icon canvas unavailable.');
  const color = item === 'shield' ? SHIELD_ORB_COLOR : PICKUP_DETAILS[item].color;
  for (const [y, row] of SHAPES[item].entries()) {
    for (let x = 0; x < row.length; x++) {
      const pixel = row.charAt(x);
      if (pixel === '.') continue;
      context.globalAlpha = pixel === '+' ? 0.63 : 1;
      context.fillStyle = color;
      context.fillRect(x, y + 1, 1, 1);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  const created = { url: canvas.toDataURL(), texture };
  cache.set(item, created);
  return created;
}

export function pickupIconMarkup(item: PickupIcon): string {
  return `<img class="pickup-icon" data-pickup-icon="${item}" src="${icon(item).url}" alt="">`;
}

export function pickupIconTexture(item: PickupIcon): CanvasTexture {
  return icon(item).texture;
}
