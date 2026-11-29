# HabitLedger

> A local-first habit tracker that ties habits to your calendar and notes — every check-in can link to a calendar event and a note, so consistency becomes a story, not just a streak count.

Task: HabitLedger: offline habit tracker with streaks, weekly review and local export; better than generic habit apps by tying habits to calendar and notes #productivity #web #desktop _(idea from Jarvis)_

## Why it is better than what exists
- Generic habit apps that track streaks but never connect them to calendar or notes
- Obsidian-style plugins that only work inside one app
- Cloud-only trackers that lock your data away
- Apps with no weekly review or local export

## Features
- Daily habit checklist with three-state toggle (done / skipped / missed)
- Current and best streaks per habit, plus perfect-day counter
- Monthly calendar heatmap with per-cell notes and linked calendar events
- Weekly review view: completion rate, best/worst habits, and a free-text weekly reflection
- Habits linked to calendar events and notes (bidirectional links, stored as plain text)
- Local-first storage (SQLite or JSON file) with one-click CSV/JSON export and import
- Dark/light themes, keyboard shortcuts, offline-first, no accounts
- Core logic as a framework-agnostic TypeScript library so it can be wrapped as a plugin

## Stack
TypeScript + Node (core logic library) with a local web UI (Vite + vanilla/React) and SQLite or JSON file storage; no paid services, runs offline

## Becoming a plugin
Core logic lives in a framework-agnostic TypeScript package (habits, streaks, calendar, export) with a clean API; wrap it as an Obsidian plugin or browser extension by importing the library and rendering its UI in the host app's panel

## Steps
- [x] 1. Scaffold the project (npm init, TypeScript, Vite, Vitest) and add a passing smoke test
- [x] 2. Define the data model (habits, check-ins, notes, calendar links) and write unit tests for it
- [x] 3. Implement streak calculation (current/best, skip-safe) with tests
- [x] 4. Implement the calendar view logic (monthly grid, heatmap, per-cell notes) with tests
- [x] 5. Implement weekly review aggregation (completion rate, per-habit stats, reflection) with tests
- [x] 6. Implement local export/import (CSV + JSON) with round-trip tests
- [x] 7. Build the web UI: daily checklist, calendar, weekly review, settings
- [x] 8. Wire calendar-event and note links into check-ins and the UI
- [x] 9. Add themes, keyboard shortcuts, and offline/PWA support
- [x] 10. Add import/export UI and a backup/restore flow
- [x] 11. Write the README: how to run, how to export, and how to wrap the core as a plugin
- [ ] 12. Emit dist with explicit .js extensions and index.js paths (or bundle to a single file) so `import from 'habitledger'` works under Node ESM
- [ ] 13. Add an "exports" map and "type":"module" (or proper CJS/ESM dual entry) to package.json
- [ ] 14. Exclude src/ui from the library build (separate tsconfig or files whitelist) and add a "files" field to package.json
- [ ] 15. Verify the README plugin-wrapping example by importing the built dist in a Node script and adding a smoke test for it
