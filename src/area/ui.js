// Area Duel in the browser: start menu, canvas board with a side panel, and the statistics page.
// All rules live in rules.js / bot.js / stats.js; this file is DOM, drawing, input and timers.
import { Game, MODES, MIN_CELL, boardPad, fieldLayout } from './rules.js';
import { planBotMove } from './bot.js';
import { fitLabel, labelText } from './label.js';
import { HEAT_COLORS, heatColor } from './heat.js';
import { Stats } from './stats.js';
import { strings, fmt, playerName, finishText } from './strings.js';
import { randomRng } from '../rng.js';

const COL = ['#d63031', '#0984e3', '#00a86b'];
const TINT = ['#fab1a0', '#a9d3f5', '#a6e3b8'];
const GREY = '#7f8c8d';
const TABLES = [5, 7, 10];
const LEVEL_KEYS = ['easy', 'medium', 'hard'];
// the computer's visible walk: pause, then anchor, across, up/down, submit (ms after its turn starts)
const BOT_START = 900, BOT_ACROSS = 500, BOT_DOWN = 1100, BOT_SUBMIT = 1800;
// arrow keys and WASD move the end of the walk
const KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};

const CSS = `
.area-root { box-sizing: border-box; height: 100%; min-height: 560px; display: flex; flex-direction: column;
  padding: 8px; border-radius: 8px; background: #fdfdf6; color: #2d3436; container-type: inline-size;
  font: 16px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.area-root *, .area-root *::before, .area-root *::after { box-sizing: border-box; }
.area-hidden { display: none !important; }
.area-btn { font: inherit; color: #2d3436; background: #f1f2f6; border: 2px solid #b2bec3; border-radius: 10px;
  padding: 8px 14px; cursor: pointer; }
.area-btn:hover:not(:disabled) { border-color: #0984e3; }
.area-btn:disabled { opacity: .45; cursor: default; }
.area-btn:focus-visible { outline: 3px solid #fdcb6e; outline-offset: 2px; }
.area-primary { color: #fff; background: #00a86b; border-color: #008a58; font-weight: 700; font-size: 18px; }
.area-primary:hover:not(:disabled) { border-color: #006e47; }

/* start menu */
.area-menu { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; padding: 12px; overflow: auto; }
.area-title { margin: 0; font-size: clamp(28px, 6vw, 52px); text-align: center; }
.area-sub { margin: 0; max-width: 560px; text-align: center; }
.area-menu > .area-btn, .area-modes, .area-levelbox { width: min(520px, 100%); }
.area-tables { width: min(520px, 100%); height: 44px; font: inherit; font-size: 17px; color: #2d3436;
  background: #fff; border: 2px solid #b2bec3; border-radius: 10px; padding: 0 10px; }
.area-modes { display: flex; flex-direction: column; gap: 10px; }
.area-mode { height: 62px; font-size: 21px; }
.area-mode[aria-pressed="true"], .area-level[aria-pressed="true"] { color: #fff; background: #0984e3;
  border-color: #0768b5; font-weight: 700; }
.area-levelhead { display: block; margin-bottom: 6px; text-align: center; }
.area-levels { display: flex; gap: 10px; }
.area-level { flex: 1; height: 50px; font-size: 18px; }
.area-play { height: 66px; font-size: 26px; }
.area-statsbtn { height: 46px; }

/* game */
.area-game { flex: 1; min-height: 0; display: flex; gap: 12px; }
.area-board { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 6px; }
/* the task sits right above the board, where you draw */
.area-task { flex: none; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 14px; padding: 0 4px; }
.area-who { font-size: 20px; font-weight: 700; }
.area-q { font-size: 22px; font-weight: 800; line-height: 1.25; }
.area-steps { min-height: 1.5em; font-weight: 700; }
.area-note { font-weight: 400; font-size: 15px; color: #636e72; margin-left: 8px; }
.area-info { flex-basis: 100%; min-height: 2.7em; font-size: 15px; }
.area-stage { position: relative; flex: 1; min-width: 0; min-height: 0; overflow: hidden; background: #fdfdf6;
  border-radius: 8px; box-shadow: 0 1px 6px rgba(0, 0, 0, .18); }
.area-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
.area-side { flex: 0 0 340px; min-height: 0; display: flex; flex-direction: column; gap: 6px; overflow: auto;
  padding: 2px; }
.area-scores { font-size: 17px; }
.area-controls { margin-top: auto; display: flex; flex-direction: column; gap: 8px; }
.area-pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; width: 100%; max-width: 250px;
  margin: 0 auto; }
.area-pad .area-btn { height: 48px; padding: 0; font-size: 20px; }
.area-pad .area-up { grid-column: 2; }
.area-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.area-actions .area-primary { grid-column: 1 / -1; height: 48px; }
.area-actions .area-heatbtn { grid-column: 1 / -1; }
@container (max-width: 760px) {
  .area-game { flex-direction: column; }
  .area-board { flex: 1 1 260px; }
  .area-side { flex: none; overflow: visible; }
  .area-scores { min-height: 1.5em; display: flex; flex-wrap: wrap; gap: 0 14px; font-size: 15px; }
  .area-controls { margin-top: 0; flex-direction: row; align-items: flex-start; }
  .area-pad { flex: 1; max-width: none; }
  .area-actions { flex: 1; grid-template-columns: 1fr; }
  .area-actions .area-primary { grid-column: auto; }
}

/* statistics */
.area-stats { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 10px;
  padding: 12px; overflow: auto; }
.area-stats h2 { margin: 0; }
.area-stats > .area-weak, .area-stats > .area-statsum { margin: 0; }
.area-stats p { margin: 0; max-width: 640px; text-align: center; }
.area-legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 16px; font-size: 14px; }
.area-legenditem { display: inline-flex; align-items: center; gap: 6px; }
.area-swatch { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(45, 52, 54, .35); }
/* the table shrinks with the window height so it fits without scrolling on a laptop */
.area-heat { display: grid; grid-template-columns: 0.7fr repeat(10, 1fr); gap: 3px;
  width: min(100%, 760px, calc((100vh - 400px) * 1.36)); min-width: 300px; }
.area-axis { display: flex; align-items: center; justify-content: center; font-weight: 800; color: #2d3436;
  background: #dfe6e9; border-radius: 6px; font-size: clamp(11px, 2.2vw, 17px); }
.area-cell { aspect-ratio: 1.4; display: flex; flex-direction: column; align-items: center; justify-content: center;
  border-radius: 6px; font-size: clamp(10px, 2vw, 17px); color: #2d3436; line-height: 1.2; }
.area-cell b { font-size: 1.15em; }
.area-cell span { font-size: .72em; }
.area-unused { background: repeating-linear-gradient(45deg, #f8f9fa, #f8f9fa 5px, #eceff1 5px, #eceff1 10px); color: #9aa5ab; }
.area-weak { font-weight: 700; }
/* the buttons stay in view while the table scrolls on a small screen */
.area-statbar { display: flex; gap: 10px; position: sticky; bottom: -12px; padding: 8px 12px 10px;
  background: #fdfdf6; border-radius: 10px; }
`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Qt-style darker(): scale the colour's value down by `factor`. */
function darker(hex, factor = 1.25) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v / factor));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function injectCss() {
  if (document.getElementById('area-style')) return;
  const s = document.createElement('style');
  s.id = 'area-style';
  s.textContent = CSS;
  document.head.appendChild(s);
}

export class AreaUI {
  constructor(container) {
    injectCss();
    this.container = container;
    this.rng = randomRng;
    this.stats = new Stats();
    this.game = new Game({
      rng: this.rng,
      weight: (a, b) => this.stats.weight(a, b),
      onAnswer: (pair, ok, secs) => this.stats.record(pair, ok, secs),
    });
    this.mode = 'hc';
    this.level = 'medium';
    this.maxn = 10;
    this.view = 'menu';
    this.active = false; // the shell calls activate() when the tab is shown
    this.timers = [];
    this.msg = '';
    this.baseCell = 32; // square size chosen when the game started
    this.cw = this.ch = 0; // board size in CSS pixels
    this.dpr = 1;
    this.dragging = false;
    this.hatch = null;
    this.onKeyBound = (e) => this.onKey(e);

    this.build();
    this.setMode(this.mode);
    this.setLevel(this.level);
    this.showView('menu');
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.stage);
  }

  // ---------- DOM ----------
  build() {
    const s = strings;
    const root = el('div', 'area-root');
    root.innerHTML = `
      <section class="area-menu" data-view="menu">
        <h2 class="area-title">${s.title}</h2>
        <p class="area-sub">${s.tagline}</p>
        <select class="area-tables" aria-label="${fmt(s.tables, { n: '' }).trim()}"></select>
        <div class="area-modes">${Object.keys(MODES).map((k) =>
          `<button type="button" class="area-btn area-mode" data-mode="${k}">${s.modes[k]}</button>`).join('')}</div>
        <div class="area-levelbox"><b class="area-levelhead">${s.levelTitle}</b>
          <div class="area-levels">${LEVEL_KEYS.map((k) =>
            `<button type="button" class="area-btn area-level" data-level="${k}">${s.levels[k]}</button>`).join('')}</div></div>
        <button type="button" class="area-btn area-primary area-play">${s.play}</button>
        <button type="button" class="area-btn area-statsbtn">${s.statistics}</button>
      </section>
      <section class="area-game" data-view="game">
        <div class="area-board">
          <div class="area-task">
            <div class="area-who"></div>
            <div class="area-q"></div>
            <div class="area-steps"></div>
            <div class="area-info" aria-live="polite"></div>
          </div>
          <div class="area-stage"><canvas role="img" aria-label="${s.boardLabel}"></canvas></div>
        </div>
        <aside class="area-side">
          <div class="area-scores"></div>
          <div class="area-controls">
            <div class="area-pad">
              <button type="button" class="area-btn area-up" data-dir="0,-1" aria-label="${s.up}">▲</button>
              <button type="button" class="area-btn" data-dir="-1,0" aria-label="${s.left}" style="grid-column:1;grid-row:2">◀</button>
              <button type="button" class="area-btn" data-dir="0,1" aria-label="${s.down}" style="grid-column:2;grid-row:2">▼</button>
              <button type="button" class="area-btn" data-dir="1,0" aria-label="${s.right}" style="grid-column:3;grid-row:2">▶</button>
            </div>
            <div class="area-actions">
              <button type="button" class="area-btn area-primary area-done"></button>
              <button type="button" class="area-btn area-reset">${s.resetWalk}</button>
              <button type="button" class="area-btn area-menubtn">${s.menu}</button>
              <button type="button" class="area-btn area-heatbtn">${s.heatBtn}</button>
            </div>
          </div>
        </aside>
      </section>
      <section class="area-stats" data-view="stats">
        <h2>${s.statsTitle}</h2>
        <p>${s.statsHelp}</p>
        <p class="area-weak"></p>
        <div class="area-legend"></div>
        <div class="area-heat"></div>
        <p class="area-statsum"></p>
        <div class="area-statbar">
          <button type="button" class="area-btn area-statback">${s.back}</button>
          <button type="button" class="area-btn area-statreset">${s.resetStats}</button>
        </div>
      </section>`;
    this.container.append(root);
    this.root = root;
    const $ = (sel) => root.querySelector(sel);
    this.views = Object.fromEntries([...root.querySelectorAll('[data-view]')].map((v) => [v.dataset.view, v]));
    this.stage = $('.area-stage');
    this.canvas = $('canvas');
    this.g2d = this.canvas.getContext('2d');
    this.who = $('.area-who');
    this.q = $('.area-q');
    this.stepsEl = $('.area-steps');
    this.scoresEl = $('.area-scores');
    this.info = $('.area-info');
    this.doneBtn = $('.area-done');
    this.resetBtn = $('.area-reset');
    this.padBtns = [...root.querySelectorAll('[data-dir]')];

    const tables = $('.area-tables');
    for (const n of TABLES) tables.add(new Option(fmt(s.tables, { n }), String(n)));
    tables.value = String(this.maxn);
    tables.addEventListener('change', () => { this.maxn = Number(tables.value); });
    this.modeBtns = [...root.querySelectorAll('.area-mode')];
    this.levelBtns = [...root.querySelectorAll('.area-level')];
    for (const b of this.modeBtns) b.addEventListener('click', () => this.setMode(b.dataset.mode));
    for (const b of this.levelBtns) b.addEventListener('click', () => this.setLevel(b.dataset.level));
    this.levelBox = $('.area-levelbox');
    $('.area-play').addEventListener('click', () => this.startGame());
    $('.area-statsbtn').addEventListener('click', () => this.showStats('menu'));
    $('.area-heatbtn').addEventListener('click', () => this.showStats('game'));
    $('.area-statback').addEventListener('click', () => this.closeStats());
    $('.area-statreset').addEventListener('click', () => this.onResetClick());

    for (const b of this.padBtns) {
      b.addEventListener('click', () => this.onPad(...b.dataset.dir.split(',').map(Number)));
    }
    this.doneBtn.addEventListener('click', () => this.onDone());
    this.resetBtn.addEventListener('click', () => this.onReset());
    $('.area-menubtn').addEventListener('click', () => this.toMenu());

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.canvas.addEventListener(type, () => { this.dragging = false; });
    }
  }

  showView(name) {
    this.view = name;
    for (const [k, v] of Object.entries(this.views)) v.classList.toggle('area-hidden', k !== name);
    if (name === 'game') this.resize();
  }

  setMode(key) {
    this.mode = key;
    for (const b of this.modeBtns) b.setAttribute('aria-pressed', String(b.dataset.mode === key));
    this.levelBox.classList.toggle('area-hidden', key === 'hh'); // the level only matters with a computer
  }

  setLevel(key) {
    this.level = key;
    for (const b of this.levelBtns) b.setAttribute('aria-pressed', String(b.dataset.level === key));
  }

  /** Show the heat map; `from` is the view to go back to ('menu', or 'game' to peek mid-game). */
  showStats(from = 'menu') {
    this.statsFrom = from;
    this.clearTimers(); // a computer's turn is paused while the heat map is open
    if (from === 'game') this.game.pauseClock();
    this.renderStats();
    this.showView('stats');
  }

  closeStats() {
    this.disarmReset();
    this.showView(this.statsFrom);
    if (this.statsFrom === 'game') { this.game.resumeClock(); this.scheduleBot(); } // pick up a computer's turn again
  }

  /** Erasing the history takes two clicks, so a stray tap cannot wipe it. */
  onResetClick() {
    const btn = this.root.querySelector('.area-statreset');
    if (!this.resetArmed) {
      this.resetArmed = true;
      btn.textContent = strings.resetConfirm;
      this.resetTimer = setTimeout(() => this.disarmReset(), 4000);
      return;
    }
    this.disarmReset();
    this.stats.reset();
    this.renderStats();
  }

  disarmReset() {
    clearTimeout(this.resetTimer);
    this.resetArmed = false;
    const btn = this.root.querySelector('.area-statreset');
    if (btn) btn.textContent = strings.resetStats;
  }

  renderStats() {
    this.disarmReset();
    const [right, wrong] = this.stats.totals();
    this.root.querySelector('.area-statsum').textContent = right + wrong
      ? fmt(strings.statsTotal, { n: right + wrong, wrong })
      : strings.statsEmpty;

    const legend = this.root.querySelector('.area-legend');
    legend.textContent = '';
    for (const [key, label] of [['new', strings.legendNew], ['weak', strings.legendWeak],
      ['shaky', strings.legendShaky], ['good', strings.legendGood]]) {
      const item = el('span', 'area-legenditem');
      const swatch = el('i', 'area-swatch');
      swatch.style.background = HEAT_COLORS[key];
      item.append(swatch, label);
      legend.append(item);
    }

    // the classic 10 x 10 table with the numbers along the edges
    const heat = this.root.querySelector('.area-heat');
    heat.textContent = '';
    heat.append(el('div', 'area-axis', '×'));
    for (let c = 1; c <= 10; c++) heat.append(el('div', 'area-axis', String(c)));
    for (let r = 1; r <= 10; r++) {
      heat.append(el('div', 'area-axis', String(r)));
      for (let c = 1; c <= 10; c++) {
        const cell = el('div', 'area-cell');
        cell.append(el('b', '', String(r * c)));
        if (r === 1 || c === 1) { // the game never asks for a side of 1
          cell.classList.add('area-unused');
        } else {
          const [ok, fail] = this.stats.get(r, c);
          cell.style.background = heatColor(ok, fail, this.stats.isSlow(r, c));
          cell.append(el('span', '', ok + fail ? `${ok} / ${fail}` : ' '));
          const avg = this.stats.avgSeconds(r, c);
          cell.title = `${r} × ${c} = ${r * c}: ${ok} right, ${fail} wrong`
            + (avg === null ? '' : `, ${avg.toFixed(0)} s per right answer`);
        }
        heat.append(cell);
      }
    }

    const weak = this.stats.weakest(3);
    this.root.querySelector('.area-weak').textContent = weak.length
      ? fmt(strings.weakLine, { list: weak.map(([a, b]) => `${a}×${b}`).join(', ') })
      : strings.weakNone;
  }

  toMenu() {
    this.disarmReset();
    this.clearTimers();
    this.game.cancelWalk();
    this.showView('menu');
  }

  // ---------- game flow ----------
  startGame() {
    this.clearTimers();
    this.showView('game');
    this.resize(); // measure the board now that it is visible
    this.msg = strings.startHint;
    const begin = () => {
      const lay = fieldLayout(this.cw, this.ch);
      this.baseCell = lay.cell;
      this.game.newGame({ mode: this.mode, maxn: this.maxn, level: this.level, W: lay.W, H: lay.H });
      this.refresh();
      this.resize();
      return lay;
    };
    const lay = begin();
    // on a narrow screen the board sits above the panel, so filling in the panel text can change
    // the board's height: size the field once more if that happened
    const again = fieldLayout(this.cw, this.ch);
    if (again.W !== lay.W || again.H !== lay.H) begin();
    this.scheduleBot();
  }

  /** A human may act now: the tab is shown, a game is on screen and it is a human's turn. */
  canAct() {
    return this.active && this.view === 'game' && this.game.isHuman();
  }

  say(text) {
    this.msg = text;
    this.refresh();
  }

  onPad(dx, dy) {
    if (!this.canAct()) return;
    if (!this.game.anchor) return this.say(strings.needStart);
    this.game.moveHead(dx, dy);
    this.refresh();
  }

  onDone() {
    if (this.game.over) return this.startGame(); // "Play again"
    if (!this.canAct()) return;
    if (!this.game.anchor) return this.say(strings.needStart);
    this.handleResult(this.game.submit());
  }

  onReset() {
    if (!this.canAct()) return;
    this.game.cancelWalk();
    this.msg = strings.startHint;
    this.refresh();
  }

  /** Turn a submit() result into a message and carry on with the next turn. */
  handleResult(res) {
    const { game } = this;
    if (res.status === 'rejected') {
      this.say(fmt(strings.rejected[res.reason], { max: game.maxn }));
      return;
    }
    if (res.status !== 'played') return;
    const who = playerName(game, res.who);
    const area = res.w * res.h;
    let msg = res.correct
      ? fmt(strings.correct, { who, w: res.w, h: res.h, area })
      : fmt(strings.wrong, { who, w: res.w, h: res.h, area, target: res.target, a: res.pair[0], b: res.pair[1] });
    if (res.next.over) msg += ` ${finishText(game)}`;
    else for (const p of res.next.skipped) msg += ` ${fmt(strings.skipped, { who: playerName(game, p) })}`;
    this.msg = msg;
    this.refresh();
    this.scheduleBot();
  }

  // ---------- the computer's turn ----------
  later(ms, fn) {
    const id = setTimeout(() => {
      this.timers = this.timers.filter((t) => t !== id);
      fn();
    }, ms);
    this.timers.push(id);
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }

  /** If a computer is on turn, show its walk step by step and submit it. */
  scheduleBot() {
    this.clearTimers();
    const { game } = this;
    if (!this.active || this.view !== 'game' || game.over || game.humanTurn) return;
    game.cancelWalk(); // drop a half-finished walk left over from a pause
    this.refresh();
    this.later(BOT_START, () => this.botPlan());
  }

  botPlan() {
    const { game } = this;
    const plan = planBotMove(game, this.rng);
    if (!plan) return;
    game.setWalk(plan.anchor, plan.anchor);
    this.refresh();
    this.later(BOT_ACROSS, () => this.botStep(plan.steps[0]));
    this.later(BOT_DOWN, () => this.botStep(plan.steps[1]));
    this.later(BOT_SUBMIT, () => this.botSubmit());
  }

  botStep(node) {
    if (this.game.over || this.game.humanTurn) return;
    this.game.setHead(node);
    this.refresh();
  }

  botSubmit() {
    const { game } = this;
    const res = game.submit();
    if (res.status === 'rejected') { // cannot happen with a valid plan; never leave the game stuck
      game.cancelWalk();
      this.scheduleBot();
      return;
    }
    this.handleResult(res);
  }

  // ---------- input ----------
  /** Board geometry: square size and the field's top-left corner (the field is centred). */
  geom() {
    const { game } = this;
    const pad = boardPad(this.cw, this.ch);
    const cell = Math.max(MIN_CELL, Math.min(this.baseCell, (this.cw - 2 * pad) / game.W, (this.ch - 2 * pad) / game.H));
    return { cell, ox: (this.cw - game.W * cell) / 2, oy: (this.ch - game.H * cell) / 2 };
  }

  /** The grid node under a pointer event. `loose` (dragging) clamps to the field and ignores distance. */
  nodeAt(e, loose = false) {
    const { game } = this;
    const r = this.canvas.getBoundingClientRect();
    const { cell, ox, oy } = this.geom();
    const fx = (e.clientX - r.left - ox) / cell;
    const fy = (e.clientY - r.top - oy) / cell;
    let nx = Math.round(fx);
    let ny = Math.round(fy);
    if (loose) return [Math.max(0, Math.min(game.W, nx)), Math.max(0, Math.min(game.H, ny))];
    if (nx < 0 || ny < 0 || nx > game.W || ny > game.H) return null;
    const tol = e.pointerType === 'mouse' ? 0.45 : 0.5;
    return Math.abs(fx - nx) > tol || Math.abs(fy - ny) > tol ? null : [nx, ny];
  }

  onPointerDown(e) {
    if (!this.canAct() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const n = this.nodeAt(e);
    if (!n) return;
    const { game } = this;
    const idle = game.anchor && game.head[0] === game.anchor[0] && game.head[1] === game.anchor[1];
    if (!game.anchor || (idle && game.validStart(n[0], n[1], game.turn))) {
      // pick (or, before any step, change) the start circle
      if (!game.startWalk(n)) return this.say(strings.startRefused);
      this.msg = strings.walkHint;
    } else {
      game.setHead(n); // direct manipulation: put the end of the walk on the tapped node
    }
    this.dragging = true;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capture */ }
    this.refresh();
  }

  onPointerMove(e) {
    if (!this.dragging || !this.canAct() || !this.game.anchor) return;
    this.game.setHead(this.nodeAt(e, true));
    this.refresh();
  }

  onKey(e) {
    if (!this.active || this.view !== 'game') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (document.querySelector('dialog[open]')) return; // the help dialog is modal
    const onButton = e.target.tagName === 'BUTTON';
    const { game } = this;
    if (!game.isHuman()) return;
    const d = KEYS[e.key] || KEYS[e.key.toLowerCase()];
    if (d) {
      e.preventDefault();
      this.onPad(d[0], d[1]);
    } else if (e.key === 'Enter' && !onButton) {
      e.preventDefault();
      this.onDone();
    } else if (e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();
      this.onReset();
    }
  }

  // ---------- tab lifecycle ----------
  activate() {
    this.active = true;
    window.addEventListener('keydown', this.onKeyBound);
    this.resize();
    if (this.view === 'game') {
      this.refresh();
      this.scheduleBot();
    }
  }

  deactivate() {
    this.active = false;
    window.removeEventListener('keydown', this.onKeyBound);
    this.clearTimers();
    this.disarmReset();
    this.dragging = false;
  }

  // ---------- panel ----------
  refresh() {
    const { game } = this;
    const s = strings;
    if (game.over) {
      this.who.textContent = '';
      this.q.textContent = s.gameOver;
    } else {
      this.who.textContent = playerName(game, game.turn);
      this.who.style.color = COL[game.turn];
      this.q.textContent = fmt(s.question, { n: game.target });
    }
    this.stepsEl.textContent = '';
    if (game.anchor) {
      this.stepsEl.append(fmt(s.steps, { x: Math.abs(game.head[0] - game.anchor[0]), y: Math.abs(game.head[1] - game.anchor[1]) }));
      const bad = game.walkProblem();
      if (bad) this.stepsEl.append(el('span', 'area-note', `⛔ ${fmt(s.problems[bad], { max: game.maxn })}`));
    }
    this.scoresEl.textContent = '';
    game.counts().forEach((n, p) => {
      const row = el('div', '', `${playerName(game, p)}: ${n} ${s.squares}`);
      row.style.color = COL[p];
      this.scoresEl.append(row);
    });
    this.info.textContent = this.msg;
    const human = this.canAct();
    this.doneBtn.textContent = game.over ? s.playAgain : s.done;
    this.doneBtn.disabled = !game.over && !human;
    this.resetBtn.disabled = !human;
    for (const b of this.padBtns) b.disabled = !human;
    this.draw();
  }

  // ---------- drawing ----------
  resize() {
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    if (!w || !h) return; // hidden
    const dpr = window.devicePixelRatio || 1;
    this.cw = w;
    this.ch = h;
    this.dpr = dpr;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.draw();
  }

  draw() {
    const { g2d: g, game, canvas } = this;
    if (!this.cw || !canvas.width) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#fdfdf6';
    g.fillRect(0, 0, this.cw, this.ch);
    if (!game.corners.length) return; // no game yet
    const { cell, ox, oy } = this.geom();
    const k = cell / 32;
    const P = (x, y) => [ox + x * cell, oy + y * cell];
    const line = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };

    for (const [key, owner] of game.own) {
      g.fillStyle = TINT[owner];
      g.fillRect(ox + (key % game.W) * cell, oy + Math.floor(key / game.W) * cell, cell, cell);
    }
    g.strokeStyle = '#74b9ff';
    g.lineWidth = 1;
    for (let i = 0; i <= game.W; i++) line(P(i, 0), P(i, game.H));
    for (let j = 0; j <= game.H; j++) line(P(0, j), P(game.W, j));

    g.lineJoin = 'miter'; // a darker border around every claimed rectangle
    g.lineWidth = 3 * k;
    for (const r of game.rects) {
      g.strokeStyle = darker(COL[r.owner]);
      const [x, y] = P(r.x, r.y);
      g.strokeRect(x, y, r.w * cell, r.h * cell);
    }
    for (const r of game.rects) this.paintLabel(g, r, P, cell);
    g.lineCap = 'round'; // the two start lines of each player
    g.lineWidth = 7 * k;
    game.corners.forEach(([cx, cy, sx, sy], q) => {
      g.strokeStyle = COL[q];
      line(P(cx, cy), P(cx + 2 * sx, cy));
      line(P(cx, cy), P(cx, cy + 2 * sy));
    });

    if (game.anchor) {
      this.paintWalk(P, cell, k);
    } else if (this.view === 'game' && game.isHuman()) { // mark the points where a walk may start
      g.strokeStyle = COL[game.turn];
      g.fillStyle = '#fff';
      g.lineWidth = 2;
      for (let ny = 0; ny <= game.H; ny++) {
        for (let nx = 0; nx <= game.W; nx++) {
          if (!game.validStart(nx, ny, game.turn)) continue;
          g.beginPath();
          g.arc(...P(nx, ny), 6 * k, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
      }
    }
  }

  /** "w × h = area" in the middle of a claimed rectangle, turned along it when it is narrow. */
  paintLabel(g, r, P, cell) {
    const font = (size) => `bold ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const widthAt = (text) => (size) => { g.font = font(size); return g.measureText(text).width; };
    const opts = { maxSize: cell * 0.6 };
    let text = labelText(r.w, r.h);
    let fit = fitLabel(r.w * cell, r.h * cell, widthAt(text), opts);
    if (!fit) { // a small square size: write just the area
      text = String(r.w * r.h);
      fit = fitLabel(r.w * cell, r.h * cell, widthAt(text), opts);
    }
    if (!fit) return;
    const [cx, cy] = P(r.x + r.w / 2, r.y + r.h / 2);
    g.save();
    g.translate(cx, cy);
    if (fit.vertical) g.rotate(-Math.PI / 2);
    g.font = font(fit.size);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(2, fit.size * 0.22); // a white halo keeps the digits readable over the grid
    g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    g.strokeText(text, 0, 0);
    g.fillStyle = darker(COL[r.owner], 1.6);
    g.fillText(text, 0, 0);
    g.restore();
  }

  paintWalk(P, cell, k) {
    const { g2d: g, game } = this;
    const bad = game.walkProblem() !== null;
    const col = bad ? GREY : COL[game.turn];
    const [ax, ay] = game.anchor;
    const [hx, hy] = game.head;
    const [x0, y0] = P(Math.min(ax, hx), Math.min(ay, hy));
    const [x1, y1] = P(Math.max(ax, hx), Math.max(ay, hy));
    g.fillStyle = bad ? 'rgba(127, 140, 141, 0.16)' : `${col}37`; // ~22 % of the player's colour
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (bad) { // grey hatching = "not allowed"
      this.hatch ||= this.makeHatch();
      g.fillStyle = this.hatch;
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    g.strokeStyle = col;
    g.lineWidth = 4 * k + 1;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(...P(ax, ay));
    g.lineTo(...P(hx, ay));
    g.lineTo(...P(hx, hy));
    g.stroke();
    g.fillStyle = col;
    g.beginPath();
    g.arc(...P(ax, ay), 7 * k, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(...P(hx, hy), 7 * k, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // step counts sit on the inner side of the walk lines, so they never fall outside the field
    g.fillStyle = col;
    g.font = `bold ${Math.round(cell * 0.55)}px system-ui, sans-serif`;
    g.textBaseline = 'middle';
    if (hx !== ax) {
      g.textAlign = 'center';
      const [tx, ty] = P((ax + hx) / 2, ay > 0 ? ay - 0.55 : ay + 0.55);
      g.fillText(String(Math.abs(hx - ax)), tx, ty);
    }
    if (hy !== ay) {
      const right = hx < game.W;
      g.textAlign = right ? 'left' : 'right';
      const [tx, ty] = P(right ? hx + 0.15 : hx - 0.15, (ay + hy) / 2);
      g.fillText(String(Math.abs(hy - ay)), tx, ty);
    }
  }

  /** A grey diagonal-stripe pattern (bottom-left to top-right). */
  makeHatch() {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const x = c.getContext('2d');
    x.strokeStyle = GREY;
    x.lineWidth = 1.3;
    x.beginPath();
    x.moveTo(0, 8); x.lineTo(8, 0);
    x.moveTo(-2, 2); x.lineTo(2, -2);
    x.moveTo(6, 10); x.lineTo(10, 6);
    x.stroke();
    return this.g2d.createPattern(c, 'repeat');
  }
}
