# Scorify — Live Badminton Scoreboard

A scoreboard for a best-of-3 badminton match that runs **entirely in the browser** —
no backend, no build step, no dependencies. Scores and player names are saved in
the browser's `localStorage`, so a screen refresh or power blip never loses the
match.

## Run it

Open `index.html` in any modern browser (double-click it), or serve the folder:

```bash
cd scorify
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Layout

The screen is split **50:50** — Player 1 on the left, Player 2 on the right, each
with a giant high-contrast score. Numbers count **0 → 21, up to 31 at deuce**
(standard badminton: first to 21, win by 2, absolute cap 31).

- Tap a **score** or its **+ Point** button to add a point.
- The **−** button takes a point off that player.
- Tap a **name** to rename a player.
- When a side wins a set, scoring locks and a **set-over** card shows the set overview. Tap **Next set** to continue.
- The first player to win **2 sets** wins the match; the final card shows a table of all set scores.
- Sets won are shown as dots under each name.
- **New match** resets everything (asks for confirmation while a match is in progress).

## Controls

| Action | Button / keyboard |
|---|---|
| Point for Player 1 | tap score · `A` · `←` |
| Point for Player 2 | tap score · `D` · `→` |
| Undo last point | `Z` |
| New match / reset | `N` |
| Presentation mode (clean display) | `P` |
| Fullscreen | `F` |
| Help | `?` |

## Scoring rules implemented

- A side wins with **≥ 21 points and a 2-point lead**, or by reaching the **31** cap
  (the 30–30 → 31–30 exception).
- Status bar shows **DEUCE** at 20–20, and **GAME POINT** when a side is one point
  from winning.

## Presentation mode

Press **P** (or the *Present* button) to hide the operator chrome — top bar, status
bar, and point buttons — leaving just the two scores for projection. Keyboard
scoring (`A`/`D`/`Z`/`N`) still works, so one device can score while another
projects. Press `F` for fullscreen.

## Files

- `index.html` — page shell (the 50:50 split layout)
- `styles.css` — layout, high-contrast dark theme, light theme, responsive rules
- `app.js` — state, scoring logic, keyboard controls, `localStorage` persistence

## Notes / future work

The set overview is display-only for now; exporting the result to another system
(copy/download JSON or a webhook POST) is a natural next step, as are a rally clock
and a match-history list.
