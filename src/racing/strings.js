// Plaid Racing: all user-visible text. `{name}`-style placeholders are filled in by fmt(); words
// that depend on a count are [singular, plural] pairs, picked by plural().

import { pick } from '../i18n.js';

const en = {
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

const ru = {
  title: 'ГОНКИ ПО КЛЕТОЧКАМ',
  howMany: 'Сколько игроков?',
  timeTrial: 'Заезд на время',
  others: 'Остальные игроки:',
  human: 'Человек',
  computer: 'Компьютер',
  levels: { Easy: 'Лёгкий', Medium: 'Средний', Hard: 'Сложный' },
  start: 'СТАРТ',
  newTrack: 'Новая трасса',
  menu: 'Меню',
  hint: 'Выбери направление (прямо или под углом 45°) и скорость (−1, 0 или +1): кружки показывают '
    + 'возможные ходы. Не задень стену и первым пересеки финиш!',
  names: ['Красный', 'Синий', 'Зелёный'],
  nameWithPc: '{name} (ПК: {level})',
  turnOf: 'Ходит {name} — скорость {speed}',
  toSpeed: '  →  скорость {speed}',
  crashMark: ' (АВАРИЯ)',
  wins: '{name} побеждает за {turns} {turnWord}!',
  blocked: '{name} заблокирован и пропускает ход.',
  crashed: '{name} врезался в стену!',
  statsItem: '{name}: {turns} {turnWord}, {crashes} {crashWord}',
  turnWord: ['ход', 'хода', 'ходов'],
  crashWord: ['авария', 'аварии', 'аварий'],
  startLabel: 'СТАРТ',
  finishLabel: 'ФИНИШ',
  canvasLabel: 'Гоночная трасса на клетчатой бумаге',
};

export const strings = pick({ en, ru });

/** Replace {key} placeholders with values from `params`. */
export function fmt(text, params = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ''));
}

export { plural } from '../i18n.js';
