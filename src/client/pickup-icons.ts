import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three';
import { PICKUP_DETAILS } from '../game/pickups.ts';
import type { PickupItem } from '../shared/model.ts';

// Each silhouette is legible at HUD size. The cockpit and the WebGL gates
// draw from the same pixels so the lane preview matches the item in flight.
const SHAPES: Record<PickupItem, readonly string[]> = {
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

const cache = new Map<PickupItem, { url: string; texture: CanvasTexture }>();

function icon(item: PickupItem): { url: string; texture: CanvasTexture } {
  const cached = cache.get(item);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Pickup icon canvas unavailable.');
  const { color } = PICKUP_DETAILS[item];
  SHAPES[item].forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '.') return;
    context.globalAlpha = pixel === '+' ? 0.63 : 1;
    context.fillStyle = color;
    context.fillRect(x, y + 1, 1, 1);
  }));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  const created = { url: canvas.toDataURL(), texture };
  cache.set(item, created);
  return created;
}

export function pickupIconMarkup(item: PickupItem): string {
  return `<img class="pickup-icon" data-pickup-icon="${item}" src="${icon(item).url}" alt="">`;
}

export function pickupIconTexture(item: PickupItem): CanvasTexture {
  return icon(item).texture;
}
