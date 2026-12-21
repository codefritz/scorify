# Scorify — Live Badminton Scoreboard

## Project Overview

**Scorify** is a lightweight, zero-dependency, browser-based live badminton scoreboard. It is designed to run completely on the client side with no backend, no build tools, and no external libraries. State (scores, names, theme) is persisted to `localStorage` so that accidental refreshes or browser restarts do not interrupt an ongoing match.

### Key Capabilities
- **50:50 Split Scoreboard**: Visual split screen between Player 1 (cool blue theme) and Player 2 (warm orange theme) with large responsive scores.
- **Official Badminton Scoring Rules**: Standard 21-point game, requiring a 2-point lead to win, with a sudden-death cap at 31 (the 30–30 → 31–30 exception).
- **Match Status & Indicators**: Real-time status text indicating "In progress", "Deuce", "Game point", and final victory.
- **Controls & Keyboard Shortcuts**: Point addition/subtraction, 300-step undo stack (`Z`), match reset (`N`), fullscreen (`F`), and presentation mode (`P`).
- **Presentation Mode**: Strips operator controls and headers to display only player names and scores for display projection.
- **Theme Support**: High-contrast dark theme (default) and light theme, toggled via UI and stored in `localStorage`.

---

## Technology Stack

- **HTML5**: Semantic markup, dialogs/overlays using native `hidden` attribute.
- **CSS3**: Vanilla CSS with CSS custom properties (`var(--...)`), CSS Grid, Flexbox, `clamp()` fluid typography, and CSS keyframe animations.
- **JavaScript (ES6+)**: Vanilla JavaScript wrapped in an IIFE (`'use strict'`), zero dependencies, direct DOM manipulation, and `localStorage` API.

---

## File Structure

```
/
├── index.html   # Main application structure, scoreboard layout, modals/overlays
├── styles.css   # Dark/light theme definitions, split layout, responsive typography
├── app.js       # Scoring logic, state management, keyboard listeners, localStorage sync
├── README.md    # Quickstart guide and feature overview
└── GEMINI.md    # Project reference, conventions, and operational guidelines
```

---

## Running and Serving

Because Scorify is a pure static web app, no build step or package installation (`npm install`) is required.

### Local Development Server

Run any static HTTP server from the project root:

```bash
# Python 3
python3 -m http.server 8000

# Node.js (npx)
npx serve .

# PHP
php -S localhost:8000
```

Then navigate to `http://localhost:8000` in any modern web browser.

Alternatively, `index.html` can be opened directly as a local file in any web browser (`file:///.../index.html`).

---

## Scoring Logic & Rules

Implemented in `app.js`:
- **Winning Condition** (`computeWinner`):
  - Score $\ge 21$ with a lead of at least 2 points (`s >= 21 && s - o >= 2`).
  - OR reaching the absolute ceiling of 31 points (`s === 31`), which resolves 30–30 ties without requiring a 2-point lead.
- **Game Point Detection** (`wouldWin`):
  - Checks if adding 1 point to a player's score triggers the winning condition.
  - Can display game point for Player 1, Player 2, or both (e.g. 29–29).
- **Deuce Detection**:
  - Scores are tied at $\ge 20$ (`s1 === s2 && s1 >= 20`).
- **Best of 3 sets**:
  - `state.sets` holds closed sets; a set with a winner counts toward `setsWon`/`matchWinner` even before it is closed. First to 2 sets wins the match.
- **Undo Stack**:
  - Maintains up to 300 previous score snapshots (`{ s1, s2 }`).

---

## Local Storage Schema

Two `localStorage` keys are used:
1. `scorify:match`:
   ```json
   {
     "p1": { "name": "Player 1", "score": 0 },
     "p2": { "name": "Player 2", "score": 0 },
     "winner": null, // 1, 2, or null (derived upon load): winner of the current set
     "sets": [{ "s1": 21, "s2": 15 }] // sets closed via "Next set"
   }
   ```
2. `scorify:ui`:
   ```json
   {
     "theme": "dark" // "dark" | "light"
   }
   ```

---

## Development & Code Conventions

1. **Zero External Dependencies**:
   - Keep the codebase free of external build steps, bundlers, and third-party runtime libraries. Use modern browser standard APIs.
2. **State & DOM Synchronization**:
   - Centralize state changes through explicit functions (`addPoint`, `subPoint`, `undo`, `newGame`, `rename`).
   - Call `saveState()` and `render(animate)` following state modifications.
   - Always derive the winner state dynamically via `computeWinner()` during state loading and mutation to avoid stale state.
3. **DOM Selectors & Data Attributes**:
   - Bind actions and scoring elements using HTML `data-*` attributes (e.g., `data-player`, `data-name`, `data-score`, `data-add`, `data-sub`) rather than brittle class chains.
4. **CSS Architecture & Specificity**:
   - Maintain the `[hidden] { display: none !important; }` rule in `styles.css` so that native `hidden` attributes override grid or flex containers reliably.
   - Define color schemes and spacing variables in `:root` and `[data-theme="light"]`.
5. **Keyboard Navigation & Form Controls**:
   - Stop event propagation (`e.stopPropagation()`) in input field event handlers (such as player name inputs) to ensure keystrokes do not trigger scoreboard hotkeys (`A`, `D`, `Z`, `N`, etc.).
