// Plaid Duel: all user-visible text. {name}-style placeholders are filled in by t().
export const strings = {
  red: 'Red',
  blue: 'Blue',
  computer: 'Computer plays blue',
  level: 'Level',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  keys: 'Blue keys',
  keysWasd: 'W A S D',
  keysWars: 'W A R S (Colemak)',
  newGame: 'New game',
  place: '{name}: place your starting dot (not on your own colour’s border)',
  aiPlacing: 'Blue (computer) is placing…',
  play: '{name}’s move — click a neighbour or use {keys}',
  keysAny: 'the arrow keys or {set}',
  keysArrows: 'the arrow keys',
  keysSet: '{set}',
  over: '{loser} cannot move — {winner} wins!',
};

export function t(key, params = {}) {
  return strings[key].replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
}
