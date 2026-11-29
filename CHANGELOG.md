# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-11-29

### Added
- Daily habit checklist with three-state toggle (done / skipped / missed)
- Current and best streaks per habit, plus a perfect-day counter
- Monthly calendar heatmap with per-cell counts and per-day detail
- Weekly review: completion rate, best/worst habits, free-text reflection
- Habits linked to calendar events and notes (bidirectional, stored as plain text)
- Local-first storage with one-click CSV/JSON export and import
- Dark/light themes (system-aware), keyboard shortcuts, offline-first PWA
- Framework-agnostic TypeScript core library (`habitledger`) with a clean ESM API, usable as a plugin
- Web UI (Vite + vanilla TypeScript) with localStorage persistence
- Backup/restore flow with validation
