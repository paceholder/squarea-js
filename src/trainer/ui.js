// The multiplication trainer in the browser: a statistics strip, one big question and the heat map page.
// Question choice and the tally live in session.js, the long-term record in ../area/stats.js; this file is DOM and input.
import { sharedStats } from '../area/stats.js';
import { HEAT_CSS, injectHeatCss, renderHeat } from '../heatview.js';
import { Session, TABLES, mastered, isSlowAnswer } from './session.js';
import { decimal, lang } from '../i18n.js';
import { HINT_AFTER_SECONDS, hintFor } from './hints.js';
import { strings as s, fmt } from './strings.js';

const MAX_KEY = 'squarea.trainer.max';
const WRONG_DELAY_MS = 1000;  // a full-length wrong answer left alone this long turns yellow...
const WARN_MS = 1000;         // ...and this much longer counts as a miss (time to fix a typo)
const GOOD_MSG_MS = 2500;    // how long the "Right!" line stays under the next question
const ACCEPT_DELAY_MS = 400; // how long a complete right answer stays on screen before it is accepted

const CSS = `
.tr-root { box-sizing: border-box; height: 100%; min-height: 460px; display: flex; flex-direction: column; gap: 12px;
  padding: 8px; border-radius: 8px; background: #fdfdf6; color: #2d3436;
  font: 16px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.tr-root *, .tr-root *::before, .tr-root *::after { box-sizing: border-box; }
.tr-hidden { display: none !important; }
.tr-btn { font: inherit; color: #2d3436; background: #f1f2f6; border: 2px solid #b2bec3; border-radius: 10px;
  padding: 8px 14px; cursor: pointer; }
.tr-btn:hover:not(:disabled) { border-color: #0984e3; }
.tr-btn:focus-visible, .tr-select:focus-visible { outline: 3px solid #fdcb6e; outline-offset: 2px; }
.tr-select { font: inherit; height: 40px; padding: 0 10px; color: #2d3436; background: #fff; border: 2px solid #b2bec3; border-radius: 10px; }

.tr-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 8px 10px;
  background: #fff; border-radius: 10px; box-shadow: 0 1px 6px rgba(0, 0, 0, .15); }
.tr-figures { flex: 1; display: flex; flex-wrap: wrap; gap: 6px 22px; }
.tr-fig { display: flex; flex-direction: column; line-height: 1.15; }
.tr-fig span { font-size: 12px; color: #636e72; text-transform: uppercase; letter-spacing: .4px; }
.tr-fig b { font-size: 22px; font-variant-numeric: tabular-nums; }
.tr-fig[data-k="right"] b { color: #00a86b; }
.tr-fig[data-k="wrong"] b { color: #d63031; }
.tr-tools { display: flex; gap: 8px; }

.tr-quiz { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; padding: 12px; }
.tr-task { display: flex; align-items: baseline; justify-content: center; gap: .3em; padding: 0 .4em; border-radius: 16px;
  font-size: clamp(44px, 13vw, 130px); font-weight: 800; line-height: 1.15; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tr-input { width: 3.1ch; font: inherit; color: #0984e3; text-align: left; background: transparent; border: 0;
  border-bottom: .06em solid #0984e3; border-radius: 0; padding: 0; outline: none; }
.tr-input.tr-pending { color: #2d3436; background: #ffeaa7; border-bottom-color: #e17055; }
.tr-input:disabled { color: #d63031; opacity: 1; -webkit-text-fill-color: #d63031; }
.tr-task.tr-flash { animation: tr-flash .5s ease-out; }
@keyframes tr-flash { from { background: #9be3b4; } to { background: transparent; } }
.tr-task.tr-miss { background: #ffd6d3; }
.tr-answer { color: #00a86b; }
.tr-msg { min-height: 1.6em; margin: 0; font-size: clamp(16px, 2.4vw, 22px); font-weight: 600; text-align: center; }
.tr-msg.tr-good { color: #008a58; }
.tr-msg.tr-bad { color: #c0392b; }
.tr-actions { display: flex; gap: 10px; }
.tr-actions .tr-btn { min-width: 130px; height: 46px; font-size: 17px; }
.tr-actions .tr-ok { color: #fff; background: #00a86b; border-color: #008a58; font-weight: 700; }
.tr-bigpause { width: min(100%, 420px); height: 64px; font-size: 22px; font-weight: 700; }
.tr-paused { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 12px; }
.tr-paused h2 { margin: 0; font-size: clamp(32px, 8vw, 64px); }
.tr-next { color: #fff; background: #0984e3; border-color: #0768b5; font-weight: 700; }

.tr-stats { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 12px; overflow: auto; }
.tr-stats h2 { margin: 0; }
.tr-stats p { margin: 0; max-width: 640px; text-align: center; }
.tr-statbar { display: flex; gap: 10px; position: sticky; bottom: -12px; padding: 8px 12px 10px; background: #fdfdf6; border-radius: 10px; }
`;

function injectCss() {
  if (document.getElementById('trainer-style')) return;
  const el = document.createElement('style');
  el.id = 'trainer-style';
  el.textContent = CSS + HEAT_CSS;
  document.head.appendChild(el);
}

function storedMax() {
  try {
    const n = Number(localStorage.getItem(MAX_KEY));
    return TABLES.includes(n) ? n : 10;
  } catch {
    return 10;
  }
}

export class TrainerUI {
  constructor(container) {
    injectCss();
    injectHeatCss();
    this.container = container;
    this.stats = sharedStats();
    this.session = new Session();
    this.maxn = storedMax();
    this.q = null;        // the current question [a, b]
    this.phase = 'ask';   // 'ask': waiting for an answer; 'show': a miss is on screen, Enter continues
    this.view = 'quiz';
    this.t0 = 0;          // when the question appeared (ms), moved forward by any pause
    this.pausedAt = null;
    this.hinted = false;  // the hint was shown for the current question
    this.hintTimer = null;
    this.active = false;
    this.resetArmed = false;
    this.onKey = (e) => this.handleKey(e);
    this.build();
    this.ask();
    this.refreshFigures();
  }

  build() {
    const root = document.createElement('div');
    root.className = 'tr-root';
    root.innerHTML = `
      <div class="tr-top">
        <div class="tr-figures">
          ${['right', 'wrong', 'streak', 'avg', 'mastered'].map((k) => `<div class="tr-fig" data-k="${k}"><span>${s[k]}</span><b>–</b></div>`).join('')}
        </div>
        <div class="tr-tools">
          <select class="tr-select" aria-label="${fmt(s.tables, { n: '' }).trim()}">
            ${TABLES.map((n) => `<option value="${n}"${n === this.maxn ? ' selected' : ''}>${fmt(s.tables, { n })}</option>`).join('')}
          </select>
          <button type="button" class="tr-btn tr-heatbtn">${s.heatBtn}</button>
        </div>
      </div>
      <section class="tr-quiz" data-view="quiz">
        <div class="tr-task"><span class="tr-q"></span><input class="tr-input" type="text" inputmode="numeric"
          pattern="[0-9]*" maxlength="3" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"
          aria-label="${s.answerLabel}"><span class="tr-answer"></span></div>
        <p class="tr-msg" aria-live="polite"></p>
        <div class="tr-actions">
          <button type="button" class="tr-btn tr-skip">${s.skip}</button>
          <button type="button" class="tr-btn tr-ok">${s.enter}</button>
          <button type="button" class="tr-btn tr-next tr-hidden">${s.next}</button>
        </div>
        <button type="button" class="tr-btn tr-bigpause">⏸ ${s.pause}</button>
      </section>
      <section class="tr-paused tr-hidden" data-view="pause">
        <h2>${s.paused}</h2>
        <button type="button" class="tr-btn tr-next tr-bigpause tr-resume">▶ ${s.resume}</button>
        <button type="button" class="tr-btn tr-heatbtn">${s.heatBtn}</button>
      </section>
      <section class="tr-stats tr-hidden" data-view="stats">
        <h2>${s.statsTitle}</h2>
        <p>${s.statsHelp}</p>
        <p class="heat-weak"></p>
        <div class="heat-legend"></div>
        <div class="heat-table"></div>
        <p class="tr-statsum"></p>
        <div class="tr-statbar">
          <button type="button" class="tr-btn tr-statback">${s.back}</button>
          <button type="button" class="tr-btn tr-statreset">${s.resetStats}</button>
        </div>
      </section>`;
    this.container.append(root);
    this.root = root;
    const $ = (sel) => root.querySelector(sel);
    this.input = $('.tr-input');
    this.task = $('.tr-task');
    this.msg = $('.tr-msg');
    this.skipBtn = $('.tr-skip');
    this.nextBtn = $('.tr-quiz .tr-next');
    this.okBtn = $('.tr-ok');

    this.input.addEventListener('input', () => {
      this.input.value = this.input.value.replace(/\D/g, '');
      // a right answer is accepted as soon as it is complete; a wrong one waits for Enter
      clearTimeout(this.acceptTimer);
      this.input.classList.remove('tr-pending');
      const typed = this.input.value;
      if (this.phase !== 'ask' || typed === '') return;
      const product = this.q[0] * this.q[1];
      if (Number(typed) === product) {
        const secs = this.elapsed(); // timed at the last digit, not after the pause
        this.acceptTimer = setTimeout(() => this.submit(secs), ACCEPT_DELAY_MS);
      } else if (typed.length >= String(product).length) {
        // too long to become right by typing more: a typo gets a second to be fixed, then it counts as wrong
        this.acceptTimer = setTimeout(() => {
          this.input.classList.add('tr-pending'); // about to count as wrong: still time to fix it
          this.acceptTimer = setTimeout(() => this.submit(), WARN_MS);
        }, WRONG_DELAY_MS);
      }
    });
    this.okBtn.addEventListener('click', () => this.submit());
    // keep the keyboard open on a phone when the button is tapped
    this.okBtn.addEventListener('mousedown', (e) => e.preventDefault());
    $('.tr-quiz .tr-bigpause').addEventListener('click', () => this.pause());
    $('.tr-resume').addEventListener('click', () => this.resume());
    this.skipBtn.addEventListener('click', () => this.skip());
    this.nextBtn.addEventListener('click', () => this.ask());
    $('.tr-quiz').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') this.focusInput(); });
    $('.tr-select').addEventListener('change', (e) => this.setMax(Number(e.target.value)));
    for (const b of root.querySelectorAll('.tr-heatbtn')) b.addEventListener('click', () => this.showStats());
    $('.tr-statback').addEventListener('click', () => this.closeStats());
    $('.tr-statreset').addEventListener('click', () => this.onResetClick());
  }

  // ---------- shell hooks ----------
  activate() {
    this.active = true;
    document.addEventListener('keydown', this.onKey);
    this.resumeClock();
    this.focusInput();
  }

  deactivate() {
    this.active = false;
    document.removeEventListener('keydown', this.onKey);
    this.pauseClock();
    clearTimeout(this.acceptTimer);
    this.input.classList.remove('tr-pending');
    this.disarmReset();
  }

  // ---------- clock: only time spent looking at the question counts ----------
  pauseClock() {
    if (this.pausedAt === null) this.pausedAt = performance.now();
    clearTimeout(this.hintTimer);
  }

  resumeClock() {
    if (this.pausedAt !== null && this.view === 'quiz') {
      this.t0 += performance.now() - this.pausedAt;
      this.pausedAt = null;
      this.scheduleHint();
    }
  }

  /** Show the hint once the question has been looked at for HINT_AFTER_SECONDS (time paused away does not count). */
  scheduleHint() {
    clearTimeout(this.hintTimer);
    if (this.phase !== 'ask' || this.hinted || this.pausedAt !== null) return;
    const wait = Math.max(0, HINT_AFTER_SECONDS - this.elapsed()) * 1000;
    this.hintTimer = setTimeout(() => this.showHint(), wait);
  }

  showHint() {
    if (this.phase !== 'ask' || this.hinted || !this.active) return;
    const h = hintFor(...this.q, lang);
    if (!h) return;
    this.hinted = true;
    this.setMsg(fmt(s.hintMsg, { h: h.text ?? fmt(s.hints[h.key], h.p) }), '');
  }

  // ---------- quiz ----------
  ask() {
    this.q = this.session.next(this.stats, this.maxn, this.q);
    if (this.phase === 'show') this.setMsg(s.hint, ''); // leaving a miss: drop its message
    this.phase = 'ask';
    this.task.classList.remove('tr-miss');
    this.task.querySelector('.tr-q').textContent = `${this.q[0]} × ${this.q[1]} =`;
    this.task.querySelector('.tr-answer').textContent = '';
    this.input.value = '';
    this.input.classList.remove('tr-pending');
    this.input.disabled = false;
    this.input.hidden = false;
    this.skipBtn.classList.remove('tr-hidden');
    this.okBtn.classList.remove('tr-hidden');
    this.nextBtn.classList.add('tr-hidden');
    if (!this.msg.textContent) this.setMsg(s.hint, '');
    this.t0 = performance.now();
    this.hinted = false;
    this.pausedAt = this.view === 'quiz' && this.active ? null : performance.now();
    this.scheduleHint();
    this.focusInput();
  }

  setMsg(text, kind) {
    clearTimeout(this.msgTimer);
    if (kind === 'good') this.msgTimer = setTimeout(() => this.setMsg('', ''), GOOD_MSG_MS);
    this.msg.textContent = text;
    this.msg.className = `tr-msg ${kind ? `tr-${kind}` : ''}`;
  }

  elapsed() {
    return (performance.now() - this.t0) / 1000;
  }

  submit(doneAt = null) {
    clearTimeout(this.acceptTimer);
    this.input.classList.remove('tr-pending');
    if (this.phase !== 'ask' || this.input.value === '') return;
    const secs = doneAt ?? this.elapsed();
    const typed = this.input.value;
    const [a, b] = this.q;
    if (Number(typed) === a * b) {
      const hinted = this.hinted; // a hinted answer is right but untimed: it must not look fast on the heat map
      this.stats.record(this.q, true, hinted ? null : secs, true);
      this.session.answer(true, secs, hinted);
      const t = decimal(secs);
      this.refreshFigures();
      this.setMsg(hinted ? s.okHinted : fmt(isSlowAnswer(secs) ? s.okSlow : s.okMsg, { s: t }), 'good');
      this.ask();
      this.task.classList.remove('tr-flash');
      void this.task.offsetWidth; // restart the animation
      this.task.classList.add('tr-flash');
    } else {
      this.miss(fmt(s.wrongMsg, { typed }));
    }
  }

  skip() {
    if (this.phase === 'ask') this.miss(fmt(s.skipMsg, { p: this.q[0] * this.q[1] }));
  }

  /** A wrong answer (or "I don't know"): record it and show the right one until Enter. */
  miss(text) {
    clearTimeout(this.hintTimer);
    clearTimeout(this.acceptTimer);
    this.stats.record(this.q, false, null, true);
    this.session.answer(false, 0);
    this.session.missed(this.q);
    this.refreshFigures();
    this.phase = 'show';
    this.input.disabled = true;
    this.input.hidden = true;
    this.task.classList.remove('tr-flash');
    this.task.classList.add('tr-miss');
    this.task.querySelector('.tr-answer').textContent = String(this.q[0] * this.q[1]);
    this.setMsg(text, 'bad');
    this.skipBtn.classList.add('tr-hidden');
    this.okBtn.classList.add('tr-hidden');
    this.nextBtn.classList.remove('tr-hidden');
    this.nextBtn.focus();
  }

  refreshFigures() {
    const ss = this.session;
    const avg = ss.avgSeconds();
    const [good, total] = mastered(this.stats, this.maxn);
    const vals = {
      right: ss.right,
      wrong: ss.wrong,
      streak: ss.streak,
      avg: avg === null ? '–' : fmt(s.seconds, { s: decimal(avg) }),
      mastered: `${good} / ${total}`,
    };
    for (const [k, v] of Object.entries(vals)) this.root.querySelector(`.tr-fig[data-k="${k}"] b`).textContent = String(v);
  }

  setMax(n) {
    this.maxn = n;
    try { localStorage.setItem(MAX_KEY, String(n)); } catch { /* storage blocked: the choice lasts for this visit */ }
    this.q = null;
    this.refreshFigures();
    this.ask();
  }

  focusInput() {
    if (this.view === 'quiz' && this.phase === 'ask' && this.active) this.input.focus({ preventScroll: true });
  }

  handleKey(e) {
    if (this.view !== 'quiz' || e.ctrlKey || e.metaKey || e.altKey) return;
    // keys that belong to a focused button, the table limit or the help dialog are left alone
    const free = e.target === document.body || e.target === this.input || e.target === this.nextBtn;
    if (!free) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (this.phase === 'show') this.ask(); else this.submit();
    } else if (e.key === 'Escape') {
      this.skip();
    } else if (/^\d$/.test(e.key) && e.target === document.body) {
      this.focusInput(); // the digit then lands in the answer box
    }
  }

  // ---------- pause: hides the question and stops the clock ----------
  pause() {
    if (this.view !== 'quiz') return;
    this.input.blur();
    clearTimeout(this.acceptTimer);
    this.input.classList.remove('tr-pending');
    this.pauseClock();
    this.showView('pause');
    this.root.querySelector('.tr-resume').focus();
  }

  resume() {
    this.showView('quiz');
    this.resumeClock();
    this.focusInput();
    if (this.phase === 'show') this.nextBtn.focus();
  }

  // ---------- heat map ----------
  showView(name) {
    this.view = name;
    for (const v of this.root.querySelectorAll('[data-view]')) v.classList.toggle('tr-hidden', v.dataset.view !== name);
    this.root.querySelector('.tr-top').classList.toggle('tr-hidden', name !== 'quiz');
  }

  showStats() {
    this.statsFrom = this.view; // 'quiz' or 'pause': Back returns there
    this.pauseClock();
    this.renderStats();
    this.showView('stats');
  }

  closeStats() {
    this.disarmReset();
    if (this.statsFrom === 'pause') { // still paused: the clock stays stopped
      this.showView('pause');
      this.refreshFigures();
      this.root.querySelector('.tr-resume').focus();
      return;
    }
    this.showView('quiz');
    this.resumeClock();
    this.refreshFigures();
    this.focusInput();
    if (this.phase === 'show') this.nextBtn.focus();
  }

  renderStats() {
    this.disarmReset();
    const [right, wrong] = this.stats.totals();
    this.root.querySelector('.tr-statsum').textContent = right + wrong
      ? fmt(s.statsTotal, { n: right + wrong, wrong })
      : s.statsEmpty;
    renderHeat({
      stats: this.stats,
      legend: this.root.querySelector('.heat-legend'),
      table: this.root.querySelector('.heat-table'),
      weakLine: this.root.querySelector('.heat-weak'),
      text: s,
      fmt,
    });
  }

  /** Erasing the history takes two clicks, so a stray tap cannot wipe it. */
  onResetClick() {
    const btn = this.root.querySelector('.tr-statreset');
    if (!this.resetArmed) {
      this.resetArmed = true;
      btn.textContent = s.resetConfirm;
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
    const btn = this.root.querySelector('.tr-statreset');
    if (btn) btn.textContent = s.resetStats;
  }
}
