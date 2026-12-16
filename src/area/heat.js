// Heat-map colour of a multiplication product. Pure, no DOM.
//
// Colours lie on one line with "never asked" (grey) as its zero:
//
//   red ← yellow ← grey → light green → green → dark green
//
// Right answers move a product towards dark green, wrong ones towards red. Time without practice slides
// a green one back towards light green, gradually and by one colour at most.
//
// The stored "step" is -2 (red) or -1 (yellow), otherwise an index into INTERVALS: the days the product
// should stay fresh. Once they have passed the colour starts to slide; at three times as long it is a
// colour down.

/** The steps of strength, in days. */
export const INTERVALS = [1, 3, 7, 14, 30, 60, 120];
const SLID_AT = 3; // times the strength

export const HEAT_COLORS = { new: '#f1f2f6', weak: '#ff9f9a', shaky: '#ffe08a', fair: '#d8f3c0', good: '#8fdcaa', great: '#3dbb78' };
const NAMES = { '-2': 'weak', '-1': 'shaky', 1: 'fair', 2: 'good', 3: 'great' };

/** The place of a step on the line: -2 red, -1 yellow, 1 light green, 2 green, 3 dark green. */
export function levelOf(step) {
  if (step < 0) return step;
  return INTERVALS[step] >= 14 ? 3 : INTERVALS[step] >= 3 ? 2 : 1;
}

/** The step after a wrong answer to a product showing the colour at `level`: one colour back. */
export function pushedBack(level) {
  if (level >= 3) return INTERVALS.indexOf(7);
  if (level >= 2) return 0;
  return level >= 1 ? -1 : -2;
}

/**
 * { status, position, slid } for a product: `position` is where on the line it is shown (not only
 * whole numbers), `status` the nearest colour's name, `slid` how far time has moved it (0..1).
 * `days` is the time since the last answer.
 */
export function heatLook({ asked, step = 0, days = 0 }) {
  if (!asked) return { status: 'new', position: 0, slid: 0 };
  const level = levelOf(step);
  const age = days / INTERVALS[Math.max(0, step)];
  const slid = level > 1 ? Math.min(1, Math.max(0, (age - 1) / (SLID_AT - 1))) : 0;
  const position = level - slid;
  return { status: NAMES[Math.round(position)], position, slid };
}

/** The colour of a look: blended between the two neighbouring colours of the line. */
export function heatColor({ status, position }) {
  if (status === 'new') return HEAT_COLORS.new;
  const low = Math.floor(position), share = position - low;
  const from = HEAT_COLORS[NAMES[low]], to = HEAT_COLORS[NAMES[Math.ceil(position)]];
  const channel = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(channel(from, i) * (1 - share) + channel(to, i) * share).toString(16).padStart(2, '0')).join('')}`;
}
