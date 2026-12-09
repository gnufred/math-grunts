import assert from 'node:assert/strict';

export function expectPresent<T>(value: T | null | undefined, message = 'Expected a value to be present'): T {
  assert.ok(value !== undefined && value !== null, message);
  return value;
}
