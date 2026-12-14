// Area Duel: all user-visible text, English and Russian. {name}-style placeholders are filled in by fmt().
import { pick } from '../i18n.js';

const en = {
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

const ru = {
  title: 'Дуэль площадей',
  tagline: 'Строй прямоугольники нужной площади, захватывай поле и загораживай соперников!',
  tables: 'Таблица умножения до {n}',
  modes: {
    hh: 'Человек — Человек',
    hc: 'Человек — Компьютер',
    hhc: 'Человек — Человек — Компьютер',
    hcc: 'Человек — Два компьютера',
  },
  levelTitle: 'Уровень компьютера',
  levels: { easy: 'Лёгкий', medium: 'Средний', hard: 'Сложный' },
  play: 'Играть',
  statistics: 'Мой прогресс: карта',
  heatBtn: 'Карта',
  names: ['Красный', 'Синий', 'Зелёный'],
  you: 'Ты',
  computer: 'Компьютер',
  question: 'Построй прямоугольник площадью {n}',
  gameOver: 'Игра окончена',
  steps: 'Шаги: → {x}   ↓ {y}',
  squares: 'клеток',
  done: 'Готово',
  playAgain: 'Играть ещё',
  resetWalk: 'Заново',
  menu: 'Меню',
  up: 'Вверх',
  down: 'Вниз',
  left: 'Влево',
  right: 'Вправо',
  boardLabel: 'Поле игры «Дуэль площадей»',
  startHint: 'Нажми на кружок у своего угла.',
  walkHint: 'Иди стрелками или W A S D, или нажимай на поле, потом нажми «Готово».',
  startRefused: 'Начинать можно только с кружка на твоей границе.',
  needStart: 'Сначала нажми на кружок на своей границе.',
  rejected: {
    flat: 'Пройди и вбок, и вниз — нужен прямоугольник.',
    thin: 'Ширина и высота должны быть хотя бы 2.',
    long: 'Слишком длинно: сторона не больше {max}.',
    occupied: 'Часть клеток уже занята. Выбери другое место.',
    detached: 'Прямоугольник должен касаться твоей территории стороной.',
  },
  problems: {
    thin: 'Слишком узко: ширина и высота — хотя бы 2',
    long: 'Слишком длинно: сторона не больше {max}',
    occupied: 'Тут уже занято',
    detached: 'Не касается твоей территории',
  },
  correct: '{who}: {w}×{h} = {area}. Верно! +{area} клеток.',
  wrong: '{who}: {w}×{h} = {area}, а нужно {target} (например, {a}×{b}). Ход переходит.',
  skipped: '{who}: больше некуда расти — ход пропущен.',
  noRoom: 'Места больше нет.',
  draw: 'Ничья!',
  youWin: 'Ты победил!',
  computerWins: 'Победил компьютер!',
  winner: 'Победитель: {name}!',
  statsTitle: 'Твоя таблица умножения',
  statsHelp: 'В каждой клетке — произведение и ответы верно / с ошибкой. Слабые места и редко встречавшиеся примеры выпадают чаще. Строка и столбец 1 в игре не используются.',
  legendNew: 'Ещё не было',
  legendWeak: 'Слабое место',
  legendShaky: 'Почти получается',
  legendGood: 'Хорошо',
  weakLine: 'Будут выпадать чаще: {list}',
  weakNone: 'Слабых мест пока нет. Играй дальше — они появятся здесь.',
  back: 'Назад',
  resetStats: 'Сбросить статистику',
  resetConfirm: 'Стереть всё? Нажми ещё раз',
  statsTotal: 'Записано ответов: {n}, из них с ошибкой: {wrong}. Хранится в этом браузере.',
  statsEmpty: 'Ответов пока нет. Они сохраняются в этом браузере между визитами.',
};

export const strings = pick({ en, ru });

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
