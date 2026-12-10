import { SHIP_DESIGNS } from '../client/ships/designs.ts';
import { ENEMIES } from '../game/encounter.ts';
import { BOSS_NAME_KEYS } from '../shared/boss-encounters.ts';
import type { GalleryBossKind, MathBossKind, SprintBossKind } from '../shared/boss-encounters.ts';
import { LEVEL_ONE, LEVEL_TWO } from '../shared/campaign.ts';
import type { CampaignLevelNumber } from '../shared/campaign.ts';
import type { PlainMessageKey } from '../shared/i18n/translate.ts';
import { PILOTS } from '../shared/model.ts';
import type { EnemyKind, PilotId } from '../shared/model.ts';

export const GROUPS = {
  ships: 'junkYard.group.ships',
  enemies: 'junkYard.group.enemies',
  bosses: 'junkYard.group.bosses',
  landmarks: 'junkYard.group.landmarks',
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
  barrage: 'junkYard.animation.barrage',
  sweep: 'junkYard.animation.sweep',
  rotateGate: 'junkYard.animation.rotateGate',
  cell: 'junkYard.animation.cell',
  gateOrb: 'junkYard.animation.gateOrb',
  clamp: 'junkYard.animation.clamp',
  deploy: 'junkYard.animation.deploy',
  exam: 'junkYard.animation.exam',
} as const;

export type ExhibitGroup = keyof typeof GROUPS;
export type Animation = keyof typeof ANIMATIONS;
type ArmedBoss = MathBossKind | GalleryBossKind;
type Patrol = Exclude<EnemyKind, ArmedBoss>;
type ExhibitLevels = 'shared' | readonly CampaignLevelNumber[];
type Subject =
  | { kind: 'ship'; pilot: PilotId }
  | { kind: 'patrol'; enemy: Patrol }
  | { kind: 'boss'; enemy: ArmedBoss }
  | { kind: SprintBossKind | 'repo-clamp' | 'iss' };

export interface Exhibit {
  id: string;
  group: ExhibitGroup;
  levels: ExhibitLevels;
  subject: Subject;
  name: string | { key: PlainMessageKey };
  subtitle?: PlainMessageKey;
  description: PlainMessageKey;
  color: string;
  clips: readonly [Animation, ...Animation[]];
}

const SALVAGE_RUN = [LEVEL_ONE.number] as const;
const ORBITAL_COLLECTION = [LEVEL_TWO.number] as const;

const pilots = Object.keys(PILOTS) as PilotId[];
const ships: Exhibit[] = pilots.map(pilot => ({
  id: pilot,
  group: 'ships',
  levels: 'shared',
  subject: { kind: 'ship', pilot },
  name: SHIP_DESIGNS[pilot].name,
  subtitle: SHIP_DESIGNS[pilot].classKey,
  description: SHIP_DESIGNS[pilot].briefKey,
  color: SHIP_DESIGNS[pilot].color,
  clips: ['drift', 'roll', 'boost', 'brake'],
}));

const patrolDetails: Record<Patrol, Pick<Exhibit, 'description' | 'levels'>> = {
  auditor: { description: 'junkYard.description.auditor', levels: SALVAGE_RUN },
  printer: { description: 'junkYard.description.printer', levels: SALVAGE_RUN },
  goose: { description: 'junkYard.description.goose', levels: SALVAGE_RUN },
  cutlet: { description: 'junkYard.description.cutlet', levels: SALVAGE_RUN },
  'sun-harvester': { description: 'junkYard.description.sunHarvester', levels: ORBITAL_COLLECTION },
  'scrap-tug': { description: 'junkYard.description.scrapTug', levels: ORBITAL_COLLECTION },
  'grok-drone': { description: 'junkYard.description.grokDrone', levels: ORBITAL_COLLECTION },
  'relay-skimmer': { description: 'junkYard.description.relaySkimmer', levels: ORBITAL_COLLECTION },
};
const patrols: Exhibit[] = (Object.keys(patrolDetails) as Patrol[]).map(enemy => ({
  ...patrolDetails[enemy],
  id: enemy,
  group: 'enemies',
  subject: { kind: 'patrol', enemy },
  name: { key: ENEMIES[enemy].nameKey },
  color: ENEMIES[enemy].color,
  clips: ['patrol', 'charge'],
}));

const bossDemonstrations: Record<ArmedBoss, Pick<Exhibit, 'description' | 'levels'> & { clip: Animation }> = {
  warden: { description: 'junkYard.description.warden', levels: SALVAGE_RUN, clip: 'shutters' },
  compound: { description: 'junkYard.description.compound', levels: SALVAGE_RUN, clip: 'rings' },
  moon: { description: 'junkYard.description.moon', levels: SALVAGE_RUN, clip: 'split' },
  'number-nerd': { description: 'junkYard.description.numberNerd', levels: ORBITAL_COLLECTION, clip: 'exam' },
  'array-marshal': { description: 'junkYard.description.arrayMarshal', levels: ORBITAL_COLLECTION, clip: 'shutters' },
  elon: { description: 'junkYard.description.elon', levels: ORBITAL_COLLECTION, clip: 'deploy' },
  'repo-tug': { description: 'junkYard.description.repoTug', levels: SALVAGE_RUN, clip: 'brace' },
  'recall-relay': { description: 'junkYard.description.recallRelay', levels: ORBITAL_COLLECTION, clip: 'barrage' },
};
const bosses: Exhibit[] = (Object.keys(bossDemonstrations) as ArmedBoss[]).map(enemy => ({
  id: enemy,
  group: 'bosses',
  subject: { kind: 'boss', enemy },
  name: { key: BOSS_NAME_KEYS[enemy] },
  description: bossDemonstrations[enemy].description,
  levels: bossDemonstrations[enemy].levels,
  color: ENEMIES[enemy].color,
  clips: [bossDemonstrations[enemy].clip, 'charge'],
}));

export const EXHIBITS: readonly Exhibit[] = [
  ...ships,
  ...patrols,
  {
    id: 'repo-clamp',
    group: 'enemies',
    levels: SALVAGE_RUN,
    subject: { kind: 'repo-clamp' },
    name: { key: 'junkYard.repoClamp' },
    description: 'junkYard.description.repoClamp',
    color: '#ffcb68',
    clips: ['clamp'],
  },
  ...bosses,
  {
    id: 'iss',
    group: 'landmarks',
    levels: ORBITAL_COLLECTION,
    subject: { kind: 'iss' },
    name: { key: 'junkYard.iss' },
    description: 'junkYard.description.iss',
    color: '#ffc97c',
    clips: ['drift'],
  },
  {
    id: 'spider',
    group: 'bosses',
    levels: SALVAGE_RUN,
    subject: { kind: 'spider' },
    name: { key: BOSS_NAME_KEYS.spider },
    description: 'junkYard.description.spider',
    color: '#ffa17f',
    clips: ['sweep', 'cell'],
  },
  {
    id: 'gate-snake',
    group: 'bosses',
    levels: ORBITAL_COLLECTION,
    subject: { kind: 'gate-snake' },
    name: { key: BOSS_NAME_KEYS['gate-snake'] },
    description: 'junkYard.description.gateSnake',
    color: '#a4ffcf',
    clips: ['rotateGate', 'gateOrb'],
  },
];

export function exhibitsForLevel(level?: CampaignLevelNumber): readonly Exhibit[] {
  return level === undefined ? EXHIBITS : EXHIBITS.filter(exhibit => exhibit.levels === 'shared' || exhibit.levels.includes(level));
}

export function selectExhibit(exhibits: readonly Exhibit[], group: ExhibitGroup, preferred?: Exhibit): Exhibit {
  if (preferred?.group === group && exhibits.includes(preferred)) return preferred;
  return exhibits.find(exhibit => exhibit.group === group) ?? exhibits.find(exhibit => exhibit.group === 'enemies') ?? exhibits[0];
}
