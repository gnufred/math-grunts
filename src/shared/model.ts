import type { MagneticLayout, MagneticRaceView, MagneticSection } from './magnetic-track.ts';
import type { GalleryMathPickup, GalleryPower } from './gallery-math.ts';
import type { SideGallery, SideShooterView } from './side-shooter.ts';
import type { BossId, BossIntro, BossPhase, MathBossKind } from './boss-encounters.ts';
import type { RunReport } from './run-report.ts';
import type { ScoreProgress } from './course-score.ts';
import type { ModeRecapView } from './mode-recap.ts';
import type { FastMathTier, FastMathView, MatchMode } from './fast-math.ts';
import type { NumberTarget } from './number-target.ts';
import type { ContractSelection } from './contract-format.ts';
import type { OrbitSalvage } from './orbit-salvage.ts';
import type { EarthVictoryView } from './earth-victory.ts';
import type { OpeningView } from './campaign.ts';
import type { EquippedWeapon, WeaponKind, WeaponLevel, WeaponLoadout } from './weapons.ts';
import type { BombBlast, BombChallengeView, BombDrop, BombPickup } from './math-bomb.ts';

export const MAX_PILOTS = 4;
export const MAX_SHIELD = 100;
export const RUN_LIMIT = 300;
export const SPACESUIT_DAMAGE_SCALE = 0.25;

export const PILOTS = {
  vesper: { name: 'Vesper', roleKey: 'pilot.role.captain', speciesKey: 'pilot.species.skunk', color: '#c7ed51', descriptionKey: 'pilot.description.vesper' },
  tali: { name: 'Tali', roleKey: 'pilot.role.navigator', speciesKey: 'pilot.species.hyena', color: '#ff7950', descriptionKey: 'pilot.description.tali' },
  // Wrench uses the existing pilot ID in room messages and Junk Yard links.
  molt: { name: 'Wrench', roleKey: 'pilot.role.mechanic', speciesKey: 'pilot.species.monkey', color: '#45d9ca', descriptionKey: 'pilot.description.molt' },
  general: { name: 'General', roleKey: 'pilot.role.tactician', speciesKey: 'pilot.species.cyborg', color: '#b48fff', descriptionKey: 'pilot.description.general' },
} as const;

export type PilotId = keyof typeof PILOTS;
export type WeaponPlatform = 'ship' | 'spacesuit' | 'enemy';
export type PickupItem = WeaponKind | 'bomb' | 'skip';
export type MathSkill = 'addition' | 'subtraction' | 'division' | 'compound' | 'two-numbers' | 'three-numbers' | 'multiply' | 'multiply-first' | 'parentheses' | 'distribution' | 'difference-of-squares' | 'remainder' | 'linear-equation';
export type ArithmeticOperator = '+' | '−' | '×' | '÷';
export type Route = 'bypass' | 'pressure';
export type EnemyKind = 'auditor' | 'printer' | 'goose' | 'cutlet' | 'repo-tug' | 'sun-harvester' | 'scrap-tug' | 'grok-drone' |
  'relay-skimmer' | MathBossKind;
export type Phase = 'lobby' | 'flying' | 'dialogue' | 'won' | 'lost';
export type FlightMode = 'math-tunnel' | 'magnetic-sprint' | 'side-shooter' | 'fast-math';
export type SteeringMode = Exclude<FlightMode, 'fast-math'>;
export type Difficulty = 1 | 2 | 3 | 4 | 5;
export type AutopilotCompetency = 1 | 2 | 3 | 4 | 5;

export interface PlayerView {
  id: string;
  pilot: PilotId;
  autopilot?: AutopilotCompetency;
  x: number;
  y: number;
  roll: number;
  shield: number;
  inSpacesuit: boolean;
  weapons: WeaponLoadout;
  nextWeapon: WeaponKind;
  bomb: boolean;
  connected: boolean;
  ready: boolean;
}

export function pilotCanFly(pilot: Pick<PlayerView, 'shield' | 'inSpacesuit'>): boolean {
  return pilot.shield > 0 || pilot.inSpacesuit;
}

export function pilotDamageScale(inSpacesuit: boolean): number {
  return inSpacesuit ? SPACESUIT_DAMAGE_SCALE : 1;
}

export interface Steering {
  x: number;
  y: number;
}

export interface PassageShape {
  readonly entryBend: number;
  readonly exitBend: number;
  readonly pinch: number;
}

export interface PassageView {
  readonly mouthWidth: number;
  readonly width: number;
  readonly hazardLabel: string;
  readonly shape?: PassageShape;
}

export interface JunctionView {
  readonly id: string;
  readonly lockAt: number;
  readonly splitAt: number;
  readonly mergeAt: number;
  readonly route: Route | null;
  readonly passages: Readonly<Record<Route, PassageView>>;
}

export interface TrackView {
  readonly junctions: readonly JunctionView[];
  readonly orbit?: true;
  readonly magneticSections?: readonly MagneticSection[];
  readonly magneticPreview?: MagneticLayout;
  readonly sideGalleries?: readonly SideGallery[];
}

export interface EnemyView {
  id: number;
  kind: EnemyKind;
  x: number;
  yOffset?: number;
  depth: number;
  spawnedAt: number;
  shield: number;
  maxShield: number;
  attackingIn: number;
  targetIds: string[];
  phase: BossPhase;
  formationSlot?: number;
}

export interface QuestionView {
  id: number;
  numberTarget?: NumberTarget;
  quiz?: { id: string; choices: readonly string[] };
  expressions: string[];
  hint: string;
  lesson: {
    skill: MathSkill;
    label: string;
    example?: string;
  } | null;
  weapon: EquippedWeapon | 'bomb' | 'fast-math';
  targetId: number | null;
  openedAt: number;
  deadline: number;
}

export interface StoryLine {
  speaker: PilotId;
  text: string;
  textFr: string;
  voice?: 'elon';
}

export interface DialogueView extends Omit<StoryLine, 'textFr'> {
  textFr?: string;
  id: number;
  index: number;
  length: number;
  ready: number;
  total: number;
  advanced: boolean;
  opening?: OpeningView;
}

export interface PickupView {
  x: number;
  /** Seconds into the course step. */
  at: number;
  item: EquippedWeapon | null;
}

export interface PickupResult {
  stageId: string;
  gate: PickupView & { item: EquippedWeapon };
  /** Absolute race time at the gate plane. */
  at: number;
}

export interface FlightDrop {
  id: number;
  releasedAt: number;
  origin: Steering & { depth: number };
  landing: Steering & { depth: number };
}

export interface ShieldOrb extends FlightDrop {
  enemyId: number;
  /** Fixed rail station at release. Older rooms may omit it for tunnel wrecks. */
  anchor?: number;
}

export interface RailPoint extends Steering {
  station: number;
}

export type ShieldOrbPosition = RailPoint;

export interface ShieldPickup {
  orbId: number;
  at: number;
  position: ShieldOrbPosition;
  restored: number;
}

export interface ObstacleHalfSize extends Steering {
  z: number;
}

// Keep the room's existing hazard tag and finish IDs on the wire.
export const REPO_CLAMP_KIND = 'cat';
export type RepoClampFinish = 'ginger' | 'tuxedo' | 'lilac';

export type DebrisPlacement = {
  /** Seconds into the course step, or absolute race seconds in a snapshot. */
  at: number;
  x: number;
  y: number;
} & (
  { kind: 'scrap' | 'canister' | 'satellite-wreck'; radius: number } |
  { kind: 'mine'; radius: number } |
  { kind: 'pillar' | 'beam'; halfSize: ObstacleHalfSize } |
  { kind: 'roll-gate'; halfSize: ObstacleHalfSize; halfGap: number } |
  { kind: 'saw'; radius: number; sweep: number } |
  { kind: typeof REPO_CLAMP_KIND; halfSize: ObstacleHalfSize; sweep: number; coat: RepoClampFinish }
);

export type DebrisView = DebrisPlacement & {
  id: number;
  /** Fixed station used by rendering and swept collision. */
  station: number;
};

export interface DebrisImpact {
  obstacle: DebrisView;
  at: number;
  point: Steering & { station: number };
  shatters: boolean;
}

export type ImpactSource = 'enemy' | 'bomb' | 'wall' | 'debris' | 'mine';
export type MathFailureReason = 'wrong-answer' | 'timeout';

export interface WeaponFire {
  platform: WeaponPlatform;
  at: number;
  missile?: true;
  rank?: WeaponLevel;
  weapon?: WeaponKind;
  galleryPower?: GalleryPower;
  origin?: ShieldOrbPosition;
}

export interface MathExpressionPart {
  text: string;
  selected?: true;
}

export interface MathStep {
  expression: MathExpressionPart[];
  nextExpression: string;
  rule: 'parentheses' | 'multiply-first' | 'divide-first' | 'left-to-right' | null;
  operation: { left: number; operator: ArithmeticOperator; right: number; result: number };
}

export interface WorkedSolution {
  expression: string;
  answer: number;
  steps: MathStep[];
  annotation?: { note: string; working?: readonly string[]; answerText?: string };
}

export interface MathReview {
  questionId: number;
  numberTarget?: true;
  reason: MathFailureReason;
  weapon: QuestionView['weapon'];
  shieldLost: number;
  problems: { solution: WorkedSolution; submitted: number | null }[];
}

export type StageView = {
  id: string;
  label: string;
  age: number;
  duration: number;
  pickups: PickupView[];
} & ({ kind: 'travel' | 'fork' | 'combat' | 'magnetic' | 'side' } | { kind: 'recovery'; orbsCollected: number });

export interface GameEvent {
  id: number;
  type: 'shot' | 'blaster' | 'patrol-fire' | 'blaster-hit' | 'impact' | 'destroy' | 'bomb' | 'bomb-pickup' | 'misfire' | 'pickup' | 'shield-pickup' | 'route' | 'timeout' |
    'down' | 'spacesuit-down' | 'race-bump' | 'boss-cue' | 'boss-phase' | 'gallery-power' | 'orbital-salvage';
  actorId?: string;
  targetId?: string;
  enemyId?: number;
  enemyKind?: EnemyKind;
  route?: Route;
  amount?: number;
  source?: ImpactSource;
  fire?: WeaponFire;
  failure?: { reason: MathFailureReason; at: number };
  pickup?: PickupResult;
  bombPickup?: BombPickup;
  bombBlast?: BombBlast;
  shieldPickup?: ShieldPickup;
  orbitalSalvage?: OrbitSalvage & { at: number };
  galleryPickup?: GalleryMathPickup;
  hitPosition?: ShieldOrbPosition;
  wreckPosition?: ShieldOrbPosition;
  debrisImpact?: DebrisImpact;
  reaction?: { at: number; line: StoryLine };
  boss?: BossId;
  text?: string;
}

export interface RunResult {
  reason: 'complete' | 'wipe' | 'limit';
  bombFailure?: MathFailureReason;
  time: number;
  crewSize: number;
  autopilotCount: number;
  route: Route | null;
  kills: number;
  correct: number;
  attempted: number;
  job: string;
  report?: RunReport;
}

export interface Snapshot {
  revision: number;
  runId: string | null;
  phase: Phase;
  paused: boolean;
  code: string | null;
  selfId: string;
  hostId: string;
  leaderId: string;
  players: PlayerView[];
  time: number;
  route: Route | null;
  stage: StageView | null;
  track: TrackView;
  flightMode: FlightMode;
  modeRecap?: ModeRecapView;
  score: ScoreProgress | null;
  matchMode: MatchMode;
  contract: ContractSelection;
  fastMathTier: FastMathTier;
  fastMath: FastMathView | null;
  magneticRace: MagneticRaceView | null;
  sideShooter: SideShooterView | null;
  debris: DebrisView[];
  orbitalSalvage?: readonly OrbitSalvage[];
  enemies: EnemyView[];
  shieldOrbs: ShieldOrb[];
  bombDrop: BombDrop | null;
  bombChallenge: BombChallengeView | null;
  question: QuestionView | null;
  mathReview: MathReview | null;
  dialogue: DialogueView | null;
  bossIntro?: BossIntro;
  earthVictory?: EarthVictoryView;
  result: RunResult | null;
  events: GameEvent[];
}

export function isPilot(value: unknown): value is PilotId {
  return typeof value === 'string' && Object.hasOwn(PILOTS, value);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
