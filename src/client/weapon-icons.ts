import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three';
import { BOMB, WEAPONS } from '../game/math.ts';
import type { PickupView } from '../shared/model.ts';

type Item = PickupView['item'];

// Each silhouette is legible at HUD size. The cockpit and the WebGL gates
// draw from the same pixels so a pickup looks like the weapon it equips.
const SHAPES: Record<Item, readonly string[]> = {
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
};

const cache = new Map<Item, { url: string; texture: CanvasTexture }>();

function icon(item: Item): { url: string; texture: CanvasTexture } {
  const cached = cache.get(item);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Weapon icon canvas unavailable.');
  const color = item === 'bomb' ? BOMB.color : WEAPONS[item].color;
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

export function weaponIconMarkup(item: Item): string {
  return `<img class="weapon-icon" data-weapon-icon="${item}" src="${icon(item).url}" alt="">`;
}

export function weaponIconTexture(item: Item): CanvasTexture {
  return icon(item).texture;
}
