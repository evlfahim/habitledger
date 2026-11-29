import { describe, it, expect } from 'vitest';
import { exportJSON, importJSON, exportCSV, importCSV, importCSVAll, parseCSV } from '../../src/export';
import type { HabitLedgerData } from '../../src/model';

const sample: HabitLedgerData = {
  version: 1,
  habits: [
    { id: 'h1', name: 'Run, daily', color: '#4f8cff', createdAt: '2026-01-01T00:00:00.000Z', archived: false },
    { id: 'h2', name: 'Read "books"', color: '#ff8c4f', createdAt: '2026-01-02T00:00:00.000Z', archived: true },
  ],
  checkIns: [
    { id: 'c1', habitId: 'h1', date: '2026-11-28', status: 'done', note: 'felt great\nwith newline', calendarEventId: 'e1', noteId: 'n1', createdAt: '2026-11-28T08:00:00.000Z', updatedAt: '2026-11-28T08:00:00.000Z' },
    { id: 'c2', habitId: 'h2', date: '2026-11-28', status: 'skipped', createdAt: '2026-11-28T09:00:00.000Z', updatedAt: '2026-11-28T09:00:00.000Z' },
  ],
  notes: [
    { id: 'n1', title: 'Note, with comma', body: 'line1\nline2 "quoted"', createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-11-01T00:00:00.000Z' },
  ],
  events: [
    { id: 'e1', title: 'Gym', date: '2026-11-28', startTime: '07:30', endTime: '08:30', noteId: 'n1', createdAt: '2026-11-01T00:00:00.000Z' },
  ],
  reflections: [
    { weekKey: '2026-W48', text: 'good week,\nmostly', updatedAt: '2026-11-29T00:00:00.000Z' },
  ],
};

describe('JSON export/import', () => {
  it('round-trips data', () => {
    const json = exportJSON(sample);
    const back = importJSON(json);
    expect(back).toEqual(sample);
  });
  it('rejects invalid JSON', () => {
    expect(() => importJSON('not json')).toThrow();
  });
  it('rejects invalid data', () => {
    expect(() => importJSON('{"version":1}')).toThrow();
  });
});

describe('CSV export/import', () => {
  it('round-trips all entities', () => {
    const csv = exportCSV(sample);
    const back = importCSVAll(csv);
    expect(back).toEqual(sample);
  });
  it('parses quoted fields with commas, quotes and newlines', () => {
    const rows = parseCSV('a,b\n"x,y","say ""hi"""\n"line1\nline2",z');
    expect(rows).toEqual([['a', 'b'], ['x,y', 'say "hi"'], ['line1\nline2', 'z']]);
  });
  it('imports habits with archived flag', () => {
    const csv = exportCSV(sample);
    const habits = importCSV('habits', csv.habits);
    expect(habits[0].archived).toBe(false);
    expect(habits[1].archived).toBe(true);
    expect(habits[1].name).toBe('Read "books"');
  });
  it('handles empty entities', () => {
    const empty = { ...sample, habits: [], checkIns: [], notes: [], events: [], reflections: [] };
    const back = importCSVAll(exportCSV(empty));
    expect(back).toEqual(empty);
  });
});

import { importCombinedCSV } from '../../src/export';

describe('importCombinedCSV', () => {
  it('round-trips combined CSV export', () => {
    const d = {
      version: 1 as const,
      habits: [{ id: 'h1', name: 'Run', color: '#ffffff', createdAt: '2026-01-01T00:00:00Z', archived: false }],
      checkIns: [{ id: 'c1', habitId: 'h1', date: '2026-01-02', status: 'done' as const, createdAt: '2026-01-02T00:00:00Z', updatedAt: '2026-01-02T00:00:00Z' }],
      notes: [], events: [], reflections: [],
    };
    const csv = exportCSV(d);
    const combined = Object.entries(csv).map(([k, v]) => `# ${k}\n${v}`).join('\n');
    const back = importCombinedCSV(combined);
    expect(back.habits).toHaveLength(1);
    expect(back.checkIns).toHaveLength(1);
    expect(back.checkIns[0].status).toBe('done');
  });
});
