import type { CalendarEvent, CheckIn, HabitLedgerData, Note } from '../model/types.js';

/** Link/unlink helpers for check-ins <-> calendar events <-> notes. */

export function addEvent(
  data: HabitLedgerData,
  input: { id: string; title: string; date: string; startTime?: string; endTime?: string; noteId?: string; createdAt: string },
): CalendarEvent {
  const ev: CalendarEvent = {
    id: input.id,
    title: input.title.trim(),
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    noteId: input.noteId,
    createdAt: input.createdAt,
  };
  if (!ev.title) throw new Error('Event title is required');
  data.events.push(ev);
  return ev;
}

export function addNote(
  data: HabitLedgerData,
  input: { id: string; title: string; body: string; createdAt: string; updatedAt: string },
): Note {
  const note: Note = {
    id: input.id,
    title: input.title.trim(),
    body: input.body,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  };
  if (!note.title) throw new Error('Note title is required');
  data.notes.push(note);
  return note;
}

export function findCheckIn(data: HabitLedgerData, id: string): CheckIn | undefined {
  return data.checkIns.find((c) => c.id === id);
}

/** Link a check-in to an event and/or note. Pass null to clear a link. */
export function linkCheckIn(
  data: HabitLedgerData,
  checkInId: string,
  links: { calendarEventId?: string | null; noteId?: string | null },
): CheckIn {
  const c = findCheckIn(data, checkInId);
  if (!c) throw new Error(`Check-in ${checkInId} not found`);
  if (links.calendarEventId !== undefined) {
    if (links.calendarEventId === null) delete c.calendarEventId;
    else {
      if (!data.events.some((e) => e.id === links.calendarEventId)) throw new Error('Event not found');
      c.calendarEventId = links.calendarEventId;
    }
  }
  if (links.noteId !== undefined) {
    if (links.noteId === null) delete c.noteId;
    else {
      if (!data.notes.some((n) => n.id === links.noteId)) throw new Error('Note not found');
      c.noteId = links.noteId;
    }
  }
  c.updatedAt = new Date().toISOString();
  return c;
}

/** Link a calendar event to a note (or clear with null). */
export function linkEventNote(data: HabitLedgerData, eventId: string, noteId: string | null): CalendarEvent {
  const e = data.events.find((x) => x.id === eventId);
  if (!e) throw new Error(`Event ${eventId} not found`);
  if (noteId === null) delete e.noteId;
  else {
    if (!data.notes.some((n) => n.id === noteId)) throw new Error('Note not found');
    e.noteId = noteId;
  }
  return e;
}

/** Resolve the linked event and note for a check-in. */
export function resolveCheckInLinks(
  data: HabitLedgerData,
  checkIn: CheckIn,
): { event?: CalendarEvent; note?: Note } {
  return {
    event: checkIn.calendarEventId ? data.events.find((e) => e.id === checkIn.calendarEventId) : undefined,
    note: checkIn.noteId ? data.notes.find((n) => n.id === checkIn.noteId) : undefined,
  };
}

/** Events on a date, sorted by startTime. */
export function eventsForDate(data: HabitLedgerData, date: string): CalendarEvent[] {
  return data.events.filter((e) => e.date === date).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));
}
