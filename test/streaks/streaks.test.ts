import { describe, it, expect } from 'vitest';
import { currentStreak, bestStreak, perfectDays } from '../../src/streaks';
import type { CheckIn, Habit } from '../../src/model/types';

const TODAY = '2026-11-29';

function ci(habitId: string, date: string, status: 'done' | 'skipped' | 'missed'): CheckIn {
  return { id: `${habitId}-${date}`, habitId, date, status, createdAt: '', updatedAt: '' };
}

function habit(id: string, archived = false): Habit {
  return { id, name: id, color: '#fff', createdAt: '', archived };
}

describe('currentStreak', () => {
  it('counts consecutive done days ending today', () => {
    const list = [ci('h', '2026-11-27', 'done'), ci('h', '2026-11-28', 'done'), ci('h', '2026-11-29', 'done')];
    expect(currentStreak(list, 'h', TODAY)).toBe(3);
  });
  it('treats today as pending when missing', () => {
    const list = [ci('h', '2026-11-27', 'done'), ci('h', '2026-11-28', 'done')];
    expect(currentStreak(list, 'h', TODAY)).toBe(2);
  });
  it('skips skipped days without breaking', () => {
    const list = [ci('h', '2026-11-26', 'done'), ci('h', '2026-11-27', 'skipped'), ci('h', '2026-11-28', 'done')];
    expect(currentStreak(list, 'h', TODAY)).toBe(2);
  });
  it('breaks on missed', () => {
    const list = [ci('h', '2026-11-27', 'done'), ci('h', '2026-11-28', 'missed'), ci('h', '2026-11-29', 'done')];
    expect(currentStreak(list, 'h', TODAY)).toBe(1);
  });
  it('breaks on missing day', () => {
    const list = [ci('h', '2026-11-25', 'done'), ci('h', '2026-11-29', 'done')];
    expect(currentStreak(list, 'h', TODAY)).toBe(1);
  });
  it('returns 0 with no check-ins', () => {
    expect(currentStreak([], 'h', TODAY)).toBe(0);
  });
});

describe('bestStreak', () => {
  it('finds the longest run', () => {
    const list = [
      ci('h', '2026-11-01', 'done'), ci('h', '2026-11-02', 'done'), ci('h', '2026-11-03', 'done'),
      ci('h', '2026-11-04', 'missed'),
      ci('h', '2026-11-05', 'done'), ci('h', '2026-11-06', 'done'),
    ];
    expect(bestStreak(list, 'h', TODAY)).toBe(3);
  });
  it('skip-safe across gaps', () => {
    const list = [
      ci('h', '2026-11-01', 'done'), ci('h', '2026-11-02', 'skipped'), ci('h', '2026-11-03', 'done'),
    ];
    expect(bestStreak(list, 'h', TODAY)).toBe(2);
  });
  it('returns 0 with no check-ins', () => {
    expect(bestStreak([], 'h', TODAY)).toBe(0);
  });
});

describe('perfectDays', () => {
  it('counts days where all active habits are done', () => {
    const habits = [habit('a'), habit('b')];
    const checkIns = [
      ci('a', '2026-11-27', 'done'), ci('b', '2026-11-27', 'done'),
      ci('a', '2026-11-28', 'done'), ci('b', '2026-11-28', 'skipped'),
      ci('a', '2026-11-29', 'done'), ci('b', '2026-11-29', 'done'),
    ];
    expect(perfectDays({ habits, checkIns }, TODAY)).toBe(2);
  });
  it('ignores archived habits', () => {
    const habits = [habit('a'), habit('b', true)];
    const checkIns = [ci('a', '2026-11-29', 'done')];
    expect(perfectDays({ habits, checkIns }, TODAY)).toBe(1);
  });
  it('returns 0 with no active habits', () => {
    expect(perfectDays({ habits: [], checkIns: [] }, TODAY)).toBe(0);
  });
});
