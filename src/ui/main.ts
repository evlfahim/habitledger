import './styles.css';
import {
  emptyData, validateData, toDateKey, todayKey, addDays, weekKeyOf, monthKeyOf,
  currentStreak, bestStreak, perfectDays, buildMonthGrid, monthCells, dayDetail,
  weeklyReview, exportJSON, exportCSV, importJSON, importCSVAll, importCombinedCSV,
  addEvent, addNote, linkCheckIn, linkEventNote, eventsForDate, resolveCheckInLinks,
} from '../index';
import type { Habit, CheckIn, HabitLedgerData, CheckInStatus } from '../index';
import { loadData, saveData, clearData, uid, nowIso } from './store';

type Tab = 'today' | 'calendar' | 'review' | 'settings';

let data: HabitLedgerData = loadData();
let tab: Tab = 'today';
let calCursor = new Date(); // month being viewed
let selectedDate: string = todayKey();
let reviewWeek: string = weekKeyOf(todayKey());
function systemTheme(): 'light' | 'dark' {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
let theme: 'light' | 'dark' = (localStorage.getItem('habitledger.theme') as 'light' | 'dark') || systemTheme();
let helpOpen = false;
let online = typeof navigator === 'undefined' ? true : navigator.onLine;

const app = document.getElementById('app')!;

function persist() { saveData(data); }
function toast(msg: string) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t!.classList.remove('show'), 1800);
}
function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
function lastBackupLabel(): string {
  const t = localStorage.getItem('habitledger.lastBackup');
  if (!t) return 'never';
  const d = new Date(t);
  return isNaN(d.getTime()) ? 'never' : d.toLocaleString();
}
function activeHabits(): Habit[] { return data.habits.filter((h) => !h.archived); }
function checkInFor(habitId: string, date: string): CheckIn | undefined {
  const list = data.checkIns.filter((c) => c.habitId === habitId && c.date === date);
  return list[list.length - 1];
}
function setCheckIn(habitId: string, date: string, status: CheckInStatus) {
  const existing = data.checkIns.filter((c) => c.habitId === habitId && c.date === date);
  const keep = existing[existing.length - 1];
  data.checkIns = data.checkIns.filter((c) => !(c.habitId === habitId && c.date === date));
  const now = nowIso();
  data.checkIns.push({
    id: keep?.id ?? uid(),
    habitId, date, status,
    note: keep?.note, calendarEventId: keep?.calendarEventId, noteId: keep?.noteId,
    createdAt: keep?.createdAt ?? now, updatedAt: now,
  });
  persist(); render();
}
function toggleStatus(habitId: string, date: string) {
  const cur = checkInFor(habitId, date)?.status;
  const next: CheckInStatus = cur === 'done' ? 'skipped' : cur === 'skipped' ? 'missed' : 'done';
  setCheckIn(habitId, date, next);
}

function shiftWeek(key: string, delta: number): string {
  const m = /^(\d{4})-W(\d{2})$/.exec(key);
  if (!m) return key;
  const year = parseInt(m[1], 10); const week = parseInt(m[2], 10);
  const jan4 = new Date(year, 0, 4);
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (week - 1) * 7);
  monday.setDate(monday.getDate() + delta * 7);
  return weekKeyOf(toDateKey(monday));
}

/* ---------- Views ---------- */

function viewToday(): string {
  const today = todayKey();
  const habits = activeHabits();
  const perfect = perfectDays(data, today);
  const rows = habits.map((h) => {
    const cur = checkInFor(h.id, today);
    const curStreak = currentStreak(data.checkIns, h.id, today);
    const best = bestStreak(data.checkIns, h.id, today);
    const links = cur ? resolveCheckInLinks(data, cur) : {};
    const linkLine = links.event || links.note
      ? `<div class="muted small">${links.event ? '📅 ' + esc(links.event.title) : ''}${links.event && links.note ? ' · ' : ''}${links.note ? '📝 ' + esc(links.note.title) : ''}</div>`
      : '';
    return `<div class="habit-row">
      <span class="habit-dot" style="background:${esc(h.color)}"></span>
      <div class="habit-name">${esc(h.name)}<div class="muted small">🔥 ${curStreak} · best ${best}</div>${linkLine}</div>
      <div class="seg">
        <button data-act="set" data-habit="${h.id}" data-status="done" class="${cur?.status === 'done' ? 'on-done' : ''}">✓</button>
        <button data-act="set" data-habit="${h.id}" data-status="skipped" class="${cur?.status === 'skipped' ? 'on-skip' : ''}">–</button>
        <button data-act="set" data-habit="${h.id}" data-status="missed" class="${cur?.status === 'missed' ? 'on-miss' : ''}">✕</button>
      </div>
    </div>`;
  }).join('');
  return `
    <h2 class="view-title">Today · ${esc(today)}</h2>
    <div class="stat-grid">
      <div class="stat"><div class="n">${perfect}</div><div class="l">Perfect days</div></div>
      <div class="stat"><div class="n">${habits.length}</div><div class="l">Active habits</div></div>
      <div class="stat"><div class="n">${habits.filter((h) => checkInFor(h.id, today)?.status === 'done').length}/${habits.length}</div><div class="l">Done today</div></div>
    </div>
    ${habits.length === 0 ? '<div class="empty">No habits yet — add one in Settings.</div>' : rows}
    <div class="card">
      <h2 class="view-title">Add habit</h2>
      <div class="form-row">
        <input id="new-habit-name" placeholder="Habit name (e.g. Read 20 min)" />
        <input id="new-habit-color" type="color" value="#4f6df5" style="max-width:70px" />
        <button class="btn primary" data-act="add-habit">Add</button>
      </div>
    </div>`;
}

function viewCalendar(): string {
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth() + 1;
  const grid = buildMonthGrid(year, month);
  const cells = monthCells(data, year, month);
  const cellMap = new Map(cells.map((c) => [c.date, c]));
  const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = todayKey();
  const monthName = calCursor.toLocaleString(undefined, { month: 'long', year: 'numeric' });
  const weeks = grid.map((week) => week.map((d) => {
    const c = cellMap.get(d)!;
    const pct = Math.round(c.completionRate * 100);
    return `<div class="cal-cell ${c.inMonth ? '' : 'out'} ${d === today ? 'today' : ''} ${d === selectedDate ? 'sel' : ''}" data-act="pick-date" data-date="${d}">
      <div class="dnum">${Number(d.slice(8))}</div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="counts">${c.done}✓ ${c.skipped}– ${c.missed}✕</div>
    </div>`;
  }).join('')).join('');
  const detail = dayDetail(data, selectedDate);
  const habitName = (id: string) => data.habits.find((h) => h.id === id)?.name ?? id;
  const eventOptions = (selectedId?: string) => `<option value="">— no event —</option>` + data.events.map((e) => `<option value="${e.id}" ${e.id === selectedId ? 'selected' : ''}>${esc(e.date)} ${esc(e.title)}</option>`).join('');
  const noteOptions = (selectedId?: string) => `<option value="">— no note —</option>` + data.notes.map((n) => `<option value="${n.id}" ${n.id === selectedId ? 'selected' : ''}>${esc(n.title)}</option>`).join('');
  const detailHtml = `
    <div class="detail">
      <h2 class="view-title">${esc(selectedDate)}</h2>
      ${detail.checkIns.length === 0 ? '<div class="muted">No check-ins.</div>' : detail.checkIns.map((c) => `
        <div class="habit-row" style="flex-wrap:wrap">
          <span class="habit-dot" style="background:${esc(data.habits.find((h) => h.id === c.habitId)?.color ?? '#888')}"></span>
          <div class="habit-name">${esc(habitName(c.habitId))}<div class="muted small">${c.note ? esc(c.note) : '&nbsp;'}</div></div>
          <span class="tag ${c.status}">${c.status}</span>
          <select class="link-select" data-act="link-event" data-checkin="${c.id}">${eventOptions(c.calendarEventId)}</select>
          <select class="link-select" data-act="link-note" data-checkin="${c.id}">${noteOptions(c.noteId)}</select>
        </div>`).join('')}
      <h3 class="view-title" style="font-size:1rem;margin-top:14px">Events</h3>
      ${detail.events.length === 0 ? '<div class="muted small">No events.</div>' : detail.events.map((e) => `
        <div class="habit-row">
          <div class="habit-name">📅 ${esc(e.title)}<div class="muted small">${esc(e.startTime ?? '')}${e.endTime ? '–' + esc(e.endTime) : ''}</div></div>
          <select class="link-select" data-act="link-event-note" data-event="${e.id}">${noteOptions(e.noteId)}</select>
        </div>`).join('')}
      <div class="form-row" style="margin-top:8px">
        <input id="new-event-title" placeholder="New event title" />
        <input id="new-event-time" type="time" />
        <button class="btn" data-act="add-event">Add event</button>
      </div>
      <h3 class="view-title" style="font-size:1rem;margin-top:14px">Notes</h3>
      ${detail.notes.length === 0 ? '<div class="muted small">No linked notes.</div>' : detail.notes.map((n) => `
        <div class="habit-row"><div class="habit-name">📝 ${esc(n.title)}<div class="muted small">${esc(n.body.slice(0, 160))}</div></div></div>`).join('')}
      <div class="form-row" style="margin-top:8px">
        <input id="new-note-title" placeholder="New note title" />
        <input id="new-note-body" placeholder="Note body (optional)" />
        <button class="btn" data-act="add-note">Add note</button>
      </div>
    </div>`;
  return `
    <div class="card">
      <div class="form-row" style="align-items:center">
        <button class="btn" data-act="cal-prev">‹</button>
        <h2 class="view-title" style="flex:1;text-align:center;margin:0">${esc(monthName)}</h2>
        <button class="btn" data-act="cal-next">›</button>
      </div>
      <div class="cal-grid">${dows.map((d) => `<div class="cal-dow">${d}</div>`).join('')}${weeks}</div>
    </div>
    <div class="card">${detailHtml}</div>`;
}

function viewReview(): string {
  const r = weeklyReview(data, reviewWeek, todayKey());
  const pct = Math.round(r.completionRate * 100);
  const perHabit = r.perHabit.map((p) => {
    const isBest = p.habitId === r.bestHabitId;
    const isWorst = p.habitId === r.worstHabitId;
    return `<div class="habit-stat">
      <span class="habit-dot" style="background:${esc(p.color)}"></span>
      <div style="width:130px">${esc(p.name)} ${isBest ? '<span class="tag done">best</span>' : ''} ${isWorst ? '<span class="tag missed">worst</span>' : ''}</div>
      <div class="bar"><div style="width:${Math.round(p.completionRate * 100)}%;background:${esc(p.color)}"></div></div>
      <div class="muted small" style="width:90px;text-align:right">${p.done}✓ ${p.skipped}– ${p.missed}✕</div>
    </div>`;
  }).join('');
  return `
    <div class="card">
      <div class="form-row" style="align-items:center">
        <button class="btn" data-act="week-prev">‹</button>
        <h2 class="view-title" style="flex:1;text-align:center;margin:0">${esc(r.weekKey)}</h2>
        <button class="btn" data-act="week-next">›</button>
      </div>
      <div class="muted small" style="text-align:center">${esc(r.start)} → ${esc(r.end)} · ${r.daysElapsed} days elapsed</div>
      <div class="week-bar"><div style="width:${pct}%"></div></div>
      <div style="text-align:center;font-weight:800;font-size:1.4rem">${pct}%</div>
      <div class="muted small" style="text-align:center">${r.done} done · ${r.skipped} skipped · ${r.missed} missed · ${r.totalPossible} possible</div>
    </div>
    <div class="card">
      <h2 class="view-title">Per-habit</h2>
      ${r.perHabit.length === 0 ? '<div class="empty">No active habits.</div>' : perHabit}
    </div>
    <div class="card">
      <h2 class="view-title">Weekly reflection</h2>
      <textarea id="reflection" placeholder="How did the week go?">${esc(r.reflection?.text ?? '')}</textarea>
      <button class="btn primary" data-act="save-reflection" style="margin-top:10px">Save reflection</button>
    </div>`;
}

function viewSettings(): string {
  const habits = data.habits;
  const rows = habits.map((h) => `
    <div class="habit-row">
      <span class="habit-dot" style="background:${esc(h.color)}"></span>
      <div class="habit-name">${esc(h.name)} ${h.archived ? '<span class="tag">archived</span>' : ''}</div>
      <button class="btn" data-act="toggle-archive" data-habit="${h.id}">${h.archived ? 'Restore' : 'Archive'}</button>
      <button class="btn danger" data-act="delete-habit" data-habit="${h.id}">✕</button>
    </div>`).join('');
  return `
    <h2 class="view-title">Settings</h2>
    <div class="card">
      <h2 class="view-title">Appearance</h2>
      <div class="form-row">
        <button class="btn ${theme === 'light' ? 'primary' : ''}" data-act="theme" data-theme="light">Light</button>
        <button class="btn ${theme === 'dark' ? 'primary' : ''}" data-act="theme" data-theme="dark">Dark</button>
      </div>
    </div>
    <div class="card">
      <h2 class="view-title">Habits</h2>
      ${habits.length === 0 ? '<div class="empty">No habits yet.</div>' : rows}
    </div>
    <div class="card">
      <h2 class="view-title">Backup &amp; restore</h2>
      <div class="muted small">A backup is a single JSON file containing every habit, check-in, note, event and reflection. Restore replaces current data after validation.</div>
      <div class="form-row">
        <button class="btn primary" data-act="backup">Download backup (JSON)</button>
        <button class="btn" data-act="restore">Restore from backup…</button>
      </div>
      <input type="file" id="restore-file" accept=".json" style="display:none" />
      <div class="muted small">Last backup: <span id="last-backup">${lastBackupLabel()}</span></div>
    </div>
    <div class="card">
      <h2 class="view-title">Export / import</h2>
      <div class="form-row">
        <button class="btn" data-act="export-json">Export JSON</button>
        <button class="btn" data-act="export-csv">Export CSV</button>
        <button class="btn" data-act="import-json">Import JSON / CSV</button>
        <button class="btn danger" data-act="reset">Reset all data</button>
      </div>
      <input type="file" id="import-file" accept=".json,.csv" style="display:none" />
      <div class="muted small">Import replaces current data (validated). CSV import expects the combined export format.</div>
    </div>
    <div class="card">
      <h2 class="view-title">Keyboard shortcuts</h2>
      <div class="muted small">1-4 tabs · ←/→ month/week · t theme · ? help · Esc close</div>
    </div>`;
}

function helpOverlay(): string {
  return `<div class="help-overlay" data-act="help-close">
    <div class="help-card" onclick="event.stopPropagation()">
      <h2 class="view-title">Keyboard shortcuts</h2>
      <table class="help-table">
        <tr><td><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd></td><td>Switch tabs (Today / Calendar / Review / Settings)</td></tr>
        <tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Previous / next month (Calendar) or week (Review)</td></tr>
        <tr><td><kbd>t</kbd></td><td>Toggle light / dark theme</td></tr>
        <tr><td><kbd>?</kbd></td><td>Toggle this help</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>Close help</td></tr>
      </table>
      <button class="btn primary" data-act="help-close">Close</button>
    </div>
  </div>`;
}

/* ---------- Render ---------- */

function render() {
  document.documentElement.setAttribute('data-theme', theme);
  const tabs: { id: Tab; label: string }[] = [
    { id: 'today', label: 'Today' }, { id: 'calendar', label: 'Calendar' },
    { id: 'review', label: 'Review' }, { id: 'settings', label: 'Settings' },
  ];
  const body = tab === 'today' ? viewToday() : tab === 'calendar' ? viewCalendar() : tab === 'review' ? viewReview() : viewSettings();
  app.innerHTML = `
    <header class="top">
      <div class="logo">Habit<span>Ledger</span></div>
      <nav class="tabs">${tabs.map((t) => `<button class="${tab === t.id ? 'active' : ''}" data-act="tab" data-tab="${t.id}">${t.label}</button>`).join('')}</nav>
      <div class="top-right">
        <span class="net-badge ${online ? 'online' : 'offline'}" title="${online ? 'Online' : 'Offline — working from cache'}">${online ? '● online' : '● offline'}</span>
        <button class="btn small" data-act="help" title="Keyboard shortcuts (?)">?</button>
      </div>
    </header>
    ${helpOpen ? helpOverlay() : ''}
    ${body}`;
}

/* ---------- Actions ---------- */

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function handleClick(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
  if (!el) return;
  const act = el.dataset.act!;
  switch (act) {
    case 'tab': tab = el.dataset.tab as Tab; render(); break;
    case 'help': helpOpen = !helpOpen; render(); break;
    case 'help-close': helpOpen = false; render(); break;
    case 'set': setCheckIn(el.dataset.habit!, todayKey(), el.dataset.status as CheckInStatus); break;
    case 'add-habit': {
      const name = (document.getElementById('new-habit-name') as HTMLInputElement).value.trim();
      const color = (document.getElementById('new-habit-color') as HTMLInputElement).value;
      if (!name) { toast('Enter a habit name'); return; }
      data.habits.push({ id: uid(), name, color, createdAt: nowIso(), archived: false });
      persist(); render(); toast('Habit added');
      break;
    }
    case 'pick-date': selectedDate = el.dataset.date!; render(); break;
    case 'add-event': {
      const title = (document.getElementById('new-event-title') as HTMLInputElement).value.trim();
      const startTime = (document.getElementById('new-event-time') as HTMLInputElement).value || undefined;
      if (!title) { toast('Enter an event title'); return; }
      addEvent(data, { id: uid(), title, date: selectedDate, startTime, createdAt: nowIso() });
      persist(); render(); toast('Event added'); break;
    }
    case 'add-note': {
      const title = (document.getElementById('new-note-title') as HTMLInputElement).value.trim();
      const body = (document.getElementById('new-note-body') as HTMLInputElement).value.trim();
      if (!title) { toast('Enter a note title'); return; }
      addNote(data, { id: uid(), title, body, createdAt: nowIso(), updatedAt: nowIso() });
      persist(); render(); toast('Note added'); break;
    }
    case 'cal-prev': calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1); render(); break;
    case 'cal-next': calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1); render(); break;
    case 'week-prev': {
      const [y, w] = reviewWeek.split('-W').map(Number);
      const jan1 = new Date(y, 0, 1);
      const dow = (jan1.getDay() + 6) % 7;
      const week1 = new Date(y, 0, 1 - dow + (w - 1) * 7);
      const newStart = addDays(toDateKey(week1), -7);
      reviewWeek = weekKeyOf(newStart); render(); break;
    }
    case 'week-next': {
      const [y, w] = reviewWeek.split('-W').map(Number);
      const jan1 = new Date(y, 0, 1);
      const dow = (jan1.getDay() + 6) % 7;
      const week1 = new Date(y, 0, 1 - dow + (w - 1) * 7);
      const newStart = addDays(toDateKey(week1), 7);
      reviewWeek = weekKeyOf(newStart); render(); break;
    }
    case 'save-reflection': {
      const text = (document.getElementById('reflection') as HTMLTextAreaElement).value;
      const existing = data.reflections.find((r) => r.weekKey === reviewWeek);
      if (existing) { existing.text = text; existing.updatedAt = nowIso(); }
      else data.reflections.push({ weekKey: reviewWeek, text, updatedAt: nowIso() });
      persist(); toast('Reflection saved'); render(); break;
    }
    case 'toggle-archive': {
      const h = data.habits.find((x) => x.id === el.dataset.habit);
      if (h) { h.archived = !h.archived; persist(); render(); }
      break;
    }
    case 'delete-habit': {
      const id = el.dataset.habit!;
      data.habits = data.habits.filter((h) => h.id !== id);
      data.checkIns = data.checkIns.filter((c) => c.habitId !== id);
      persist(); render(); toast('Habit deleted'); break;
    }
    case 'theme': theme = el.dataset.theme as 'light' | 'dark'; localStorage.setItem('habitledger.theme', theme); render(); break;
    case 'backup': {
      download(`habitledger-backup-${todayKey()}.json`, exportJSON(data), 'application/json');
      localStorage.setItem('habitledger.lastBackup', new Date().toISOString());
      toast('Backup downloaded'); render(); break;
    }
    case 'restore': (document.getElementById('restore-file') as HTMLInputElement).click(); break;
    case 'export-json': download(`habitledger-${todayKey()}.json`, exportJSON(data), 'application/json'); toast('JSON exported'); break;
    case 'export-csv': {
      const csv = exportCSV(data);
      const combined = Object.entries(csv).map(([k, v]) => `# ${k}\n${v}`).join('\n');
      download(`habitledger-${todayKey()}.csv`, combined, 'text/csv'); toast('CSV exported'); break;
    }
    case 'import-json': (document.getElementById('import-file') as HTMLInputElement).click(); break;
    case 'reset': {
      if (confirm('Delete ALL HabitLedger data? This cannot be undone.')) {
        data = emptyData(); clearData(); persist(); render(); toast('Data reset');
      }
      break;
    }
  }
}

function handleKey(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement).tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === '1') { tab = 'today'; render(); }
  else if (e.key === '2') { tab = 'calendar'; render(); }
  else if (e.key === '3') { tab = 'review'; render(); }
  else if (e.key === '4') { tab = 'settings'; render(); }
  else if (e.key === 't' || e.key === 'T') { theme = theme === 'light' ? 'dark' : 'light'; localStorage.setItem('habitledger.theme', theme); render(); }
  else if (e.key === 'ArrowLeft' && tab === 'calendar') { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1); render(); }
  else if (e.key === 'ArrowRight' && tab === 'calendar') { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1); render(); }
  else if (e.key === 'ArrowLeft' && tab === 'review') { reviewWeek = shiftWeek(reviewWeek, -1); render(); }
  else if (e.key === 'ArrowRight' && tab === 'review') { reviewWeek = shiftWeek(reviewWeek, 1); render(); }
  else if (e.key === '?') { helpOpen = !helpOpen; render(); }
  else if (e.key === 'Escape' && helpOpen) { helpOpen = false; render(); }
}

document.addEventListener('click', handleClick);
document.addEventListener('keydown', handleKey);
document.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  if (input.classList?.contains('link-select')) {
    const act = input.dataset.act!;
    const val = input.value || null;
    try {
      if (act === 'link-event') linkCheckIn(data, input.dataset.checkin!, { calendarEventId: val });
      else if (act === 'link-note') linkCheckIn(data, input.dataset.checkin!, { noteId: val });
      else if (act === 'link-event-note') linkEventNote(data, input.dataset.event!, val);
      persist(); render();
    } catch (err) { toast((err as Error).message); }
    return;
  }
  if (input.id === 'restore-file') {
    const file = input.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result);
        const parsed = importJSON(text);
        if (!confirm('Restore this backup? Current data will be replaced.')) { input.value=''; return; }
        data = parsed; persist(); render(); toast('Backup restored');
      } catch (err) { toast(`Restore failed: ${(err as Error).message}`); }
      input.value = '';
    };
    reader.readAsText(file);
    return;
  }
  if (input.id !== 'import-file' || !input.files?.[0]) return;
  const file = input.files[0];
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result);
      if (file.name.endsWith('.json')) {
        data = importJSON(text);
      } else {
        data = importCombinedCSV(text);
      }
      persist(); render(); toast('Import successful');
    } catch (err) {
      toast(`Import failed: ${(err as Error).message}`);
    }
    input.value = '';
  };
  reader.readAsText(file);
});

window.addEventListener('online', () => { online = true; render(); });
window.addEventListener('offline', () => { online = false; render(); });
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

render();
