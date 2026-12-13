// Plaid Duel in the browser: a canvas board plus a small control bar.
import { Game, N, RED, BLUE } from './rules.js';
import { chooseMove, choosePlacement, LEVELS } from './ai.js';
import { t } from './strings.js';
import { randomRng } from '../rng.js';

const CELL = 30;
const PAD = 40;
const SIZE = N * CELL + 2 * PAD; // logical canvas size; scaled to the real size when drawing
const COL = ['#d63031', '#0984e3'];
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
// Letter keys by layout; WARS are the WASD positions on a Colemak keyboard.
const LETTERS = {
  wasd: { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] },
  wars: { w: [0, -1], r: [0, 1], a: [-1, 0], s: [1, 0] },
};
const KEYS_STORE = 'squarea.duel.keys';

const CSS = `
.duel { display: flex; flex-direction: column; align-items: center; gap: 12px; color: #2d3436; }
.duel-info { margin: 0; min-height: 1.6em; font-size: 17px; font-weight: 700; text-align: center; }
.duel-board { width: min(100%, ${SIZE}px); }
.duel-board canvas { display: block; width: 100%; aspect-ratio: 1; background: #fff; border-radius: 8px;
  box-shadow: 0 1px 6px rgba(0,0,0,.18); touch-action: manipulation; }
.duel-bar { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: center; }
.duel-bar label { display: flex; align-items: center; gap: 6px; }
`;

export class DuelUI {
  constructor(container) {
    this.t = t;
    this.rng = randomRng;
    this.game = new Game();
    this.aiTimer = null;
    this.active = false;
    this.build(container);
    this.applyTexts();
    this.reset();
  }

  build(container) {
    const style = document.createElement('style');
    style.textContent = CSS;
    container.append(style);
    const root = document.createElement('div');
    root.className = 'duel';
    root.innerHTML = `
      <p class="duel-info" aria-live="polite"></p>
      <div class="duel-board"><canvas></canvas></div>
      <div class="duel-bar">
        <label><input type="checkbox" class="duel-ai" checked><span class="duel-l-computer"></span></label>
        <label><span class="duel-l-level"></span>
          <select class="duel-level">${LEVELS.map((l) => `<option value="${l}"></option>`).join('')}</select></label>
        <label><span class="duel-l-keys"></span>
          <select class="duel-keys"><option value="wasd"></option><option value="wars"></option></select></label>
        <button type="button" class="duel-new"></button>
      </div>`;
    container.append(root);
    this.root = root;
    const $ = (s) => root.querySelector(s);
    this.info = $('.duel-info');
    this.canvas = $('canvas');
    this.g = this.canvas.getContext('2d');
    this.aiBox = $('.duel-ai');
    this.levelBox = $('.duel-level');
    this.levelBox.value = 'medium';
    this.keysBox = $('.duel-keys');
    try { this.keysBox.value = localStorage.getItem(KEYS_STORE) === 'wars' ? 'wars' : 'wasd'; } catch { /* ignore */ }

    this.canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    $('.duel-new').addEventListener('click', () => this.reset());
    this.aiBox.addEventListener('change', () => this.reset());
    this.levelBox.addEventListener('change', () => this.reset());
    this.keysBox.addEventListener('change', () => {
      try { localStorage.setItem(KEYS_STORE, this.keysBox.value); } catch { /* ignore */ }
      this.updateInfo();
    });
    this.onKeyBound = (e) => this.onKey(e);
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(this.canvas);
  }

  applyTexts() {
    const { t, root } = this;
    const $ = (s) => root.querySelector(s);
    $('.duel-l-computer').textContent = t('computer');
    $('.duel-l-level').textContent = t('level');
    $('.duel-l-keys').textContent = t('keys');
    $('.duel-new').textContent = t('newGame');
    [...this.levelBox.options].forEach((o) => { o.textContent = t(o.value); });
    this.keysBox.options[0].textContent = t('keysWasd');
    this.keysBox.options[1].textContent = t('keysWars');
    this.updateInfo();
  }

  // ---- game flow ----
  reset() {
    this.cancelAI();
    this.game.reset();
    this.afterAction();
  }

  isAiTurn() {
    return this.aiBox.checked && this.game.turn === BLUE;
  }

  afterAction() {
    this.updateInfo();
    this.draw();
    this.scheduleAI();
  }

  scheduleAI() {
    this.cancelAI();
    if (this.active && this.game.phase !== 'over' && this.isAiTurn()) {
      this.aiTimer = setTimeout(() => this.aiMove(), 250);
    }
  }

  cancelAI() {
    clearTimeout(this.aiTimer);
    this.aiTimer = null;
  }

  aiMove() {
    this.aiTimer = null;
    const { game } = this;
    if (game.phase === 'over' || !this.isAiTurn()) return;
    if (game.phase === 'place') game.place(choosePlacement(game));
    else game.step(chooseMove(game, this.levelBox.value, this.rng));
    this.afterAction();
  }

  // ---- input ----
  onPointer(e) {
    const { game } = this;
    if (game.phase === 'over' || this.isAiTurn()) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (SIZE / rect.width) - PAD;
    const py = (e.clientY - rect.top) * (SIZE / rect.width) - PAD;
    const x = Math.round(px / CELL);
    const y = Math.round(py / CELL);
    if (x < 0 || x > N || y < 0 || y > N) return;
    if (Math.abs(px - x * CELL) > CELL * 0.45 || Math.abs(py - y * CELL) > CELL * 0.45) return;
    const ok = game.phase === 'place' ? game.place([x, y]) : game.step([x, y]);
    if (ok) this.afterAction();
  }

  /** Direction for a key press by the player on turn, or null. */
  direction(e) {
    const letters = LETTERS[this.keysBox.value];
    const arrow = ARROWS[e.key];
    const letter = letters[e.key.toLowerCase()];
    if (this.aiBox.checked) return arrow || letter || null;
    return (this.game.turn === RED ? arrow : letter) || null;
  }

  onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (document.querySelector('dialog[open]')) return; // the help dialog is modal
    const { game } = this;
    const d = game.phase === 'play' && !this.isAiTurn() ? this.direction(e) : null;
    if (!d) return;
    e.preventDefault();
    const [x, y] = game.pos[game.turn];
    if (game.step([x + d[0], y + d[1]])) this.afterAction();
  }

  // ---- tab lifecycle ----
  activate() {
    this.active = true;
    window.addEventListener('keydown', this.onKeyBound);
    this.resize();
    this.scheduleAI();
  }

  deactivate() {
    this.active = false;
    window.removeEventListener('keydown', this.onKeyBound);
    this.cancelAI();
  }

  // ---- drawing ----
  updateInfo() {
    const { t, game } = this;
    const name = (p) => t(p === RED ? 'red' : 'blue');
    let text;
    if (game.phase === 'place') {
      text = this.isAiTurn() ? t('aiPlacing') : t('place', { name: name(game.turn) });
    } else if (game.phase === 'play') {
      const set = t(this.keysBox.value === 'wars' ? 'keysWars' : 'keysWasd');
      let keys;
      if (this.aiBox.checked) keys = t('keysAny', { set });
      else keys = game.turn === RED ? t('keysArrows') : t('keysSet', { set });
      text = t('play', { name: name(game.turn), keys });
    } else {
      text = t('over', { loser: name(game.turn), winner: name(game.winner) });
    }
    this.info.textContent = text;
    this.info.style.color = COL[game.phase === 'over' ? game.winner : game.turn];
  }

  resize() {
    const w = this.canvas.clientWidth;
    if (!w) return; // hidden tab
    const px = Math.round(w * (window.devicePixelRatio || 1));
    if (this.canvas.width !== px) {
      this.canvas.width = px;
      this.canvas.height = px;
    }
    this.draw();
  }

  draw() {
    const { g, canvas, game } = this;
    if (!canvas.width) return;
    const k = canvas.width / SIZE;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, SIZE, SIZE);
    g.lineCap = 'round';
    const xy = (n) => [PAD + n[0] * CELL, PAD + n[1] * CELL];
    const line = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    const dot = (n, r, fill, stroke, lw) => {
      g.beginPath();
      g.arc(...xy(n), r, 0, Math.PI * 2);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
    };
    const L = PAD, T = PAD, R = PAD + N * CELL, B = R;
    g.strokeStyle = '#cccccc';
    g.lineWidth = 1;
    for (let i = 0; i <= N; i++) {
      line([L, PAD + i * CELL], [R, PAD + i * CELL]);
      line([PAD + i * CELL, T], [PAD + i * CELL, B]);
    }
    g.lineWidth = 6; // borders: top+left red, bottom+right blue
    g.strokeStyle = COL[RED];
    line([L, T], [R, T]);
    line([L, T], [L, B]);
    g.strokeStyle = COL[BLUE];
    line([L, B], [R, B]);
    line([R, T], [R, B]);
    g.lineWidth = 4;
    for (const [a, b, p] of game.edges) {
      g.strokeStyle = COL[p];
      line(xy(a), xy(b));
    }
    for (const [key, p] of game.visited) dot([key % (N + 1), Math.floor(key / (N + 1))], 3, COL[p]);
    if (game.phase === 'play' && !this.isAiTurn()) {
      for (const m of game.moves(game.pos[game.turn], game.turn)) dot(m, 5, null, COL[game.turn], 2);
    }
    for (const p of [RED, BLUE]) if (game.pos[p]) dot(game.pos[p], 8, COL[p], '#000', 2);
  }
}
