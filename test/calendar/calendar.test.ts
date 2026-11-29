import { describe, it, expect } from 'vitest';
import { buildMonthGrid, monthCells, dayDetail } from '../../src/calendar/calendar';
import type { HabitLedgerData } from '../../src/model/types';

const habit = (id: string, archived = false) => ({ id, name: id, color: '#fff', createdAt: '2026-01-01T00:00:00Z', archived });

function data(overrides: Partial<HabitLedgerData> = {}): HabitLedgerData {
  return { version: 1, habits: [], checkIns: [], notes: [], events: [], reflections: [], ...overrides };
}

describe('buildMonthGrid', () => {
  it('returns whole weeks covering the month', () => {
    const weeks = buildMonthGrid(2026, 11); // Nov 2026 starts Sunday
    expect(weeks.length).toBeGreaterThanOrEqual(4);
    for (const w of weeks) expect(w).toHaveLength(7);
    const flat = weeks.flat();
    expect(flat).toContain('2026-11-01');
    expect(flat).toContain('2026-11-30');
    expect(flat[0] <= '2026-11-01').toBe(true);
    expect(flat[flat.length - 1] >= '2026-11-30').toBe(true);
  });
  it('throws on invalid month', () => {
    expect(() => buildMonthGrid(2026, 0)).toThrow();
  });
});

describe('monthCells', () => {
  it('computes per-day counts and completion rate', () => {
    const d = data({
      habits: [habit('a'), habit('b')],
      checkIns: [
        { id: '1', habitId: 'a', date: '2026-11-10', status: 'done', createdAt: '', updatedAt: '' },
        { id: '2', habitId: 'b', date: '2026-11-10', status: 'skipped', createdAt: '', updatedAt: '' },
      ],
    });
    const cells = monthCells(d, 2026, 11);
    const cell = cells.find((c) => c.date === '2026-11-10')!;
    expect(cell.done).toBe(1);
    expect(cell.skipped).toBe(1);
    expect(cell.missed).toBe(0);
    expect(cell.completionRate).toBeCloseTo(0.5);
    expect(cell.inMonth).toBe(true);
  });
  it('marks adjacent-month days as not in month', () => {
    const cells = monthCells(data(), 2026, 10);
    const first = cells[0];
    expect(first.inMonth).toBe(false);
    expect(cells.find((c) => c.date === '2026-10-01')!.inMonth).toBe(true);
  });
  it('ignores archived habits', () => {
    const d = data({ habits: [habit('a', true)], checkIns: [] });
    const cell = monthCells(d, 2026, 11).find((c) => c.date === '2026-11-15')!;
    expect(cell.total).toBe(0);
    expect(cell.completionRate).toBe(0);
  });
});

describe('dayDetail', () => {
  it('collects check-ins, events, linked notes and free-text notes', () => {
    const d = data({
      checkIns: [
        { id: '1', habitId: 'a', date: '2026-11-10', status: 'done', note: 'felt good', noteId: 'n1', createdAt: '', updatedAt: '' },
      ],
      events: [{ id: 'e1', title: 'Gym', date: '2026-11-10', noteId: 'n2', createdAt: '' }],
      notes: [
        { id: 'n1', title: 'Note1', body: '', createdAt: '', updatedAt: '' },
        { id: 'n2', title: 'Note2', body: '', createdAt: '', updatedAt: '' },
        { id: 'n3', title: 'Other', body: '', createdAt: '', updatedAt: '' },
      ],
    });
    const detail = dayDetail(d, '2026-11-10');
    expect(detail.checkIns).toHaveLength(1);
    expect(detail.events).toHaveLength(1);
    expect(detail.notes.map((n) => n.id).sort()).toEqual(['n1', 'n2']);
    expect(detail.checkInNotes).toEqual([{ habitId: 'a', text: 'felt good' }]);
  });
});
