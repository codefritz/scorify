/* ===== Scorify — Live Badminton Scoreboard =====
 * Client-only: no backend. State persists in localStorage.
 * Best of 3 sets; each set: first to 21, win by 2, cap 31.
 */
(() => {
  'use strict';

  const STORE_KEY = 'scorify:match';
  const UI_KEY = 'scorify:ui';
  const MAX = 31;          // absolute cap (30-30 -> first to 31)
  const TARGET = 21;       // points to win a set
  const SETS_TO_WIN = 2;   // best of 3

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const els = {
    status: $('#status'),
    overlay: $('#overlay'),
    overlayResult: $('#overlayResult'),
    overlayLabel: $('#overlayLabel'),
    overlayTable: $('#overlayTable'),
    nextSet: $('#btnNextSet'),
    modal: $('#newMatchModal'),
    modalForm: $('#newMatchForm'),
    modalName: { 1: $('#nmName1'), 2: $('#nmName2') },
    newMatch: $('#btnNewGameOverlay'),
    setPips: { 1: $('[data-sets="1"]'), 2: $('[data-sets="2"]') },
    help: $('#help'),
    presentExit: $('#presentExit'),
    themeBtn: $('#btnTheme'),
    name: { 1: $('[data-name="1"]'), 2: $('[data-name="2"]') },
    score: { 1: $('[data-score="1"]'), 2: $('[data-score="2"]') },
    half: { 1: $('.half[data-player="1"]'), 2: $('.half[data-player="2"]') },
  };

  /* ---------- State ---------- */
  let state = loadState();
  let history = [];          // stack of {s1, s2} before each scoring action
  let presenting = false;

  function defaultState() {
    return { p1: { name: 'Player 1', score: 0 }, p2: { name: 'Player 2', score: 0 }, winner: null, sets: [] };
  }

  function clampScore(n) {
    n = n | 0;
    return n < 0 ? 0 : n > MAX ? MAX : n;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        s.p1 = Object.assign({ name: 'Player 1', score: 0 }, s.p1 || {});
        s.p2 = Object.assign({ name: 'Player 2', score: 0 }, s.p2 || {});
        s.p1.name = String(s.p1.name || 'Player 1');
        s.p2.name = String(s.p2.name || 'Player 2');
        s.p1.score = clampScore(s.p1.score);
        s.p2.score = clampScore(s.p2.score);
        // Derive winner from the scores so stored state can never be stale.
        s.winner = computeWinner(s.p1.score, s.p2.score);
        // Finished sets of earlier rounds (older saves have none).
        s.sets = (Array.isArray(s.sets) ? s.sets : []).slice(0, SETS_TO_WIN * 2 - 2).map((x) => ({
          s1: clampScore(x && x.s1), s2: clampScore(x && x.s2),
        })).filter((x) => computeWinner(x.s1, x.s2));
        return s;
      }
    } catch (e) { /* corrupt / unavailable storage -> fresh state */ }
    return defaultState();
  }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------- Badminton scoring rules ---------- */
  // A side wins when it has >= 21 with a 2-point lead, or reaches the cap 31
  // (the 30-30 -> 31-30 exception). 31 can only be reached from 30-30, so the
  // two conditions never both fire.
  function computeWinner(s1, s2) {
    const p1 = (s1 >= TARGET && s1 - s2 >= 2) || s1 === MAX;
    const p2 = (s2 >= TARGET && s2 - s1 >= 2) || s2 === MAX;
    if (p1 && !p2) return 1;
    if (p2 && !p1) return 2;
    return null;
  }

  // Would scoring the next point for `s` (over opponent `o`) win the game?
  function wouldWin(s, o) {
    const ns = s + 1;
    return (ns >= TARGET && ns - o >= 2) || ns === MAX;
  }

  const nameOf = (p) => (p === 1 ? state.p1.name : state.p2.name);
  const scoreOf = (p) => (p === 1 ? state.p1.score : state.p2.score);

  /* ---------- Sets (best of 3) ---------- */
  // state.sets holds the sets already closed with "Next set". A set that has a
  // winner but is not yet closed still counts, so everything is derived.
  const allSets = () => state.sets.concat(state.winner ? [{ s1: state.p1.score, s2: state.p2.score }] : []);
  const setsWon = (p) => allSets().filter((x) => computeWinner(x.s1, x.s2) === p).length;
  function matchWinner() {
    if (setsWon(1) >= SETS_TO_WIN) return 1;
    if (setsWon(2) >= SETS_TO_WIN) return 2;
    return null;
  }
  const currentSetNo = () => state.sets.length + 1;

  function nextSet() {
    if (!state.winner || matchWinner()) return;
    state.sets.push({ s1: state.p1.score, s2: state.p2.score });
    state.p1.score = 0;
    state.p2.score = 0;
    state.winner = null;
    history = [];
    saveState();
    render(true);
  }

  /* ---------- Scoring actions ---------- */
  function addPoint(p) {
    if (state.winner) return;          // scoring locked after the game ends
    if (scoreOf(p) >= MAX) return;     // hard cap
    history.push({ s1: state.p1.score, s2: state.p2.score });
    if (history.length > 300) history.shift();
    if (p === 1) state.p1.score += 1; else state.p2.score += 1;
    state.winner = computeWinner(state.p1.score, state.p2.score);
    saveState();
    render(true);
  }

  function subPoint(p) {
    if (state.winner) return;          // use "New game" to restart after the game ends
    if (scoreOf(p) <= 0) return;
    history.push({ s1: state.p1.score, s2: state.p2.score });
    if (history.length > 300) history.shift();
    if (p === 1) state.p1.score -= 1; else state.p2.score -= 1;
    state.winner = computeWinner(state.p1.score, state.p2.score);
    saveState();
    render(true);
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return;
    state.p1.score = prev.s1;
    state.p2.score = prev.s2;
    state.winner = computeWinner(state.p1.score, state.p2.score);
    saveState();
    render(true);
  }

  // "New match" opens a modal where the names can be (optionally) chosen.
  function openNewMatch() {
    [1, 2].forEach((p) => {
      const n = nameOf(p);
      els.modalName[p].value = n === DEFAULT_NAMES[p] ? '' : n;
    });
    els.modal.hidden = false;
    els.modalName[1].focus();
  }
  const closeNewMatch = () => { els.modal.hidden = true; };

  function startMatch() {
    [1, 2].forEach((p) => {
      const v = els.modalName[p].value.trim().slice(0, NAME_MAX) || DEFAULT_NAMES[p];
      (p === 1 ? state.p1 : state.p2).name = v;
    });
    syncNamesToUrl();
    closeNewMatch();
    newGame();
  }

  function newGame() {
    state.sets = [];
    state.p1.score = 0;
    state.p2.score = 0;
    state.winner = null;
    history = [];
    saveState();
    render(true);
  }

  /* ---------- Names in the URL (?p1=Alice&p2=Bob) ---------- */
  const NAME_MAX = 40;
  const DEFAULT_NAMES = { 1: 'Player 1', 2: 'Player 2' };

  function applyNamesFromUrl() {
    try {
      const q = new URLSearchParams(location.search);
      [1, 2].forEach((p) => {
        const v = (q.get('p' + p) || '').trim().slice(0, NAME_MAX);
        if (v) (p === 1 ? state.p1 : state.p2).name = v;
      });
    } catch (e) {}
  }

  function syncNamesToUrl() {
    try {
      const url = new URL(location.href);
      [1, 2].forEach((p) => {
        const name = (p === 1 ? state.p1 : state.p2).name;
        if (name === DEFAULT_NAMES[p]) url.searchParams.delete('p' + p);
        else url.searchParams.set('p' + p, name);
      });
      window.history.replaceState(null, '', url);
    } catch (e) { /* e.g. file:// or sandboxed -> skip */ }
  }

  function rename(p, value) {
    const v = String(value || '').trim().slice(0, NAME_MAX);
    if (v) (p === 1 ? state.p1 : state.p2).name = v;
    saveState();
    syncNamesToUrl();
    render(false);
  }

  /* ---------- Rendering ---------- */
  function statusInfo() {
    const s1 = state.p1.score, s2 = state.p2.score;
    const mw = matchWinner();
    if (mw) return { level: 'over', text: `${nameOf(mw)} wins the match ${setsWon(mw)}–${setsWon(mw === 1 ? 2 : 1)}` };
    if (state.winner) return { level: 'over', text: `Set ${currentSetNo()}: ${nameOf(state.winner)} wins ${s1}–${s2}` };
    const g1 = wouldWin(s1, s2), g2 = wouldWin(s2, s1);
    if (g1 && g2) return { level: 'gp', text: `Set ${currentSetNo()} · Game point — both` };
    if (g1) return { level: 'gp', text: `Set ${currentSetNo()} · Game point — ${state.p1.name}` };
    if (g2) return { level: 'gp', text: `Set ${currentSetNo()} · Game point — ${state.p2.name}` };
    if (s1 === s2 && s1 >= TARGET) return { level: 'deuce', text: `Set ${currentSetNo()} · Deuce ${s1}–${s2}` };
    return { level: 'live', text: `Set ${currentSetNo()} · In progress` };
  }

  function render(animate) {
    els.name[1].value = state.p1.name;
    els.name[2].value = state.p2.name;
    setScore(els.score[1], state.p1.score, animate);
    setScore(els.score[2], state.p2.score, animate);

    els.half[1].classList.toggle('win', state.winner === 1);
    els.half[2].classList.toggle('win', state.winner === 2);

    const st = statusInfo();
    els.status.textContent = st.text;
    els.status.className = 'status ' + st.level;

    [1, 2].forEach((p) => {
      const won = setsWon(p);
      els.setPips[p].setAttribute('aria-label', `${won} sets won`);
      Array.from(els.setPips[p].children).forEach((pip, i) => pip.classList.toggle('on', i < won));
    });

    if (state.winner) {
      const mw = matchWinner();
      els.overlayLabel.textContent = mw ? 'Match' : `Set ${currentSetNo()}`;
      els.overlayResult.textContent = mw
        ? `${nameOf(mw)} wins ${setsWon(mw)}–${setsWon(mw === 1 ? 2 : 1)}`
        : `${nameOf(state.winner)} wins ${state.p1.score}–${state.p2.score}`;
      renderSetTable();
      els.nextSet.hidden = !!mw;
      els.overlay.hidden = false;
    } else {
      els.overlay.hidden = true;
    }
  }

  // Overview table: one row per player, one column per set, plus sets won.
  function renderSetTable() {
    const sets = allSets();
    const t = els.overlayTable;
    t.textContent = '';
    const row = (cells, cls) => {
      const tr = document.createElement('tr');
      if (cls) tr.className = cls;
      cells.forEach(([txt, c, tag]) => {
        const td = document.createElement(tag || 'td');
        td.textContent = txt;
        if (c) td.className = c;
        tr.appendChild(td);
      });
      t.appendChild(tr);
    };
    row([['', '', 'th']].concat(sets.map((_, i) => ['Set ' + (i + 1), '', 'th']), [['Sets', '', 'th']]));
    [1, 2].forEach((p) => {
      row([[nameOf(p), 'pname'], ...sets.map((x) => [p === 1 ? x.s1 : x.s2, computeWinner(x.s1, x.s2) === p ? 'setwin' : '']), [setsWon(p), 'total']],
        'p' + p + (matchWinner() === p ? ' mwin' : ''));
    });
  }

  function setScore(el, val, animate) {
    el.dataset.len = String(String(val).length);   // lets CSS size 1- vs 2-digit scores
    if (el.textContent !== String(val)) {
      el.textContent = String(val);
      if (animate) {
        el.classList.remove('pulse');
        void el.offsetWidth;   // reflow to restart the animation
        el.classList.add('pulse');
      }
    }
  }

  /* ---------- UI helpers ---------- */
  function toggleTheme() {
    const next = (document.documentElement.getAttribute('data-theme') === 'light') ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    els.themeBtn.textContent = next === 'dark' ? '☾' : '☀';
    try { localStorage.setItem(UI_KEY, JSON.stringify({ theme: next })); } catch (e) {}
  }

  function toggleFullscreen() {
    const d = document;
    if (!d.fullscreenElement && !d.webkitFullscreenElement) {
      const el = d.documentElement;
      const req = (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
      // Lock to landscape where supported (Android Chrome, fullscreen only).
      Promise.resolve(req).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
    } else {
      (d.exitFullscreen || d.webkitExitFullscreen || (() => {})).call(d);
    }
  }

  function setPresentation(on) {
    presenting = on;
    document.body.classList.toggle('presenting', on);
    els.presentExit.hidden = !on;
  }
  const togglePresentation = () => setPresentation(!presenting);

  function toggleHelp(force) {
    els.help.hidden = force === undefined ? !els.help.hidden : !force;
  }

  /* ---------- Keyboard ---------- */
  function onKey(e) {
    // Don't hijack keys while the scorer is typing a name.
    if (e.target && e.target.dataset && e.target.dataset.name) return;
    if (!els.modal.hidden) { if (e.key === 'Escape') closeNewMatch(); return; }
    switch (e.key.toLowerCase()) {
      case 'a': case 'arrowleft': addPoint(1); e.preventDefault(); break;
      case 'd': case 'arrowright': addPoint(2); e.preventDefault(); break;
      case 'z': undo(); e.preventDefault(); break;
      case 'n': openNewMatch(); e.preventDefault(); break;
      case 'f': toggleFullscreen(); e.preventDefault(); break;
      case 'p': togglePresentation(); e.preventDefault(); break;
      case '?': toggleHelp(); e.preventDefault(); break;
      case 'escape':
        if (!els.help.hidden) toggleHelp(false);
        else if (presenting) setPresentation(false);
        break;
    }
  }

  /* ---------- Wiring ---------- */
  function init() {
    // Restore theme.
    try {
      const ui = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
      if (ui.theme === 'light' || ui.theme === 'dark') {
        document.documentElement.setAttribute('data-theme', ui.theme);
        els.themeBtn.textContent = ui.theme === 'light' ? '☀' : '☾';
      }
    } catch (e) {}

    // Names from a shared link override the stored ones.
    applyNamesFromUrl();
    saveState();
    syncNamesToUrl();

    // Point / subtract / tap-to-score.
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => addPoint(+b.dataset.add)));
    $$('[data-sub]').forEach((b) => b.addEventListener('click', () => subPoint(+b.dataset.sub)));
    // Score gestures: tap or swipe up = +1, swipe down = -1.
    const SWIPE_MIN = 40, TAP_MAX = 10;
    const portraitMq = window.matchMedia('(orientation: portrait)');
    $$('[data-score]').forEach((el) => {
      const p = +el.dataset.score;
      let start = null;
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        start = { id: e.pointerId, x: e.clientX, y: e.clientY };
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      });
      el.addEventListener('pointerup', (e) => {
        if (!start || start.id !== e.pointerId) return;
        let dx = e.clientX - start.x, dy = e.clientY - start.y;
        start = null;
        // In portrait the UI is rotated 90deg clockwise: map screen deltas to UI deltas.
        if (portraitMq.matches) [dx, dy] = [dy, -dx];
        if (Math.abs(dx) <= TAP_MAX && Math.abs(dy) <= TAP_MAX) addPoint(p);                      // tap
        else if (Math.abs(dy) >= SWIPE_MIN && Math.abs(dy) > 1.5 * Math.abs(dx)) {                // vertical swipe
          if (dy < 0) addPoint(p); else subPoint(p);
        }                                                                                         // else: ignore
      });
      el.addEventListener('pointercancel', () => { start = null; });
    });

    // Name editing.
    [1, 2].forEach((p) => {
      els.name[p].addEventListener('blur', (e) => rename(p, e.target.value));
      els.name[p].addEventListener('keydown', (e) => {
        e.stopPropagation();           // keep typing from triggering score shortcuts
        if (e.key === 'Enter') e.target.blur();
      });
    });

    // Top bar + overlay buttons.
    $$('.js-undo').forEach((b) => b.addEventListener('click', undo));
    $$('.js-newgame').forEach((b) => b.addEventListener('click', openNewMatch));
    els.modalForm.addEventListener('submit', (e) => { e.preventDefault(); startMatch(); });
    $('#nmCancel').addEventListener('click', closeNewMatch);
    els.modal.addEventListener('pointerdown', (e) => { if (e.target === els.modal) closeNewMatch(); });
    [1, 2].forEach((p) => els.modalName[p].addEventListener('keydown', (e) => {
      e.stopPropagation();             // typing must not trigger scoreboard hotkeys
      if (e.key === 'Escape') closeNewMatch();
    }));
    els.nextSet.addEventListener('click', nextSet);
    $('#btnPresent').addEventListener('click', togglePresentation);
    $('#btnFullscreen').addEventListener('click', toggleFullscreen);
    // iPhone Safari has no Fullscreen API; installed PWAs are already fullscreen.
    const rootEl = document.documentElement;
    const canFs = !!(rootEl.requestFullscreen || rootEl.webkitRequestFullscreen);
    const standalone = window.navigator.standalone === true ||
      window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    if (!canFs || standalone) $('#btnFullscreen').hidden = true;
    els.themeBtn.addEventListener('click', toggleTheme);
    $('#btnHelp').addEventListener('click', () => toggleHelp());
    $('#helpClose').addEventListener('click', () => toggleHelp(false));
    els.presentExit.addEventListener('click', () => setPresentation(false));

    document.addEventListener('keydown', onKey);

    render(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
