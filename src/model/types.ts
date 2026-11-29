/** Core data model for HabitLedger. All dates are local-timezone 'YYYY-MM-DD' keys. */

export type CheckInStatus = 'done' | 'skipped' | 'missed';

export interface Habit {
  id: string;
  name: string;
  /** Hex color used in heatmap/UI, e.g. '#4f8cff'. */
  color: string;
  createdAt: string; // ISO timestamp
  archived: boolean;
}

export interface CheckIn {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  status: CheckInStatus;
  /** Free-text note attached to this check-in. */
  note?: string;
  /** Link to a calendar event. */
  calendarEventId?: string;
  /** Link to a note. */
  noteId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  /** Optional local time 'HH:MM'. */
  startTime?: string;
  endTime?: string;
  /** Optional link to a note. */
  noteId?: string;
  createdAt: string;
}

export interface WeeklyReflection {
  /** ISO week key, e.g. '2026-W48'. */
  weekKey: string;
  text: string;
  updatedAt: string;
}

export interface HabitLedgerData {
  version: 1;
  habits: Habit[];
  checkIns: CheckIn[];
  notes: Note[];
  events: CalendarEvent[];
  reflections: WeeklyReflection[];
}

export function emptyData(): HabitLedgerData {
  return { version: 1, habits: [], checkIns: [], notes: [], events: [], reflections: [] };
}
