# HabitLedger

**A local-first habit tracker that ties habits to your calendar and notes — every check-in can link to a calendar event and a note, so consistency becomes a story, not just a streak count.**

No accounts, no cloud, no paid services. Everything is stored locally and works offline.

![HabitLedger desktop](docs/screenshots/desktop.png)

![HabitLedger mobile](docs/screenshots/mobile.png)

## Why HabitLedger?

| | Generic habit apps | Obsidian-style plugins | Cloud-only trackers | HabitLedger |
|---|---|---|---|---|
| Streaks & checklists | ✅ | ✅ | ✅ | ✅ |
| Links habits to calendar events & notes | ❌ | ❌ | ❌ | ✅ |
| Works outside one app | ✅ | ❌ | ✅ | ✅ (core is a framework-agnostic library) |
| Local-first / your data | ❌ | ✅ | ❌ | ✅ |
| Weekly review & local export | ❌ | ❌ | ❌ | ✅ |

## Features

- Daily habit checklist with three-state toggle (done / skipped / missed)
- Current and best streaks per habit, plus a perfect-day counter
- Monthly calendar heatmap with per-cell counts and per-day detail
- Weekly review: completion rate, best/worst habits, free-text reflection
- Habits linked to calendar events and notes (bidirectional, stored as plain text)
- Local-first storage with one-click CSV/JSON export and import
- Dark/light themes (system-aware), keyboard shortcuts, offline-first PWA
- Framework-agnostic TypeScript core library (usable as a plugin)

## Requirements

- Node.js 20+ and npm

## Install & run

```bash
npm install
npm run dev        # start the local web UI (Vite dev server)
```

Then open the printed URL (usually http://localhost:5173).

Other scripts:

```bash
npm test           # run the Vitest suite (builds the core first)
npm run build      # type-check + build the core library to dist/
npm run preview    # preview the production UI build
```

To build the web UI for production:

```bash
npx vite build     # outputs to dist-ui/
```

## Tests

```bash
npm test
```

Runs the full Vitest suite (model, streaks, calendar, review, export, links, plus a dist smoke test). `npm run verify:plugin` additionally exercises the built library from a Node ESM script.

## How to export

In the web UI, open **Settings → Export / import** (or **Backup & restore**):

- **JSON export** — full backup of habits, check-ins, notes, events and reflections (validated on import).
- **CSV export** — per-entity CSV files (habits, checkIns, notes, events, reflections), plus a combined CSV with `# <entity>` sections.
- **Backup** — a timestamped JSON download; **Restore** loads a JSON backup back in (with validation and confirmation).

Programmatically, the core library exposes the same operations:

```ts
import { exportJSON, importJSON, exportCSV, importCombinedCSV } from 'habitledger';

const json = exportJSON(data);          // string
const restored = importJSON(json);      // validated HabitLedgerData
const csv = exportCSV(data);            // Record<Entity, string>
const data2 = importCombinedCSV(combinedCsvText);
```

## How to wrap the core as a plugin

The core logic lives in `src/` as a framework-agnostic TypeScript package (`habitledger`). It has no DOM or UI dependencies — the web UI in `src/ui/` is a thin shell over it.

```bash
npm run build      # emits dist/index.js + dist/index.d.ts
```

Then import it from your plugin (Obsidian plugin, browser extension, etc.):

```ts
import {
  emptyData,
  currentStreak, bestStreak, perfectDays,
  buildMonthGrid, monthCells, dayDetail,
  weeklyReview,
  exportJSON, importJSON, exportCSV, importCSV, importCombinedCSV,
  addEvent, addNote, linkCheckIn, linkEventNote, resolveCheckInLinks, eventsForDate,
} from 'habitledger';
```

Example — render a streak summary in a host panel:

```ts
import { currentStreak, bestStreak, perfectDays } from 'habitledger';

const streak = currentStreak(data.checkIns, habitId, today);
const best = bestStreak(data.checkIns, habitId, today);
const perfect = perfectDays(data, today);
```

A Node smoke script that exercises the example against the built dist is included at `scripts/verify-plugin.mjs` (run `npm run build && node scripts/verify-plugin.mjs`); `npm test` also runs a dist smoke test via `test/plugin-dist.test.ts`.

The library is pure functions over a `HabitLedgerData` object (see `src/model/types.ts`), so you can persist it wherever your host app keeps data (localStorage, SQLite, Obsidian vault, etc.) and render your own UI.

## Project layout

```
src/
  model/      data model, types, validation, date helpers
  streaks/    current/best streaks, perfect-day counter
  calendar/   monthly grid, heatmap cells, per-day detail
  review/     weekly review aggregation
  export/     JSON + CSV export/import
  links/      event/note/check-in links
  ui/         Vite + vanilla-TS web UI (localStorage persistence)
test/         Vitest suites mirroring src/
```

## Data & privacy

All data lives in your browser's localStorage (web UI) or in whatever storage you choose for the core library. Nothing is sent anywhere. Exports are plain JSON/CSV you own.

## License

ISC
