import type { CheckIn, CalendarEvent, Habit, HabitLedgerData, Note } from '../model/types.js';
import { addDays, toDateKey } from '../model/dates.js';

/** A single day cell in the monthly grid. */
export interface CalendarCell {
  date: string; // YYYY-MM-DD
  inMonth: boolean;
  total: number; // active habits
  done: number;
  skipped: number;
  missed: number;
  /** done / total, 0 when no active habits. */
  completionRate: number;
  hasCheckIns: boolean;
}

/**
 * Build the weeks of a month grid. Returns an array of weeks; each week is an
 * array of 7 date keys (Sunday-first). Days from adjacent months are included
 * so the grid is always a whole number of weeks.
 */
export function buildMonthGrid(year: number, month: number): string[][] {
  if (month < 1 || month > 12) throw new RangeError('month must be 1-12');
  const first = new Date(year, month - 1, 1);
  const start = addDays(toDateKey(first), -first.getDay());
  const last = new Date(year, month, 0);
  const end = addDays(toDateKey(last), 6 - last.getDay());
  const weeks: string[][] = [];
  let cursor = start;
  while (cursor <= end) {
    const week: string[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(cursor);
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

function activeHabits(data: Pick<HabitLedgerData, 'habits'>): Habit[] {
  return data.habits.filter((h) => !h.archived);
}

/** Per-day heatmap cells for a month (including adjacent-month padding days). */
export function monthCells(
  data: Pick<HabitLedgerData, 'habits' | 'checkIns'>,
  year: number,
  month: number,
): CalendarCell[] {
  const habits = activeHabits(data);
  const byDate = new Map<string, Map<string, CheckIn>>();
  for (const c of data.checkIns) {
    if (!byDate.has(c.date)) byDate.set(c.date, new Map());
    byDate.get(c.date)!.set(c.habitId, c); // last write wins
  }
  const grid = buildMonthGrid(year, month);
  const cells: CalendarCell[] = [];
  for (const week of grid) {
    for (const date of week) {
      const day = byDate.get(date);
      let done = 0, skipped = 0, missed = 0;
      for (const h of habits) {
        const c = day?.get(h.id);
        if (c?.status === 'done') done++;
        else if (c?.status === 'skipped') skipped++;
        else missed++; // missed or absent
      }
      const total = habits.length;
      cells.push({
        date,
        inMonth: date.slice(0, 7) === `${year}-${String(month).padStart(2, '0')}`,
        total,
        done,
        skipped,
        missed,
        completionRate: total === 0 ? 0 : done / total,
        hasCheckIns: !!day && day.size > 0,
      });
    }
  }
  return cells;
}

export interface DayDetail {
  date: string;
  checkIns: CheckIn[];
  events: CalendarEvent[];
  /** Notes linked from check-ins or events on this day. */
  notes: Note[];
  /** Free-text notes attached to check-ins. */
  checkInNotes: { habitId: string; text: string }[];
}

/** Per-cell detail: check-ins, linked events, linked notes and free-text notes. */
export function dayDetail(
  data: Pick<HabitLedgerData, 'checkIns' | 'events' | 'notes'>,
  date: string,
): DayDetail {
  const checkIns = data.checkIns.filter((c) => c.date === date);
  const events = data.events.filter((e) => e.date === date);
  const noteIds = new Set<string>();
  for (const c of checkIns) if (c.noteId) noteIds.add(c.noteId);
  for (const e of events) if (e.noteId) noteIds.add(e.noteId);
  const notes = data.notes.filter((n) => noteIds.has(n.id));
  const checkInNotes = checkIns
    .filter((c) => c.note && c.note.trim())
    .map((c) => ({ habitId: c.habitId, text: c.note!.trim() }));
  return { date, checkIns, events, notes, checkInNotes };
}
