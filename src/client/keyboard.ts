import type { FlightMode, Steering, SteeringMode } from '../shared/model.ts';
import type { PlainMessageKey } from '../shared/i18n/translate.ts';
import { UPGRADE_CHOICES } from '../shared/upgrades.ts';
import type { UpgradeChoice } from '../shared/upgrades.ts';

interface Key {
  key: string;
  label?: PlainMessageKey;
  symbol?: string;
  shift?: boolean;
}

const numberTileKeys = {
  digit1: { key: '1' },
  digit2: { key: '2' },
  digit3: { key: '3' },
  digit4: { key: '4' },
  digit5: { key: '5' },
  digit6: { key: '6' },
  digit7: { key: '7' },
  digit8: { key: '8' },
  digit9: { key: '9' },
} as const;

export const KEYBOARD_KEYS = {
  ...numberTileKeys,
  digit0: { key: '0' },
  left: { key: 'ArrowLeft', label: 'key.arrowLeft', symbol: '←' },
  right: { key: 'ArrowRight', label: 'key.arrowRight', symbol: '→' },
  up: { key: 'ArrowUp', label: 'key.arrowUp', symbol: '↑' },
  down: { key: 'ArrowDown', label: 'key.arrowDown', symbol: '↓' },
  a: { key: 'a' },
  d: { key: 'd' },
  b: { key: 'b' },
  space: { key: ' ', label: 'key.space' },
  enter: { key: 'Enter', label: 'key.enter' },
  escape: { key: 'Escape', label: 'key.escape' },
  tab: { key: 'Tab', label: 'key.tab', shift: false },
  shiftTab: { key: 'Tab', label: 'key.tab', shift: true },
} as const satisfies Record<string, Key>;

export type KeyboardKey = keyof typeof KEYBOARD_KEYS;
export const UPGRADE_SHORTCUTS = {
  addition: 'digit1', subtraction: 'digit2', multiplication: 'digit3', division: 'digit4',
  compound: 'digit5', priority: 'digit6', bomb: 'digit7', skip: 'digit0',
} as const satisfies Record<UpgradeChoice, KeyboardKey>;

export function upgradeChoiceForKey(event: Pick<KeyboardEvent, 'key' | 'code'>): UpgradeChoice | undefined {
  return UPGRADE_CHOICES.find(choice => {
    const { key } = KEYBOARD_KEYS[UPGRADE_SHORTCUTS[choice]];
    return event.key === key || event.code === `Digit${key}`;
  });
}

export const keyboardBindings = {
  steerLeft: ['left'],
  steerRight: ['right'],
  steerUp: ['up'],
  steerDown: ['down'],
  rollLeft: ['a'],
  rollRight: ['d'],
  blaster: ['space'],
  bomb: ['b'],
  submitMath: ['space', 'enter'],
  numberTile: Object.keys(numberTileKeys) as (keyof typeof numberTileKeys)[],
  upgradeChoice: UPGRADE_CHOICES.map(choice => UPGRADE_SHORTCUTS[choice]),
  continue: ['space', 'enter'],
  confirm: ['enter'],
  activate: ['enter', 'space'],
  back: ['escape'],
  menuPrevious: ['up'],
  menuNext: ['down'],
  focusNext: ['tab'],
  focusPrevious: ['shiftTab'],
} as const satisfies Record<string, readonly KeyboardKey[]>;

export type KeyboardAction = keyof typeof keyboardBindings;
type Axis = readonly [negative: KeyboardAction, positive: KeyboardAction];
const horizontal: Axis = ['steerLeft', 'steerRight'];
const vertical: Axis = ['steerDown', 'steerUp'];
const roll: Axis = ['rollLeft', 'rollRight'];
export const gameMenuNavigation = ['menuPrevious', 'menuNext'] as const satisfies Axis;
export const launchNavigation = { levels: gameMenuNavigation, rooms: horizontal };
export const crewPilotNavigation = horizontal;

interface FlightBindings {
  readonly horizontal: Axis;
  readonly vertical?: Axis;
  readonly roll?: Axis;
}

export const flightKeyboard: Readonly<Record<SteeringMode, FlightBindings>> = {
  'math-tunnel': { horizontal, vertical, roll },
  'side-shooter': { horizontal, vertical },
  'magnetic-sprint': { horizontal, roll },
};

export function flightSteeringMode(mode: FlightMode): SteeringMode {
  return mode === 'fast-math' ? 'math-tunnel' : mode;
}

const keys = Object.entries<Key>(KEYBOARD_KEYS) as [KeyboardKey, Key][];

export function readKeyboardKey(event: Pick<KeyboardEvent, 'key' | 'shiftKey'>): KeyboardKey | undefined {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  return keys.find(([, binding]) => binding.key === key &&
    (binding.shift === undefined || binding.shift === event.shiftKey))?.[0];
}

export function bindingKeys(action: KeyboardAction): readonly KeyboardKey[] {
  return keyboardBindings[action];
}

export function matchesBinding(key: KeyboardKey, action: KeyboardAction): boolean {
  return bindingKeys(action).includes(key);
}

export function launchMenuDirection(key: KeyboardKey): Steering | undefined {
  const { levels: [up, down], rooms: [left, right] } = launchNavigation;
  const x = Number(matchesBinding(key, right)) - Number(matchesBinding(key, left));
  const y = Number(matchesBinding(key, up)) - Number(matchesBinding(key, down));
  if (x || y) return { x, y };
}

export function menuFocusStep(key: KeyboardKey): -1 | 1 | undefined {
  const [up, down] = gameMenuNavigation;
  if (matchesBinding(key, up) || matchesBinding(key, 'focusPrevious')) return -1;
  if (matchesBinding(key, down) || matchesBinding(key, 'focusNext')) return 1;
}

export function bindingHeld(held: ReadonlySet<KeyboardKey>, action: KeyboardAction): boolean {
  return bindingKeys(action).some(key => held.has(key));
}

export function isSteeringKey(mode: FlightMode, key: KeyboardKey): boolean {
  const { horizontal, vertical, roll } = flightKeyboard[flightSteeringMode(mode)];
  return [...horizontal, ...(vertical ?? []), ...(roll ?? [])].some(action => matchesBinding(key, action));
}

export function keyboardSteering(mode: SteeringMode, held: ReadonlySet<KeyboardKey>): Steering | undefined {
  const { horizontal: [left, right], vertical } = flightKeyboard[mode];
  const lowX = bindingHeld(held, left);
  const highX = bindingHeld(held, right);
  const lowY = vertical !== undefined && bindingHeld(held, vertical[0]);
  const highY = vertical !== undefined && bindingHeld(held, vertical[1]);
  // Opposing keys still own the axes. A centered result must not fall through
  // to touch or gamepad input while those keys are held.
  if (lowX || highX || lowY || highY) return { x: Number(highX) - Number(lowX), y: Number(highY) - Number(lowY) };
}
