import { SHIP_DESIGNS } from '../client/ships/designs.ts';
import { ENEMIES } from '../game/encounter.ts';
import { BOSS_NAME_KEYS } from '../shared/boss-encounters.ts';
import type { BossId } from '../shared/boss-encounters.ts';
import type { PlainMessageKey } from '../shared/i18n/translate.ts';
import { PILOTS } from '../shared/model.ts';
import type { EnemyKind, PilotId } from '../shared/model.ts';

export const GROUPS = {
  ships: 'junkYard.group.ships',
  enemies: 'junkYard.group.enemies',
  bosses: 'junkYard.group.bosses',
} as const;

export const ANIMATIONS = {
  drift: 'junkYard.animation.drift',
  roll: 'junkYard.animation.roll',
  boost: 'junkYard.animation.boost',
  brake: 'junkYard.animation.brake',
  patrol: 'junkYard.animation.patrol',
  charge: 'junkYard.animation.charge',
  shutters: 'junkYard.animation.shutters',
  rings: 'junkYard.animation.rings',
  split: 'junkYard.animation.split',
  brace: 'junkYard.animation.brace',
  sweep: 'junkYard.animation.sweep',
  cell: 'junkYard.animation.cell',
  clamp: 'junkYard.animation.clamp',
} as const;

export type ExhibitGroup = keyof typeof GROUPS;
export type Animation = keyof typeof ANIMATIONS;
type ArmedBoss = Exclude<BossId, 'spider'>;
type Patrol = Exclude<EnemyKind, ArmedBoss>;
type Subject =
  | { kind: 'ship' | 'suit'; pilot: PilotId }
  | { kind: 'patrol'; enemy: Patrol }
  | { kind: 'boss'; enemy: ArmedBoss }
  | { kind: 'spider' | 'repo-clamp' };

export interface Exhibit {
  id: string;
  group: ExhibitGroup;
  subject: Subject;
  name: string | { key: PlainMessageKey };
  subtitle?: PlainMessageKey;
  description: PlainMessageKey;
  color: string;
  clips: readonly [Animation, ...Animation[]];
}

const pilots = Object.keys(PILOTS) as PilotId[];
const ships: Exhibit[] = pilots.map(pilot => ({
  id: pilot,
  group: 'ships',
  subject: { kind: 'ship', pilot },
  name: SHIP_DESIGNS[pilot].name,
  subtitle: SHIP_DESIGNS[pilot].classKey,
  description: SHIP_DESIGNS[pilot].briefKey,
  color: SHIP_DESIGNS[pilot].color,
  clips: ['drift', 'roll', 'boost', 'brake'],
}));
const suits: Exhibit[] = pilots.map(pilot => ({
  id: `${pilot}-suit`,
  group: 'ships',
  subject: { kind: 'suit', pilot },
  name: PILOTS[pilot].name,
  subtitle: 'junkYard.spacesuit',
  description: `junkYard.description.suit.${pilot}`,
  color: PILOTS[pilot].color,
  clips: ['drift', 'boost', 'brake'],
}));

const patrolDescriptions: Record<Patrol, PlainMessageKey> = {
  auditor: 'junkYard.description.auditor',
  printer: 'junkYard.description.printer',
  goose: 'junkYard.description.goose',
  cutlet: 'junkYard.description.cutlet',
};
const patrols: Exhibit[] = (Object.keys(patrolDescriptions) as Patrol[]).map(enemy => ({
  id: enemy,
  group: 'enemies',
  subject: { kind: 'patrol', enemy },
  name: { key: ENEMIES[enemy].nameKey },
  description: patrolDescriptions[enemy],
  color: ENEMIES[enemy].color,
  clips: ['patrol', 'charge'],
}));

const bossDemonstrations: Record<ArmedBoss, { description: PlainMessageKey; clip: Animation }> = {
  warden: { description: 'junkYard.description.warden', clip: 'shutters' },
  compound: { description: 'junkYard.description.compound', clip: 'rings' },
  moon: { description: 'junkYard.description.moon', clip: 'split' },
  'repo-tug': { description: 'junkYard.description.repoTug', clip: 'brace' },
};
const bosses: Exhibit[] = (Object.keys(bossDemonstrations) as ArmedBoss[]).map(enemy => ({
  id: enemy,
  group: 'bosses',
  subject: { kind: 'boss', enemy },
  name: { key: BOSS_NAME_KEYS[enemy] },
  description: bossDemonstrations[enemy].description,
  color: ENEMIES[enemy].color,
  clips: [bossDemonstrations[enemy].clip, 'charge'],
}));

export const EXHIBITS: readonly Exhibit[] = [
  ...ships,
  ...suits,
  ...patrols,
  {
    id: 'repo-clamp',
    group: 'enemies',
    subject: { kind: 'repo-clamp' },
    name: { key: 'junkYard.repoClamp' },
    description: 'junkYard.description.repoClamp',
    color: '#ffcb68',
    clips: ['clamp'],
  },
  ...bosses,
  {
    id: 'spider',
    group: 'bosses',
    subject: { kind: 'spider' },
    name: { key: BOSS_NAME_KEYS.spider },
    description: 'junkYard.description.spider',
    color: '#ffa17f',
    clips: ['sweep', 'cell'],
  },
];
