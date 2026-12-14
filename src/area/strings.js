// Area Duel: all user-visible text (English). {name}-style placeholders are filled in by fmt().

export const strings = {
  title: 'Area Duel',
  tagline: 'Build rectangles of the area you are asked for, claim the field and block your opponents!',
  tables: 'Multiplication table up to {n}',
  modes: {
    hh: 'Human vs Human',
    hc: 'Human vs Computer',
    hhc: 'Human vs Human vs Computer',
    hcc: 'Human vs 2 Computers',
  },
  levelTitle: 'Computer level',
  levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  play: 'Play',
  statistics: 'My progress: heat map',
  heatBtn: 'Heat map',
  names: ['Red', 'Blue', 'Green'],
  you: 'You',
  computer: 'Computer',
  question: 'Build a rectangle with area {n}',
  gameOver: 'Game over',
  steps: 'Steps: → {x}   ↓ {y}',
  squares: 'squares',
  done: 'Done',
  playAgain: 'Play again',
  resetWalk: 'Reset walk',
  menu: 'Menu',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  boardLabel: 'Area Duel board',
  // messages
  startHint: 'Tap a circle near your corner to start.',
  walkHint: 'Walk with the arrow keys or W A S D, or tap the board, then press Done.',
  startRefused: 'You can only start from a circle on your boundary.',
  needStart: 'Tap a circle on your boundary first.',
  rejected: {
    flat: 'Walk both across and down: you need a rectangle.',
    thin: 'Width and height must both be at least 2.',
    long: 'Too long: a side is at most {max}.',
    occupied: 'Some squares are already taken. Pick another place.',
    detached: 'The rectangle must touch your territory along a side.',
  },
  problems: {
    thin: 'Too thin: width and height must both be at least 2',
    long: 'Too long: a side is at most {max}',
    occupied: 'Already taken',
    detached: 'Does not touch your territory',
  },
  correct: '{who}: {w}×{h} = {area}. Correct! +{area} squares.',
  wrong: '{who}: {w}×{h} = {area}, but {target} was needed (for example {a}×{b}). Turn passes.',
  skipped: '{who}: nowhere to grow, turn skipped.',
  noRoom: 'No room left.',
  draw: 'It’s a draw!',
  youWin: 'You win!',
  computerWins: 'The computer wins!',
  winner: 'Winner: {name}!',
  // statistics
  statsTitle: 'Your multiplication table',
  statsHelp: 'Each cell is a product with its right / wrong answers. Weak spots, and products that were rarely asked, come up more often. Row and column 1 are not used in the game.',
  legendNew: 'Not asked yet',
  legendWeak: 'Weak spot',
  legendShaky: 'Getting there',
  legendGood: 'Good',
  weakLine: 'Coming up more often: {list}',
  weakNone: 'No weak spots yet. Keep playing and they will show up here.',
  back: 'Back',
  resetStats: 'Reset statistics',
  resetConfirm: 'Really erase everything? Click again',
  statsTotal: '{n} answers recorded, {wrong} wrong. Saved in this browser.',
  statsEmpty: 'No answers recorded yet. They are saved in this browser between visits.',
};

/** Replace {key} placeholders with values from `params`. */
export function fmt(text, params = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
}

/** Display name of seat p: "You" against computers, otherwise the colour; computers are numbered when there are two. */
export function playerName(game, p) {
  if (game.kinds[p] === 'bot') {
    const bots = game.kinds.filter((k) => k === 'bot').length;
    return bots > 1 ? `${strings.computer} ${game.kinds.slice(0, p + 1).filter((k) => k === 'bot').length}` : strings.computer;
  }
  return game.mode === 'hc' || game.mode === 'hcc' ? strings.you : strings.names[p];
}

/** "It's a draw!", "You win!", ... for a finished game. */
export function outcomeText(game) {
  const w = game.winners();
  if (w.length > 1) return strings.draw;
  if (game.mode === 'hc') return w[0] === 0 ? strings.youWin : strings.computerWins;
  if (game.mode === 'hcc' && w[0] === 0) return strings.youWin;
  return fmt(strings.winner, { name: playerName(game, w[0]) });
}

/** The end-of-game message: why it ended, who won and the final counts. */
export function finishText(game) {
  return `${strings.noRoom} ${outcomeText(game)} (${game.counts().join(' : ')})`;
}
