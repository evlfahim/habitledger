import type { CheckIn, Habit, HabitLedgerData, WeeklyReflection } from '../model/types.js';
import { addDays, todayKey } from '../model/dates.js';

/** Monday-Sunday ISO week range for a week key like '2026-W48'. */
export function weekRange(weekKey: string): { start: string; end: string } {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!m) throw new Error(`Invalid week key: ${weekKey}`);
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (week < 1 || week > 53) throw new Error(`Invalid week number: ${week}`);
  const jan1 = new Date(year, 0, 1);
  const dow = (jan1.getDay() + 6) % 7; // days since Monday (Mon=0)
  const week1Monday = new Date(year, 0, 1 - dow);
  const start = addDays(toKey(week1Monday), (week - 1) * 7);
  const end = addDays(start, 6);
  return { start, end };
}

function toKey(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
}

export interface HabitWeekStat {
  habitId: string;
  name: string;
  color: string;
  done: number;
  skipped: number;
  missed: number;
  /** done / daysElapsed (0 when no days elapsed). */
  completionRate: number;
}

export interface WeeklyReview {
  weekKey: string;
  start: string;
  end: string;
  /** Days elapsed in the week (capped at 7, and at today for the current week). */
  daysElapsed: number;
  totalPossible: number;
  done: number;
  skipped: number;
  missed: number;
  /** done / totalPossible. */
  completionRate: number;
  perHabit: HabitWeekStat[];
  bestHabitId: string | null;
  worstHabitId: string | null;
  reflection: WeeklyReflection | null;
}

function daysInRange(start: string, end: string): string[] {
  const out: string[] = [];
  let cur = start;
  while (cur <= end) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

export function weeklyReview(
  data: Pick<HabitLedgerData, 'habits' | 'checkIns' | 'reflections'>,
  weekKey: string,
  today: string = todayKey(),
): WeeklyReview {
  const { start, end } = weekRange(weekKey);
  const active = data.habits.filter((h: Habit) => !h.archived);
  const allDays = daysInRange(start, end);
  const elapsed = allDays.filter((d) => d <= today);
  const daysElapsed = elapsed.length;

  const byHabit = new Map<string, Map<string, CheckIn>>();
  for (const c of data.checkIns) {
    if (c.date < start || c.date > end) continue;
    if (!byHabit.has(c.habitId)) byHabit.set(c.habitId, new Map());
    byHabit.get(c.habitId)!.set(c.date, c); // last write wins
  }

  let done = 0, skipped = 0, missed = 0;
  const perHabit: HabitWeekStat[] = [];
  for (const h of active) {
    const map = byHabit.get(h.id);
    let d = 0, s = 0, m = 0;
    for (const day of elapsed) {
      const c = map?.get(day);
      if (c?.status === 'done') d++;
      else if (c?.status === 'skipped') s++;
      else m++;
    }
    done += d; skipped += s; missed += m;
    perHabit.push({
      habitId: h.id,
      name: h.name,
      color: h.color,
      done: d,
      skipped: s,
      missed: m,
      completionRate: daysElapsed === 0 ? 0 : d / daysElapsed,
    });
  }

  const totalPossible = active.length * daysElapsed;
  const completionRate = totalPossible === 0 ? 0 : done / totalPossible;

  let bestHabitId: string | null = null;
  let worstHabitId: string | null = null;
  if (perHabit.length > 0) {
    const sorted = [...perHabit].sort((a, b) => b.completionRate - a.completionRate);
    bestHabitId = sorted[0].habitId;
    worstHabitId = sorted[sorted.length - 1].habitId;
    if (perHabit.length === 1) worstHabitId = null;
  }

  const reflection = data.reflections.find((r) => r.weekKey === weekKey) ?? null;

  return {
    weekKey,
    start,
    end,
    daysElapsed,
    totalPossible,
    done,
    skipped,
    missed,
    completionRate,
    perHabit,
    bestHabitId,
    worstHabitId,
    reflection,
  };
}
