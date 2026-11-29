import { describe, it, expect } from 'vitest';

// Smoke test: the built library (dist/) must be importable from Node ESM,
// matching the README plugin-wrapping example.
describe('built dist (plugin-wrapping smoke test)', () => {
  it('imports and exposes the documented API', async () => {
    const lib = await import('../dist/index.js');
    for (const name of [
      'emptyData', 'currentStreak', 'bestStreak', 'perfectDays',
      'buildMonthGrid', 'monthCells', 'dayDetail', 'weeklyReview',
      'exportJSON', 'importJSON', 'exportCSV', 'importCSV', 'importCombinedCSV',
      'addEvent', 'addNote', 'linkCheckIn', 'linkEventNote', 'resolveCheckInLinks', 'eventsForDate',
    ]) {
      expect(typeof (lib as Record<string, unknown>)[name], name).toBe('function');
    }
  });

  it('runs the README example end-to-end', async () => {
    const {
      emptyData, currentStreak, bestStreak, perfectDays,
      buildMonthGrid, monthCells, dayDetail, weeklyReview,
      exportJSON, importJSON, exportCSV, importCSV, importCombinedCSV,
      addEvent, addNote, linkCheckIn, linkEventNote, resolveCheckInLinks, eventsForDate,
    } = await import('../dist/index.js');

    const data = emptyData();
    data.habits = [{ id: 'h1', name: 'Meditate', color: '#4f8cff', createdAt: '2026-11-01T00:00:00.000Z', archived: false }];
    data.checkIns = [{ id: 'c1', habitId: 'h1', date: '2026-11-29', status: 'done', createdAt: '2026-11-29T00:00:00.000Z', updatedAt: '2026-11-29T00:00:00.000Z' }];

    expect(currentStreak(data.checkIns, 'h1', '2026-11-29')).toBe(1);
    expect(bestStreak(data.checkIns, 'h1', '2026-11-29')).toBe(1);
    expect(perfectDays(data, '2026-11-29')).toBe(1);
    expect(buildMonthGrid(2026, 11).length).toBeGreaterThan(0);
    expect(monthCells(data, 2026, 11).length).toBeGreaterThan(0);
    expect(dayDetail(data, '2026-11-29').checkIns).toHaveLength(1);
    expect(weeklyReview(data, '2026-W48', '2026-11-29').weekKey).toBe('2026-W48');

    const restored = importJSON(exportJSON(data));
    expect(restored.habits).toHaveLength(1);
    const csv = exportCSV(data);
    expect(importCSV('checkIns', csv.checkIns)).toHaveLength(1);
    expect(importCombinedCSV(Object.entries(csv).map(([k, v]) => `# ${k}\n${v}`).join('\n')).habits).toHaveLength(1);

    const ev = addEvent(data, { id: 'e1', title: 'Standup', date: '2026-11-29', createdAt: '2026-11-29T00:00:00.000Z' });
    const note = addNote(data, { id: 'n1', title: 'Journal', body: 'felt good', createdAt: '2026-11-29T00:00:00.000Z', updatedAt: '2026-11-29T00:00:00.000Z' });
    linkCheckIn(data, 'c1', { calendarEventId: ev.id, noteId: note.id });
    linkEventNote(data, ev.id, note.id);
    const links = resolveCheckInLinks(data, data.checkIns[0]);
    expect(links.event?.id).toBe('e1');
    expect(links.note?.id).toBe('n1');
    expect(eventsForDate(data, '2026-11-29')).toHaveLength(1);
  });
});
