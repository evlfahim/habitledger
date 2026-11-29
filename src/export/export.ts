import type { Habit, CheckIn, Note, CalendarEvent, WeeklyReflection, HabitLedgerData } from '../model/types.js';
import { validateData } from '../model/validate.js';

export type Entity = 'habits' | 'checkIns' | 'notes' | 'events' | 'reflections';

/* ---------- CSV helpers ---------- */

function csvEscape(value: unknown): string {
  if (value === undefined || value === null) return '';
  const s = String(value);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function csvRow(cells: readonly unknown[]): string {
  return cells.map(csvEscape).join(',');
}

/** Parse a CSV string into rows of string cells (handles quoted fields, embedded newlines). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  const pushField = () => { row.push(field); field = ''; };
  const pushRow = () => { pushField(); rows.push(row); row = []; };
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += ch; i++; continue;
    }
    if (ch === '"') { inQuotes = true; i++; continue; }
    if (ch === ',') { pushField(); i++; continue; }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      pushRow(); i++; continue;
    }
    field += ch; i++;
  }
  if (field.length > 0 || row.length > 0) pushRow();
  // drop trailing empty row
  if (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
  return rows;
}

/* ---------- JSON ---------- */

export function exportJSON(data: HabitLedgerData): string {
  return JSON.stringify(data, null, 2);
}

export function importJSON(text: string): HabitLedgerData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error(`Invalid JSON: ${(e as Error).message}`);
  }
  if (!validateData(parsed)) throw new Error('Invalid HabitLedger data: failed validation');
  return parsed;
}

/* ---------- CSV per entity ---------- */

const HABIT_COLS = ['id', 'name', 'color', 'createdAt', 'archived'] as const;
const CHECKIN_COLS = ['id', 'habitId', 'date', 'status', 'note', 'calendarEventId', 'noteId', 'createdAt', 'updatedAt'] as const;
const NOTE_COLS = ['id', 'title', 'body', 'createdAt', 'updatedAt'] as const;
const EVENT_COLS = ['id', 'title', 'date', 'startTime', 'endTime', 'noteId', 'createdAt'] as const;
const REFLECTION_COLS = ['weekKey', 'text', 'updatedAt'] as const;

export function exportCSV(data: HabitLedgerData): Record<Entity, string> {
  return {
    habits: toCSV(HABIT_COLS, data.habits.map((h) => [h.id, h.name, h.color, h.createdAt, h.archived ? 'true' : 'false'])),
    checkIns: toCSV(CHECKIN_COLS, data.checkIns.map((c) => [c.id, c.habitId, c.date, c.status, c.note ?? '', c.calendarEventId ?? '', c.noteId ?? '', c.createdAt, c.updatedAt])),
    notes: toCSV(NOTE_COLS, data.notes.map((n) => [n.id, n.title, n.body, n.createdAt, n.updatedAt])),
    events: toCSV(EVENT_COLS, data.events.map((e) => [e.id, e.title, e.date, e.startTime ?? '', e.endTime ?? '', e.noteId ?? '', e.createdAt])),
    reflections: toCSV(REFLECTION_COLS, data.reflections.map((r) => [r.weekKey, r.text, r.updatedAt])),
  };
}

function toCSV(cols: readonly string[], rows: unknown[][]): string {
  return [csvRow(cols), ...rows.map(csvRow)].join('\n') + (rows.length ? '\n' : '');
}

function rowsFromCSV(text: string): { header: string[]; rows: string[][] } {
  const parsed = parseCSV(text);
  if (parsed.length === 0) return { header: [], rows: [] };
  return { header: parsed[0], rows: parsed.slice(1) };
}

function cell(row: string[], header: string[], col: string): string {
  const idx = header.indexOf(col);
  if (idx < 0) return '';
  return row[idx] ?? '';
}

export function importCSV(entity: 'habits', text: string): Habit[];
export function importCSV(entity: 'checkIns', text: string): CheckIn[];
export function importCSV(entity: 'notes', text: string): Note[];
export function importCSV(entity: 'events', text: string): CalendarEvent[];
export function importCSV(entity: 'reflections', text: string): WeeklyReflection[];
export function importCSV(entity: Entity, text: string): unknown[] {
  const { header, rows } = rowsFromCSV(text);
  switch (entity) {
    case 'habits':
      return rows.filter((r) => r.some((c) => c !== '')).map((r) => ({
        id: cell(r, header, 'id'),
        name: cell(r, header, 'name'),
        color: cell(r, header, 'color'),
        createdAt: cell(r, header, 'createdAt'),
        archived: cell(r, header, 'archived') === 'true',
      }));
    case 'checkIns':
      return rows.filter((r) => r.some((c) => c !== '')).map((r) => {
        const c: CheckIn = {
          id: cell(r, header, 'id'),
          habitId: cell(r, header, 'habitId'),
          date: cell(r, header, 'date'),
          status: cell(r, header, 'status') as CheckIn['status'],
          createdAt: cell(r, header, 'createdAt'),
          updatedAt: cell(r, header, 'updatedAt'),
        };
        const note = cell(r, header, 'note'); if (note) c.note = note;
        const ev = cell(r, header, 'calendarEventId'); if (ev) c.calendarEventId = ev;
        const nt = cell(r, header, 'noteId'); if (nt) c.noteId = nt;
        return c;
      });
    case 'notes':
      return rows.filter((r) => r.some((c) => c !== '')).map((r) => ({
        id: cell(r, header, 'id'),
        title: cell(r, header, 'title'),
        body: cell(r, header, 'body'),
        createdAt: cell(r, header, 'createdAt'),
        updatedAt: cell(r, header, 'updatedAt'),
      }));
    case 'events':
      return rows.filter((r) => r.some((c) => c !== '')).map((r) => {
        const e: CalendarEvent = {
          id: cell(r, header, 'id'),
          title: cell(r, header, 'title'),
          date: cell(r, header, 'date'),
          createdAt: cell(r, header, 'createdAt'),
        };
        const st = cell(r, header, 'startTime'); if (st) e.startTime = st;
        const et = cell(r, header, 'endTime'); if (et) e.endTime = et;
        const nt = cell(r, header, 'noteId'); if (nt) e.noteId = nt;
        return e;
      });
    case 'reflections':
      return rows.filter((r) => r.some((c) => c !== '')).map((r) => ({
        weekKey: cell(r, header, 'weekKey'),
        text: cell(r, header, 'text'),
        updatedAt: cell(r, header, 'updatedAt'),
      }));
  }
}

/** Full CSV round-trip: export then re-import all entities. */
export function importCSVAll(csv: Record<Entity, string>): HabitLedgerData {
  return {
    version: 1,
    habits: importCSV('habits', csv.habits),
    checkIns: importCSV('checkIns', csv.checkIns),
    notes: importCSV('notes', csv.notes),
    events: importCSV('events', csv.events),
    reflections: importCSV('reflections', csv.reflections),
  };
}

/** Parse a combined CSV export (sections introduced by `# <entity>` lines) back into data. */
export function importCombinedCSV(text: string): HabitLedgerData {
  const sections: Record<string, string[]> = {};
  let current: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^#\s*(\w+)\s*$/);
    if (m) { current = m[1]; sections[current] = []; continue; }
    if (current) sections[current].push(line);
  }
  const csv: Record<Entity, string> = { habits: '', checkIns: '', notes: '', events: '', reflections: '' };
  for (const key of Object.keys(csv) as Entity[]) {
    csv[key] = (sections[key] ?? []).join('\n');
  }
  const data = importCSVAll(csv);
  if (!validateData(data)) throw new Error('Invalid CSV data: failed validation');
  return data;
}
