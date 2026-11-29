import { describe, it, expect } from 'vitest';
import { emptyData, addEvent, addNote, linkCheckIn, linkEventNote, resolveCheckInLinks, eventsForDate } from '../../src';

function seed() {
  const d = emptyData();
  d.habits.push({ id: 'h1', name: 'Run', color: '#4f6df5', createdAt: '2026-01-01T00:00:00Z', archived: false });
  d.checkIns.push({ id: 'c1', habitId: 'h1', date: '2026-11-29', status: 'done', createdAt: '2026-11-29T00:00:00Z', updatedAt: '2026-11-29T00:00:00Z' });
  return d;
}

describe('links', () => {
  it('adds events and notes', () => {
    const d = seed();
    const ev = addEvent(d, { id: 'e1', title: 'Gym', date: '2026-11-29', startTime: '07:00', createdAt: '2026-11-29T00:00:00Z' });
    const n = addNote(d, { id: 'n1', title: 'Plan', body: 'body', createdAt: '2026-11-29T00:00:00Z', updatedAt: '2026-11-29T00:00:00Z' });
    expect(ev.title).toBe('Gym');
    expect(n.title).toBe('Plan');
    expect(d.events).toHaveLength(1);
    expect(d.notes).toHaveLength(1);
  });

  it('links check-in to event and note', () => {
    const d = seed();
    addEvent(d, { id: 'e1', title: 'Gym', date: '2026-11-29', createdAt: '2026-11-29T00:00:00Z' });
    addNote(d, { id: 'n1', title: 'Plan', body: '', createdAt: '2026-11-29T00:00:00Z', updatedAt: '2026-11-29T00:00:00Z' });
    linkCheckIn(d, 'c1', { calendarEventId: 'e1', noteId: 'n1' });
    const c = d.checkIns[0];
    expect(c.calendarEventId).toBe('e1');
    expect(c.noteId).toBe('n1');
    const r = resolveCheckInLinks(d, c);
    expect(r.event?.title).toBe('Gym');
    expect(r.note?.title).toBe('Plan');
  });

  it('clears links with null', () => {
    const d = seed();
    addEvent(d, { id: 'e1', title: 'Gym', date: '2026-11-29', createdAt: '2026-11-29T00:00:00Z' });
    linkCheckIn(d, 'c1', { calendarEventId: 'e1' });
    linkCheckIn(d, 'c1', { calendarEventId: null });
    expect(d.checkIns[0].calendarEventId).toBeUndefined();
  });

  it('rejects unknown link targets', () => {
    const d = seed();
    expect(() => linkCheckIn(d, 'c1', { calendarEventId: 'nope' })).toThrow();
    expect(() => linkCheckIn(d, 'c1', { noteId: 'nope' })).toThrow();
  });

  it('links event to note and sorts events by time', () => {
    const d = seed();
    addEvent(d, { id: 'e1', title: 'B', date: '2026-11-29', startTime: '10:00', createdAt: '2026-11-29T00:00:00Z' });
    addEvent(d, { id: 'e2', title: 'A', date: '2026-11-29', startTime: '07:00', createdAt: '2026-11-29T00:00:00Z' });
    addNote(d, { id: 'n1', title: 'N', body: '', createdAt: '2026-11-29T00:00:00Z', updatedAt: '2026-11-29T00:00:00Z' });
    linkEventNote(d, 'e1', 'n1');
    expect(d.events.find((e) => e.id === 'e1')?.noteId).toBe('n1');
    expect(eventsForDate(d, '2026-11-29').map((e) => e.id)).toEqual(['e2', 'e1']);
  });
});
