import { describe, it, expect } from 'vitest';
import { weekRange, weeklyReview } from '../../src/review/review';
import type { Habit, CheckIn, WeeklyReflection } from '../../src/model/types';

const habit = (id: string, name = id): Habit => ({
  id, name, color: '#fff', createdAt: '2026-01-01T00:00:00.000Z', archived: false,
});
const ci = (habitId: string, date: string, status: 'done' | 'skipped' | 'missed'): CheckIn => ({
  id: `${habitId}-${date}`, habitId, date, status,
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('weekRange', () => {
  it('returns Monday-Sunday for a known week', () => {
    // 2026-W48: check via known date
    const { start, end } = weekRange('2026-W48');
    expect(start <= end).toBe(true);
    expect(new Date(start + 'T00:00:00').getDay()).toBe(1); // Monday
    expect(new Date(end + 'T00:00:00').getDay()).toBe(0); // Sunday
  });
  it('rejects invalid keys', () => {
    expect(() => weekRange('nope')).toThrow();
    expect(() => weekRange('2026-W99')).toThrow();
  });
});

describe('weeklyReview', () => {
  const habits = [habit('a', 'A'), habit('b', 'B')];
  const weekKey = '2026-W48';
  const { start, end } = weekRange(weekKey);

  it('aggregates completion for a full past week', () => {
    const checkIns = [
      ci('a', start, 'done'), ci('b', start, 'done'),
      ci('a', addOne(start), 'done'), ci('b', addOne(start), 'missed'),
    ];
    const r = weeklyReview({ habits, checkIns, reflections: [] }, weekKey, '2026-12-31');
    expect(r.daysElapsed).toBe(7);
    expect(r.totalPossible).toBe(14);
    expect(r.done).toBe(3);
    expect(r.completionRate).toBeCloseTo(3 / 14);
    expect(r.perHabit).toHaveLength(2);
    const a = r.perHabit.find((p) => p.habitId === 'a')!;
    expect(a.done).toBe(2);
    expect(r.bestHabitId).toBe('a');
    expect(r.worstHabitId).toBe('b');
  });

  it('caps daysElapsed at today for the current week', () => {
    const today = start; // only first day elapsed
    const checkIns = [ci('a', start, 'done')];
    const r = weeklyReview({ habits, checkIns, reflections: [] }, weekKey, today);
    expect(r.daysElapsed).toBe(1);
    expect(r.totalPossible).toBe(2);
    expect(r.done).toBe(1);
  });

  it('ignores archived habits and out-of-range check-ins', () => {
    const archived = [{ ...habit('a'), archived: true }, habit('b')];
    const checkIns = [ci('a', start, 'done'), ci('b', start, 'done'), ci('b', '1999-01-01', 'done')];
    const r = weeklyReview({ habits: archived, checkIns, reflections: [] }, weekKey, '2026-12-31');
    expect(r.perHabit).toHaveLength(1);
    expect(r.totalPossible).toBe(7);
    expect(r.done).toBe(1);
  });

  it('returns the reflection for the week', () => {
    const reflections: WeeklyReflection[] = [{ weekKey, text: 'great week', updatedAt: '2026-11-30T00:00:00.000Z' }];
    const r = weeklyReview({ habits, checkIns: [], reflections }, weekKey, '2026-12-31');
    expect(r.reflection?.text).toBe('great week');
  });

  it('handles empty data', () => {
    const r = weeklyReview({ habits: [], checkIns: [], reflections: [] }, weekKey, '2026-12-31');
    expect(r.completionRate).toBe(0);
    expect(r.bestHabitId).toBeNull();
    expect(r.worstHabitId).toBeNull();
  });
});

function addOne(key: string): string {
  const d = new Date(key + 'T00:00:00');
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
