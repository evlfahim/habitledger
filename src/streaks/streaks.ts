import type { CheckIn, Habit, HabitLedgerData } from '../model/types.js';
import { addDays, todayKey } from '../model/dates.js';

/**
 * Streak semantics (skip-safe):
 * - 'done' days count toward the streak.
 * - 'skipped' days are neutral: they neither extend nor break a streak.
 * - 'missed' days (or a day with no check-in) break the streak.
 * - For the current streak, a missing check-in today is treated as pending
 *   (does not break the streak); the count is computed from yesterday back.
 */

function statusMap(checkIns: CheckIn[], habitId: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const c of checkIns) {
    if (c.habitId !== habitId) continue;
    m.set(c.date, c.status); // last write wins
  }
  return m;
}

export function currentStreak(
  checkIns: CheckIn[],
  habitId: string,
  today: string = todayKey(),
): number {
  const map = statusMap(checkIns, habitId);
  let cursor = today;
  // Today pending: don't break, start from yesterday.
  if (!map.has(cursor)) cursor = addDays(cursor, -1);
  let streak = 0;
  // Safety bound: never look back more than 10 years.
  for (let i = 0; i < 3650; i++) {
    const status = map.get(cursor);
    if (status === 'done') {
      streak++;
      cursor = addDays(cursor, -1);
    } else if (status === 'skipped') {
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function bestStreak(
  checkIns: CheckIn[],
  habitId: string,
  today: string = todayKey(),
): number {
  const map = statusMap(checkIns, habitId);
  if (map.size === 0) return 0;
  let min = today;
  for (const d of map.keys()) if (d < min) min = d;
  let run = 0;
  let best = 0;
  let cursor = min;
  while (cursor <= today) {
    const status = map.get(cursor);
    if (status === 'done') {
      run++;
      if (run > best) best = run;
    } else if (status === 'skipped') {
      // neutral
    } else {
      run = 0;
    }
    cursor = addDays(cursor, 1);
  }
  return best;
}

/** Number of days (from earliest check-in to today) where every active habit was done. */
export function perfectDays(
  data: Pick<HabitLedgerData, 'habits' | 'checkIns'>,
  today: string = todayKey(),
): number {
  const active = data.habits.filter((h: Habit) => !h.archived);
  if (active.length === 0) return 0;
  const byDate = new Map<string, Map<string, string>>();
  for (const c of data.checkIns) {
    if (!byDate.has(c.date)) byDate.set(c.date, new Map());
    byDate.get(c.date)!.set(c.habitId, c.status);
  }
  let min = today;
  for (const d of byDate.keys()) if (d < min) min = d;
  let count = 0;
  let cursor = min;
  while (cursor <= today) {
    const day = byDate.get(cursor);
    const allDone = active.every((h) => day?.get(h.id) === 'done');
    if (allDone) count++;
    cursor = addDays(cursor, 1);
  }
  return count;
}
