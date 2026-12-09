import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three';
import { PICKUP_DETAILS } from '../game/pickups.ts';
import type { PickupItem } from '../shared/model.ts';
import type { EquippedWeapon } from '../shared/weapons.ts';
import { WEAPON_DETAILS } from '../shared/weapons.ts';
import { t } from './locale.ts';
import { SHIELD_ORB_COLOR } from '../shared/shield-orbs.ts';

type PickupIcon = PickupItem | 'shield';

// Each silhouette is legible at HUD size. The cockpit and the WebGL gates
// draw from the same pixels so the lane preview matches the item in flight.
const SHAPES: Record<PickupIcon, readonly string[]> = {
  addition: [
    '....##....',
    '....##....',
    '....##....',
    '##########',
    '##########',
    '....##....',
    '....##....',
    '....##....',
  ],
  subtraction: [
    '##########',
    '##########',
  ],
  multiplication: [
    '##......##',
    '###....###',
    '.###..###.',
    '..######..',
    '...####...',
    '..######..',
    '.###..###.',
    '###....###',
    '##......##',
  ],
  division: [
    '....##....',
    '....##....',
    '..........',
    '##########',
    '##########',
    '..........',
    '....##....',
    '....##....',
  ],
  compound: [
    '..##..........',
    '..##..........',
    '######........',
    '######..######',
    '..##....######',
    '..##..........',
  ],
  priority: [
    '...##..##...',
    '..##....##..',
    '.##......##.',
    '.##......##.',
    '.##......##.',
    '.##......##.',
    '..##....##..',
    '...##..##...',
  ],
  skip: [
    '##..##..##',
    '##..##..##',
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
  const shape = SHAPES[item];
  const left = Math.floor((canvas.width - shape[0].length) / 2);
  const top = Math.floor((canvas.height - shape.length) / 2);
  for (const [y, row] of shape.entries()) {
    for (let x = 0; x < row.length; x++) {
      const pixel = row.charAt(x);
      if (pixel === '.') continue;
      context.globalAlpha = pixel === '+' ? 0.63 : 1;
      context.fillStyle = color;
      context.fillRect(x + left, y + top, 1, 1);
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


export function weaponLabel({ kind, level }: EquippedWeapon): string {
  return t('weapon.rankName', { name: t(WEAPON_DETAILS[kind].nameKey), rank: level });
}
