import { describe, it, expect } from 'vitest';
import { isValidHabit, isValidCheckIn, isValidNote, isValidCalendarEvent, validateData, checkReferentialIntegrity } from '../../src/model/validate';
import { emptyData } from '../../src/model/types';
import type { HabitLedgerData } from '../../src/model/types';

const habit = { id: 'h1', name: 'Run', color: '#4f8cff', createdAt: '2026-01-01T00:00:00.000Z', archived: false };
const checkIn = { id: 'c1', habitId: 'h1', date: '2026-11-29', status: 'done', createdAt: '2026-11-29T08:00:00.000Z', updatedAt: '2026-11-29T08:00:00.000Z' };
const note = { id: 'n1', title: 't', body: 'b', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
const event = { id: 'e1', title: 'Standup', date: '2026-11-29', startTime: '09:00', createdAt: '2026-01-01T00:00:00.000Z' };

describe('validators', () => {
  it('accepts valid records', () => {
    expect(isValidHabit(habit)).toBe(true);
    expect(isValidCheckIn(checkIn)).toBe(true);
    expect(isValidNote(note)).toBe(true);
    expect(isValidCalendarEvent(event)).toBe(true);
  });
  it('rejects invalid habits', () => {
    expect(isValidHabit({ ...habit, color: 'red' })).toBe(false);
    expect(isValidHabit({ ...habit, name: ' ' })).toBe(false);
    expect(isValidHabit({ ...habit, archived: 'no' })).toBe(false);
  });
  it('rejects invalid check-ins', () => {
    expect(isValidCheckIn({ ...checkIn, status: 'maybe' })).toBe(false);
    expect(isValidCheckIn({ ...checkIn, date: '2026-13-01' })).toBe(false);
    expect(isValidCheckIn({ ...checkIn, note: 42 })).toBe(false);
  });
  it('rejects invalid events', () => {
    expect(isValidCalendarEvent({ ...event, startTime: '25:00' })).toBe(false);
    expect(isValidCalendarEvent({ ...event, title: '' })).toBe(false);
  });
  it('validates whole data object', () => {
    const d: HabitLedgerData = { ...emptyData(), habits: [habit], checkIns: [checkIn], notes: [note], events: [event] };
    expect(validateData(d)).toBe(true);
    expect(validateData({ ...d, version: 2 })).toBe(false);
    expect(validateData({ ...d, habits: [{ ...habit, color: 'blue' }] })).toBe(false);
  });
  it('detects dangling references', () => {
    const d: HabitLedgerData = { ...emptyData(), habits: [habit], checkIns: [{ ...checkIn, noteId: 'ghost' }], notes: [], events: [{ ...event, noteId: 'ghost2' }] };
    const errs = checkReferentialIntegrity(d);
    expect(errs.some((e) => e.includes('ghost'))).toBe(true);
    expect(errs.some((e) => e.includes('ghost2'))).toBe(true);
  });
  it('passes clean data', () => {
    const d: HabitLedgerData = { ...emptyData(), habits: [habit], checkIns: [{ ...checkIn, noteId: 'n1', calendarEventId: 'e1' }], notes: [note], events: [event] };
    expect(checkReferentialIntegrity(d)).toEqual([]);
  });
});
