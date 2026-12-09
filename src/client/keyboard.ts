import type { FlightMode, Steering } from '../shared/model.ts';
import type { Message } from './locale.ts';

interface Key {
  key: string;
  label?: Message;
  symbol?: string;
  shift?: boolean;
}

export const KEYBOARD_KEYS = {
  left: { key: 'ArrowLeft', label: 'Left arrow', symbol: '←' },
  right: { key: 'ArrowRight', label: 'Right arrow', symbol: '→' },
  up: { key: 'ArrowUp', label: 'Up arrow', symbol: '↑' },
  down: { key: 'ArrowDown', label: 'Down arrow', symbol: '↓' },
  a: { key: 'a' },
  d: { key: 'd' },
  w: { key: 'w' },
  s: { key: 's' },
  b: { key: 'b' },
  space: { key: ' ', label: 'Space' },
  enter: { key: 'Enter', label: 'Enter' },
  escape: { key: 'Escape', label: 'Esc' },
  tab: { key: 'Tab', label: 'Tab', shift: false },
  shiftTab: { key: 'Tab', label: 'Tab', shift: true },
} as const satisfies Record<string, Key>;

export type KeyboardKey = keyof typeof KEYBOARD_KEYS;
export const keyboardBindings = {
  steerLeft: ['left'],
  steerRight: ['right'],
  steerUp: ['up'],
  steerDown: ['down'],
  boost: ['w'],
  brake: ['s'],
  rollLeft: ['a'],
  rollRight: ['d'],
  blaster: ['space'],
  bomb: ['b'],
  submitMath: ['space', 'enter'],
  continue: ['space', 'enter'],
  confirm: ['enter'],
  activate: ['enter', 'space'],
  back: ['escape'],
  focusNext: ['tab'],
  focusPrevious: ['shiftTab'],
} as const satisfies Record<string, readonly KeyboardKey[]>;

export type KeyboardAction = keyof typeof keyboardBindings;
type Axis = readonly [negative: KeyboardAction, positive: KeyboardAction];
const horizontal: Axis = ['steerLeft', 'steerRight'];
const vertical: Axis = ['steerDown', 'steerUp'];
const roll: Axis = ['rollLeft', 'rollRight'];
export const launchNavigation = horizontal;

interface FlightBindings {
  readonly horizontal: Axis;
  readonly vertical: Axis;
  readonly roll?: Axis;
}

export const flightKeyboard: Readonly<Record<FlightMode, FlightBindings>> = {
  'math-tunnel': { horizontal, vertical, roll },
  'side-shooter': { horizontal, vertical },
  'magnetic-sprint': { horizontal, vertical: ['brake', 'boost'], roll },
};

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

export function bindingHeld(held: ReadonlySet<KeyboardKey>, action: KeyboardAction): boolean {
  return bindingKeys(action).some(key => held.has(key));
}

export function isSteeringKey(mode: FlightMode, key: KeyboardKey): boolean {
  const { horizontal, vertical, roll } = flightKeyboard[mode];
  return [...horizontal, ...vertical, ...(roll ?? [])].some(action => matchesBinding(key, action));
}

export function keyboardSteering(mode: FlightMode, held: ReadonlySet<KeyboardKey>): Steering | undefined {
  const { horizontal: [left, right], vertical: [down, up] } = flightKeyboard[mode];
  const lowX = bindingHeld(held, left);
  const highX = bindingHeld(held, right);
  const lowY = bindingHeld(held, down);
  const highY = bindingHeld(held, up);
  // Opposing keys still own the axes. A centered result must not fall through
  // to touch or gamepad input while those keys are held.
  if (lowX || highX || lowY || highY) return { x: Number(highX) - Number(lowX), y: Number(highY) - Number(lowY) };
}
