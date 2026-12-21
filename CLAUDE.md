# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Scorify is a best-of-3 badminton scoreboard (installable PWA-style static site). It is plain HTML/CSS/vanilla JS: no backend, no build step, no dependencies, no tests, no linter. Keep it that way (see also `GEMINI.md` and `README.md` for the feature overview and keyboard shortcut table).

## Running

Open `index.html` directly, or serve the folder: `python3 -m http.server 8000`.

## Architecture

All logic lives in `app.js`, a single `'use strict'` IIFE; `index.html` is the shell and `styles.css` holds the dark/light themes and layout.

- **State**: one `state` object (`p1`/`p2` with `name` and `score`, plus derived `winner`) persisted to `localStorage` key `scorify:match`; theme is stored under `scorify:ui`. All mutations go through `addPoint`, `subPoint`, `undo`, `newGame` and `rename`. Each of these calls `saveState()` and then `render(animate)`. Always derive the winner via `computeWinner()` instead of trusting stored state.
- **Sets**: `state.sets` holds sets closed via `nextSet()`. A won-but-unclosed set still counts, so `allSets`, `setsWon` and `matchWinner` are derived rather than stored. `newGame` resets the whole match.
- **Scoring rules** (per set): first to 21 with a 2-point lead, hard cap at 31 (`computeWinner`, `wouldWin` for game point). Undo is a snapshot stack capped at 300.
- **Player names are mirrored in the URL** (`?p1=…&p2=…`, max 40 chars). `applyNamesFromUrl` runs on load and overrides stored names. `syncNamesToUrl` runs on rename via `history.replaceState`, and drops params that equal the defaults.
- **Input**: keyboard shortcuts in `onKey` (A/D/←/→/Z/N/P/F/?). Touch handling in `init` supports tap or swipe up for +1 and swipe down for −1. Recent commits also force landscape orientation and use a full-screen presentation mode.
- DOM hooks are `data-*` attributes (`data-player`, `data-score`, `data-add`, `data-sub`, …), not class chains.

## Conventions

- Keep `[hidden] { display: none !important; }` in `styles.css`. The native `hidden` attribute is used for overlays and must override grid/flex displays.
- Define theme colors and spacing as CSS variables in `:root` and `[data-theme="light"]`.
- Input handlers (e.g. the name input) must call `e.stopPropagation()` so typing doesn't trigger scoreboard hotkeys.
- Commit messages use Conventional Commits (`feat:`, `fix:`, `chore:`). Never use `ci:` — use `chore:` or `ops:`.
