// Plaid Racing: all user-visible text. `{name}`-style placeholders are filled in by fmt(); words
// that depend on a count are [singular, plural] pairs, picked by plural().

export const strings = {
  title: 'PLAID RACING',
  howMany: 'How many players?',
  timeTrial: 'Time trial',
  others: 'Other players:',
  human: 'Human',
  computer: 'Computer',
  levels: { Easy: 'Easy', Medium: 'Medium', Hard: 'Hard' },
  start: 'START',
  newTrack: 'New track',
  menu: 'Menu',
  hint: 'Pick a heading (straight or 45° off) and a speed (−1, 0 or +1): the circles show '
    + 'your possible moves. Do not hit the wall, and be first across the finish line!',
  names: ['Red', 'Blue', 'Green'],
  nameWithPc: '{name} (CPU: {level})',
  turnOf: "{name}'s turn — speed {speed}",
  toSpeed: '  →  speed {speed}',
  crashMark: ' (CRASH)',
  wins: '{name} wins in {turns} {turnWord}!',
  blocked: '{name} is blocked and skips a turn.',
  crashed: '{name} hit the wall!',
  statsItem: '{name}: {turns} {turnWord}, {crashes} {crashWord}',
  turnWord: ['move', 'moves'],
  crashWord: ['crash', 'crashes'],
  startLabel: 'START',
  finishLabel: 'FINISH',
  canvasLabel: 'Racing track on graph paper',
};

/** Replace {key} placeholders with values from `params`. */
export function fmt(text, params = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ''));
}

/** Pick the word form for the count n: 1 move, 2 moves. */
export function plural(n, forms) {
  return n === 1 ? forms[0] : forms[1];
}
