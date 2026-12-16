// The multiplication heat map (legend, 10 x 10 table, weakest products), shared by Area Duel and the
// trainer so both show the same data the same way. DOM only; the data comes from a Stats object.
import { HEAT_COLORS, heatColor } from './area/heat.js';
import { decimal } from './i18n.js';

export const HEAT_CSS = `
.heat-legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 16px; font-size: 14px; }
.heat-legenditem { display: inline-flex; align-items: center; gap: 6px; }
.heat-swatch { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(45, 52, 54, .35); }
/* the table shrinks with the window height so it fits without scrolling on a laptop */
.heat-table { display: grid; grid-template-columns: 0.7fr repeat(10, 1fr); gap: 3px;
  width: min(100%, 760px, calc((100vh - 440px) * 1.36)); min-width: 300px; }
.heat-axis { display: flex; align-items: center; justify-content: center; font-weight: 800; color: #2d3436;
  background: #dfe6e9; border-radius: 6px; font-size: clamp(11px, 2.2vw, 17px); }
.heat-cell { aspect-ratio: 1.4; display: flex; flex-direction: column; align-items: center; justify-content: center;
  border-radius: 6px; font-size: clamp(10px, 2vw, 17px); color: #2d3436; line-height: 1.2; }
.heat-cell b { font-size: 1.15em; }
.heat-cell span { font-size: .72em; }
.heat-unused { background: repeating-linear-gradient(45deg, #f8f9fa, #f8f9fa 5px, #eceff1 5px, #eceff1 10px); color: #9aa5ab; }
.heat-weak { font-weight: 700; }
`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function injectHeatCss() {
  if (document.getElementById('heat-style')) return;
  const s = document.createElement('style');
  s.id = 'heat-style';
  s.textContent = HEAT_CSS;
  document.head.appendChild(s);
}

/**
 * Fill `legend`, `table` and `weakLine` (elements) from `stats`.
 * `text` has legendNew/Weak/Shaky/Fair/Good/Great, tipDays, weakLine ("{list}"), weakNone and the tooltip templates
 * tipCounts ("{r} × {c} = {p}: {ok} right, {fail} wrong"), tipTurn and tipDrill (" , {s} s per right answer").
 */
export function renderHeat({ stats, legend, table, weakLine, text, fmt }) {
  legend.textContent = '';
  for (const [key, label] of [['new', text.legendNew], ['weak', text.legendWeak],
    ['shaky', text.legendShaky], ['fair', text.legendFair], ['good', text.legendGood], ['great', text.legendGreat]]) {
    const item = el('span', 'heat-legenditem');
    const swatch = el('i', 'heat-swatch');
    swatch.style.background = HEAT_COLORS[key];
    item.append(swatch, label);
    legend.append(item);
  }

  // the classic 10 x 10 table with the numbers along the edges
  table.textContent = '';
  table.append(el('div', 'heat-axis', '×'));
  for (let c = 1; c <= 10; c++) table.append(el('div', 'heat-axis', String(c)));
  for (let r = 1; r <= 10; r++) {
    table.append(el('div', 'heat-axis', String(r)));
    for (let c = 1; c <= 10; c++) {
      const cell = el('div', 'heat-cell');
      cell.append(el('b', '', String(r * c)));
      if (r === 1 || c === 1) { // the games never ask for a factor of 1
        cell.classList.add('heat-unused');
      } else {
        const [ok, fail] = stats.get(r, c);
        const look = stats.look(r, c);
        cell.style.background = heatColor(look);
        cell.append(el('span', '', ok + fail ? `${ok} / ${fail}` : ' '));
        const turn = stats.avgSeconds(r, c), drill = stats.avgDrillSeconds(r, c);
        cell.title = fmt(text.tipCounts, { r, c, p: r * c, ok, fail })
          + (turn === null ? '' : fmt(text.tipTurn, { s: decimal(turn, 0) }))
          + (drill === null ? '' : fmt(text.tipDrill, { s: decimal(drill, 1) }))
          + (ok + fail ? fmt(text.tipDays, { n: look.days }) : '');
      }
      table.append(cell);
    }
  }

  const weak = stats.weakest(3);
  weakLine.textContent = weak.length
    ? fmt(text.weakLine, { list: weak.map(([a, b]) => `${a}×${b}`).join(', ') })
    : text.weakNone;
}
