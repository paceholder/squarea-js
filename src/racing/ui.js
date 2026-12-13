// Plaid Racing: DOM, canvas rendering and input. All rules live in rules.js / ai.js / track.js.
import { randomRng } from '../rng.js';
import { Game, DIRS, MINW, MINH, nodeKey } from './rules.js';
import { chooseMove, LEVELS } from './ai.js';
import { STARTX } from './track.js';
import { CELL, M, sheetLayout } from './layout.js';
import { strings, fmt, plural } from './strings.js';

const COLORS = ['#d63031', '#0984e3', '#00a86b'];
const PC_DELAY = 500; // ms before the computer moves, so its moves can be followed
const REFIT_DELAY = 150; // ms of calm before a fresh track is regenerated for a new size
const LEVEL_KEYS = Object.keys(LEVELS);

const CSS = `
.racing-root { box-sizing: border-box; display: flex; flex-direction: column; height: 100%;
  min-height: 560px; padding: 8px; border-radius: 8px; background: #fdfdf6; color: #2d3436;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.racing-root *, .racing-root *::before, .racing-root *::after { box-sizing: border-box; }
.racing-hidden { display: none !important; }
.racing-menu { flex: 1; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 14px; padding: 12px; overflow: auto; }
.racing-title { margin: 0; font-size: clamp(28px, 6vw, 56px); font-weight: bold; text-align: center; }
.racing-sub { font-size: 20px; }
.racing-cols { display: flex; flex-wrap: wrap; justify-content: center; gap: 24px 30px; }
.racing-col { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 170px; }
.racing-num { width: 150px; height: 150px; font-size: 72px; font-weight: bold; line-height: 1;
  background: #f1f2f6; border: 2px solid #b2bec3; border-radius: 12px; cursor: pointer; }
.racing-num.racing-on { border: 5px solid #2d3436; background: #fff3c4; }
.racing-cap { margin-top: 6px; font-size: 15px; text-align: center; }
.racing-opt { display: flex; align-items: center; gap: 6px; font-size: 17px; cursor: pointer;
  align-self: flex-start; margin-left: 14px; }
.racing-levels { align-self: flex-start; margin-left: 24px; display: flex; flex-direction: column;
  gap: 4px; }
.racing-levels .racing-opt { font-size: 16px; margin-left: 14px; }
.racing-go { width: min(320px, 90%); height: 76px; margin-top: 8px; font-size: 34px;
  font-weight: bold; color: #fff; background: #00a86b; border: 0; border-radius: 10px;
  cursor: pointer; }
.racing-go:active { background: #008a58; }
.racing-hint { max-width: 640px; text-align: center; font-size: 14px; color: #636e72; }
.racing-game { flex: 1; display: flex; flex-direction: column; min-height: 0; gap: 6px; }
.racing-info { min-height: 1.5em; text-align: center; font-size: 16px; font-weight: bold; }
.racing-stage { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden;
  background: #fff; border-radius: 6px; }
.racing-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block;
  touch-action: manipulation; }
.racing-stats { min-height: 1.4em; text-align: center; font-size: 14px; }
.racing-bar { display: flex; justify-content: center; gap: 10px; }
.racing-btn { padding: 8px 16px; font-size: 15px; color: #2d3436; background: #f1f2f6;
  border: 1px solid #b2bec3; border-radius: 8px; cursor: pointer; }
.racing-btn:hover { background: #e4e7ee; }
`;

let instances = 0;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function injectCss() {
  if (document.getElementById('racing-style')) return;
  const s = document.createElement('style');
  s.id = 'racing-style';
  s.textContent = CSS;
  document.head.appendChild(s);
}

export class RacingUI {
  constructor(container) {
    injectCss();
    this.id = ++instances;
    this.container = container;
    this.game = new Game(randomRng);
    this.active = true; // false while the tab is hidden: no timers run
    this.inGame = false; // game page shown (as opposed to the start menu)
    this.hover = null;
    this.pcTimer = null;
    this.refitTimer = null;
    this.cw = this.ch = 0; // stage size in CSS pixels
    this.dpr = 1;
    this.cellPx = CELL;
    this.bg = null;
    // start menu choices (Red is always the human; "computer" applies to the other players)
    this.settings = { n: 1, computer: { 2: false, 3: false }, level: { 2: 'Medium', 3: 'Medium' } };

    this.buildMenu();
    this.buildGame();
    this.renderTexts();

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.stage);
  }

  // ---------- text ----------
  get strs() {
    return strings;
  }

  name(idx) {
    const s = this.strs;
    if (this.game.isPc(idx)) {
      return fmt(s.nameWithPc, { name: s.names[idx], level: s.levels[this.game.level] });
    }
    return s.names[idx];
  }

  renderTexts() {
    const s = this.strs;
    this.title.textContent = s.title;
    this.sub.textContent = s.howMany;
    this.hint.textContent = s.hint;
    this.go.textContent = s.start;
    for (const n of [1, 2, 3]) {
      const c = this.cols[n];
      c.cap.textContent = n === 1 ? s.timeTrial : s.others;
      if (n > 1) {
        c.humanText.textContent = s.human;
        c.pcText.textContent = s.computer;
        for (const k of LEVEL_KEYS) c.levelText[k].textContent = s.levels[k];
      }
    }
    this.newBtn.textContent = s.newTrack;
    this.menuBtn.textContent = s.menu;
    this.canvas.setAttribute('aria-label', s.canvasLabel);
    this.bg = null; // the START / FINISH labels are part of the cached background
    if (this.game.track) this.refresh();
  }

  // ---------- DOM ----------
  buildMenu() {
    this.root = el('div', 'racing-root');
    this.menu = el('div', 'racing-menu');
    this.title = el('h1', 'racing-title');
    this.sub = el('div', 'racing-sub');
    this.menu.append(this.title, this.sub);
    const row = el('div', 'racing-cols');
    this.cols = {};
    for (const n of [1, 2, 3]) {
      const col = el('div', 'racing-col');
      const btn = el('button', 'racing-num', String(n));
      btn.type = 'button';
      btn.style.color = COLORS[n - 1];
      btn.addEventListener('click', () => this.selectColumn(n));
      const cap = el('div', 'racing-cap');
      col.append(btn, cap);
      const c = { col, btn, cap };
      if (n > 1) {
        const group = `racing-who-${this.id}-${n}`;
        const radio = (name, value, checked, onPick) => {
          const label = el('label', 'racing-opt');
          const input = el('input');
          input.type = 'radio';
          input.name = name;
          input.value = value;
          input.checked = checked;
          input.addEventListener('change', () => {
            onPick();
            this.selectColumn(n); // picking an option also selects its column
          });
          const text = el('span');
          label.append(input, text);
          return { label, input, text };
        };
        const human = radio(group, 'human', true, () => this.setComputer(n, false));
        const pc = radio(group, 'pc', false, () => this.setComputer(n, true));
        c.humanText = human.text;
        c.pcText = pc.text;
        c.levels = el('div', 'racing-levels racing-hidden');
        c.levelText = {};
        for (const k of LEVEL_KEYS) {
          const lv = radio(`racing-lv-${this.id}-${n}`, k, k === 'Medium', () => {
            this.settings.level[n] = k;
          });
          c.levelText[k] = lv.text;
          c.levels.append(lv.label);
        }
        col.append(human.label, pc.label, c.levels);
      }
      this.cols[n] = c;
      row.append(col);
    }
    this.menu.append(row);
    this.go = el('button', 'racing-go');
    this.go.type = 'button';
    this.go.addEventListener('click', () => this.startFromMenu());
    this.hint = el('div', 'racing-hint');
    this.menu.append(this.go, this.hint);
    this.root.append(this.menu);
    this.container.append(this.root);
    this.selectColumn(1);
  }

  buildGame() {
    this.gamePage = el('div', 'racing-game racing-hidden');
    this.info = el('div', 'racing-info');
    this.stage = el('div', 'racing-stage');
    this.canvas = el('canvas');
    this.canvas.setAttribute('role', 'img');
    this.stage.append(this.canvas);
    this.stats = el('div', 'racing-stats');
    const bar = el('div', 'racing-bar');
    this.newBtn = el('button', 'racing-btn');
    this.menuBtn = el('button', 'racing-btn');
    this.newBtn.type = this.menuBtn.type = 'button';
    this.newBtn.addEventListener('click', () => this.startGame(this.game.nplayers));
    this.menuBtn.addEventListener('click', () => this.showMenu());
    bar.append(this.newBtn, this.menuBtn);
    this.gamePage.append(this.info, this.stage, this.stats, bar);
    this.root.append(this.gamePage);
    this.ctx2d = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointermove', (ev) => this.onPointerMove(ev));
    this.canvas.addEventListener('pointerdown', (ev) => this.onPointerDown(ev));
    this.canvas.addEventListener('pointerleave', (ev) => {
      if (ev.pointerType !== 'touch') this.setHover(null);
    });
  }

  selectColumn(n) {
    this.settings.n = n;
    for (const k of [1, 2, 3]) this.cols[k].btn.classList.toggle('racing-on', k === n);
  }

  setComputer(n, on) {
    this.settings.computer[n] = on;
    this.cols[n].levels.classList.toggle('racing-hidden', !on);
  }

  showMenu() {
    this.clearTimers();
    this.inGame = false;
    this.hover = null;
    this.gamePage.classList.add('racing-hidden');
    this.menu.classList.remove('racing-hidden');
  }

  startFromMenu() {
    const n = this.settings.n;
    const computers = n > 1 && this.settings.computer[n];
    const level = n > 1 ? this.settings.level[n] : 'Medium';
    this.menu.classList.add('racing-hidden');
    this.gamePage.classList.remove('racing-hidden');
    this.inGame = true;
    this.layout();
    this.startGame(n, computers, level);
  }

  // ---------- lifecycle ----------
  activate() {
    this.active = true;
    this.layout();
    if (this.inGame) this.scheduleComputer();
  }

  deactivate() {
    this.active = false;
    this.clearTimers();
  }

  destroy() {
    this.clearTimers();
    this.resizeObserver.disconnect();
    this.root.remove();
  }

  clearTimers() {
    clearTimeout(this.pcTimer);
    clearTimeout(this.refitTimer);
    this.pcTimer = this.refitTimer = null;
  }

  // ---------- game flow ----------
  /** Sheet size in cells for the current stage size. */
  cells() {
    const { W, H } = sheetLayout(this.cw, this.ch, MINW, MINH);
    return [W, H];
  }

  startGame(n, computers, level) {
    this.clearTimers();
    this.layout();
    const [W, H] = this.cells();
    this.game.start(n, { W, H, computers, level });
    this.hover = null;
    this.bg = null;
    this.updateScale();
    this.refresh();
    this.scheduleComputer();
  }

  onResize() {
    this.layout();
    // before the first move the track is regenerated to fit the new size
    const g = this.game;
    if (this.inGame && g.track && g.fresh && this.active) {
      clearTimeout(this.refitTimer);
      this.refitTimer = setTimeout(() => {
        this.refitTimer = null;
        const [W, H] = this.cells();
        if (this.inGame && g.fresh && g.track && (W !== g.track.W || H !== g.track.H)) {
          this.startGame(g.nplayers);
        }
      }, REFIT_DELAY);
    }
  }

  scheduleComputer() {
    clearTimeout(this.pcTimer);
    this.pcTimer = null;
    const g = this.game;
    if (!this.active || !this.inGame || g.over || !g.isPc() || !g.cands.length) return;
    this.pcTimer = setTimeout(() => {
      this.pcTimer = null;
      if (!this.active || !this.inGame || g.over || !g.isPc()) return;
      const c = chooseMove(g);
      if (c) this.playMove(c);
    }, PC_DELAY);
  }

  playMove(c) {
    this.game.play(c);
    this.hover = null;
    this.refresh();
    this.scheduleComputer();
  }

  humanCanAct() {
    return this.inGame && this.game.track && !this.game.over && !this.game.isPc();
  }

  // ---------- input ----------
  P(x, y) {
    const t = this.game.track;
    return [(this.cw - t.W * this.cellPx) / 2 + x * this.cellPx,
      (this.ch - t.H * this.cellPx) / 2 + y * this.cellPx];
  }

  /** The option whose dot is nearest to the pointer, within reach. */
  candAt(ev) {
    const r = this.canvas.getBoundingClientRect();
    const px = ev.clientX - r.left, py = ev.clientY - r.top;
    const reach = Math.max(this.cellPx * 0.5, ev.pointerType === 'mouse' ? 8 : 18);
    let best = null, bd = reach;
    for (const c of this.game.cands) {
      const [qx, qy] = this.P(c.show[0], c.show[1]);
      const d = Math.hypot(qx - px, qy - py);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  setHover(c) {
    if (c !== this.hover) {
      this.hover = c;
      if (this.game.track) this.refresh();
    }
  }

  onPointerMove(ev) {
    if (ev.pointerType === 'touch') return;
    this.setHover(this.humanCanAct() ? this.candAt(ev) : null);
  }

  onPointerDown(ev) {
    if (!this.humanCanAct()) return;
    const c = this.candAt(ev);
    if (ev.pointerType === 'mouse') {
      if (c) this.playMove(c);
    } else if (c && c === this.hover) {
      this.playMove(c); // second tap on the previewed option
    } else {
      this.setHover(c); // first tap previews it (there is no hover on touch screens)
    }
  }

  // ---------- status text ----------
  refresh() {
    const g = this.game, s = this.strs;
    const pl = g.players[g.turn];
    let t;
    if (g.over) {
      t = fmt(s.wins, {
        name: this.name(pl.idx), turns: pl.turns, turnWord: plural(pl.turns, s.turnWord),
      });
    } else {
      t = fmt(s.turnOf, { name: this.name(pl.idx), speed: pl.speed });
      if (this.hover) {
        t += fmt(s.toSpeed, { speed: this.hover.v });
        if (this.hover.status === 'crash') t += s.crashMark;
      } else if (g.event) {
        const msg = fmt(g.event.type === 'crash' ? s.crashed : s.blocked, { name: this.name(g.event.player) });
        t = msg + '  ' + t;
      }
    }
    this.info.textContent = t;
    this.info.style.color = COLORS[pl.idx];
    this.stats.textContent = g.players.map((p) => fmt(s.statsItem, {
      name: this.name(p.idx),
      turns: p.turns,
      turnWord: plural(p.turns, s.turnWord),
      crashes: p.crashes,
      crashWord: plural(p.crashes, s.crashWord),
    })).join('   |   ');
    this.draw();
  }

  // ---------- drawing ----------
  /** Match the canvas to the stage size and device pixel ratio. Returns false while hidden. */
  layout() {
    const w = this.stage.clientWidth, h = this.stage.clientHeight;
    if (w < 10 || h < 10) return false;
    const dpr = window.devicePixelRatio || 1;
    if (w !== this.cw || h !== this.ch || dpr !== this.dpr) {
      this.cw = w;
      this.ch = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.bg = null;
      this.updateScale();
      if (this.game.track) this.draw();
    }
    return true;
  }

  updateScale() {
    const t = this.game.track;
    const { cell } = sheetLayout(this.cw, this.ch, MINW, MINH);
    // squares grow on big screens; they shrink only when even the smallest sheet does not fit
    this.cellPx = t ? Math.min(cell, (this.cw - 2 * M) / t.W, (this.ch - 2 * M) / t.H) : cell;
  }

  makeBg() {
    const t = this.game.track, s = this.strs, u = this.cellPx / 17;
    const c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext('2d');
    g.scale(this.dpr, this.dpr);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, this.cw, this.ch);
    const path = (pts) => {
      pts.forEach((p, i) => {
        const [x, y] = this.P(p[0], p[1]);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
    };
    g.beginPath();
    path(t.left.concat(t.right.slice().reverse()));
    g.closePath();
    g.fillStyle = 'rgb(255, 243, 196)';
    g.fill();
    g.strokeStyle = '#b9c8e4';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= t.W; i++) {
      const [x0, y0] = this.P(i, 0), [x1, y1] = this.P(i, t.H);
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
    }
    for (let j = 0; j <= t.H; j++) {
      const [x0, y0] = this.P(0, j), [x1, y1] = this.P(t.W, j);
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
    }
    g.stroke();
    g.strokeStyle = '#2d3436';
    g.lineWidth = 5 * u;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    path(t.left);
    g.stroke();
    g.beginPath();
    path(t.right);
    g.stroke();
    g.beginPath();
    path([t.left[0], t.right[0]]);
    g.stroke();
    g.beginPath();
    path([t.left[t.left.length - 1], t.right[t.right.length - 1]]);
    g.stroke();
    for (const [x1, y1, x2, y2] of [t.startLine, t.finishLine]) {
      const [ax, ay] = this.P(x1, y1), [bx, by] = this.P(x2, y2);
      g.lineCap = 'butt';
      g.lineWidth = 6 * u;
      g.strokeStyle = '#000';
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
      g.stroke();
      g.strokeStyle = '#fff'; // chequered: white dashes over the black line
      g.setLineDash([6 * u, 6 * u]);
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
      g.stroke();
      g.setLineDash([]);
    }
    g.fillStyle = '#000';
    g.font = `bold ${Math.round(13 * u)}px system-ui, sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    const [sx, sy] = this.P(STARTX - 1.2, t.startLine[1] - 0.5);
    g.fillText(s.startLabel, sx, sy);
    const [fx, fy] = this.P(t.fin - 2.5, t.finishLine[1] - 0.5);
    g.fillText(s.finishLabel, fx, fy);
    this.bg = c;
  }

  draw() {
    const g = this.game;
    const c = this.ctx2d;
    if (!g.track || !this.cw) return;
    if (!this.bg) this.makeBg();
    const u = this.cellPx / 17;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.cw, this.ch);
    c.drawImage(this.bg, 0, 0, this.cw, this.ch);
    const circle = (x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
    };
    const cross = (x, y, r) => {
      c.beginPath();
      c.moveTo(x - r, y - r);
      c.lineTo(x + r, y + r);
      c.moveTo(x - r, y + r);
      c.lineTo(x + r, y - r);
      c.stroke();
    };
    // trails, stops and wall hits
    for (const pl of g.players) {
      const col = COLORS[pl.idx];
      for (const seg of pl.trail) {
        c.strokeStyle = col;
        c.lineWidth = 2.5 * u;
        c.lineCap = c.lineJoin = 'round';
        c.beginPath();
        seg.forEach((n, i) => {
          const [x, y] = this.P(n[0], n[1]);
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        });
        c.stroke();
        c.fillStyle = col;
        for (const n of seg) {
          const [x, y] = this.P(n[0], n[1]);
          circle(x, y, (pl.stops.has(nodeKey(n)) ? 4.5 : 1.8) * u);
          c.fill();
        }
      }
      c.strokeStyle = '#e17055';
      c.lineWidth = 3 * u;
      for (const h of pl.hits) {
        const [x, y] = this.P(h[0], h[1]);
        cross(x, y, 5 * u);
      }
    }
    const cur = g.players[g.turn];
    if (!g.over && !g.isPc()) {
      // the options: a dot per legal move, a grey cross for a move that would crash
      for (const cand of g.cands) {
        const [x, y] = this.P(cand.show[0], cand.show[1]);
        if (cand.status === 'crash') {
          c.strokeStyle = '#b2b2b2';
          c.lineWidth = 2 * u;
          cross(x, y, 4 * u);
        } else {
          c.fillStyle = COLORS[cur.idx] + '46';
          c.strokeStyle = COLORS[cur.idx];
          c.lineWidth = 2 * u;
          circle(x, y, 6 * u);
          c.fill();
          c.stroke();
        }
      }
      if (this.hover) {
        const h = this.hover;
        const [cx, cy] = this.P(cur.pos[0], cur.pos[1]);
        const [hx, hy] = this.P(h.show[0], h.show[1]);
        c.strokeStyle = COLORS[cur.idx];
        c.lineWidth = 2 * u;
        c.setLineDash([6 * u, 4 * u]);
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(hx, hy);
        c.stroke();
        c.setLineDash([]);
        const [dx, dy] = DIRS[h.d];
        c.strokeStyle = '#000';
        c.fillStyle = '#fff';
        c.lineWidth = 1;
        const steps = h.status === 'finish' ? h.path.length - 1 : h.v;
        for (let i = 1; i < steps; i++) { // a tick on every cell passed
          const [tx, ty] = this.P(cur.pos[0] + dx * i, cur.pos[1] + dy * i);
          circle(tx, ty, 2.5 * u);
          c.fill();
          c.stroke();
        }
        c.lineWidth = 2;
        circle(hx, hy, 8 * u);
        c.stroke();
      }
    }
    // cars: the player on turn is drawn last, on top
    const order = g.players.filter((p) => p !== cur).concat(cur);
    c.font = `bold ${Math.round(14 * u)}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const pl of order) {
      const [x, y] = this.P(pl.pos[0], pl.pos[1]);
      c.fillStyle = COLORS[pl.idx];
      c.strokeStyle = '#000';
      c.lineWidth = 2;
      circle(x, y, 10 * u);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.fillText(String(pl.speed), x, y + 0.5); // current speed
      const [dx, dy] = DIRS[pl.dir];
      const n = Math.hypot(dx, dy);
      c.strokeStyle = '#000';
      c.beginPath();
      c.moveTo(x + (dx / n) * 10 * u, y + (dy / n) * 10 * u);
      c.lineTo(x + (dx / n) * 17 * u, y + (dy / n) * 17 * u);
      c.stroke();
    }
  }
}
