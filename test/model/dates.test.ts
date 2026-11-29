import { describe, it, expect } from 'vitest';
import { isValidDateKey, toDateKey, addDays, weekKeyOf, monthKeyOf, todayKey } from '../../src/model/dates';

describe('dates', () => {
  it('validates date keys', () => {
    expect(isValidDateKey('2026-11-29')).toBe(true);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('29-11-2026')).toBe(false);
    expect(isValidDateKey('2026-1-1')).toBe(false);
    expect(isValidDateKey(123)).toBe(false);
  });
  it('round-trips toDateKey', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  it('adds days across month boundary', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('computes ISO week keys', () => {
    expect(weekKeyOf('2026-01-01')).toBe('2026-W01');
    expect(weekKeyOf('2025-12-29')).toBe('2026-W01');
    expect(weekKeyOf('2026-11-29')).toMatch(/^2026-W\d{2}$/);
  });
  it('extracts month key', () => {
    expect(monthKeyOf('2026-11-29')).toBe('2026-11');
  });
  it('todayKey matches toDateKey', () => {
    expect(todayKey(new Date(2026, 5, 15))).toBe('2026-06-15');
  });
});
