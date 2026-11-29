// Verifies the README plugin-wrapping example against the built dist.
import {
  emptyData,
  currentStreak, bestStreak, perfectDays,
  buildMonthGrid, monthCells, dayDetail,
  weeklyReview,
  exportJSON, importJSON, exportCSV, importCSV, importCombinedCSV,
  addEvent, addNote, linkCheckIn, linkEventNote, resolveCheckInLinks, eventsForDate,
} from 'habitledger';

const data = emptyData();
data.habits = [{ id: 'h1', name: 'Meditate', color: '#4f8cff', createdAt: '2026-11-01T00:00:00.000Z', archived: false }];
data.checkIns = [{ id: 'c1', habitId: 'h1', date: '2026-11-29', status: 'done', createdAt: '2026-11-29T00:00:00.000Z', updatedAt: '2026-11-29T00:00:00.000Z' }];

// README example (corrected to actual signatures)
const streak = currentStreak(data.checkIns, 'h1', '2026-11-29');
const best = bestStreak(data.checkIns, 'h1', '2026-11-29');
const perfect = perfectDays(data, '2026-11-29');
const grid = buildMonthGrid(2026, 11);
const cells = monthCells(data, 2026, 11);
const detail = dayDetail(data, '2026-11-29');
const review = weeklyReview(data, '2026-W48', '2026-11-29');
const json = exportJSON(data);
const restored = importJSON(json);
const csv = exportCSV(data);
const csv2 = importCSV('checkIns', csv.checkIns);
const combined = importCombinedCSV(Object.entries(csv).map(([k, v]) => `# ${k}\n${v}`).join('\n'));
const ev = addEvent(data, { id: 'e1', title: 'Standup', date: '2026-11-29', createdAt: '2026-11-29T00:00:00.000Z' });
const note = addNote(data, { id: 'n1', title: 'Journal', body: 'felt good', createdAt: '2026-11-29T00:00:00.000Z', updatedAt: '2026-11-29T00:00:00.000Z' });
linkCheckIn(data, 'c1', { calendarEventId: ev.id, noteId: note.id });
linkEventNote(data, ev.id, note.id);
const links = resolveCheckInLinks(data, data.checkIns[0]);
const events = eventsForDate(data, '2026-11-29');

console.log('plugin-wrapping example OK:', {
  streak, best, perfect, gridWeeks: grid.length, cells: cells.length,
  detailCheckIns: detail.checkIns.length, reviewWeek: review.weekKey,
  restoredHabits: restored.habits.length, csvEntities: Object.keys(csv),
  csv2Rows: csv2.length, combinedHabits: combined.habits.length,
  linkedEvent: links.event?.id, linkedNote: links.note?.id, eventsOnDate: events.length,
});
