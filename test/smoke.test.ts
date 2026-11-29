import { describe, it, expect } from 'vitest';
import { greet, VERSION } from '../src/index';

describe('smoke', () => {
  it('greets', () => {
    expect(greet('HabitLedger')).toBe('Hello, HabitLedger!');
  });
  it('exposes a version', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
