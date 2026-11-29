import type { Habit, CheckIn, Note, CalendarEvent, HabitLedgerData } from './types.js';
import { isValidDateKey } from './dates.js';

export function isValidHabit(h: unknown): h is Habit {
  if (typeof h !== 'object' || h === null) return false;
  const o = h as Record<string, unknown>;
  return (
    typeof o.id === 'string' && o.id.length > 0 &&
    typeof o.name === 'string' && o.name.trim().length > 0 &&
    typeof o.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.color) &&
    typeof o.createdAt === 'string' && !isNaN(Date.parse(o.createdAt)) &&
    typeof o.archived === 'boolean'
  );
}

export function isValidCheckIn(c: unknown): c is CheckIn {
  if (typeof c !== 'object' || c === null) return false;
  const o = c as Record<string, unknown>;
  return (
    typeof o.id === 'string' && o.id.length > 0 &&
    typeof o.habitId === 'string' && o.habitId.length > 0 &&
    isValidDateKey(o.date) &&
    (o.status === 'done' || o.status === 'skipped' || o.status === 'missed') &&
    (o.note === undefined || typeof o.note === 'string') &&
    (o.calendarEventId === undefined || typeof o.calendarEventId === 'string') &&
    (o.noteId === undefined || typeof o.noteId === 'string') &&
    typeof o.createdAt === 'string' && !isNaN(Date.parse(o.createdAt)) &&
    typeof o.updatedAt === 'string' && !isNaN(Date.parse(o.updatedAt))
  );
}

export function isValidNote(n: unknown): n is Note {
  if (typeof n !== 'object' || n === null) return false;
  const o = n as Record<string, unknown>;
  return (
    typeof o.id === 'string' && o.id.length > 0 &&
    typeof o.title === 'string' &&
    typeof o.body === 'string' &&
    typeof o.createdAt === 'string' && !isNaN(Date.parse(o.createdAt)) &&
    typeof o.updatedAt === 'string' && !isNaN(Date.parse(o.updatedAt))
  );
}

export function isValidCalendarEvent(e: unknown): e is CalendarEvent {
  if (typeof e !== 'object' || e === null) return false;
  const o = e as Record<string, unknown>;
  return (
    typeof o.id === 'string' && o.id.length > 0 &&
    typeof o.title === 'string' && o.title.trim().length > 0 &&
    isValidDateKey(o.date) &&
    (o.startTime === undefined || /^([01]\d|2[0-3]):[0-5]\d$/.test(o.startTime as string)) &&
    (o.endTime === undefined || /^([01]\d|2[0-3]):[0-5]\d$/.test(o.endTime as string)) &&
    (o.noteId === undefined || typeof o.noteId === 'string') &&
    typeof o.createdAt === 'string' && !isNaN(Date.parse(o.createdAt))
  );
}

export function validateData(d: unknown): d is HabitLedgerData {
  if (typeof d !== 'object' || d === null) return false;
  const o = d as Record<string, unknown>;
  return (
    o.version === 1 &&
    Array.isArray(o.habits) && o.habits.every(isValidHabit) &&
    Array.isArray(o.checkIns) && o.checkIns.every(isValidCheckIn) &&
    Array.isArray(o.notes) && o.notes.every(isValidNote) &&
    Array.isArray(o.events) && o.events.every(isValidCalendarEvent) &&
    Array.isArray(o.reflections) &&
    (o.reflections as unknown[]).every((r) => {
      if (typeof r !== 'object' || r === null) return false;
      const x = r as Record<string, unknown>;
      return typeof x.weekKey === 'string' && /^\d{4}-W\d{2}$/.test(x.weekKey) &&
        typeof x.text === 'string' &&
        typeof x.updatedAt === 'string' && !isNaN(Date.parse(x.updatedAt));
    })
  );
}

/** Referential integrity: every check-in/event link points at an existing record. */
export function checkReferentialIntegrity(d: HabitLedgerData): string[] {
  const errors: string[] = [];
  const habitIds = new Set(d.habits.map((h) => h.id));
  const noteIds = new Set(d.notes.map((n) => n.id));
  const eventIds = new Set(d.events.map((e) => e.id));
  for (const c of d.checkIns) {
    if (!habitIds.has(c.habitId)) errors.push(`check-in ${c.id}: unknown habit ${c.habitId}`);
    if (c.noteId && !noteIds.has(c.noteId)) errors.push(`check-in ${c.id}: unknown note ${c.noteId}`);
    if (c.calendarEventId && !eventIds.has(c.calendarEventId)) errors.push(`check-in ${c.id}: unknown event ${c.calendarEventId}`);
  }
  for (const e of d.events) {
    if (e.noteId && !noteIds.has(e.noteId)) errors.push(`event ${e.id}: unknown note ${e.noteId}`);
  }
  return errors;
}
